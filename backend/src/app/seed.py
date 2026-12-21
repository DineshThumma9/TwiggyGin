import asyncio
import json
from pathlib import Path

from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlmodel.ext.asyncio.session import AsyncSession

from app.config import settings
from app.db import async_session_factory, engine, init_db
from app.models import Dish, DishBase, Restaurant, RestaurantBase


def _load_json(path: Path) -> list[dict]:
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


async def seed_restaurants(session: AsyncSession, data_dir: Path) -> int:
    raw_items = _load_json(data_dir / "restaurants.json")
    rows = [RestaurantBase.model_validate(item).model_dump(mode="json") for item in raw_items]
    stmt = pg_insert(Restaurant).values(rows)
    update_cols = {
        col.name: getattr(stmt.excluded, col.name)
        for col in Restaurant.__table__.columns
        if col.name != "id"
    }
    await session.exec(stmt.on_conflict_do_update(index_elements=["id"], set_=update_cols))
    return len(rows)


async def seed_dishes(session: AsyncSession, data_dir: Path) -> int:
    raw_items = _load_json(data_dir / "dishes.json")
    rows = [DishBase.model_validate(item).model_dump(mode="json") for item in raw_items]
    # Insert in batches to stay well within asyncpg's parameter limit.
    batch_size = 500
    for start in range(0, len(rows), batch_size):
        batch = rows[start : start + batch_size]
        stmt = pg_insert(Dish).values(batch)
        update_cols = {
            col.name: getattr(stmt.excluded, col.name)
            for col in Dish.__table__.columns
            if col.name != "id"
        }
        await session.exec(stmt.on_conflict_do_update(index_elements=["id"], set_=update_cols))
    return len(rows)


async def seed_all(data_dir: Path | None = None) -> tuple[int, int]:
    target_dir = data_dir or settings.data_dir
    await init_db()
    async with async_session_factory() as session:
        restaurant_count = await seed_restaurants(session, target_dir)
        dish_count = await seed_dishes(session, target_dir)
        await session.commit()
    return restaurant_count, dish_count


async def _main() -> None:
    try:
        restaurants, dishes = await seed_all()
        print(f"Seeded {restaurants} restaurants and {dishes} dishes.")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(_main())
