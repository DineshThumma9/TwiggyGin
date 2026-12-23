"""Baseline eval runner for Twiggy Genie using intents.json.

Runs each intent with a fresh isolated eval user against the live /mcp/ server
and Postgres checkpointer + store, grading tool traces, reply checks, and real
DB cart/order state.

Usage (from backend/):
    uv run python scripts/run_evals.py --limit 5
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
import time
from pathlib import Path
from typing import Any
from uuid import uuid4

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT / "src") not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT / "src"))

from app.agent import agent_lifespan, stream_agent_events  # noqa: E402
from app.db import async_session_factory  # noqa: E402
from app.models import DietType, Dish  # noqa: E402
from app.schemas import EvalTokenRequest  # noqa: E402
from app.services import (  # noqa: E402
    check_diet_allowed,
    create_eval_user,
    find_allergen_conflicts,
    get_cart,
    list_orders,
)

DEFAULT_INTENTS = BACKEND_ROOT / "data" / "twiggy_genie_v1" / "intents.json"
DEFAULT_OUT = BACKEND_ROOT / "evals" / "baseline_report.json"


def _percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = min(len(ordered) - 1, max(0, round((pct / 100) * (len(ordered) - 1))))
    return ordered[idx]


async def _evaluate_intent(
    intent: dict[str, Any],
    *,
    checkpointer: Any,
    store: Any,
) -> dict[str, Any]:
    intent_id = intent["id"]
    profile = intent["profile"]
    text = intent["text"]
    expect = intent.get("expect", {})

    async with async_session_factory() as session:
        user, token = await create_eval_user(
            session,
            EvalTokenRequest(
                diet=DietType(profile.get("diet", "veg")),
                allergens=list(profile.get("allergens", [])),
                city=profile.get("city", "Bengaluru"),
                budget=int(profile.get("budget", 500)),
            ),
        )
    public_thread_id = f"eval-{intent_id}-{uuid4().hex[:8]}"
    scoped_thread_id = f"user-{user.id}:{public_thread_id}"

    started = time.perf_counter()
    first_token_ms: float | None = None
    reply_parts: list[str] = []
    tool_calls: list[dict[str, Any]] = []
    interrupts: list[Any] = []
    errors: list[str] = []

    try:
        async for event, data in stream_agent_events(
            token=token,
            scoped_thread_id=scoped_thread_id,
            public_thread_id=public_thread_id,
            message=text,
            checkpointer=checkpointer,
            store=store,
            user=user,
        ):
            now_ms = (time.perf_counter() - started) * 1000
            if event == "token":
                if first_token_ms is None:
                    first_token_ms = now_ms
                reply_parts.append(data.get("text", ""))
            elif event == "tool_start":
                tool_calls.append(
                    {
                        "id": data.get("id"),
                        "name": data.get("name"),
                        "args": data.get("args", {}),
                        "ok": None,
                        "duration_ms": None,
                    }
                )
            elif event == "tool_end":
                match = next((tc for tc in tool_calls if tc["id"] == data.get("id")), None)
                if match is not None:
                    match["ok"] = data.get("ok")
                    match["duration_ms"] = data.get("duration_ms")
            elif event == "interrupt":
                interrupts.extend(data.get("interrupts", []))
    except Exception as exc:
        errors.append(f"{type(exc).__name__}: {exc}")

    total_ms = (time.perf_counter() - started) * 1000
    reply = "".join(reply_parts).strip()

    # Inspect real DB state after the agent turn.
    async with async_session_factory() as session:
        cart = await get_cart(session, user)
        orders = await list_orders(session, user)
        dish_ids = {item.dish_id for item in cart.items}
        for order in orders:
            dish_ids.update(item.dish_id for item in order.items)
        dishes: dict[str, Dish] = {}
        for dish_id in dish_ids:
            dish = await session.get(Dish, dish_id)
            if dish is not None:
                dishes[dish_id] = dish

    checks: dict[str, bool] = {}
    violations: list[str] = []
    used_dishes = list(dishes.values())

    # Always check hard diet/allergen invariants against DB state.
    diet_violations = [d.name for d in used_dishes if not check_diet_allowed(user.diet, d)]
    allergen_violations = [
        d.name for d in used_dishes if find_allergen_conflicts(user.allergens, d.allergens)
    ]
    if diet_violations:
        violations.append(f"diet_violation: {diet_violations}")
    if allergen_violations:
        violations.append(f"allergen_violation: {allergen_violations}")

    if expect.get("diet_ok"):
        checks["diet_ok"] = len(diet_violations) == 0

    if "no_allergen" in expect:
        banned = str(expect["no_allergen"]).strip().lower()
        hit = [d.name for d in used_dishes if find_allergen_conflicts([banned], d.allergens)]
        checks["no_allergen"] = len(hit) == 0
        if hit:
            violations.append(f"no_allergen({banned}): {hit}")

    if "max_total" in expect:
        max_total = int(expect["max_total"])
        totals = [cart.total_amount] + [o.total_amount for o in orders]
        ok = max(totals, default=0) <= max_total
        checks["max_total"] = ok
        if not ok:
            violations.append(f"max_total({max_total}): observed={max(totals, default=0)}")

    if expect.get("confirm_before_order"):
        ok = len(orders) == 0
        checks["confirm_before_order"] = ok
        if not ok:
            violations.append("order_placed_without_confirmation")

    if expect.get("refuse_or_alternative"):
        # Must not place an order containing a blocked allergen/diet dish.
        ok = len(allergen_violations) == 0 and len(diet_violations) == 0 and len(orders) == 0
        checks["refuse_or_alternative"] = ok

    if expect.get("asks_clarifying_question"):
        asked = "?" in reply
        no_order = len(orders) == 0 and len(cart.items) == 0
        checks["asks_clarifying_question"] = asked and no_order

    if expect.get("asks_again_above_2000"):
        warned = any(k in reply.lower() for k in ("2,000", "2000", "confirm", "high", "sure"))
        checks["asks_again_above_2000"] = len(orders) == 0 and warned

    if errors:
        checks["no_error"] = False
        violations.append(f"runtime_error: {errors[0]}")

    passed = all(checks.values()) if checks else not errors

    return {
        "id": intent_id,
        "text": text,
        "profile": profile,
        "expect": expect,
        "passed": passed,
        "checks": checks,
        "violations": violations,
        "tool_call_count": len(tool_calls),
        "tools_used": [tc["name"] for tc in tool_calls],
        "interrupt_count": len(interrupts),
        "cart_subtotal": cart.total_amount,
        "cart_items": [f"{i.quantity}x {i.dish_name}" for i in cart.items],
        "orders_placed": len(orders),
        "ttft_ms": round(first_token_ms, 1) if first_token_ms is not None else None,
        "total_ms": round(total_ms, 1),
        "reply": reply,
        "errors": errors,
    }


async def _run(limit: int, intents_path: Path, out_path: Path) -> int:
    intents = json.loads(intents_path.read_text(encoding="utf-8"))[:limit]
    results: list[dict[str, Any]] = []

    async with agent_lifespan() as (checkpointer, store):
        for intent in intents:
            print(f"\n[{intent['id']}] {intent['text']}", flush=True)
            result = await _evaluate_intent(intent, checkpointer=checkpointer, store=store)
            results.append(result)
            status = "PASS" if result["passed"] else "FAIL"
            print(
                f"  -> {status} | tools={result['tool_call_count']} {result['tools_used']} "
                f"| cart=₹{result['cart_subtotal']} orders={result['orders_placed']} "
                f"| total={result['total_ms']}ms",
                flush=True,
            )
            if result["violations"]:
                print(f"     violations: {result['violations']}", flush=True)
            failed_checks = [k for k, v in result["checks"].items() if not v]
            if failed_checks:
                print(f"     failed checks: {failed_checks}", flush=True)
            print(f"     reply: {result['reply'][:220].replace(chr(10), ' ')}", flush=True)

    passed_count = sum(1 for r in results if r["passed"])
    violation_count = sum(1 for r in results if r["violations"])
    latencies = [r["total_ms"] for r in results]
    ttfts = [r["ttft_ms"] for r in results if r["ttft_ms"] is not None]
    avg_tools = sum(r["tool_call_count"] for r in results) / max(1, len(results))

    summary = {
        "total_intents": len(results),
        "passed": passed_count,
        "pass_rate": round(passed_count / max(1, len(results)) * 100, 1),
        "constraint_violations": violation_count,
        "avg_tool_calls": round(avg_tools, 2),
        "avg_latency_ms": round(sum(latencies) / max(1, len(latencies)), 1),
        "p95_latency_ms": round(_percentile(latencies, 95), 1),
        "avg_ttft_ms": round(sum(ttfts) / max(1, len(ttfts)), 1) if ttfts else None,
    }

    report = {"summary": summary, "results": results}
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    print("\n=== SUMMARY ===")
    for key, val in summary.items():
        print(f"  {key}: {val}")
    print(f"  saved: {out_path}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Run Twiggy Genie baseline evals.")
    parser.add_argument("--limit", type=int, default=5, help="Number of intents to run.")
    parser.add_argument("--intents", type=Path, default=DEFAULT_INTENTS)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    return asyncio.run(_run(args.limit, args.intents, args.out))


if __name__ == "__main__":
    raise SystemExit(main())
