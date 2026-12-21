"""去重、垂直领域加权打分与两阶段漏斗候选池构建。"""

from __future__ import annotations

import re
from collections import Counter
from datetime import datetime
from difflib import SequenceMatcher
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from sources import RawItem, keyword_hit, now_shanghai

_TRACKING_PARAMS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "ref", "ref_src", "source", "spm", "fbclid", "gclid",
}


def normalize_url(url: str) -> str:
    """URL 归一化：去跟踪参数、去 fragment、统一 host 大小写、去 arXiv 版本号。"""
    parsed = urlparse(url.strip())
    query = [
        (key, value)
        for key, value in parse_qsl(parsed.query, keep_blank_values=False)
        if key.lower() not in _TRACKING_PARAMS
    ]
    path = re.sub(r"/v\d+$", "", parsed.path.rstrip("/"))
    host = parsed.netloc.lower()
    return urlunparse((parsed.scheme.lower(), host, path, "", urlencode(query), ""))


def normalize_title(title: str) -> str:
    text = title.lower()
    text = re.sub(r"[^0-9a-z\u4e00-\u9fff]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def title_similarity(left: str, right: str) -> float:
    """标题相似度：词集合 Jaccard 与字符序列比值的较大者。"""
    a, b = normalize_title(left), normalize_title(right)
    if not a or not b:
        return 0.0
    tokens_a, tokens_b = set(a.split()), set(b.split())
    jaccard = len(tokens_a & tokens_b) / max(1, len(tokens_a | tokens_b))
    sequence = SequenceMatcher(None, a, b).ratio()
    return max(jaccard, sequence)


def is_noise(item: RawItem, config: dict[str, Any]) -> bool:
    """主题相关性兜底：明显非目标域（天体物理/金融/选举/怀旧驱动等）直接过滤。"""
    haystack = f"{item.title_en} {item.summary_en} {' '.join(item.tags)}"
    if any(keyword_hit(haystack, word) for word in config.get("exclude_keywords", [])):
        return True
    return any(
        re.search(pattern, haystack, flags=re.IGNORECASE) is not None
        for pattern in config.get("off_topic_patterns", [])
    )


def dedupe(items: list[RawItem], threshold: float = 0.82) -> tuple[list[RawItem], int]:
    """先按归一化 URL 去重，再按标题相似度去重；保留信息更完整者。"""
    ordered = sorted(
        items,
        key=lambda item: (item.raw_score, len(item.summary_en), item.published_dt),
        reverse=True,
    )
    kept: list[RawItem] = []
    seen_urls: set[str] = set()
    removed = 0

    for item in ordered:
        url_key = normalize_url(item.url)
        if url_key in seen_urls:
            removed += 1
            continue
        if any(title_similarity(item.title_en, existing.title_en) >= threshold for existing in kept):
            removed += 1
            continue
        seen_urls.add(url_key)
        kept.append(item)
    return kept, removed


def rule_score(item: RawItem, config: dict[str, Any], now: datetime | None = None) -> float:
    """按频道基准 + 垂直关键词 + 时效 + 来源 + 原始热度计算规则分。"""
    weights = config.get("weights", {})
    base = float(weights.get("base", {}).get(item.channel, 1.0))
    haystack = f"{item.title_en} {item.summary_en} {' '.join(item.tags)}"

    bonus = 0.0
    for keyword, value in weights.get("keyword_bonus", {}).get(item.channel, {}).items():
        if keyword_hit(haystack, str(keyword)):
            bonus += float(value)

    reference = now or now_shanghai()
    age_days = max(0.0, (reference - item.published_dt).total_seconds() / 86400)
    recency = float(weights.get("recency_bonus_per_day", 0.05)) * max(0.0, 3.0 - age_days)
    source_key = item.source.split()[0].lower()
    if source_key == "hugging":
        source_key = "huggingface"
    source_bonus = float(weights.get("source_bonus", {}).get(source_key, 0.0))
    popularity = min(0.2, item.raw_score / 50.0) if item.raw_score else 0.0

    return base + bonus + recency + source_bonus + popularity


def to_score(raw: float) -> int:
    """固定标尺归一化到 0–100：规则分 2.0 对应满分。"""
    return int(max(0, min(100, round(raw / 2.0 * 100))))


def mix_scores(rule: int, llm: int | None, config: dict[str, Any]) -> int:
    """最终分 = (1 - llm_mix) * 规则分 + llm_mix * LLM 分。"""
    weight = float(config.get("weights", {}).get("llm_mix", 0.3))
    if llm is None:
        return rule
    return int(max(0, min(100, round((1 - weight) * rule + weight * llm))))


def build_candidate_pool(
    items: list[RawItem], config: dict[str, Any]
) -> tuple[list[RawItem], dict[str, Any]]:
    """规则初筛漏斗：主题过滤 → 去重 → 打分 → 分频道截断 → 取全局 Top N。"""
    clean_items = [item for item in items if not is_noise(item, config)]
    noise_removed = len(items) - len(clean_items)
    deduped, removed = dedupe(clean_items)
    now = now_shanghai()
    for item in deduped:
        item.extra["rule_raw"] = rule_score(item, config, now)
        item.extra["rule_score"] = to_score(item.extra["rule_raw"])

    ranked = sorted(deduped, key=lambda item: item.extra["rule_score"], reverse=True)

    per_channel_cap = int(config.get("limits", {}).get("per_channel_cap", 14))
    channel_counts: Counter[str] = Counter()
    capped: list[RawItem] = []
    for item in ranked:
        if channel_counts[item.channel] >= per_channel_cap:
            continue
        channel_counts[item.channel] += 1
        capped.append(item)

    pool_size = int(config.get("limits", {}).get("candidate_pool_size", 40))
    candidates = capped[:pool_size]

    stats = {
        "noise_removed": noise_removed,
        "after_dedupe": len(deduped),
        "dedupe_removed": removed,
        "candidate_count": len(candidates),
        "channel_distribution": dict(Counter(item.channel for item in candidates)),
        "score_min": min((item.extra["rule_score"] for item in candidates), default=0),
        "score_max": max((item.extra["rule_score"] for item in candidates), default=0),
    }
    return candidates, stats
