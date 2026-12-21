"""DeepSeek API 加工：中文摘要、亮点、标签规范化、频道归类、每日综述。

- 使用 openai 兼容客户端，base_url="https://api.deepseek.com"，model="deepseek-chat"。
- 强制 JSON 输出；单条失败最多重试 2 次（指数退避），失败走降级兜底。
- 英文原标题 title_en 原样保留，绝不翻译替换。
- 无 API Key 时全部走降级兜底，保证流水线不中断。
"""

from __future__ import annotations

import json
import logging
import re
import time
from collections import Counter
from dataclasses import dataclass, field
from typing import Any

from openai import OpenAI

from scoring import mix_scores
from sources import RawItem

logger = logging.getLogger("pipeline.summarize")

VALID_CHANNELS = {"ai", "embodied", "cv", "smart_agri", "agri_tech", "opensource"}

SYSTEM_PROMPT = """你是一名严谨的学术与科技资讯编辑。只输出一个合法 JSON 对象，不要 Markdown 代码块，不要额外解释。
要求：
1. summary_zh：2-3 句简体中文摘要，客观简洁，概括方法、结论与价值。
2. highlights_zh：1-3 条简体中文要点。
3. channel：从 ai / embodied / cv / smart_agri / agri_tech / opensource 中严格选一个。
4. tags：3-5 个简洁标签（英文或中文均可），不要重复。
5. score：0-100 整数，表示该条目对科研读者的相关性。
6. 中文摘要与亮点中禁止输出原始 LaTeX 命令（如 \\widehat、\\sqrt），请改用普通文字或 Unicode 符号表达。
绝对不要改写或翻译英文原标题。"""

ITEM_PROMPT = """请加工以下资讯：
- 英文原标题：{title}
- 原始英文摘要：{summary}
- 来源：{source}
- 预设频道：{channel}
- 候选标签：{tags}

输出 JSON 格式：
{{"summary_zh":"...","highlights_zh":["..."],"channel":"...","tags":["..."],"score":0}}"""

DIGEST_PROMPT = """以下是今日入选的高权重资讯标题与摘要。请写一段 3-5 句的简体中文“今日综述”，概括当日主线与重点方向，客观、有信息密度。只输出 JSON：
{{"digest_summary":"..."}}

条目：
{items}"""


@dataclass
class ProcessResult:
    items: list[dict[str, Any]] = field(default_factory=list)
    digest_summary: str = ""
    stats: dict[str, Any] = field(default_factory=dict)


def extract_json(text: str) -> dict[str, Any] | None:
    """从模型输出中解析 JSON，先整体解析，再用花括号正则兜底。"""
    if not text:
        return None
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", cleaned, flags=re.MULTILINE).strip()
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        pass
    match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
    if match:
        try:
            parsed = json.loads(match.group(0))
            return parsed if isinstance(parsed, dict) else None
        except json.JSONDecodeError:
            return None
    return None


def estimate_tokens(text: str) -> int:
    """粗估 token 数：中文按 1 字 1 token，英文按 4 字符 1 token。"""
    chinese = len(re.findall(r"[\u4e00-\u9fff]", text))
    other = len(text) - chinese
    return chinese + other // 4


