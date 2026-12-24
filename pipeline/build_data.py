#!/usr/bin/env python3
"""Task-02 主入口：采集 → 去重 → 规则初筛 → DeepSeek 加工 → 写出数据。

用法：
    python pipeline/build_data.py --dry-run     # 只采集/去重/打分，不调 API、不写数据
    python pipeline/build_data.py               # 完整运行（需 .env 中配置 DEEPSEEK_API_KEY）

时区铁律：所有日期计算显式使用 zoneinfo.ZoneInfo("Asia/Shanghai")。
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import shutil
import sys
import time
from collections import Counter
from datetime import datetime
from email.utils import format_datetime
from pathlib import Path
from typing import Any
from xml.etree import ElementTree as ET

import yaml
from dotenv import load_dotenv

PIPELINE_DIR = Path(__file__).resolve().parent
ROOT_DIR = PIPELINE_DIR.parent
SITE_NAME = "前沿科技与学术日报"
CHANNELS = {"ai", "embodied", "cv", "smart_agri", "agri_tech", "opensource"}

logger = logging.getLogger("pipeline")


def setup_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        stream=sys.stdout,
    )


def load_config(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        config = yaml.safe_load(handle)
    if not isinstance(config, dict):
        raise ValueError(f"配置文件格式错误：{path}")
    from zoneinfo import ZoneInfo

    ZoneInfo(str(config["timezone"]))  # 提前校验时区数据可用
    return config


def resolve_paths(config: dict[str, Any]) -> tuple[Path, Path]:
    public = (PIPELINE_DIR / config["paths"]["public_data"]).resolve()
    frontend = (PIPELINE_DIR / config["paths"]["frontend_data"]).resolve()
    public.mkdir(parents=True, exist_ok=True)
    frontend.mkdir(parents=True, exist_ok=True)
    return public, frontend


def validate_payload(payload: dict[str, Any]) -> None:
    """写出前强制校验 Task-01 数据契约。"""
    for key in ("date", "generated_at", "digest_summary", "items"):
        if key not in payload:
            raise ValueError(f"日报缺少必填字段：{key}")
    if not payload["generated_at"].endswith("+08:00"):
        raise ValueError("generated_at 必须带 +08:00 时区偏移")
    if not isinstance(payload["items"], list):
        raise ValueError("items 必须是数组")
    required = {
        "id", "title_en", "summary_zh", "highlights_zh", "url",
        "source", "channel", "tags", "score", "published_at",
    }
    for item in payload["items"]:
        missing = required - set(item)
        if missing:
            raise ValueError(f"条目 {item.get('id')} 缺少字段：{sorted(missing)}")
        if item["channel"] not in CHANNELS:
            raise ValueError(f"条目 {item['id']} channel 非法：{item['channel']}")
        if not isinstance(item["score"], int) or not 0 <= item["score"] <= 100:
            raise ValueError(f"条目 {item['id']} score 非法：{item['score']}")
        if not item["published_at"].endswith("+08:00"):
            raise ValueError(f"条目 {item['id']} published_at 必须带 +08:00")


def update_index(public_dir: Path, date: str, retention_days: int) -> list[str]:
    index_path = public_dir / "index.json"
    dates: list[str] = []
    if index_path.exists():
        try:
            existing = json.loads(index_path.read_text(encoding="utf-8"))
            dates = [str(value) for value in existing.get("dates", [])]
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("读取 index.json 失败，将重建：%s", exc)

    if date not in dates:
        dates.append(date)
    dates = sorted(set(dates), reverse=True)
    valid_dates = [value for value in dates if (public_dir / f"{value}.json").exists()]
    dates = valid_dates[:retention_days]
    payload = {"latest": dates[0] if dates else date, "dates": dates}
    index_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    logger.info("已更新 index.json：latest=%s，保留 %d 天", payload["latest"], len(dates))
    return dates


def rfc822(published_at: str) -> str:
    try:
        parsed = datetime.fromisoformat(published_at)
        return format_datetime(parsed)
    except ValueError:
        return published_at


def generate_rss(public_dir: Path, dates: list[str], max_items: int, max_days: int) -> int:
    entries: list[dict[str, Any]] = []
    for date in dates[:max_days]:
        path = public_dir / f"{date}.json"
        if not path.exists():
            continue
        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("读取 %s 失败，跳过 RSS：%s", path.name, exc)
            continue
        entries.extend(payload.get("items", []))

    entries.sort(key=lambda item: item.get("score", 0), reverse=True)
    entries = entries[:max_items]

    rss = ET.Element("rss", {"version": "2.0"})
    channel = ET.SubElement(rss, "channel")
    ET.SubElement(channel, "title").text = SITE_NAME
    ET.SubElement(channel, "link").text = "./"
    ET.SubElement(channel, "description").text = "学术与科技前沿资讯每日聚合"
    ET.SubElement(channel, "language").text = "zh-CN"

    for item in entries:
        node = ET.SubElement(channel, "item")
        ET.SubElement(node, "title").text = item["title_en"]
        ET.SubElement(node, "link").text = item["url"]
        ET.SubElement(node, "guid", {"isPermaLink": "false"}).text = item["id"]
        ET.SubElement(node, "description").text = item["summary_zh"]
        ET.SubElement(node, "category").text = item["channel"]
        ET.SubElement(node, "pubDate").text = rfc822(item["published_at"])

    ET.indent(rss, space="  ")
    rss_path = public_dir / "rss.xml"
    ET.ElementTree(rss).write(rss_path, encoding="utf-8", xml_declaration=True)
    # 插入 XSL 处理指令：浏览器打开时渲染为可读订阅页，RSS 阅读器仍按标准 XML 解析
    raw = rss_path.read_text(encoding="utf-8")
    if "<?xml-stylesheet" not in raw:
        decl, sep, body = raw.partition("\n")
        rss_path.write_text(
            decl + sep + '<?xml-stylesheet type="text/xsl" href="rss.xsl"?>\n' + body,
            encoding="utf-8",
        )
    logger.info("已生成 rss.xml：%d 条（覆盖 %d 天）", len(entries), min(len(dates), max_days))
    return len(entries)


def sync_frontend(public_dir: Path, frontend_dir: Path) -> int:
    count = 0
    for path in sorted(public_dir.iterdir()):
        if path.is_file():
            shutil.copy2(path, frontend_dir / path.name)
            count += 1
    logger.info("已同步 %d 个文件到 frontend/public/data/", count)
    return count


def print_dry_run_report(stats: dict[str, Any], candidates: list[Any]) -> None:
    logger.info("========== DRY RUN 统计 ==========")
    for name, info in stats["sources"]["sources"].items():
        logger.info(
            "信源 %-12s 状态=%-6s 原始条数=%d",
            name, info["status"], info["count"],
        )
    logger.info("原始合计：%d 条", stats["sources"]["raw_count"])
    logger.info("主题过滤移除：%d 条非目标域噪声", stats["pool"]["noise_removed"])
    logger.info("去重后：%d 条（移除 %d 条）", stats["pool"]["after_dedupe"], stats["pool"]["dedupe_removed"])
    logger.info("候选池：%d 条，规则分范围 %d–%d", stats["pool"]["candidate_count"], stats["pool"]["score_min"], stats["pool"]["score_max"])
    for channel, count in sorted(stats["pool"]["channel_distribution"].items()):
        logger.info("  %-12s %d 条", channel, count)
    logger.info("Dry-run 不调用 DeepSeek API，不覆盖任何数据文件。")
    logger.info("候选样例（前 5 条）：")
    for item in candidates[:5]:
        logger.info("  [%3d] %s | %s", item.extra["rule_score"], item.source, item.title_en[:90])


def main() -> int:
    parser = argparse.ArgumentParser(description="Task-02 数据采集与加工管道")
    parser.add_argument("--dry-run", action="store_true", help="仅采集/去重/打分，不调用 API、不写数据")
    parser.add_argument("--config", default=str(PIPELINE_DIR / "config.yaml"), help="配置文件路径")
    parser.add_argument("--date", default=None, help="覆盖日报日期（YYYY-MM-DD，默认上海时区当天）")
    args = parser.parse_args()

    setup_logging()
    started = time.perf_counter()

    load_dotenv(PIPELINE_DIR / ".env")
    config = load_config(Path(args.config))
    from sources import collect_all, now_shanghai
    from scoring import build_candidate_pool
    from summarize import DeepSeekProcessor

    date = args.date or now_shanghai().date().isoformat()
    logger.info("开始运行 Task-02 管道，日报日期=%s，dry_run=%s", date, args.dry_run)

    # 采集
    raw_items, source_stats = collect_all(config, github_token=os.getenv("GITHUB_TOKEN"))
    stats: dict[str, Any] = {"sources": source_stats}

    # 规则初筛
    candidates, pool_stats = build_candidate_pool(raw_items, config)
    stats["pool"] = pool_stats

    if args.dry_run:
        print_dry_run_report(stats, candidates)
        logger.info("总耗时 %.2fs", time.perf_counter() - started)
        return 0

    # DeepSeek 加工
    api_key = os.getenv("DEEPSEEK_API_KEY")
    processor = DeepSeekProcessor(config, api_key)
    if not processor.available:
        logger.warning("未检测到 DEEPSEEK_API_KEY，全部条目走降级兜底（保留原始英文摘要）。")
    result = processor.process_all(candidates)
    stats["api"] = result.stats
    logger.info(
        "DeepSeek 加工完成：调用 %d 次，估算 token %d，失败 %d，降级 %d 条",
        result.stats["api_calls"], result.stats["estimated_tokens"],
        result.stats["api_failures"], result.stats["fallback_count"],
    )

    public_dir, frontend_dir = resolve_paths(config)
    payload = {
        "date": date,
        "generated_at": now_shanghai().isoformat(timespec="seconds"),
        "digest_summary": result.digest_summary,
        "items": [{k: v for k, v in item.items() if k != "_llm_score"} for item in result.items],
    }
    validate_payload(payload)

    daily_path = public_dir / f"{date}.json"
    daily_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    logger.info("已写入 %s（%d 条，%.1f KB）", daily_path.name, len(payload["items"]), daily_path.stat().st_size / 1024)

    retention = int(config["limits"]["archive_retention_days"])
    dates = update_index(public_dir, date, retention)
    generate_rss(
        public_dir,
        dates,
        int(config["limits"]["rss_max_items"]),
        int(config["limits"]["rss_max_days"]),
    )
    sync_frontend(public_dir, frontend_dir)

    counts = Counter(item["channel"] for item in payload["items"])
    logger.info("最终频道分布：%s", dict(sorted(counts.items())))
    logger.info("总耗时 %.2fs", time.perf_counter() - started)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
