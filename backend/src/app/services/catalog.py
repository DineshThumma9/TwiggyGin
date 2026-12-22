from sqlalchemy import func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.exceptions import NotFoundError
from app.models import DietType, Dish, Restaurant, User, VegType, normalize_allergens
from app.schemas import CatalogDishRead, DishRead, MenuResponse, RestaurantRead
from app.services.guardrails import (
    check_diet_allowed,
    estimate_eta_mins,
    estimate_travel_mins,
    find_allergen_conflicts,
    haversine_km,
    resolve_city_coords,
)


def _build_restaurant_read(
    restaurant: Restaurant,
    user: User | None = None,
    min_prep_minutes: int | None = None,
) -> RestaurantRead:
    distance_km: float | None = None
    eta_mins: int | None = None
    if user is not None:
        distance_km = haversine_km(user.lat, user.lng, restaurant.lat, restaurant.lng)
        if min_prep_minutes is not None:
            eta_mins = min_prep_minutes + estimate_travel_mins(distance_km)

    return RestaurantRead(
        id=restaurant.id,
        name=restaurant.name,
        city=restaurant.city,
        cuisine=restaurant.cuisine,
        description=restaurant.description,
        lat=restaurant.lat,
        lng=restaurant.lng,
        rating=restaurant.rating,
        open_hours=restaurant.open_hours,
        is_open=restaurant.is_open,
        price_band=restaurant.price_band,
        distance_km=distance_km,
        eta_mins=eta_mins,
    )


async def _get_min_prep_map(session: AsyncSession, restaurant_ids: list[str]) -> dict[str, int]:
    if not restaurant_ids:
        return {}
    stmt = (
        select(Dish.restaurant_id, func.min(Dish.prep_minutes))
        .where(Dish.restaurant_id.in_(restaurant_ids))
        .group_by(Dish.restaurant_id)
    )
    rows = await session.exec(stmt)
    return {restaurant_id: int(min_prep) for restaurant_id, min_prep in rows.all()}


async def search_restaurants(
    session: AsyncSession,
    *,
    user: User | None = None,
    city: str | None = None,
    cuisine: str | None = None,
    query: str | None = None,
    min_rating: float | None = None,
    max_price_band: int | None = None,
    open_only: bool = False,
    diet: DietType | None = None,
    max_price: int | None = None,
    max_eta_mins: int | None = None,
    sort_by: str = "rating",
    limit: int = 20,
    offset: int = 0,
) -> list[RestaurantRead]:
    stmt = select(Restaurant)

    effective_city = city or (user.city if user is not None else None)
    if effective_city:
        stmt = stmt.where(func.lower(Restaurant.city) == effective_city.strip().lower())
    if cuisine:
        stmt = stmt.where(func.lower(Restaurant.cuisine) == cuisine.strip().lower())
    if query:
        pattern = f"%{query.strip().lower()}%"
        stmt = stmt.where(
            func.lower(Restaurant.name).like(pattern)
            | func.lower(Restaurant.cuisine).like(pattern)
        )
    if min_rating is not None:
        stmt = stmt.where(Restaurant.rating >= min_rating)
    if max_price_band is not None:
        stmt = stmt.where(Restaurant.price_band <= max_price_band)
    if open_only:
        stmt = stmt.where(Restaurant.is_open.is_(True))

    result = await session.exec(stmt)
    restaurants = list(result.all())

    if not restaurants:
        return []

    restaurant_ids = [r.id for r in restaurants]

    # Pre-filter by dish-level criteria (diet or max_price) when requested.
    if diet is not None or max_price is not None:
        dish_stmt = select(Dish).where(Dish.restaurant_id.in_(restaurant_ids))
        if max_price is not None:
            dish_stmt = dish_stmt.where(Dish.price <= max_price)
        dishes = list((await session.exec(dish_stmt)).all())
        matching_ids: set[str] = set()
        for dish in dishes:
            if diet is not None and not check_diet_allowed(diet, dish):
                continue
            matching_ids.add(dish.restaurant_id)
        restaurants = [r for r in restaurants if r.id in matching_ids]
        restaurant_ids = [r.id for r in restaurants]

    min_prep_map = await _get_min_prep_map(session, restaurant_ids)
    items = [
        _build_restaurant_read(r, user=user, min_prep_minutes=min_prep_map.get(r.id))
        for r in restaurants
    ]

    if max_eta_mins is not None:
        items = [item for item in items if item.eta_mins is not None and item.eta_mins <= max_eta_mins]

    if sort_by == "eta":
        items.sort(key=lambda item: (item.eta_mins if item.eta_mins is not None else 10_000, -item.rating))
    elif sort_by == "price_band":
        items.sort(key=lambda item: (item.price_band, -item.rating))
    else:
        items.sort(key=lambda item: (-item.rating, item.name))

    return items[offset : offset + limit]


async def get_restaurant(
    session: AsyncSession,
    restaurant_id: str,
    *,
    user: User | None = None,
) -> RestaurantRead:
    restaurant = await session.get(Restaurant, restaurant_id)
    if restaurant is None:
        raise NotFoundError(f"Restaurant {restaurant_id} not found.", code="restaurant_not_found")
    min_prep_map = await _get_min_prep_map(session, [restaurant.id])
    return _build_restaurant_read(restaurant, user=user, min_prep_minutes=min_prep_map.get(restaurant.id))


