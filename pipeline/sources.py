"""多信源采集器。

设计原则：
- 每个信源独立 try/except，单个信源超时或失败只记日志，不拖垮整次任务。
- 所有时间统一使用 zoneinfo.ZoneInfo("Asia/Shanghai")，输出 ISO 8601 带 +08:00。
- 保留英文原标题与原始英文摘要，供后续 DeepSeek 加工。
"""

from __future__ import annotations

import html
import logging
import re
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any, Callable
from xml.etree import ElementTree as ET
from zoneinfo import ZoneInfo

import feedparser
import httpx
from bs4 import BeautifulSoup

SHANGHAI = ZoneInfo("Asia/Shanghai")
logger = logging.getLogger("pipeline.sources")

ATOM_NS = {"a": "http://www.w3.org/2005/Atom"}

# 标准桌面浏览器请求头：部分站点（如 AgFunderNews）会拦截无 UA 的客户端。
BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/rss+xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8",
    "Accept-Encoding": "gzip, deflate",
}


def keyword_hit(text: str, keyword: str) -> bool:
    """词边界匹配：短词/易误伤词不做子串匹配，避免 avi/rain 中的 ai 误命中。"""
    keyword = keyword.strip()
    if not keyword:
        return False
    parts = [re.escape(part) for part in keyword.split()]
    pattern = r"\b" + r"\s+".join(parts) + r"\b"
    return re.search(pattern, text, flags=re.IGNORECASE) is not None


@dataclass
class RawItem:
    """采集阶段的统一中间结构，尚未经过 DeepSeek 加工。"""

    id: str
    title_en: str
    url: str
    source: str
    channel: str
    tags: list[str]
    summary_en: str
    published_at: str
    published_dt: datetime
    raw_score: float = 0.0
    extra: dict[str, Any] = field(default_factory=dict)


def now_shanghai() -> datetime:
    return datetime.now(SHANGHAI)


def iso_shanghai(value: datetime) -> str:
    """把 aware datetime 转成带 +08:00 的 ISO 字符串。"""
    if value.tzinfo is None:
        value = value.replace(tzinfo=SHANGHAI)
    return value.astimezone(SHANGHAI).isoformat(timespec="seconds")


def parse_datetime(value: Any) -> datetime | None:
    """兼容常见时间格式，统一返回上海时区 aware datetime。"""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.replace(tzinfo=value.tzinfo or SHANGHAI).astimezone(SHANGHAI)
    if hasattr(value, "tm_year"):  # feedparser 的 struct_time
        try:
            return datetime(*value[:6], tzinfo=ZoneInfo("UTC")).astimezone(SHANGHAI)
        except (TypeError, ValueError):
            return None
    text = str(value).strip()
    if not text:
        return None
    text = text.replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(text)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=SHANGHAI)
        return parsed.astimezone(SHANGHAI)
    except ValueError:
        pass
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d", "%a, %d %b %Y %H:%M:%S %z"):
        try:
            parsed = datetime.strptime(text, fmt)
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=SHANGHAI)
            return parsed.astimezone(SHANGHAI)
        except ValueError:
            continue
    return None


def clean_text(value: Any) -> str:
    """去 HTML 标签、反转义、压缩空白。"""
    if not value:
        return ""
    raw = str(value)
    text = BeautifulSoup(raw, "html.parser").get_text(" ") if "<" in raw else raw
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def make_id(prefix: str, key: str) -> str:
    import hashlib

    digest = hashlib.sha1(key.encode("utf-8")).hexdigest()[:12]
    return f"{prefix}-{digest}"


def within_lookback(dt: datetime | None, days: int) -> bool:
    if dt is None:
        return True  # 时间缺失不因时限被丢弃，交给打分环节降权
    return dt >= now_shanghai() - timedelta(days=days)


