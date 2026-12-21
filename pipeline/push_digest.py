#!/usr/bin/env python3
"""每日简报双通道推送：微信（PushPlus / Server酱）+ 邮箱（SMTP）。

用法：
    python pipeline/push_digest.py --dry-run          # 仅渲染预览，不真发、不写状态
    python pipeline/push_digest.py                    # 推送今日（或 index.latest）
    python pipeline/push_digest.py --date 2026-12-21  # 指定日期
    python pipeline/push_digest.py --force            # 忽略幂等检查强制重推

时区铁律：日期判定显式使用 zoneinfo.ZoneInfo("Asia/Shanghai")。
所有凭据仅从环境变量读取，代码与日志中不输出完整密钥。
"""

from __future__ import annotations

import argparse
import html
import json
import logging
import os
import re
import smtplib
import sys
import time
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr, formatdate
from pathlib import Path
from string import Template
from zoneinfo import ZoneInfo

import httpx
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
PIPELINE_DIR = ROOT_DIR / "pipeline"
PUBLIC_DIR = ROOT_DIR / "public-data"
TEMPLATE_DIR = PIPELINE_DIR / "templates"
STATE_FILE = PUBLIC_DIR / ".push_state.json"
PREVIEW_DIR = ROOT_DIR / "docs" / "push-preview"
SHANGHAI = ZoneInfo("Asia/Shanghai")
SITE_NAME = "前沿科技与学术日报"

CHANNEL_LABELS = {
    "ai": "人工智能",
    "embodied": "具身智能",
    "cv": "计算机视觉",
    "smart_agri": "智慧农业",
    "agri_tech": "农业科技",
    "opensource": "开源",
}

# 垂直领域优先覆盖顺序（高权重稀缺领域在前）
CHANNEL_PRIORITY = ["embodied", "smart_agri", "agri_tech", "cv", "opensource", "ai"]

logger = logging.getLogger("push_digest")


def setup_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        stream=sys.stdout,
    )


def now_shanghai() -> datetime:
    return datetime.now(SHANGHAI)


def resolve_date(specified: str | None) -> tuple[str, bool]:
    """返回 (实际数据日期, 是否为回退日期)。"""
    if specified:
        return specified, False
    today = now_shanghai().date().isoformat()
    if (PUBLIC_DIR / f"{today}.json").exists():
        return today, False
    index_path = PUBLIC_DIR / "index.json"
    if index_path.exists():
        try:
            latest = str(json.loads(index_path.read_text(encoding="utf-8")).get("latest", ""))
            if latest:
                logger.warning("当日 %s 数据不存在，回退读取 index.json 的 latest=%s", today, latest)
                return latest, True
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("读取 index.json 失败：%s", exc)
    return today, True


def load_daily(date: str) -> dict:
    path = PUBLIC_DIR / f"{date}.json"
    if not path.exists():
        raise FileNotFoundError(f"日报文件不存在：{path}")
    payload = json.loads(path.read_text(encoding="utf-8"))
    for key in ("date", "generated_at", "digest_summary", "items"):
        if key not in payload:
            raise ValueError(f"日报缺少字段：{key}")
    return payload


def load_state() -> dict:
    if not STATE_FILE.exists():
        return {}
    try:
        data = json.loads(STATE_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, OSError) as exc:
        logger.warning("读取幂等状态文件失败，将重建：%s", exc)
        return {}


def save_state(state: dict) -> None:
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def was_pushed(state: dict, date: str, channel: str) -> bool:
    return bool(state.get(date, {}).get(channel, {}).get("ok"))


def mark_pushed(state: dict, date: str, channel: str) -> None:
    state.setdefault(date, {})[channel] = {
        "ok": True,
        "pushed_at": now_shanghai().isoformat(timespec="seconds"),
    }
    save_state(state)