class DeepSeekProcessor:
    def __init__(self, config: dict[str, Any], api_key: str | None):
        self.config = config
        self.api_key = api_key or ""
        self.cfg = config.get("deepseek", {})
        self.client = (
            OpenAI(
                api_key=self.api_key,
                base_url=self.cfg.get("base_url", "https://api.deepseek.com"),
                timeout=float(self.cfg.get("timeout", 180)),
            )
            if self.api_key
            else None
        )
        self.calls = 0
        self.estimated_tokens = 0
        self.failures = 0
        self.fallbacks = 0

    @property
    def available(self) -> bool:
        return self.client is not None

    def _chat(self, system: str, user: str) -> dict[str, Any] | None:
        """带重试与指数退避的 JSON 调用。"""
        if not self.client:
            return None
        max_retries = int(self.cfg.get("max_retries", 2))
        backoff = float(self.cfg.get("retry_backoff_seconds", 2))
        prompt_tokens = estimate_tokens(system + user)
        self.estimated_tokens += prompt_tokens

        for attempt in range(max_retries + 1):
            try:
                self.calls += 1
                response = self.client.chat.completions.create(
                    model=self.cfg.get("model", "deepseek-chat"),
                    messages=[
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                    temperature=float(self.cfg.get("temperature", 0.2)),
                    response_format={"type": "json_object"},
                )
                content = response.choices[0].message.content or ""
                self.estimated_tokens += estimate_tokens(content)
                parsed = extract_json(content)
                if parsed is not None:
                    return parsed
                logger.warning("第 %d 次尝试返回的 JSON 无法解析", attempt + 1)
            except Exception as exc:  # noqa: BLE001 - API 单条失败必须兜底
                logger.warning(
                    "DeepSeek 调用失败（第 %d/%d 次）：%s: %s",
                    attempt + 1,
                    max_retries + 1,
                    type(exc).__name__,
                    exc,
                )
            if attempt < max_retries:
                time.sleep(backoff * (2**attempt))
        self.failures += 1
        return None

    def _fallback_item(self, item: RawItem) -> dict[str, Any]:
        """降级兜底：保留原始英文摘要并明确标记。"""
        self.fallbacks += 1
        original = item.summary_en.strip()
        summary = f"[自动降级·保留原始英文摘要] {original[:400]}" if original else "[自动降级] 原始摘要缺失，未生成中文摘要。"
        return {
            "summary_zh": summary,
            "highlights_zh": ["DeepSeek API 不可用或调用失败，本条保留原始英文摘要（自动降级）。"],
            "channel": item.channel,
            "tags": (item.tags or ["未分类"])[:5],
            "llm_score": None,
        }

    def process_item(self, item: RawItem) -> dict[str, Any]:
        user_prompt = ITEM_PROMPT.format(
            title=item.title_en,
            summary=item.summary_en[:2000],
            source=item.source,
            channel=item.channel,
            tags=", ".join(item.tags) or "无",
        )
        parsed = self._chat(SYSTEM_PROMPT, user_prompt)
        if parsed is None:
            return self._fallback_item(item)

        summary_zh = str(parsed.get("summary_zh") or "").strip()
        if not summary_zh:
            return self._fallback_item(item)

        channel = str(parsed.get("channel") or item.channel).strip().lower()
        if channel not in VALID_CHANNELS:
            channel = item.channel

        highlights = [
            str(h).strip()
            for h in (parsed.get("highlights_zh") or [])
            if str(h).strip()
        ][:3]
        if not highlights:
            highlights = ["暂无亮点摘要。"]

        tags = [str(t).strip() for t in (parsed.get("tags") or []) if str(t).strip()][:5]
        for tag in item.tags:
            if len(tags) >= 3:
                break
            if tag and tag not in tags:
                tags.append(tag)
        if not tags:
            tags = ["未分类"]

        try:
            llm_score = int(parsed.get("score"))
            if not 0 <= llm_score <= 100:
                llm_score = None
        except (TypeError, ValueError):
            llm_score = None

        return {
            "summary_zh": summary_zh,
            "highlights_zh": highlights,
            "channel": channel,
            "tags": tags,
            "llm_score": llm_score,
        }

    def _fallback_digest(self, items: list[dict[str, Any]]) -> str:
        self.fallbacks += 1
        counts = Counter(item["channel"] for item in items)
        labels = {
            "ai": "人工智能", "embodied": "具身智能", "cv": "计算机视觉",
            "smart_agri": "智慧农业", "agri_tech": "农业科技", "opensource": "开源",
        }
        distribution = "、".join(f"{labels.get(key, key)} {value} 条" for key, value in counts.most_common())
        top_titles = "；".join(item["title_en"][:80] for item in items[:3])
        return (
            f"今日共收录 {len(items)} 条高权重资讯，覆盖 {distribution}。"
            f"其中值得关注的包括：{top_titles}。"
            "本综述由规则引擎生成（DeepSeek API 不可用，自动降级），建议配置 DEEPSEEK_API_KEY 后重新运行以获得更完整的中文解读。"
        )

    def generate_digest(self, items: list[dict[str, Any]]) -> str:
        if not items:
            return "今日暂无可用资讯。"
        if not self.client:
            return self._fallback_digest(items)

        digest_input = "\n".join(
            f"- {item['title_en']} || {item['summary_zh'][:180]}" for item in items[:20]
        )
        parsed = self._chat(SYSTEM_PROMPT, DIGEST_PROMPT.format(items=digest_input))
        if parsed:
            summary = str(parsed.get("digest_summary") or "").strip()
            if summary:
                return summary
        return self._fallback_digest(items)

    def process_all(self, candidates: list[RawItem]) -> ProcessResult:
        """加工候选池，返回符合 Task-01 契约的 items 与 digest_summary。"""
        processed: list[dict[str, Any]] = []
        for item in candidates:
            enriched = self.process_item(item)
            score = mix_scores(int(item.extra.get("rule_score", 0)), enriched["llm_score"], self.config)
            processed.append(
                {
                    "id": item.id,
                    "title_en": item.title_en,
                    "summary_zh": enriched["summary_zh"],
                    "highlights_zh": enriched["highlights_zh"],
                    "url": item.url,
                    "source": item.source,
                    "channel": enriched["channel"],
                    "tags": enriched["tags"],
                    "score": score,
                    "published_at": item.published_at,
                    "_llm_score": enriched["llm_score"],
                }
            )
            logger.info(
                "[加工] %s → %s（规则 %d / LLM %s / 最终 %d）",
                item.title_en[:60],
                enriched["channel"],
                item.extra.get("rule_score", 0),
                enriched["llm_score"],
                score,
            )

        digest_summary = self.generate_digest(processed)
        stats = {
            "api_calls": self.calls,
            "estimated_tokens": self.estimated_tokens,
            "api_failures": self.failures,
            "fallback_count": self.fallbacks,
            "llm_available": self.available,
        }
        return ProcessResult(items=processed, digest_summary=digest_summary, stats=stats)
