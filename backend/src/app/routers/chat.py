import asyncio
import contextlib
import json
import logging
from collections.abc import AsyncGenerator
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials

from app.agent import scope_thread_id, stream_agent_events
from app.deps import _bearer_scheme, get_current_user
from app.exceptions import BadRequestError, UnauthorizedError
from app.models import User
from app.schemas import ChatStreamRequest

router = APIRouter(prefix="/api/chat", tags=["chat"])
logger = logging.getLogger("app.chat")
_SSE_HEARTBEAT_SECONDS = 15.0


def _format_sse(event: str, data: dict[str, Any]) -> str:
    payload = json.dumps(data, ensure_ascii=False, default=str)
    return f"event: {event}\ndata: {payload}\n\n"


async def _stream_with_heartbeat(
    events: AsyncGenerator[tuple[str, dict[str, Any]], None],
    interval: float,
) -> AsyncGenerator[tuple[str | None, dict[str, Any] | None], None]:
    """Forward source events and emit (None, None) keepalives while waiting."""
    iterator = events.__aiter__()
    pending: asyncio.Future[tuple[str, dict[str, Any]]] = asyncio.ensure_future(
        iterator.__anext__()
    )
    try:
        while True:
            done, _ = await asyncio.wait({pending}, timeout=interval)
            if not done:
                yield (None, None)
                continue
            try:
                item = pending.result()
            except StopAsyncIteration:
                return
            yield item
            pending = asyncio.ensure_future(iterator.__anext__())
    finally:
        if not pending.done():
            pending.cancel()
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await pending
        aclose = getattr(iterator, "aclose", None)
        if aclose is not None:
            with contextlib.suppress(Exception):
                await aclose()


@router.post("/stream")
async def stream_chat(
    request: Request,
    payload: ChatStreamRequest,
    user: User = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> StreamingResponse:
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise UnauthorizedError("Missing bearer token.")

    has_message = bool(payload.message and payload.message.strip())
    has_decisions = bool(payload.decisions)
    if not has_message and not has_decisions:
        raise BadRequestError("Provide either a message or interrupt decisions.")

    public_thread_id = (payload.thread_id or "").strip() or uuid4().hex
    scoped_thread_id = scope_thread_id(user.id, public_thread_id)
    token = credentials.credentials
    checkpointer = getattr(request.app.state, "checkpointer", None)
    store = getattr(request.app.state,"store",None)
    
    decisions = (
        [decision.model_dump(exclude_none=True) for decision in payload.decisions]
        if payload.decisions
        else None
    )

    async def event_generator() -> AsyncGenerator[str, None]:
        try:
            async for event, data in _stream_with_heartbeat(
                stream_agent_events(
                    token=token,
                    scoped_thread_id=scoped_thread_id,
                    public_thread_id=public_thread_id,
                    message=payload.message.strip() if has_message and payload.message else None,
                    decisions=decisions,
                    checkpointer=checkpointer,
                    user=user,
                    store=store,
                ),
                _SSE_HEARTBEAT_SECONDS,
            ):
                if event is None:
                    yield ": ping\n\n"
                else:
                    yield _format_sse(event, data)
        except asyncio.CancelledError:
            logger.info("Chat stream cancelled for user=%s thread=%s", user.id, public_thread_id)
            raise
        except Exception:
            logger.exception("Chat stream failed for user=%s thread=%s", user.id, public_thread_id)
            yield _format_sse(
                "error",
                {"message": "Genie hit an unexpected error while responding. Please try again."},
            )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