def _safe_collect(name: str, func: Callable[[], list[RawItem]]) -> tuple[list[RawItem], str]:
    """单信源异常隔离：返回 (条目, 状态)；状态为 ok / failed。"""
    try:
        items = func() or []
        logger.info("[%s] 采集成功，原始 %d 条", name, len(items))
        return items, "ok"
    except Exception as exc:  # noqa: BLE001 - 信源隔离必须捕获所有异常
        logger.warning("[%s] 采集失败，已跳过：%s: %s", name, type(exc).__name__, exc)
        return [], "failed"


def collect_huggingface(cfg: dict[str, Any], client: httpx.Client) -> list[RawItem]:
    response = client.get(cfg["url"], timeout=cfg.get("timeout", 20))
    response.raise_for_status()
    payload = response.json()
    rows = payload if isinstance(payload, list) else payload.get("data", [])

    items: list[RawItem] = []
    for row in rows[: cfg.get("_max_fetch", 40)]:
        paper = row.get("paper", row) if isinstance(row, dict) else {}
        arxiv_id = str(paper.get("id") or "").strip()
        title = clean_text(paper.get("title"))
        if not title or not arxiv_id:
            continue
        published = parse_datetime(paper.get("publishedAt") or row.get("publishedAt"))
        items.append(
            RawItem(
                id=make_id("hf", arxiv_id),
                title_en=title,
                url=f"https://arxiv.org/abs/{arxiv_id}",
                source="Hugging Face",
                channel="ai",
                tags=["Daily Papers", *[str(t) for t in (paper.get("tags") or [])[:3]]],
                summary_en=clean_text(paper.get("summary")),
                published_at=iso_shanghai(published or now_shanghai()),
                published_dt=published or now_shanghai(),
                raw_score=float(row.get("upvotes") or 0),
            )
        )
    return items


def _collect_arxiv_query(
    cfg: dict[str, Any],
    client: httpx.Client,
    query_cfg: dict[str, Any],
    lookback: int,
    max_results: int,
) -> list[RawItem]:
    params = {
        "search_query": query_cfg["search_query"],
        "start": 0,
        "max_results": max_results,
        "sortBy": "submittedDate",
        "sortOrder": "descending",
    }
    response = client.get(cfg["api_url"], params=params, timeout=cfg.get("timeout", 30))
    response.raise_for_status()
    root = ET.fromstring(response.text)
    channel = query_cfg.get("channel", "ai")

    parsed_entries: list[tuple[ET.Element, str, str, datetime | None]] = []
    for entry in root.findall("a:entry", ATOM_NS):
        title = clean_text(entry.findtext("a:title", default="", namespaces=ATOM_NS))
        raw_url = (entry.findtext("a:id", default="", namespaces=ATOM_NS) or "").strip()
        if not title or not raw_url:
            continue
        published = parse_datetime(entry.findtext("a:published", default="", namespaces=ATOM_NS))
        parsed_entries.append((entry, title, raw_url, published))

    recent = [row for row in parsed_entries if within_lookback(row[3], lookback)]
    if not recent and parsed_entries:
        logger.warning(
            "[arxiv/%s] 近 %d 天无新条目，回退到最新 %d 条",
            query_cfg.get("id", ""), lookback, min(len(parsed_entries), max_results),
        )
        recent = parsed_entries[:max_results]

    items: list[RawItem] = []
    for entry, title, raw_url, published in recent:
        arxiv_id = re.sub(r"v\d+$", "", raw_url.rsplit("/", 1)[-1])
        categories = [
            node.attrib.get("term", "")
            for node in entry.findall("a:category", ATOM_NS)
            if node.attrib.get("term")
        ]
        items.append(
            RawItem(
                id=make_id("arxiv", arxiv_id),
                title_en=title,
                url=f"https://arxiv.org/abs/{arxiv_id}",
                source=f"arXiv {categories[0]}" if categories else "arXiv",
                channel=channel,
                tags=[c for c in categories[:5] if c],
                summary_en=clean_text(entry.findtext("a:summary", default="", namespaces=ATOM_NS)),
                published_at=iso_shanghai(published or now_shanghai()),
                published_dt=published or now_shanghai(),
                extra={"query_id": query_cfg.get("id", "")},
            )
        )
    return items