def shorten_summary(text: str, limit: int = 150) -> str:
    """压缩为 1-2 句中文摘要。"""
    clean = re.sub(r"\s+", " ", (text or "").strip())
    if not clean:
        return "暂无摘要。"
    sentences = re.split(r"(?<=[。！？])", clean)
    picked = ""
    for sentence in sentences:
        if not sentence.strip():
            continue
        if len(picked) + len(sentence) > limit and picked:
            break
        picked += sentence
        if len(picked) >= limit // 2:
            break
    result = picked.strip() or clean[:limit]
    return result if len(result) <= limit else result[: limit - 1] + "…"


def select_highlights(items: list[dict], limit: int = 10) -> list[dict]:
    """按 score 降序，并优先覆盖高权重垂直频道。"""
    ranked = sorted(items, key=lambda item: item.get("score", 0), reverse=True)
    picked: list[dict] = []
    seen: set[str] = set()

    for channel in CHANNEL_PRIORITY:
        if len(picked) >= limit:
            break
        for item in ranked:
            if item.get("channel") == channel and item.get("id") not in seen:
                picked.append(item)
                seen.add(item["id"])
                break

    # 剩余名额按频道轮转补齐，避免单一频道刷屏
    by_channel: dict[str, list[dict]] = {}
    for item in ranked:
        if item.get("id") in seen:
            continue
        by_channel.setdefault(item.get("channel", ""), []).append(item)

    round_index = 0
    while len(picked) < limit and by_channel:
        progressed = False
        for channel in CHANNEL_PRIORITY:
            if len(picked) >= limit:
                break
            bucket = by_channel.get(channel, [])
            if round_index < len(bucket):
                item = bucket[round_index]
                picked.append(item)
                seen.add(item["id"])
                progressed = True
        if not progressed:
            break
        round_index += 1

    return sorted(picked, key=lambda item: item.get("score", 0), reverse=True)


def build_title(date: str, count: int) -> str:
    return f"【前沿日报】{date} | 今日 Top {count} 速递"


def render_wechat(title: str, date: str, digest: str, items: list[dict], site_url: str) -> str:
    lines: list[str] = []
    for index, item in enumerate(items, start=1):
        label = CHANNEL_LABELS.get(item.get("channel", ""), item.get("channel", ""))
        lines.append(
            f"{index}. **{item['title_en']}**\n"
            f"   {shorten_summary(item['summary_zh'])}\n"
            f"   `{item.get('source', '')} | {label} | {item.get('score', 0)}` · "
            f"[原文直达]({item['url']})"
        )
    template = Template((TEMPLATE_DIR / "digest_wechat.md").read_text(encoding="utf-8"))
    return template.substitute(
        title=title, date=date, digest=digest, items="\n\n".join(lines), site_url=site_url
    )