async def get_menu(
    session: AsyncSession,
    restaurant_id: str,
    *,
    user: User | None = None,
    veg_type: VegType | None = None,
    jain_only: bool = False,
    diet: DietType | None = None,
    exclude_allergens: list[str] | None = None,
    max_price: int | None = None,
    min_spice: int | None = None,
    max_spice: int | None = None,
    query: str | None = None,
) -> MenuResponse:
    restaurant = await session.get(Restaurant, restaurant_id)
    if restaurant is None:
        raise NotFoundError(f"Restaurant {restaurant_id} not found.", code="restaurant_not_found")

    stmt = select(Dish).where(Dish.restaurant_id == restaurant_id)
    if veg_type is not None:
        stmt = stmt.where(Dish.veg_type == veg_type)
    if jain_only:
        stmt = stmt.where(Dish.jain_friendly.is_(True))
    if max_price is not None:
        stmt = stmt.where(Dish.price <= max_price)
    if min_spice is not None:
        stmt = stmt.where(Dish.spice_level >= min_spice)
    if max_spice is not None:
        stmt = stmt.where(Dish.spice_level <= max_spice)
    if query:
        stmt = stmt.where(func.lower(Dish.name).like(f"%{query.strip().lower()}%"))

    dishes = list((await session.exec(stmt.order_by(Dish.price, Dish.name))).all())
    blocked_allergens = normalize_allergens(exclude_allergens)

    filtered: list[DishRead] = []
    for dish in dishes:
        if diet is not None and not check_diet_allowed(diet, dish):
            continue
        if blocked_allergens and find_allergen_conflicts(blocked_allergens, dish.allergens):
            continue
        eta_mins = estimate_eta_mins(user, restaurant, dish.prep_minutes) if user is not None else None
        filtered.append(
            DishRead(
                id=dish.id,
                restaurant_id=dish.restaurant_id,
                name=dish.name,
                veg_type=dish.veg_type,
                jain_friendly=dish.jain_friendly,
                spice_level=dish.spice_level,
                allergens=dish.allergens,
                price=dish.price,
                prep_minutes=dish.prep_minutes,
                rating=dish.rating,
                eta_mins=eta_mins,
            )
        )

    min_prep = min((d.prep_minutes for d in dishes), default=None)
    return MenuResponse(
        restaurant=_build_restaurant_read(restaurant, user=user, min_prep_minutes=min_prep),
        dishes=filtered,
    )


async def search_dishes(
    session: AsyncSession,
    *,
    user: User | None = None,
    city: str | None = None,
    query: str | None = None,
    veg_type: VegType | None = None,
    jain_only: bool = False,
    diet: DietType | None = None,
    exclude_allergens: list[str] | None = None,
    max_price: int | None = None,
    min_rating: float | None = None,
    min_spice: int | None = None,
    max_spice: int | None = None,
    max_eta_mins: int | None = None,
    open_only: bool = True,
    sort_by: str = "rating",
    limit: int = 24,
    offset: int = 0,
) -> list[CatalogDishRead]:
    stmt = select(Dish, Restaurant).join(Restaurant, Dish.restaurant_id == Restaurant.id)

    effective_city = city or (user.city if user is not None else None)
    if effective_city:
        stmt = stmt.where(func.lower(Restaurant.city) == effective_city.strip().lower())
    if open_only:
        stmt = stmt.where(Restaurant.is_open.is_(True))
    if veg_type is not None:
        stmt = stmt.where(Dish.veg_type == veg_type)
    if jain_only:
        stmt = stmt.where(Dish.jain_friendly.is_(True))
    if max_price is not None:
        stmt = stmt.where(Dish.price <= max_price)
    if min_rating is not None:
        stmt = stmt.where(Dish.rating >= min_rating)
    if min_spice is not None:
        stmt = stmt.where(Dish.spice_level >= min_spice)
    if max_spice is not None:
        stmt = stmt.where(Dish.spice_level <= max_spice)
    if query:
        pattern = f"%{query.strip().lower()}%"
        stmt = stmt.where(
            func.lower(Dish.name).like(pattern)
            | func.lower(Restaurant.name).like(pattern)
            | func.lower(Restaurant.cuisine).like(pattern)
        )

    rows = list((await session.exec(stmt)).all())
    blocked_allergens = normalize_allergens(exclude_allergens)
    ref_lat, ref_lng = (
        (user.lat, user.lng)
        if user is not None
        else resolve_city_coords(effective_city or "Bengaluru")
    )

    items: list[CatalogDishRead] = []
    for dish, restaurant in rows:
        if diet is not None and not check_diet_allowed(diet, dish):
            continue
        if blocked_allergens and find_allergen_conflicts(blocked_allergens, dish.allergens):
            continue
        distance_km = haversine_km(ref_lat, ref_lng, restaurant.lat, restaurant.lng)
        eta_mins = dish.prep_minutes + estimate_travel_mins(distance_km)
        if max_eta_mins is not None and eta_mins > max_eta_mins:
            continue
        items.append(
            CatalogDishRead(
                id=dish.id,
                restaurant_id=dish.restaurant_id,
                name=dish.name,
                veg_type=dish.veg_type,
                jain_friendly=dish.jain_friendly,
                spice_level=dish.spice_level,
                allergens=dish.allergens,
                price=dish.price,
                prep_minutes=dish.prep_minutes,
                rating=dish.rating,
                eta_mins=eta_mins,
                restaurant_name=restaurant.name,
                restaurant_cuisine=restaurant.cuisine,
                restaurant_city=restaurant.city,
                restaurant_is_open=restaurant.is_open,
            )
        )

    if sort_by == "price":
        items.sort(key=lambda item: (item.price, -item.rating, item.name))
    elif sort_by == "eta":
        items.sort(key=lambda item: (item.eta_mins if item.eta_mins is not None else 10_000, -item.rating))
    else:
        items.sort(key=lambda item: (-item.rating, item.price, item.name))

    return items[offset : offset + limit]
