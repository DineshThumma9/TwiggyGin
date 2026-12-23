"""Genie agent lifecycle, compilation, and SSE event streaming."""

import logging
import time
from collections.abc import AsyncGenerator
from contextlib import AsyncExitStack, asynccontextmanager
from typing import Any

from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport
from langchain.agents import create_agent
from langchain.mcp import MCPAdapter
from langchain_core.messages import AIMessage, AIMessageChunk, ToolMessage
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from langgraph.types import Command

from app.agent.events import _extract_text, _serialize_interrupts, _summarize_tool_detail
from app.agent.middleware import _get_middleware
from app.agent.models import _get_model
from app.agent.prompts import _get_prompt
from app.config import settings
from app.db import async_session_factory
from app.models import User
from app.security import decode_access_token
from app.services.auth import get_user_by_id


from dataclasses import dataclass
from langchain.tools import ToolRuntime, tool
from langgraph.store.postgres.aio import AsyncPostgresStore


@dataclass
class AgentContext:
    user_id: str


def _memory_namespaces(user_id: str) -> tuple[str, str, str]:
    return ("users", user_id, "preferences")


@tool
async def remember_preference(
    key: str,
    value: str,
    runtime: ToolRuntime[AgentContext],
) -> str:
    """Save a soft user preference for future chats (e.g. spice_level, usual_order, dislike)."""
    if runtime.store is None:
        return "Memory store is not available."

    ns = _memory_namespaces(runtime.context.user_id)
    await runtime.store.aput(ns, key.strip().lower(), {"value": value.strip()})
    return f"Saved preference '{key}': '{value}'"


@tool
async def forget_preference(
    key: str,
    runtime: ToolRuntime[AgentContext],
) -> str:
    """Remove a previously saved user preference."""
    if runtime.store is None:
        return "Memory store is not available."

    ns = _memory_namespaces(runtime.context.user_id)
    await runtime.store.adelete(ns, key.strip().lower())
    return f"Forgot preference '{key}'."
    


logger = logging.getLogger("app.agent")


def _postgres_conn_string() -> str:
    return settings.database_url.replace("postgresql+asyncpg://", "postgresql://", 1)


@asynccontextmanager
async def agent_lifespan() -> AsyncGenerator[tuple[AsyncPostgresSaver, AsyncPostgresStore], None]:
    """Own the shared Postgres checkpointer and store for the FastAPI application's lifetime."""
    logger.info("Initializing Genie Postgres checkpointer + store")
    conn = _postgres_conn_string()
    async with (
        AsyncPostgresSaver.from_conn_string(conn) as checkpointer,
        AsyncPostgresStore.from_conn_string(conn) as store,
    ):
        await checkpointer.setup()
        await store.setup()
        logger.info("Genie Postgres checkpointer + store ready")
        try:
            yield checkpointer, store
        finally:
            logger.info("Closing Genie Postgres checkpointer + store")


@asynccontextmanager
async def compiled_agent(
    token: str,
    checkpointer: AsyncPostgresSaver | None = None,
    store: AsyncPostgresStore | None = None,
    user: User | None = None,
) -> AsyncGenerator[Any, None]:
    """Compile a per-user Genie agent backed by /mcp/, shared checkpointer, and store."""
    transport = StreamableHttpTransport(
        url=settings.mcp_url,
        headers={"Authorization": f"Bearer {token}"},
    )

    active_user = user
    if active_user is None:
        user_id = decode_access_token(token)
        async with async_session_factory() as session:
            active_user = await get_user_by_id(session, user_id)

    async with AsyncExitStack() as stack:
        adapter = await stack.enter_async_context(MCPAdapter(Client(transport)))
        tools = await adapter.list_tools()

        active_checkpointer = checkpointer
        if active_checkpointer is None:
            active_checkpointer = await stack.enter_async_context(
                AsyncPostgresSaver.from_conn_string(_postgres_conn_string())
            )
            await active_checkpointer.setup()

        active_store = store
        if active_store is None:
            active_store = await stack.enter_async_context(
                AsyncPostgresStore.from_conn_string(_postgres_conn_string())
            )
            await active_store.setup()

        items = await active_store.asearch(_memory_namespaces(str(active_user.id)), limit=20)
        memories = [f"{item.key}: {item.value.get('value', item.value)}" for item in items]

        agent = create_agent(
            model=_get_model(),
            tools=[*tools, remember_preference, forget_preference],
            middleware=_get_middleware(),
            system_prompt=_get_prompt(active_user, memories),
            checkpointer=active_checkpointer,
            store=active_store,
            context_schema=AgentContext,
        )
        yield agent