def render_email(title: str, date: str, digest: str, items: list[dict], site_url: str, generated_at: str) -> tuple[str, str]:
    cards: list[str] = []
    for item in items:
        label = CHANNEL_LABELS.get(item.get("channel", ""), item.get("channel", ""))
        score = int(item.get("score", 0))
        score_color = "#B91C1C" if score >= 90 else "#0B5E3B"
        cards.append(
            '<tr><td style="padding:8px 24px;">'
            '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
            'style="border:1px solid #E5E7EB;border-radius:8px;">'
            '<tr><td style="padding:14px 16px;">'
            f'<div style="font-size:14px;font-weight:700;line-height:1.5;color:#1F2937;">'
            f'<a href="{html.escape(item["url"], quote=True)}" style="color:#0B5E3B;text-decoration:none;">'
            f'{html.escape(item["title_en"])}</a></div>'
            f'<div style="font-size:12px;line-height:1.7;color:#4B5563;margin-top:6px;">'
            f'{html.escape(shorten_summary(item["summary_zh"]))}</div>'
            f'<div style="font-size:11px;color:#6B7280;margin-top:8px;">'
            f'{html.escape(item.get("source", ""))} | {html.escape(label)} | '
            f'<span style="color:{score_color};font-weight:700;">{score}</span> · '
            f'<a href="{html.escape(item["url"], quote=True)}" style="color:#0B5E3B;">原文直达</a>'
            f'</div></td></tr></table></td></tr>'
        )
    template = Template((TEMPLATE_DIR / "digest_email.html").read_text(encoding="utf-8"))
    rendered = template.substitute(
        title=html.escape(title),
        date=html.escape(date),
        digest=html.escape(digest),
        cards="\n".join(cards),
        site_url=html.escape(site_url, quote=True),
        generated_at=html.escape(generated_at),
    )

    text_lines = [title, "", "今日综述", digest, "", "重点精选"]
    for index, item in enumerate(items, start=1):
        label = CHANNEL_LABELS.get(item.get("channel", ""), item.get("channel", ""))
        text_lines.extend(
            [
                f"{index}. {item['title_en']}",
                shorten_summary(item["summary_zh"]),
                f"[来源 | 频道 | 分数] {item.get('source', '')} | {label} | {item.get('score', 0)}",
                f"原文直达：{item['url']}",
                "",
            ]
        )
    text_lines.append(f"查看今日完整版：{site_url}")
    return rendered, "\n".join(text_lines)


def retry(name: str, func, attempts: int = 3, interval: int = 3) -> bool:
    """最多重试 2 次（共 3 次尝试），间隔 3 秒。"""
    for attempt in range(1, attempts + 1):
        try:
            func()
            logger.info("%s 推送成功", name)
            return True
        except Exception as exc:  # noqa: BLE001 - 通道失败必须隔离
            logger.warning(
                "%s 第 %d/%d 次失败：%s: %s", name, attempt, attempts, type(exc).__name__, exc
            )
            if attempt < attempts:
                time.sleep(interval)
    return False


def push_pushplus(title: str, markdown: str, token: str) -> None:
    response = httpx.post(
        "https://www.pushplus.plus/send",
        json={"token": token, "title": title, "content": markdown, "template": "markdown"},
        timeout=30,
    )
    response.raise_for_status()
    data = response.json()
    if data.get("code") != 200:
        raise RuntimeError(f"PushPlus 返回 code={data.get('code')}, msg={data.get('msg')}")


def push_serverchan(title: str, markdown: str, sendkey: str) -> None:
    response = httpx.post(
        f"https://sctapi.ftqq.com/{sendkey}.send",
        data={"title": title, "desp": markdown},
        timeout=30,
    )
    response.raise_for_status()
    data = response.json()
    if data.get("code") not in (0, "0"):
        raise RuntimeError(f"Server酱 返回 code={data.get('code')}, msg={data.get('msg')}")


def push_email(title: str, text_body: str, html_body: str) -> None:
    host = os.getenv("SMTP_HOST", "")
    port = int(os.getenv("SMTP_PORT", "465") or 465)
    user = os.getenv("SMTP_USER", "")
    password = os.getenv("SMTP_PASS", "")
    mail_from = os.getenv("MAIL_FROM") or user
    recipients = [addr.strip() for addr in os.getenv("MAIL_TO", "").split(",") if addr.strip()]
    if not recipients:
        raise RuntimeError("MAIL_TO 为空")

    message = MIMEMultipart("alternative")
    message["Subject"] = title
    message["From"] = formataddr((SITE_NAME, mail_from))
    message["To"] = ", ".join(recipients)
    message["Date"] = formatdate(localtime=True)
    message.attach(MIMEText(text_body, "plain", "utf-8"))
    message.attach(MIMEText(html_body, "html", "utf-8"))

    if port == 587:
        with smtplib.SMTP(host, port, timeout=30) as server:
            server.starttls()
            server.login(user, password)
            server.send_message(message)
    else:
        with smtplib.SMTP_SSL(host, port, timeout=30) as server:
            server.login(user, password)
            server.send_message(message)


