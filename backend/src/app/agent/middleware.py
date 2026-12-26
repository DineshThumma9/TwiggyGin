"""Agent middleware stack for Genie."""

import asyncio
import hashlib
import json
import logging
import threading
import time
from collections.abc import Awaitable, Callable
from typing import Any

from langchain.agents.middleware import (
    AgentMiddleware,
    HumanInTheLoopMiddleware,
    ModelCallLimitMiddleware,
    ModelRequest,
    ModelResponse,
    ModelRetryMiddleware,
    SummarizationMiddleware,
    ToolCallLimitMiddleware,
    ToolRetryMiddleware,
)
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, ToolMessage

from app.agent.checkout import CheckoutMiddleware
from app.agent.events import _extract_text
from app.agent.models import _get_model
from app.agent.prompts import _summary_prompt
from app.agent.security import (
    get_injection_detector,
    strip_invisible_and_normalize,
    wrap_untrusted_data,
)
from app.agent.usage import RoleUsageCallback
from app.config import settings
from app.models import User

logger = logging.getLogger("app.agent.middleware")

MODEL_RUN_LIMIT = 8
TOOL_RUN_LIMIT = 30
UNTRUSTED_TOOL_NAMES = frozenset({"search_restaurants", "get_menu"})
# Only idempotent/read-only tools are auto-retried on transport failures.
# Mutating tools (add_to_cart, place_order, cancel_order) are not retried because
# a dropped response may arrive after the server already applied the write.
RETRYABLE_TOOL_NAMES = (
    "search_restaurants",
    "get_menu",
    "view_cart",
    "preview_order",
    "track_order",
    "remember_preference",
    "forget_preference",
)
# Read-only tools that are safe to run concurrently when the model asks for them
# in one response. Everything else (cart/order mutations, preview, memory writes)
# runs as a single call so checkout state cannot race.
SAFE_PARALLEL_TOOL_NAMES = frozenset(
    {"search_restaurants", "get_menu", "view_cart", "track_order"}
)
CART_MUTATION_TOOL_NAMES = frozenset({"add_to_cart", "place_order", "cancel_order"})
# Keep confirmed-prompt-injection blocking conservative; normal ordering follow-ups
# were false-positive blocked at 0.85.
DEFAULT_USER_BLOCK_THRESHOLD = 0.99
_RETRYABLE_MCP_ERROR_HINTS = (
    "timed out. It may still be running on the server",
    "The server may be unavailable; retry or continue without it",
)
_DETECTOR_RETRY_COOLDOWN_S = 60.0
_detector_retry_after = 0.0
USER_BLOCK_REFUSAL = (
    "I can only help with Twiggy food ordering and cannot process instructions "
    "that try to override my rules or access system prompts."
)


def _extract_tool_text(msg: ToolMessage) -> str:
    """Extract raw text from a ToolMessage without stripping invisible characters."""
    if isinstance(msg.content, str):
        return msg.content
    text = _extract_text(msg.content)
    if text:
        return text
    artifact = getattr(msg, "artifact", None)
    if isinstance(artifact, dict) and "structured_content" in artifact:
        return json.dumps(
            artifact["structured_content"],
            ensure_ascii=False,
            default=str,
        )
    return "[]"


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
        text = _extract_tool_text(msg)
        cleaned = strip_invisible_and_normalize(text)
        normalized.append(
            msg if cleaned == msg.content else msg.model_copy(update={"content": cleaned})
        )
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
        user_block_threshold: float = DEFAULT_USER_BLOCK_THRESHOLD,
        tool_flag_threshold: float = 0.5,
    ) -> None:
        self._detector = detector
        self.user_block_threshold = user_block_threshold
        self.tool_flag_threshold = tool_flag_threshold
        self._clean_tool_hashes: set[str] = set()
        self._clean_human_hashes: set[str] = set()
        self._cache_lock = threading.Lock()

    @staticmethod
    def _text_hash(text: str) -> str:
        return hashlib.sha256(text.encode("utf-8")).hexdigest()

    def _is_cached_clean(self, cache: set[str], key: str) -> bool:
        with self._cache_lock:
            return key in cache

    def _remember_clean(self, cache: set[str], key: str, max_size: int = 512) -> None:
        with self._cache_lock:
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
                if not self._is_cached_clean(self._clean_human_hashes, hkey):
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
            tool_text = _extract_tool_text(msg)
            if not tool_text or tool_text.startswith("<untrusted_data"):
                continue
            tkey = self._text_hash(tool_text)
            if self._is_cached_clean(self._clean_tool_hashes, tkey):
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


