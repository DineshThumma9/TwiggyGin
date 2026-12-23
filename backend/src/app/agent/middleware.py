"""Agent middleware stack for Genie."""

import json
from collections.abc import Awaitable, Callable
from typing import Any

from langchain.agents.middleware import (
    AgentMiddleware,
    ContextEditingMiddleware,
    HumanInTheLoopMiddleware,
    ModelCallLimitMiddleware,
    ModelRequest,
    ModelResponse,
    SummarizationMiddleware,
    ToolCallLimitMiddleware,
)
from langchain_core.messages import BaseMessage, ToolMessage

from app.agent.events import _extract_text
from app.agent.models import _get_model
from app.agent.prompts import _summary_prompt
from app.config import settings


def _normalize_tool_messages(messages: list[BaseMessage]) -> list[BaseMessage]:
    """Ensure every ToolMessage has a string content payload accepted by Groq and others.

    `langchain.mcp` returns `content=[]` for empty successful tool results (for
    example `search_restaurants` returning `[]`), which Groq rejects with HTTP 400.
    """
    normalized: list[BaseMessage] = []
    for msg in messages:
        if not isinstance(msg, ToolMessage) or isinstance(msg.content, str):
            normalized.append(msg)
            continue
        text = _extract_text(msg.content)
        if not text:
            artifact = getattr(msg, "artifact", None)
            if isinstance(artifact, dict) and "structured_content" in artifact:
                text = json.dumps(
                    artifact["structured_content"],
                    ensure_ascii=False,
                    default=str,
                )
            else:
                text = "[]"
        normalized.append(msg.model_copy(update={"content": text}))
    return normalized


class NormalizeToolMessagesMiddleware(AgentMiddleware):
    def wrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], ModelResponse],
    ) -> ModelResponse:
        return handler(request.override(messages=_normalize_tool_messages(list(request.messages))))

    async def awrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], Awaitable[ModelResponse]],
    ) -> ModelResponse:
        return await handler(
            request.override(messages=_normalize_tool_messages(list(request.messages)))
        )


def _get_middleware() -> list[Any]:
    return [
        SummarizationMiddleware(
            trigger=("messages", 50),
            keep=("messages", 30),
            summary_prompt=_summary_prompt,
            model=_get_model(settings.summary_model),
        ),
        ModelCallLimitMiddleware(
            thread_limit=40,
            run_limit=10,
            exit_behavior="end",
        ),
        ToolCallLimitMiddleware(
            thread_limit=50,
            run_limit=12,
            exit_behavior="continue",
        ),
        HumanInTheLoopMiddleware(
            interrupt_on={
                "place_order": {"allowed_decisions": ["approve", "edit", "reject"]},
                "cancel_order": {"allowed_decisions": ["approve", "reject"]},
            }
        ),
        ContextEditingMiddleware(),
        # Keep last so empty ToolMessages from MCPAdapter or ContextEditing are normalized.
        NormalizeToolMessagesMiddleware(),
    ]