async def stream_agent_events(
    *,
    token: str,
    scoped_thread_id: str,
    public_thread_id: str,
    message: str | None = None,
    decisions: list[dict[str, Any]] | None = None,
    checkpointer: AsyncPostgresSaver | None = None,
    user: User | None = None,
    store:AsyncPostgresStore | None = None
) -> AsyncGenerator[tuple[str, dict[str, Any]], None]:
    """Stream structured SSE-ready (event, payload) tuples from the compiled agent."""
    started_at = time.perf_counter()
    config = {"configurable": {"thread_id": scoped_thread_id}}
    agent_input: Any = (
        Command(resume={"decisions": decisions})
        if decisions
        else {"messages": [{"role": "user", "content": message or ""}]}
    )
    tool_starts: dict[str, float] = {}
    tool_names: dict[str, str] = {}

    logger.info(
        "Starting Genie stream thread=%s resume=%s",
        public_thread_id,
        bool(decisions),
    )
    yield ("meta", {"thread_id": public_thread_id})
    active_user_id = str(user.id) if user is not None else str(decode_access_token(token))

    async with compiled_agent(
        token, checkpointer=checkpointer, store=store, user=user
    ) as agent:
        async for mode, data in agent.astream(
            agent_input,
            config=config,
            stream_mode=["messages", "updates"],
            context=AgentContext(user_id=active_user_id),
        ):
            if mode == "messages":
                if not isinstance(data, tuple) or len(data) != 2:
                    continue
                chunk, _metadata = data
                if not isinstance(chunk, AIMessageChunk):
                    continue
                text = _extract_text(chunk.content)
                if text:
                    yield ("token", {"text": text})
                continue

            if mode == "updates" and isinstance(data, dict):
                if "__interrupt__" in data:
                    interrupts = _serialize_interrupts(data["__interrupt__"])
                    logger.info(
                        "Genie interrupt thread=%s count=%d",
                        public_thread_id,
                        len(interrupts),
                    )
                    yield ("interrupt", {"interrupts": interrupts})

                for node_name, update in data.items():
                    if node_name == "__interrupt__" or not isinstance(update, dict):
                        continue
                    messages = update.get("messages")
                    if not messages:
                        continue
                    if not isinstance(messages, list):
                        messages = [messages]
                    for msg in messages:
                        if isinstance(msg, AIMessage) and msg.tool_calls:
                            for tc in msg.tool_calls:
                                call_id = str(tc.get("id") or tc.get("name", "tool"))
                                name = str(tc.get("name", "tool"))
                                tool_starts[call_id] = time.perf_counter()
                                tool_names[call_id] = name
                                logger.info(
                                    "Genie tool_start thread=%s tool=%s",
                                    public_thread_id,
                                    name,
                                )
                                yield (
                                    "tool_start",
                                    {
                                        "id": call_id,
                                        "name": name,
                                        "args": tc.get("args") or {},
                                    },
                                )
                        elif isinstance(msg, ToolMessage):
                            call_id = str(getattr(msg, "tool_call_id", "") or msg.name or "tool")
                            started = tool_starts.pop(call_id, None)
                            duration_ms = (
                                round((time.perf_counter() - started) * 1000)
                                if started is not None
                                else None
                            )
                            name = str(msg.name or tool_names.pop(call_id, "tool"))
                            detail = _summarize_tool_detail(_extract_text(msg.content))
                            ok = getattr(msg, "status", "success") != "error"
                            logger.info(
                                "Genie tool_end thread=%s tool=%s ok=%s duration_ms=%s",
                                public_thread_id,
                                name,
                                ok,
                                duration_ms,
                            )
                            yield (
                                "tool_end",
                                {
                                    "id": call_id,
                                    "name": name,
                                    "detail": detail,
                                    "ok": ok,
                                    "duration_ms": duration_ms,
                                },
                            )

    elapsed_ms = round((time.perf_counter() - started_at) * 1000)
    logger.info("Finished Genie stream thread=%s elapsed_ms=%d", public_thread_id, elapsed_ms)
    yield ("done", {"thread_id": public_thread_id})