def collect_arxiv(cfg: dict[str, Any], client: httpx.Client) -> list[RawItem]:
    """逐查询隔离：单条 arxiv 查询失败不影响其余查询。"""
    items: list[RawItem] = []
    lookback = int(cfg.get("lookback_days", 3))
    max_results = int(cfg.get("_per_query_cap", cfg.get("max_results_per_query", 40)))

    for query_cfg in cfg.get("queries", []):
        try:
            batch = _collect_arxiv_query(cfg, client, query_cfg, lookback, max_results)
            items.extend(batch)
            logger.info("[arxiv/%s] 成功，%d 条", query_cfg.get("id", ""), len(batch))
        except Exception as exc:  # noqa: BLE001 - 单查询失败不影响其他查询
            logger.warning(
                "[arxiv/%s] 查询失败，已跳过：%s: %s",
                query_cfg.get("id", ""), type(exc).__name__, exc,
            )
    return items


def collect_rss(cfg: dict[str, Any], client: httpx.Client) -> list[RawItem]:
    items: list[RawItem] = []
    for feed_cfg in cfg.get("feeds", []):
        if not feed_cfg.get("enabled", True):
            continue
        name = feed_cfg.get("name", "RSS")
        kept_before = len(items)
        try:
            response = client.get(feed_cfg["url"], timeout=cfg.get("timeout", 20))
            response.raise_for_status()
            parsed = feedparser.parse(response.content)

            for entry in parsed.entries[: cfg.get("_max_fetch", 40)]:
                title = clean_text(entry.get("title"))
                url = (entry.get("link") or "").strip()
                if not title or not url:
                    continue
                summary = clean_text(entry.get("summary") or entry.get("description"))
                published = parse_datetime(
                    entry.get("published") or entry.get("updated") or entry.get("published_parsed")
                )
                tags = [t.get("term", "") for t in entry.get("tags", []) if t.get("term")]
                haystack = f"{title} {summary}"
                if any(keyword_hit(haystack, word) for word in cfg.get("_exclude_keywords", [])):
                    continue
                keywords = feed_cfg.get("keyword_filter", [])
                if keywords and not any(keyword_hit(haystack, str(k)) for k in keywords):
                    continue
                if feed_cfg.get("require_tech_keyword") and not any(
                    keyword_hit(haystack, str(k)) for k in cfg.get("_tech_keywords", [])
                ):
                    continue
                channel = feed_cfg.get("channel", "ai")
                for rule in feed_cfg.get("channel_rules", []):
                    if any(keyword_hit(haystack, str(k)) for k in rule.get("keywords", [])):
                        channel = rule["channel"]
                        break
                items.append(
                    RawItem(
                        id=make_id("rss", url),
                        title_en=title,
                        url=url,
                        source=name,
                        channel=channel,
                        tags=[t for t in tags[:5] if t],
                        summary_en=summary,
                        published_at=iso_shanghai(published or now_shanghai()),
                        published_dt=published or now_shanghai(),
                    )
                )
            logger.info(
                "[RSS/%s] 原始 %d 条，过滤后保留 %d 条",
                name, len(parsed.entries), len(items) - kept_before,
            )
        except Exception as exc:  # noqa: BLE001 - 单个 feed 失败不影响其他 feed
            logger.warning("[RSS/%s] 失败，已跳过：%s: %s", name, type(exc).__name__, exc)
    return items


