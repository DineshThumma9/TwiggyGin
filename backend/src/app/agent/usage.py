"""Per-turn LLM usage and latency tracking segregated by role."""

from __future__ import annotations

import time
from types import SimpleNamespace
from typing import Any
from uuid import UUID

from langchain_core.callbacks import BaseCallbackHandler
from langchain_core.outputs import LLMResult

from app.config import settings

USAGE_FIELDS = ("input_tokens", "output_tokens", "total_tokens", "reasoning_tokens")
_COST_KEYS = ("cost_usd", "total_cost", "cost")


def _usage_sources(
    raw: dict[str, Any], response_metadata: dict[str, Any]
) -> list[dict[str, Any]]:
    sources = [raw, response_metadata]
    for container in (response_metadata, raw):
        if not isinstance(container, dict):
            continue
        for key in ("token_usage", "usage"):
            nested = container.get(key)
            if isinstance(nested, dict):
                sources.append(nested)
    return sources


def _extract_cost(raw: dict[str, Any], response_metadata: dict[str, Any]) -> float | None:
    cost: float | None = None
    sources = _usage_sources(raw, response_metadata)
    for source in sources:
        for key in _COST_KEYS:
            value = source.get(key)
            if isinstance(value, (int, float)) and not isinstance(value, bool) and value >= 0:
                cost = max(cost or 0.0, float(value))
        for detail_key in ("cost_details", "usage_cost_details"):
            details = source.get(detail_key)
            if not isinstance(details, dict):
                continue
            for key in ("total", "upstream_inference_cost", *_COST_KEYS):
                value = details.get(key)
                if isinstance(value, (int, float)) and not isinstance(value, bool) and value >= 0:
                    cost = max(cost or 0.0, float(value))
    return round(cost, 8) if cost is not None else None


def _extract_reasoning_tokens(raw: dict[str, Any], response_metadata: dict[str, Any]) -> int:
    reasoning = 0
    for source in _usage_sources(raw, response_metadata):
        for detail_key in (
            "output_token_details",
            "completion_tokens_details",
            "output_tokens_details",
        ):
            details = source.get(detail_key)
            if isinstance(details, dict):
                value = details.get("reasoning", details.get("reasoning_tokens"))
                if isinstance(value, (int, float)) and not isinstance(value, bool):
                    reasoning = max(reasoning, int(value))
        value = source.get("reasoning_tokens")
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            reasoning = max(reasoning, int(value))
    return reasoning


def extract_usage(msg: Any) -> dict[str, Any] | None:
    md = getattr(msg, "usage_metadata", None) or {}
    response_metadata = getattr(msg, "response_metadata", None) or {}
    if not isinstance(response_metadata, dict):
        response_metadata = {}
    raw: dict[str, Any] = dict(md) if isinstance(md, dict) else {}
    if not raw:
        candidate = response_metadata.get("token_usage") or response_metadata.get("usage")
        if isinstance(candidate, dict):
            raw = dict(candidate)
    if not raw:
        return None
    input_tokens = raw.get("input_tokens", raw.get("prompt_tokens"))
    output_tokens = raw.get("output_tokens", raw.get("completion_tokens"))
    total_tokens = raw.get("total_tokens")
    if input_tokens is None and output_tokens is None and total_tokens is None:
        return None
    input_tokens = int(input_tokens or 0)
    output_tokens = int(output_tokens or 0)
    total_tokens = int(total_tokens if total_tokens is not None else input_tokens + output_tokens)
    reasoning_tokens = _extract_reasoning_tokens(raw, response_metadata)
    usage: dict[str, Any] = {
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "total_tokens": total_tokens,
        "reasoning_tokens": reasoning_tokens,
    }
    cost_usd = _extract_cost(raw, response_metadata)
    if cost_usd is not None:
        usage["cost_usd"] = cost_usd
    return usage


def _record_cost(rec: dict[str, Any], *, role: str) -> float:
    if "cost_usd" in rec:
        return float(rec["cost_usd"])
    if role not in {"agent", "synthesis"}:
        return 0.0
    return (
        int(rec.get("input_tokens", 0)) / 1_000_000 * settings.llm_input_cost_per_million
        + int(rec.get("output_tokens", 0)) / 1_000_000 * settings.llm_output_cost_per_million
    )


def _merge_response_metadata(base: dict[str, Any], overlay: dict[str, Any]) -> dict[str, Any]:
    merged = {**base, **overlay}
    for key in ("token_usage", "usage"):
        base_nested = base.get(key)
        overlay_nested = overlay.get(key)
        if isinstance(base_nested, dict):
            merged[key] = (
                {**base_nested, **overlay_nested}
                if isinstance(overlay_nested, dict)
                else base_nested
            )
    return merged


