from uuid import uuid4

from sqlmodel.ext.asyncio.session import AsyncSession

from app.models import DietType, Dish, Restaurant, User, VegType
from app.security import hash_password


def make_user(
    *,
    email: str | None = None,
    password: str = "password123",
    city: str = "Bengaluru",
    address: str = "",
    lat: float = 12.9716,
    lng: float = 77.5946,
    diet: DietType = DietType.VEG,
    allergens: list[str] | None = None,
    default_budget: int = 500,
) -> User:
    return User(
        email=email or f"user-{uuid4().hex}@example.com",
        password_hash=hash_password(password),
        city=city,
        address=address,
        lat=lat,
        lng=lng,
        diet=diet,
        allergens=allergens or [],
        default_budget=default_budget,
    )


def make_restaurant(
    *,
    id: str | None = None,
    name: str = "Test Kitchen",
    city: str = "Bengaluru",
    cuisine: str = "Indian",
    lat: float = 12.9716,
    lng: float = 77.5946,
    rating: float = 4.5,
    is_open: bool = True,
    price_band: int = 2,
) -> Restaurant:
    return Restaurant(
        id=id or f"R{uuid4().hex[:8]}",
        name=name,
        city=city,
        cuisine=cuisine,
        description="",
        lat=lat,
        lng=lng,
        rating=rating,
        open_hours="09:00-23:00",
        is_open=is_open,
        price_band=price_band,
    )


def make_dish(
    restaurant_id: str,
    *,
    id: str | None = None,
    name: str = "Paneer Bowl",
    veg_type: VegType = VegType.VEG,
    jain_friendly: bool = True,
    spice_level: int = 2,
    allergens: list[str] | None = None,
    price: int = 200,
    prep_minutes: int = 10,
    rating: float = 4.5,
) -> Dish:
    return Dish(
        id=id or f"D{uuid4().hex[:8]}",
        restaurant_id=restaurant_id,
        name=name,
        veg_type=veg_type,
        jain_friendly=jain_friendly,
        spice_level=spice_level,
        allergens=allergens or [],
        price=price,
        prep_minutes=prep_minutes,
        rating=rating,
    )


async def persist(session: AsyncSession, *objects):
    for obj in objects:
        session.add(obj)
    await session.commit()
    for obj in objects:
        await session.refresh(obj)
    return objects[0] if len(objects) == 1 else objects