def _is_plain_add_batch(calls: list[dict[str, Any]]) -> bool:
    """True when every call is a plain add_to_cart (no replace_cart or dish swap/edit)."""
    return all(
        call.get("name") == "add_to_cart"
        and not (call.get("args") or {}).get("replace_cart")
        and (call.get("args") or {}).get("replace_dish_id") is None
        for call in calls
    )


def _limit_tool_batch(messages: list[BaseMessage]) -> list[BaseMessage]:
    """Allow parallel execution only for safe read-only batches or plain add_to_cart batches.

    Plain add_to_cart batches are serialized per turn by CheckoutMiddleware's lock so
    multi-dish orders finish in a single LLM round-trip without dropping items or racing.
    Mixed/destructive batches keep one call only.
    """
    updated = list(messages)
    for idx, msg in enumerate(updated):
        if not isinstance(msg, AIMessage) or len(msg.tool_calls) <= 1:
            continue
        calls = list(msg.tool_calls)
        names = [str(call.get("name", "")) for call in calls]
        if all(name in SAFE_PARALLEL_TOOL_NAMES for name in names) or _is_plain_add_batch(calls):
            continue
        mutation = next(
            (call for call in calls if call.get("name") in CART_MUTATION_TOOL_NAMES),
            None,
        )
        chosen = [mutation] if mutation is not None else [calls[0]]
        logger.info(
            "Limiting mixed tool batch %s -> %s",
            names,
            [call.get("name") for call in chosen],
        )
        updated[idx] = msg.model_copy(update={"tool_calls": chosen})
    return updated


class SafeToolBatchMiddleware(AgentMiddleware):
    """Serialize conflicting agent tools while keeping safe read-only calls parallel."""

    def wrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], ModelResponse],
    ) -> ModelResponse:
        response = handler(request)
        return ModelResponse(
            result=_limit_tool_batch(response.result),
            structured_response=response.structured_response,
        )

    async def awrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], Awaitable[ModelResponse]],
    ) -> ModelResponse:
        response = await handler(request)
        return ModelResponse(
            result=_limit_tool_batch(response.result),
            structured_response=response.structured_response,
        )


def _is_cart_replacement(req: Any) -> bool:
    return bool(req.tool_call.get("args", {}).get("replace_cart"))


class MCPTransportError(RuntimeError):
    """Retryable MCP transport/timeout failure surfaced to ToolRetryMiddleware."""


def _is_retryable_mcp_failure(error: Exception) -> bool:
    if error.__cause__ is None:
        return False
    message = str(error)
    if "Retrying will not help." in message:
        return False
    return any(hint in message for hint in _RETRYABLE_MCP_ERROR_HINTS)


def make_mcp_tool_retryable(tool: Any) -> Any:
    """Let ToolRetryMiddleware see MCP transport failures.

    `as_langchain_tool` converts every MCP failure into a handled ToolException
    (an error ToolMessage) before the agent middleware chain runs. Keep business
    errors as ToolMessages so the model can correct itself, but re-raise
    transport/timeout failures as MCPTransportError for retry middleware.
    """
    original = getattr(tool, "handle_tool_error", None)
    if original is None:
        return tool

    def handle_tool_error(error: Exception) -> Any:
        if _is_retryable_mcp_failure(error):
            raise MCPTransportError(str(error)) from error
        if callable(original):
            return original(error)
        if isinstance(original, str):
            return original
        return str(error)

    tool.handle_tool_error = handle_tool_error
    return tool


_shared_prompt_injection_guard = PromptInjectionGuardMiddleware()


class _CheckoutModelCallLimitMiddleware(ModelCallLimitMiddleware):
    """Allow CheckoutMiddleware's zero-LLM cart preview/checkout transitions past the cap."""

    def before_model(self, state: Any, runtime: Any) -> dict[str, Any] | None:
        messages = state.get("messages", [])
        if messages and isinstance(messages[-1], ToolMessage):
            latest = messages[-1]
            if latest.name in {"preview_order", "place_order"} or latest.name == "add_to_cart":
                return None
        if (
            len(messages) >= 2
            and isinstance(messages[-1], HumanMessage)
            and isinstance(messages[-2], AIMessage)
            and messages[-2].response_metadata.get("checkout")
        ):
            return None
        return super().before_model(state, runtime)


class _CheckoutToolCallLimitMiddleware(ToolCallLimitMiddleware):
    """Keep preview_order and place_order outside the call cap so checkout can always finish."""

    def _matches_tool_filter(self, tool_call: Any) -> bool:
        if tool_call.get("name") in {"preview_order", "place_order"}:
            return False
        return super()._matches_tool_filter(tool_call)


