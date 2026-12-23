"""SSE event serialization and message content helpers for Genie."""

from typing import Any


def _extract_text(content: Any) -> str:
    """Normalize string or block-list message content to plain text."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and block.get("type") == "text":
                parts.append(str(block.get("text", "")))
        return "".join(parts)
    return ""


def _serialize_interrupts(raw_interrupts: Any) -> list[dict[str, Any]]:
    items = raw_interrupts if isinstance(raw_interrupts, (list, tuple)) else [raw_interrupts]
    serialized: list[dict[str, Any]] = []
    for item in items:
        value = getattr(item, "value", item)
        if isinstance(value, dict):
            serialized.append(value)
        else:
            serialized.append({"value": str(value)})
    return serialized


def _summarize_tool_detail(text: str, max_len: int = 240) -> str:
    compact = " ".join(text.split())
    if len(compact) <= max_len:
        return compact
    return f"{compact[: max_len - 1]}…"