def main() -> int:
    parser = argparse.ArgumentParser(description="每日简报微信 + 邮箱推送")
    parser.add_argument("--date", help="指定推送日期 YYYY-MM-DD")
    parser.add_argument("--dry-run", action="store_true", help="仅渲染预览，不真发、不写状态")
    parser.add_argument("--force", action="store_true", help="忽略幂等检查强制重推")
    args = parser.parse_args()

    setup_logging()
    load_dotenv(PIPELINE_DIR / ".env")

    date, is_fallback = resolve_date(args.date)
    daily = load_daily(date)
    items = select_highlights(daily["items"])
    title = build_title(date, len(items))
    site_url = os.getenv("SITE_URL") or "#"
    if site_url == "#":
        logger.warning("SITE_URL 未配置，文末链接使用占位符 #")

    if is_fallback:
        logger.warning("本次推送使用回退日期 %s（非当日数据）", date)

    markdown = render_wechat(title, date, daily["digest_summary"], items, site_url)
    html_body, text_body = render_email(
        title, date, daily["digest_summary"], items, site_url, daily["generated_at"]
    )

    if args.dry_run:
        PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
        md_path = PREVIEW_DIR / f"{date}-wechat.md"
        html_path = PREVIEW_DIR / f"{date}-email.html"
        md_path.write_text(markdown, encoding="utf-8")
        html_path.write_text(html_body, encoding="utf-8")
        print("\n========== 微信 Markdown 预览 ==========\n")
        print(markdown)
        print("\n========== 预览文件 ==========")
        print(f"微信 Markdown: {md_path}")
        print(f"HTML 邮件:     {html_path}")
        logger.info("Dry-run 完成，未调用任何推送接口，未修改幂等状态")
        return 0

    state = load_state()
    configured: list[str] = []
    failed: list[str] = []

    pushplus_token = os.getenv("PUSHPLUS_TOKEN", "")
    serverchan_key = os.getenv("SERVERCHAN_SENDKEY", "")
    smtp_ready = all(
        [os.getenv("SMTP_HOST"), os.getenv("SMTP_USER"), os.getenv("SMTP_PASS"), os.getenv("MAIL_TO")]
    )

    if not pushplus_token and not serverchan_key:
        logger.warning("未配置 PUSHPLUS_TOKEN / SERVERCHAN_SENDKEY，跳过微信推送")
    if not smtp_ready:
        logger.warning("SMTP_HOST / SMTP_USER / SMTP_PASS / MAIL_TO 未配置完整，跳过邮箱推送")
    if not pushplus_token and not serverchan_key and not smtp_ready:
        logger.warning("无任何已配置推送通道，本次不发送任何消息")
        return 0

    # 微信通道：PushPlus 与 Server酱 相互独立
    if pushplus_token or serverchan_key:
        if was_pushed(state, date, "wechat") and not args.force:
            logger.info("微信通道今日已推送，跳过（使用 --force 可强制重推）")
        else:
            configured.append("wechat")
            wechat_ok = False
            if pushplus_token:
                if retry("PushPlus", lambda: push_pushplus(title, markdown, pushplus_token)):
                    wechat_ok = True
            if serverchan_key and not wechat_ok:
                if retry("Server酱", lambda: push_serverchan(title, markdown, serverchan_key)):
                    wechat_ok = True
            if wechat_ok:
                mark_pushed(state, date, "wechat")
            else:
                failed.append("wechat")

    # 邮箱通道
    if smtp_ready:
        if was_pushed(state, date, "email") and not args.force:
            logger.info("邮箱通道今日已推送，跳过（使用 --force 可强制重推）")
        else:
            configured.append("email")
            if retry("邮箱 SMTP", lambda: push_email(title, text_body, html_body)):
                mark_pushed(state, date, "email")
            else:
                failed.append("email")

    logger.info("推送汇总：已配置 %s，失败 %s", configured, failed)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