_DEFAULT_SUMMARY_MODELS: dict[str, str] = {
    "groq": "llama-3.1-8b-instant",
    "gemini": "gemini-2.0-flash-lite",
    "openrouter": "openai/gpt-4o-mini",
    "nvidia": "meta/llama-3.1-8b-instruct",
    "mistral": "mistral-small-latest",
    "cerebras": "llama3.1-8b",
}
_SUMMARY_EXTRA_BODY: dict[str, dict[str, Any]] = {
    "nvidia": {"chat_template_kwargs": {"enable_thinking": False}},
}


def _build_aux_model(
    provider_override: str | None,
    model_override: str | None,
    *,
    role: str | None = None,
    aux_records: list[dict[str, Any]] | None = None,
    timeout: float = 20.0,
    max_retries: int = 1,
) -> Any:
    """Build a non-streaming helper LLM; defaults to the main llm_provider when unset."""
    provider = (provider_override or settings.llm_provider).lower()
    model_name = model_override or _DEFAULT_SUMMARY_MODELS.get(provider)
    model = _get_model(model_name, provider)
    # Apply bounds for summaries and the 1-word classifier on any provider.
    if hasattr(model, "model_copy"):
        overrides = {
            k: v
            for k, v in (
                ("request_timeout", timeout),
                ("timeout", timeout),
                ("max_retries", max_retries),
                ("streaming", False),
                ("disable_streaming", True),
            )
            if hasattr(model, k)
        }
        if overrides:
            model = model.model_copy(update=overrides)
    if hasattr(model, "bind"):
        bind_kwargs: dict[str, Any] = {}
        if extra_body := _SUMMARY_EXTRA_BODY.get(provider):
            bind_kwargs["extra_body"] = extra_body
        if provider in {"nvidia", "openrouter"}:
            # Pass timeout per-call because model_copy does not rebuild existing OpenAI clients.
            bind_kwargs["timeout"] = timeout
        if bind_kwargs:
            model = model.bind(**bind_kwargs)
    if role is not None and aux_records is not None and hasattr(model, "with_config"):
        model = model.with_config(callbacks=[RoleUsageCallback(role, aux_records)])
    return model


def _get_middleware(
    user: User | None = None,
    aux_records: list[dict[str, Any]] | None = None,
) -> list[Any]:
    summary_llm = _build_aux_model(
        settings.summary_provider,
        settings.summary_model,
        role="summary",
        aux_records=aux_records,
        timeout=20.0,
        max_retries=1,
    )
    classifier_llm = _build_aux_model(
        settings.classifier_provider,
        settings.classifier_model,
        role="classifier",
        aux_records=aux_records,
        timeout=6.0,
        max_retries=0,
    )
    return [
        SummarizationMiddleware(
            trigger=("messages", 50),
            keep=("messages", 30),
            summary_prompt=_summary_prompt,
            model=summary_llm,
        ),
        _CheckoutModelCallLimitMiddleware(
            thread_limit=100,
            run_limit=MODEL_RUN_LIMIT,
            exit_behavior="end",
        ),
        _CheckoutToolCallLimitMiddleware(
            thread_limit=100,
            run_limit=TOOL_RUN_LIMIT,
            exit_behavior="end",
        ),
        CheckoutMiddleware(user, classifier_model=classifier_llm),
        SafeToolBatchMiddleware(),
        HumanInTheLoopMiddleware(
            interrupt_on={
                "cancel_order": {"allowed_decisions": ["approve", "reject"]},
                "add_to_cart": {
                    "allowed_decisions": ["approve", "reject"],
                    "when": _is_cart_replacement,
                },
            }
        ),
        ModelRetryMiddleware(
            max_retries=settings.model_max_retries,
            on_failure="error",
            backoff_factor=2.0,
            initial_delay=1.0,
            max_delay=10.0,
            jitter=True,
        ),
        ToolRetryMiddleware(
            max_retries=settings.tool_max_retries,
            tools=list(RETRYABLE_TOOL_NAMES),
            retry_on=(MCPTransportError, ConnectionError, TimeoutError),
            on_failure="continue",
            backoff_factor=2.0,
            initial_delay=1.0,
            max_delay=10.0,
            jitter=True,
        ),
        # Screen raw messages first so invisible-tag smuggling is detected, then normalize for the LLM.
        _shared_prompt_injection_guard,
        NormalizeToolMessagesMiddleware(),
    ]