def _github_headers(token: str | None) -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "frontier-daily-pipeline/1.0",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def collect_github(cfg: dict[str, Any], client: httpx.Client, token: str | None) -> list[RawItem]:
    since = (now_shanghai() - timedelta(days=int(cfg.get("lookback_days", 7)))).date().isoformat()
    per_page = max(1, int(cfg.get("max_results", 30) // max(1, len(cfg.get("topics", [])))))
    seen: set[str] = set()
    items: list[RawItem] = []
    consecutive_failures = 0

    for topic in cfg.get("topics", []):
        if consecutive_failures >= 2:
            logger.warning("[GitHub] 连续失败 2 次，提前终止剩余 topic 查询")
            break
        params = {
            "q": f"topic:{topic} pushed:>={since} stars:>50",
            "sort": "stars",
            "order": "desc",
            "per_page": per_page,
        }
        try:
            response = client.get(
                cfg["api_url"],
                params=params,
                headers=_github_headers(token),
                timeout=cfg.get("timeout", 20),
            )
            if response.status_code == 403:
                logger.warning("[GitHub/%s] 触发频率限制，已跳过", topic)
                consecutive_failures += 1
                continue
            consecutive_failures = 0
            response.raise_for_status()
            for repo in response.json().get("items", []):
                repo_id = str(repo.get("id") or "")
                url = repo.get("html_url") or ""
                if not repo_id or not url or repo_id in seen:
                    continue
                seen.add(repo_id)
                published = parse_datetime(repo.get("pushed_at") or repo.get("created_at"))
                stars = int(repo.get("stargazers_count") or 0)
                import math

                items.append(
                    RawItem(
                        id=make_id("github", repo_id),
                        title_en=clean_text(repo.get("full_name") or repo.get("name")),
                        url=url,
                        source="GitHub",
                        channel="opensource",
                        tags=[str(t) for t in (repo.get("topics") or [])[:5]],
                        summary_en=clean_text(repo.get("description")),
                        published_at=iso_shanghai(published or now_shanghai()),
                        published_dt=published or now_shanghai(),
                        raw_score=math.log10(stars + 1),
                    )
                )
        except Exception as exc:  # noqa: BLE001 - 单 topic 失败不影响其他查询
            logger.warning("[GitHub/%s] 查询失败，已跳过：%s: %s", topic, type(exc).__name__, exc)
            consecutive_failures += 1
    return items


def collect_all(config: dict[str, Any], github_token: str | None = None) -> tuple[list[RawItem], dict[str, Any]]:
    """执行全部启用的信源，返回 (条目列表, 统计信息)。"""
    source_cfg = config.get("sources", {})
    max_fetch = int(config.get("limits", {}).get("max_fetch_per_source", 40))
    stats: dict[str, Any] = {"sources": {}}

    # trust_env=True 让本地 HTTP_PROXY/HTTPS_PROXY 环境变量生效（不写死任何代理地址）
    with httpx.Client(
        follow_redirects=True, timeout=30, headers=BROWSER_HEADERS, trust_env=True
    ) as client:
        jobs: list[tuple[str, Callable[[], list[RawItem]]]] = []

        if source_cfg.get("huggingface", {}).get("enabled", False):
            cfg = dict(source_cfg["huggingface"])
            cfg["_max_fetch"] = max_fetch
            jobs.append(("huggingface", lambda c=cfg: collect_huggingface(c, client)))

        if source_cfg.get("arxiv", {}).get("enabled", False):
            cfg = dict(source_cfg["arxiv"])
            cfg["_per_query_cap"] = max(5, max_fetch // max(1, len(cfg.get("queries", []))))
            jobs.append(("arxiv", lambda c=cfg: collect_arxiv(c, client)))

        if source_cfg.get("rss", {}).get("enabled", False):
            cfg = dict(source_cfg["rss"])
            enabled_feeds = [f for f in cfg.get("feeds", []) if f.get("enabled", True)]
            cfg["_max_fetch"] = max(5, max_fetch // max(1, len(enabled_feeds)))
            cfg["_exclude_keywords"] = config.get("exclude_keywords", [])
            cfg["_tech_keywords"] = config.get("general_feed_tech_keywords", [])
            jobs.append(("rss", lambda c=cfg: collect_rss(c, client)))

        if source_cfg.get("github", {}).get("enabled", False):
            cfg = dict(source_cfg["github"])
            cfg["max_results"] = min(int(cfg.get("max_results", 30)), max_fetch)
            jobs.append(("github", lambda c=cfg: collect_github(c, client, github_token)))

        all_items: list[RawItem] = []
        for name, func in jobs:
            items, status = _safe_collect(name, func)
            stats["sources"][name] = {"status": status, "count": len(items)}
            all_items.extend(items)

    stats["raw_count"] = len(all_items)
    return all_items, stats