class RoleUsageCallback(BaseCallbackHandler):
    """Captures token usage and wall-clock latency for middleware helper LLMs."""

    def __init__(self, role: str, records: list[dict[str, Any]]) -> None:
        super().__init__()
        self.role = role
        self._records = records
        self._starts: dict[UUID, float] = {}

    def _record(self, msg: Any, latency_ms: float) -> None:
        usage = extract_usage(msg) or {field: 0 for field in USAGE_FIELDS}
        self._records.append({**usage, "role": self.role, "latency_ms": round(latency_ms, 1)})

    def on_llm_start(self, serialized: dict[str, Any], prompts: list[str], **kwargs: Any) -> None:
        run_id = kwargs.get("run_id")
        if isinstance(run_id, UUID):
            self._starts[run_id] = time.perf_counter()

    def on_chat_model_start(
        self, serialized: dict[str, Any], messages: list[list[Any]], **kwargs: Any
    ) -> None:
        run_id = kwargs.get("run_id")
        if isinstance(run_id, UUID):
            self._starts[run_id] = time.perf_counter()

    def on_llm_end(self, response: LLMResult, **kwargs: Any) -> None:
        run_id = kwargs.get("run_id")
        started = self._starts.pop(run_id, None) if isinstance(run_id, UUID) else None
        latency_ms = (time.perf_counter() - started) * 1000 if started is not None else 0.0
        msg: Any = None
        if response.generations and response.generations[0]:
            gen = response.generations[0][0]
            msg = getattr(gen, "message", None)
        if isinstance(response.llm_output, dict):
            msg_rm = getattr(msg, "response_metadata", None)
            merged_rm = (
                _merge_response_metadata(response.llm_output, msg_rm)
                if isinstance(msg_rm, dict)
                else response.llm_output
            )
            msg = SimpleNamespace(
                usage_metadata=getattr(msg, "usage_metadata", None),
                response_metadata=merged_rm,
            )
        self._record(msg, latency_ms)

    def on_llm_error(self, error: BaseException, **kwargs: Any) -> None:
        run_id = kwargs.get("run_id")
        started = self._starts.pop(run_id, None) if isinstance(run_id, UUID) else None
        latency_ms = (time.perf_counter() - started) * 1000 if started is not None else 0.0
        self._record(None, latency_ms)


def _empty_role_bucket() -> dict[str, Any]:
    return {
        "calls": 0,
        "input_tokens": 0,
        "output_tokens": 0,
        "total_tokens": 0,
        "reasoning_tokens": 0,
        "cost_usd": 0.0,
    }


def merge_usage_breakdown(target: dict[str, dict[str, Any]], source: dict[str, Any]) -> None:
    for role, bucket in (source or {}).items():
        if not isinstance(bucket, dict):
            continue
        dst = target.setdefault(role, _empty_role_bucket())
        for key in ("calls", "input_tokens", "output_tokens", "total_tokens", "reasoning_tokens"):
            dst[key] += int(bucket.get(key) or 0)
        dst["cost_usd"] = round(dst["cost_usd"] + float(bucket.get("cost_usd") or 0.0), 8)
        if bucket.get("latency_ms") is not None:
            dst["latency_ms"] = round(
                float(dst.get("latency_ms", 0.0)) + float(bucket["latency_ms"]),
                1,
            )


def summarize_usage(
    agent_records: dict[str, dict[str, Any]],
    aux_records: list[dict[str, Any]],
) -> dict[str, Any]:
    breakdown: dict[str, dict[str, Any]] = {}

    def _add(role: str, rec: dict[str, Any], latency_ms: float | None = None) -> None:
        entry: dict[str, Any] = {
            "calls": 1,
            "input_tokens": int(rec.get("input_tokens", 0)),
            "output_tokens": int(rec.get("output_tokens", 0)),
            "total_tokens": int(rec.get("total_tokens", 0)),
            "reasoning_tokens": int(rec.get("reasoning_tokens", 0)),
            "cost_usd": _record_cost(rec, role=role),
        }
        if latency_ms is not None:
            entry["latency_ms"] = latency_ms
        merge_usage_breakdown(breakdown, {role: entry})

    for key, rec in agent_records.items():
        role = "synthesis" if key == "synthesis" else "agent"
        raw_latency = rec.get("latency_ms")
        _add(role, rec, float(raw_latency) if raw_latency is not None else None)

    for rec in aux_records:
        raw_latency = rec.get("latency_ms")
        _add(str(rec.get("role", "aux")), rec, float(raw_latency) if raw_latency is not None else None)

    input_tokens = sum(b["input_tokens"] for b in breakdown.values())
    output_tokens = sum(b["output_tokens"] for b in breakdown.values())
    total_tokens = sum(b["total_tokens"] for b in breakdown.values())
    reasoning_tokens = sum(b["reasoning_tokens"] for b in breakdown.values())
    cost_usd = sum(b["cost_usd"] for b in breakdown.values())

    return {
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "total_tokens": total_tokens,
        "reasoning_tokens": reasoning_tokens,
        "cost_usd": round(cost_usd, 8),
        "breakdown": breakdown,
    }
