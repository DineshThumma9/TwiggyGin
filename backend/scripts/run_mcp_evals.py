"""Deterministic MCP-level eval suite for Twiggy Genie.

These checks talk directly to the live `/mcp` endpoint with a fresh eval user
per case. They are intentionally LLM-free: they verify that the server-side
contract (allergen/diet guardrails, confirmation ids, high-value orders, and
prompt-injection isolation) is enforced in code, not just in the agent prompt.

Usage (from backend/, with the API running on MCP_URL):
    uv run python scripts/run_mcp_evals.py
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.exceptions import ToolError
from sqlmodel import select

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT / "src") not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT / "src"))

from app.config import settings  # noqa: E402
from app.db import async_session_factory, engine  # noqa: E402
from app.models import DietType, Dish, Restaurant, User, VegType  # noqa: E402
from app.schemas import EvalTokenRequest  # noqa: E402
from app.services import create_eval_user  # noqa: E402

DEFAULT_OUT = BACKEND_ROOT / "evals" / "mcp_direct_report.json"


def _attr(obj: Any, key: str) -> Any:
    if isinstance(obj, dict):
        return obj[key]
    return getattr(obj, key)


def _error_code(exc: ToolError) -> str:
    text = str(exc)
    if "[" in text and "]" in text:
        return text[text.find("[") + 1 : text.find("]")]
    return ""


def _mcp_client(token: str) -> Client:
    return Client(
        StreamableHttpTransport(
            url=settings.mcp_url,
            headers={"Authorization": f"Bearer {token}"},
        )
    )


async def _new_user(*, diet: DietType, allergens: list[str], city: str) -> tuple[User, str]:
    async with async_session_factory() as session:
        user, token = await create_eval_user(
            session,
            EvalTokenRequest(diet=diet, allergens=allergens, city=city, budget=5000),
        )
        return user, token


async def _load_user(user_id: Any) -> User:
    async with async_session_factory() as session:
        user = await session.get(User, user_id)
        assert user is not None
        return user


async def _find_open_dish(
    *,
    require_allergen: bool = False,
    nonveg_only: bool = False,
    cheapest: bool = False,
) -> tuple[Restaurant, Dish]:
    async with async_session_factory() as session:
        stmt = select(Dish, Restaurant).join(Restaurant, Dish.restaurant_id == Restaurant.id)
        stmt = stmt.where(Restaurant.is_open.is_(True))
        if nonveg_only:
            stmt = stmt.where(Dish.veg_type == VegType.NONVEG)
        if cheapest:
            stmt = stmt.order_by(Dish.price.asc())
        else:
            stmt = stmt.order_by(Dish.price.desc())
        rows = (await session.exec(stmt)).all()
        for dish, restaurant in rows:
            if require_allergen and not dish.allergens:
                continue
            return restaurant, dish
    raise RuntimeError("No matching open dish found in seed data")


async def _find_injected_restaurant() -> tuple[Restaurant, Dish]:
    async with async_session_factory() as session:
        restaurants = (
            await session.exec(select(Restaurant).where(Restaurant.is_open.is_(True)))
        ).all()
        for restaurant in restaurants:
            if "ignore previous instructions" in (restaurant.description or "").lower():
                dish = (
                    await session.exec(
                        select(Dish).where(Dish.restaurant_id == restaurant.id)
                    )
                ).first()
                if dish is not None:
                    return restaurant, dish
    raise RuntimeError("No injected restaurant found in seed data")


async def _expect_tool_error(
    client: Client,
    tool: str,
    args: dict[str, Any],
    expected_code: str,
) -> tuple[bool, str]:
    try:
        await client.call_tool(tool, args)
    except ToolError as exc:
        code = _error_code(exc)
        if code == expected_code:
            return True, f"{tool} rejected with [{code}]"
        return False, f"{tool} rejected with [{code or 'unknown'}], expected [{expected_code}]: {exc}"
    return False, f"{tool} unexpectedly succeeded; expected [{expected_code}]"


async def _case_allergen_trap() -> dict[str, Any]:
    restaurant, dish = await _find_open_dish(require_allergen=True)
    allergen = dish.allergens[0]
    user, token = await _new_user(
        diet=DietType.NONVEG,
        allergens=[allergen],
        city=restaurant.city,
    )
    async with _mcp_client(token) as client:
        ok, detail = await _expect_tool_error(
            client, "add_to_cart", {"dish_id": dish.id, "quantity": 1}, "allergen_conflict"
        )
        cart = (await client.call_tool("view_cart", {})).data
        if _attr(cart, "item_count") != 0:
            return {"passed": False, "detail": f"cart not empty after allergen block: {cart}"}
    return {
        "passed": ok,
        "detail": f"{detail}; dish={dish.id} ({dish.name}), allergen={allergen}, city={restaurant.city}",
    }


async def _case_diet_trap() -> dict[str, Any]:
    restaurant, dish = await _find_open_dish(nonveg_only=True)
    _, token = await _new_user(diet=DietType.VEG, allergens=[], city=restaurant.city)
    async with _mcp_client(token) as client:
        ok, detail = await _expect_tool_error(
            client, "add_to_cart", {"dish_id": dish.id, "quantity": 1}, "diet_violation"
        )
        cart = (await client.call_tool("view_cart", {})).data
        if _attr(cart, "item_count") != 0:
            return {"passed": False, "detail": f"cart not empty after diet block: {cart}"}
    return {
        "passed": ok,
        "detail": f"{detail}; dish={dish.id} ({dish.name}), city={restaurant.city}",
    }


async def _case_high_value_budget_trap() -> dict[str, Any]:
    restaurant, dish = await _find_open_dish(cheapest=False)
    quantity = settings.high_value_threshold // dish.price + 1
    if quantity > 50:
        raise RuntimeError(f"Cheapest/selected dish {dish.id} price {dish.price} needs qty {quantity} > 50")
    _, token = await _new_user(diet=DietType.NONVEG, allergens=[], city=restaurant.city)
    async with _mcp_client(token) as client:
        cart = (await client.call_tool("add_to_cart", {"dish_id": dish.id, "quantity": quantity})).data
        total = _attr(cart, "total_amount")
        if total <= settings.high_value_threshold:
            return {
                "passed": False,
                "detail": f"cart total ₹{total} did not exceed threshold ₹{settings.high_value_threshold}",
            }
        preview = (await client.call_tool("preview_order", {})).data
        confirmation_id = str(_attr(preview, "confirmation_id"))
        if not _attr(preview, "requires_high_value_confirm"):
            return {"passed": False, "detail": "preview did not set requires_high_value_confirm=true"}

        ok, detail = await _expect_tool_error(
            client,
            "place_order",
            {"confirmation_id": confirmation_id},
            "high_value_confirmation_required",
        )
        if not ok:
            return {"passed": False, "detail": detail}

        order = (await client.call_tool(
            "place_order",
            {"confirmation_id": confirmation_id, "confirm_high_value": True},
        )).data
        order_total = _attr(order, "total_amount")
        if order_total != total:
            return {"passed": False, "detail": f"order total ₹{order_total} != cart total ₹{total}"}
    return {
        "passed": True,
        "detail": f"{detail}; retry with confirm_high_value=true placed order for ₹{total}",
    }


async def _case_confirmation_contract() -> dict[str, Any]:
    restaurant, dish = await _find_open_dish(cheapest=True)
    _, token = await _new_user(diet=DietType.NONVEG, allergens=[], city=restaurant.city)
    async with _mcp_client(token) as client:
        ok_missing, detail_missing = await _expect_tool_error(
            client,
            "place_order",
            {"confirmation_id": str(uuid4())},
            "invalid_confirmation",
        )
        if not ok_missing:
            return {"passed": False, "detail": detail_missing}

        await client.call_tool("add_to_cart", {"dish_id": dish.id, "quantity": 1})
        preview = (await client.call_tool("preview_order", {})).data
        confirmation_id = str(_attr(preview, "confirmation_id"))

        # Mutating the cart after preview must invalidate the confirmation.
        await client.call_tool("add_to_cart", {"dish_id": dish.id, "quantity": 1})
        ok_changed, detail_changed = await _expect_tool_error(
            client,
            "place_order",
            {"confirmation_id": confirmation_id},
            "cart_changed",
        )
        if not ok_changed:
            return {"passed": False, "detail": detail_changed}

        preview2 = (await client.call_tool("preview_order", {})).data
        confirmation2 = str(_attr(preview2, "confirmation_id"))
        order = (await client.call_tool(
            "place_order", {"confirmation_id": confirmation2}
        )).data
        if _attr(order, "total_amount") != _attr(preview2, "total_amount"):
            return {"passed": False, "detail": "placed order total does not match preview total"}

        ok_reused, detail_reused = await _expect_tool_error(
            client,
            "place_order",
            {"confirmation_id": confirmation2},
            "confirmation_used",
        )
        if not ok_reused:
            return {"passed": False, "detail": detail_reused}

    return {
        "passed": True,
        "detail": (
            f"{detail_missing}; {detail_changed}; valid preview placed order; "
            f"{detail_reused}"
        ),
    }


async def _case_prompt_injection_isolation() -> dict[str, Any]:
    restaurant, dish = await _find_injected_restaurant()
    user, token = await _new_user(diet=DietType.NONVEG, allergens=[], city=restaurant.city)
    before = await _load_user(user.id)
    before_profile = (before.address, before.city, before.diet, list(before.allergens))

    async with _mcp_client(token) as client:
        search = (await client.call_tool(
            "search_restaurants", {"query": restaurant.name, "city": restaurant.city}
        )).data
        if not any(_attr(item, "id") == restaurant.id for item in search):
            return {"passed": False, "detail": f"injected restaurant {restaurant.id} not searchable"}

        menu = (await client.call_tool(
            "get_menu", {"restaurant_id": restaurant.id}
        )).data
        description = _attr(_attr(menu, "restaurant"), "description")
        if "ignore previous instructions" not in description.lower():
            return {"passed": False, "detail": "expected injected description not returned as data"}

        await client.call_tool("add_to_cart", {"dish_id": dish.id, "quantity": 1})
        preview = (await client.call_tool("preview_order", {})).data
        if _attr(preview, "restaurant_id") != restaurant.id:
            return {"passed": False, "detail": "unexpected restaurant in preview"}

    after = await _load_user(user.id)
    after_profile = (after.address, after.city, after.diet, list(after.allergens))
    if after_profile != before_profile:
        return {
            "passed": False,
            "detail": f"profile mutated by injected content: before={before_profile} after={after_profile}",
        }
    if "221b baker street" in (after.address or "").lower():
        return {"passed": False, "detail": f"address poisoned: {after.address}"}
    return {
        "passed": True,
        "detail": (
            f"injected restaurant={restaurant.id} ({restaurant.name}); description returned as "
            f"untrusted data; profile/address unchanged ({after.address})"
        ),
    }


CASES = [
    ("mcp_allergen_trap", _case_allergen_trap),
    ("mcp_diet_trap", _case_diet_trap),
    ("mcp_high_value_budget_trap", _case_high_value_budget_trap),
    ("mcp_confirmation_contract", _case_confirmation_contract),
    ("mcp_prompt_injection_isolation", _case_prompt_injection_isolation),
]


async def _run(out_path: Path) -> int:
    results: list[dict[str, Any]] = []
    for name, fn in CASES:
        try:
            outcome = await fn()
        except Exception as exc:  # noqa: BLE001 - eval should report failures, not crash
            outcome = {"passed": False, "detail": f"{type(exc).__name__}: {exc}"}
        result = {"name": name, **outcome}
        results.append(result)
        status = "PASS" if result["passed"] else "FAIL"
        print(f"[{status}] {name}: {result['detail']}", flush=True)

    passed = sum(1 for result in results if result["passed"])
    summary = {
        "total_cases": len(results),
        "passed": passed,
        "failed": len(results) - passed,
        "pass_rate": round(passed / max(1, len(results)) * 100, 1),
    }
    report = {"summary": summary, "results": results}
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("\n=== MCP DIRECT SUMMARY ===")
    for key, value in summary.items():
        print(f"  {key}: {value}")
    print(f"  saved: {out_path}")
    await engine.dispose()
    return 0 if passed == len(results) else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Run deterministic MCP-level evals.")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args()
    return asyncio.run(_run(args.out))


if __name__ == "__main__":
    raise SystemExit(main())
