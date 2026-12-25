"""Agent-friendly Typer CLI for testing and interacting with Genie."""

from __future__ import annotations

import asyncio
import importlib.util
import json
import time
from pathlib import Path
from typing import Any

import typer
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from sqlmodel import select

from app.agent.agent import agent_lifespan, scope_thread_id, stream_agent_events
from app.config import BACKEND_ROOT, DEFAULT_DATA_DIR
from app.db import async_session_factory
from app.models import User
from app.security import create_access_token

app = typer.Typer(
    name="genie",
    help="Interact with and test the Genie agent (compact JSON by default; --pretty for Rich).",
    no_args_is_help=True,
)
_console = Console()


def _load_eval_module() -> Any:
    eval_path = BACKEND_ROOT / "scripts" / "run_evals.py"
    spec = importlib.util.spec_from_file_location("twig_run_evals", eval_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Could not load eval runner at {eval_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


async def _resolve_user(email: str | None) -> User:
    async with async_session_factory() as session:
        if email:
            user = await session.scalar(select(User).where(User.email == email))
        else:
            user = await session.scalar(select(User).order_by(User.created_at))
        if user is None:
            hint = f"email={email!r}" if email else "any user"
            raise typer.BadParameter(f"No user found in DB for {hint}.")
        return user


async def _run_single_turn(
    *,
    user: User,
    thread: str,
    message: str | None = None,
    decisions: list[dict[str, Any]] | None = None,
    checkpointer: Any = None,
    store: Any = None,
) -> dict[str, Any]:
    token = create_access_token(user.id)
    scoped_thread_id = scope_thread_id(user.id, thread)
    started = time.perf_counter()
    reply_parts: list[str] = []
    tool_calls: list[dict[str, Any]] = []
    preview: dict[str, Any] | None = None
    interrupts: list[Any] = []
    usage: dict[str, Any] = {}

    async for event, payload in stream_agent_events(
        token=token,
        scoped_thread_id=scoped_thread_id,
        public_thread_id=thread,
        message=message,
        decisions=decisions,
        checkpointer=checkpointer,
        store=store,
        user=user,
    ):
        if event == "token":
            reply_parts.append(str(payload.get("text", "")))
        elif event == "tool_start":
            tool_calls.append({"name": payload.get("name"), "args": payload.get("args")})
        elif event == "preview":
            preview = payload.get("preview")
        elif event == "interrupt":
            interrupts.extend(payload.get("interrupts") or [])
        elif event == "done":
            usage = payload.get("usage") or {}

    return {
        "thread_id": thread,
        "reply": "".join(reply_parts).strip(),
        "tool_calls": tool_calls,
        "preview": preview,
        "interrupts": interrupts,
        "usage": usage,
        "elapsed_ms": round((time.perf_counter() - started) * 1000, 1),
    }


def _emit_json(data: Any) -> None:
    typer.echo(json.dumps(data, ensure_ascii=False, separators=(",", ":")))


def _render_turn_pretty(result: dict[str, Any]) -> None:
    _console.print(Panel(result["reply"] or "(empty)", title=f"Genie [{result['thread_id']}]"))
    if result["tool_calls"]:
        tools = ", ".join(tc.get("name") or "?" for tc in result["tool_calls"])
        _console.print(f"[dim]tools:[/dim] {tools}")
    if result["preview"]:
        _console.print(f"[dim]preview total:[/dim] ₹{result['preview'].get('total_amount')}")
    if result["interrupts"]:
        _console.print(f"[yellow]interrupts:[/yellow] {len(result['interrupts'])}")
    usage = result.get("usage") or {}
    _console.print(
        f"[dim]tokens={usage.get('total_tokens', 0)} "
        f"cost=${usage.get('cost_usd', 0.0)} "
        f"elapsed={result['elapsed_ms']}ms[/dim]"
    )


@app.command()
def turn(
    message: str | None = typer.Argument(None, help="User message to send to Genie."),
    email: str | None = typer.Option(None, "--email", "-e", help="User email (defaults to first user)."),
    thread: str = typer.Option("cli-default", "--thread", "-t", help="Public thread ID."),
    approve: bool = typer.Option(False, "--approve", help="Approve pending interrupt."),
    reject: bool = typer.Option(False, "--reject", help="Reject pending interrupt."),
    pretty: bool = typer.Option(False, "--pretty", help="Render Rich output instead of JSON."),
) -> None:
    """Send a single message or interrupt decision to Genie."""
    if approve and reject:
        raise typer.BadParameter("Use either --approve or --reject, not both.")
    decisions: list[dict[str, Any]] | None = None
    if approve:
        decisions = [{"type": "approve"}]
    elif reject:
        decisions = [{"type": "reject"}]
    elif not message:
        raise typer.BadParameter("Provide a message, --approve, or --reject.")

    async def _exec() -> dict[str, Any]:
        user = await _resolve_user(email)
        async with agent_lifespan() as (checkpointer, store):
            return await _run_single_turn(
                user=user,
                thread=thread,
                message=message,
                decisions=decisions,
                checkpointer=checkpointer,
                store=store,
            )

    result = asyncio.run(_exec())
    if pretty:
        _render_turn_pretty(result)
    else:
        _emit_json(result)


@app.command()
def replay(
    messages: list[str] = typer.Argument(..., help="Ordered user messages for a multi-turn replay."),
    email: str | None = typer.Option(None, "--email", "-e", help="User email (defaults to first user)."),
    thread: str = typer.Option("cli-replay", "--thread", "-t", help="Public thread ID."),
    pretty: bool = typer.Option(False, "--pretty", help="Render Rich output instead of JSON."),
) -> None:
    """Replay a multi-turn conversation on a single thread."""

    async def _exec() -> list[dict[str, Any]]:
        user = await _resolve_user(email)
        turns: list[dict[str, Any]] = []
        async with agent_lifespan() as (checkpointer, store):
            for msg in messages:
                turns.append(
                    await _run_single_turn(
                        user=user,
                        thread=thread,
                        message=msg,
                        checkpointer=checkpointer,
                        store=store,
                    )
                )
        return turns

    turns = asyncio.run(_exec())
    if pretty:
        for idx, item in enumerate(turns, start=1):
            _console.print(f"[bold]Turn {idx}[/bold]")
            _render_turn_pretty(item)
    else:
        total_tokens = sum((t.get("usage") or {}).get("total_tokens", 0) for t in turns)
        total_cost = round(sum(float((t.get("usage") or {}).get("cost_usd", 0.0)) for t in turns), 8)
        _emit_json({"turns": turns, "total_tokens": total_tokens, "total_cost_usd": total_cost})


@app.command("list-intents")
def list_intents(
    kind: str | None = typer.Option(None, "--kind", "-k", help="Filter by intent kind."),
    intents_path: Path = typer.Option(
        DEFAULT_DATA_DIR / "intents.json",
        "--intents",
        help="Path to intents JSON file.",
    ),
    pretty: bool = typer.Option(False, "--pretty", help="Render Rich table instead of JSON."),
) -> None:
    """List available eval intents without calling any LLM."""
    eval_mod = _load_eval_module()
    raw_intents = json.loads(intents_path.read_text(encoding="utf-8"))
    rows = [
        {
            "id": item["id"],
            "kind": eval_mod._intent_kind(item.get("expect") or {}),
            "text": item["text"],
        }
        for item in raw_intents
    ]
    if kind:
        rows = [row for row in rows if row["kind"] == kind]

    if pretty:
        table = Table(title=f"Eval Intents ({len(rows)})")
        table.add_column("ID", style="cyan", no_wrap=True)
        table.add_column("Kind", style="magenta")
        table.add_column("Text")
        for row in rows:
            table.add_row(str(row["id"]), row["kind"], row["text"])
        _console.print(table)
    else:
        _emit_json(rows)


@app.command("eval")
def run_eval(
    intent_ids: list[int] = typer.Option([], "--id", help="Specific intent IDs to run."),
    kind: str | None = typer.Option(None, "--kind", "-k", help="Filter by intent kind."),
    limit: int | None = typer.Option(None, "--limit", "-n", help="Max intents to run."),
    intents_path: Path = typer.Option(
        DEFAULT_DATA_DIR / "intents.json",
        "--intents",
        help="Path to intents JSON file.",
    ),
    out_path: Path | None = typer.Option(None, "--out", "-o", help="Optional path for full JSON report."),
    pretty: bool = typer.Option(False, "--pretty", help="Render Rich summary instead of JSON."),
) -> None:
    """Run targeted deterministic evals with minimal token overhead."""
    eval_mod = _load_eval_module()
    raw_intents = json.loads(intents_path.read_text(encoding="utf-8"))

    selected = raw_intents
    if intent_ids:
        wanted = set(intent_ids)
        selected = [item for item in selected if item.get("id") in wanted]
    if kind:
        selected = [
            item for item in selected if eval_mod._intent_kind(item.get("expect") or {}) == kind
        ]
    if limit is not None:
        selected = selected[:limit]
    if not selected:
        raise typer.BadParameter("No intents matched the given filters.")

    async def _exec() -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        async with agent_lifespan() as (checkpointer, store):
            for intent in selected:
                results.append(
                    await eval_mod._evaluate_intent(intent, checkpointer=checkpointer, store=store)
                )
        return results

    results = asyncio.run(_exec())
    passed = sum(1 for r in results if r["passed"])
    total_tokens = sum(r.get("total_tokens", 0) for r in results)
    total_cost = round(sum(float(r.get("cost_usd", 0.0)) for r in results), 8)
    summary = {
        "total": len(results),
        "passed": passed,
        "failed": len(results) - passed,
        "total_tokens": total_tokens,
        "total_cost_usd": total_cost,
    }
    compact_results = [
        {
            "id": r["id"],
            "kind": r["kind"],
            "passed": r["passed"],
            "failed_checks": [k for k, v in r["checks"].items() if not v],
            "failed_criteria": [k for k, v in r["task_criteria"].items() if not v],
            "violations": r["violations"],
            "tools_used": r["tools_used"],
            "total_tokens": r["total_tokens"],
            "cost_usd": r["cost_usd"],
            "reply_preview": r["reply"][:200],
        }
        for r in results
    ]

    if out_path is not None:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(
            json.dumps({"summary": summary, "results": results}, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )

    if pretty:
        table = Table(title=f"Genie Eval ({passed}/{len(results)} passed · {total_tokens} tok · ${total_cost})")
        table.add_column("ID", style="cyan", no_wrap=True)
        table.add_column("Kind")
        table.add_column("Status")
        table.add_column("Tokens", justify="right")
        table.add_column("Notes")
        for r in compact_results:
            status = "[green]PASS[/green]" if r["passed"] else "[red]FAIL[/red]"
            notes = ", ".join(r["failed_criteria"] + r["failed_checks"] + r["violations"]) or "ok"
            table.add_row(str(r["id"]), r["kind"], status, str(r["total_tokens"]), notes)
        _console.print(table)
    else:
        _emit_json({"summary": summary, "results": compact_results})

    if passed != len(results):
        raise typer.Exit(code=1)


def main() -> None:
    app()


if __name__ == "__main__":
    main()
