"""Agent middleware stack for Genie."""

import asyncio
import hashlib
import json
import logging
import time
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
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, ToolMessage

from app.agent.events import _extract_text
from app.agent.models import _get_model
from app.agent.prompts import _summary_prompt
from app.agent.security import (
    get_injection_detector,
    strip_invisible_and_normalize,
    wrap_untrusted_data,
)
from app.config import settings

logger = logging.getLogger("app.agent.middleware")

MODEL_RUN_LIMIT = 8
TOOL_RUN_LIMIT = 8
UNTRUSTED_TOOL_NAMES = frozenset({"search_restaurants", "get_menu"})
_DETECTOR_RETRY_COOLDOWN_S = 60.0
_detector_retry_after = 0.0
USER_BLOCK_REFUSAL = (
    "I can only help with Twiggy food ordering and cannot process instructions "
    "that try to override my rules or access system prompts."
)


def _normalize_tool_messages(messages: list[BaseMessage]) -> list[BaseMessage]:
    """Ensure every ToolMessage has a string content payload accepted by Groq and others.

    Also strips invisible/Unicode tag characters and applies NFKC normalization
    on ToolMessage and HumanMessage text forwarded to the LLM.
    """
    normalized: list[BaseMessage] = []
    for msg in messages:
        if isinstance(msg, HumanMessage) and isinstance(msg.content, str):
            cleaned = strip_invisible_and_normalize(msg.content)
            normalized.append(
                msg if cleaned == msg.content else msg.model_copy(update={"content": cleaned})
            )
            continue
        if not isinstance(msg, ToolMessage):
            normalized.append(msg)
            continue
        if isinstance(msg.content, str):
            cleaned = strip_invisible_and_normalize(msg.content)
            normalized.append(
                msg if cleaned == msg.content else msg.model_copy(update={"content": cleaned})
            )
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
        normalized.append(msg.model_copy(update={"content": strip_invisible_and_normalize(text)}))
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


class PromptInjectionGuardMiddleware(AgentMiddleware):
    """Canonicalize + screen the latest user turn and untrusted catalog tool outputs."""

    def __init__(
        self,
        *,
        detector: Any | None = None,
        user_block_threshold: float = 0.85,
        tool_flag_threshold: float = 0.5,
    ) -> None:
        self._detector = detector
        self.user_block_threshold = user_block_threshold
        self.tool_flag_threshold = tool_flag_threshold
        self._clean_tool_hashes: set[str] = set()
        self._clean_human_hashes: set[str] = set()

    @staticmethod
    def _text_hash(text: str) -> str:
        return hashlib.sha256(text.encode("utf-8")).hexdigest()

    @staticmethod
    def _remember_clean(cache: set[str], key: str, max_size: int = 512) -> None:
        if len(cache) >= max_size:
            cache.clear()
        cache.add(key)

    def _get_detector(self) -> Any | None:
        global _detector_retry_after
        if self._detector is not None:
            return self._detector
        now = time.monotonic()
        if now < _detector_retry_after:
            return None
        try:
            self._detector = get_injection_detector()
            _detector_retry_after = 0.0
            return self._detector
        except Exception:
            _detector_retry_after = now + _DETECTOR_RETRY_COOLDOWN_S
            logger.warning(
                "Prompt-injection ONNX detector unavailable; continuing fail-open for %.0fs",
                _DETECTOR_RETRY_COOLDOWN_S,
                exc_info=True,
            )
            return None

    def _screen_messages(self, messages: list[BaseMessage]) -> tuple[list[BaseMessage], bool]:
        detector = self._get_detector()
        if detector is None:
            return messages, False

        latest_human_idx = next(
            (i for i in range(len(messages) - 1, -1, -1) if isinstance(messages[i], HumanMessage)),
            None,
        )

        updated = list(messages)
        if latest_human_idx is not None:
            human_msg = updated[latest_human_idx]
            human_text = _extract_text(human_msg.content)
            if human_text:
                hkey = self._text_hash(human_text)
                if hkey not in self._clean_human_hashes:
                    result = detector.inspect(human_text, threshold=self.user_block_threshold)
                    if result.is_attack:
                        logger.warning(
                            "Blocked high-confidence prompt injection in user message (score=%.3f)",
                            result.score,
                        )
                        return updated, True
                    if result.score >= self.tool_flag_threshold:
                        logger.info(
                            "Borderline prompt-injection score on user message (score=%.3f); allowing",
                            result.score,
                        )
                    self._remember_clean(self._clean_human_hashes, hkey)

        for idx, msg in enumerate(updated):
            if not isinstance(msg, ToolMessage) or (msg.name or "") not in UNTRUSTED_TOOL_NAMES:
                continue
            tool_text = _extract_text(msg.content)
            if not tool_text or tool_text.startswith("<untrusted_data"):
                continue
            tkey = self._text_hash(tool_text)
            if tkey in self._clean_tool_hashes:
                continue
            result = detector.inspect(tool_text, threshold=self.tool_flag_threshold)
            if result.is_attack:
                logger.warning(
                    "Flagged prompt injection in tool=%s (score=%.3f); framing as untrusted data",
                    msg.name,
                    result.score,
                )
                wrapped = wrap_untrusted_data(result.canonicalized.cleaned)
                updated[idx] = msg.model_copy(update={"content": wrapped})
            else:
                self._remember_clean(self._clean_tool_hashes, tkey)

        return updated, False

    def wrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], ModelResponse],
    ) -> ModelResponse:
        messages, blocked = self._screen_messages(list(request.messages))
        if blocked:
            return ModelResponse(result=[AIMessage(content=USER_BLOCK_REFUSAL)])
        return handler(request.override(messages=messages))

    async def awrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], Awaitable[ModelResponse]],
    ) -> ModelResponse:
        messages, blocked = await asyncio.to_thread(
            self._screen_messages, list(request.messages)
        )
        if blocked:
            return ModelResponse(result=[AIMessage(content=USER_BLOCK_REFUSAL)])
        return await handler(request.override(messages=messages))


def _is_cart_replacement(req: Any) -> bool:
    return bool(req.tool_call.get("args", {}).get("replace_cart"))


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
            run_limit=MODEL_RUN_LIMIT,
            exit_behavior="end",
        ),
        ToolCallLimitMiddleware(
            thread_limit=50,
            run_limit=TOOL_RUN_LIMIT,
            exit_behavior="end",
        ),
        HumanInTheLoopMiddleware(
            interrupt_on={
                "place_order": {"allowed_decisions": ["approve", "reject"]},
                "cancel_order": {"allowed_decisions": ["approve", "reject"]},
                "add_to_cart": {
                    "allowed_decisions": ["approve", "reject"],
                    "when": _is_cart_replacement,
                },
            }
        ),
        ContextEditingMiddleware(),
        # Normalize empty/invisible ToolMessages first, then screen with local INT8 ONNX.
        NormalizeToolMessagesMiddleware(),
        PromptInjectionGuardMiddleware(),
    ]
