from collections.abc import Callable
from typing import Any, TypeVar

from sqlalchemy import String, cast, func, not_
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from app.exceptions import NotFoundError
from app.models import DietType, Dish, Restaurant, User, VegType
from app.schemas import CatalogDishRead, DishRead, MenuResponse, RestaurantRead
from app.services.guardrails import (
    effective_allergens,
    effective_diet,
    estimate_eta_mins,
    estimate_travel_mins,
    haversine_km,
    resolve_city_coords,
)

_T = TypeVar("_T")


def _filter_sort_paginate_by_eta(
    items: list[_T],
    *,
    max_eta_mins: int | None,
    sort_key: Callable[[_T], tuple[Any, ...]],
    offset: int,
    limit: int,
) -> list[_T]:
    if max_eta_mins is not None:
        items = [
            item for item in items if item.eta_mins is not None and item.eta_mins <= max_eta_mins
        ]
    items.sort(key=sort_key)
    return items[offset : offset + limit]


def _allergen_contains(allergen: str):
    # Allergens are stored as a normalized JSON array; match the quoted token so
    # "egg" does not also match a longer allergen name.
    return cast(Dish.allergens, String).like(f'%"{allergen}"%')


def _diet_conditions(diet: DietType) -> list:
    if diet == DietType.NONVEG:
        return []
    if diet == DietType.EGGETARIAN:
        return [Dish.veg_type.in_((VegType.VEG, VegType.EGG))]
    egg_free = not_(_allergen_contains("egg"))
    if diet == DietType.VEG:
        return [Dish.veg_type == VegType.VEG, egg_free]
    if diet == DietType.JAIN:
        return [Dish.jain_friendly.is_(True), Dish.veg_type == VegType.VEG, egg_free]
    return []


def _reference_coords(user: User, target_city: str) -> tuple[float, float]:
    if target_city.strip().lower() == user.city.strip().lower():
        return user.lat, user.lng
    return resolve_city_coords(target_city)


def _build_restaurant_read(
    restaurant: Restaurant,
    user: User | None = None,
    min_prep_minutes: int | None = None,
) -> RestaurantRead:
    distance_km: float | None = None
    eta_mins: int | None = None
    if user is not None:
        ref_lat, ref_lng = _reference_coords(user, restaurant.city)
        distance_km = haversine_km(ref_lat, ref_lng, restaurant.lat, restaurant.lng)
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
    exclude_allergens: list[str] | None = None,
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
    dish_conditions = []
    if max_price is not None:
        dish_conditions.append(Dish.price <= max_price)
    effective_user_diet = effective_diet(user, diet)
    if effective_user_diet is not None:
        dish_conditions.extend(_diet_conditions(effective_user_diet))
    for allergen in effective_allergens(user, exclude_allergens):
        dish_conditions.append(not_(_allergen_contains(allergen)))

    if query:
        pattern = f"%{query.strip().lower()}%"
        # Keep dish name, diet, and max_price on the same Dish row.
        matching_dish_stmt = select(Dish.restaurant_id).where(
            func.lower(Dish.name).like(pattern), *dish_conditions
        )
        name_or_cuisine = (
            func.lower(Restaurant.name).like(pattern)
            | func.lower(Restaurant.cuisine).like(pattern)
        )
        if dish_conditions:
            any_dish_stmt = select(Dish.restaurant_id).where(*dish_conditions)
            stmt = stmt.where(
                (name_or_cuisine & Restaurant.id.in_(any_dish_stmt))
                | Restaurant.id.in_(matching_dish_stmt)
            )
        else:
            stmt = stmt.where(name_or_cuisine | Restaurant.id.in_(matching_dish_stmt))
    elif dish_conditions:
        dish_stmt = select(Dish.restaurant_id).where(*dish_conditions)
        stmt = stmt.where(Restaurant.id.in_(dish_stmt))
    if min_rating is not None:
        stmt = stmt.where(Restaurant.rating >= min_rating)
    if max_price_band is not None:
        stmt = stmt.where(Restaurant.price_band <= max_price_band)
    if open_only:
        stmt = stmt.where(Restaurant.is_open.is_(True))

    # ETA depends on user coordinates, so only compute it in Python when the
    # caller actually filters or sorts by it. Otherwise sort and paginate in SQL.
    if max_eta_mins is not None or sort_by == "eta":
        restaurants = list((await session.exec(stmt)).all())
        if not restaurants:
            return []
        min_prep_map = await _get_min_prep_map(session, [r.id for r in restaurants])
        items = [
            _build_restaurant_read(r, user=user, min_prep_minutes=min_prep_map.get(r.id))
            for r in restaurants
        ]
        if sort_by == "eta":
            sort_key = lambda item: (
                item.eta_mins if item.eta_mins is not None else 10_000,
                -item.rating,
            )
        elif sort_by == "price_band":
            sort_key = lambda item: (item.price_band, -item.rating)
        else:
            sort_key = lambda item: (-item.rating, item.name)
        return _filter_sort_paginate_by_eta(
            items,
            max_eta_mins=max_eta_mins,
            sort_key=sort_key,
            offset=offset,
            limit=limit,
        )

    if sort_by == "price_band":
        stmt = stmt.order_by(Restaurant.price_band, Restaurant.rating.desc(), Restaurant.id)
    else:
        stmt = stmt.order_by(Restaurant.rating.desc(), Restaurant.name, Restaurant.id)
    stmt = stmt.limit(limit).offset(offset)
    restaurants = list((await session.exec(stmt)).all())
    if not restaurants:
        return []
    min_prep_map = await _get_min_prep_map(session, [r.id for r in restaurants])
    return [
        _build_restaurant_read(r, user=user, min_prep_minutes=min_prep_map.get(r.id))
        for r in restaurants
    ]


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
    effective_user_diet = effective_diet(user, diet)
    if effective_user_diet is not None:
        for condition in _diet_conditions(effective_user_diet):
            stmt = stmt.where(condition)
    for allergen in effective_allergens(user, exclude_allergens):
        stmt = stmt.where(not_(_allergen_contains(allergen)))

    dishes = list((await session.exec(stmt.order_by(Dish.price, Dish.name))).all())

    ref_coords = _reference_coords(user, restaurant.city) if user is not None else None
    filtered = [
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
            eta_mins=(
                dish.prep_minutes
                + estimate_travel_mins(
                    haversine_km(ref_coords[0], ref_coords[1], restaurant.lat, restaurant.lng)
                )
            )
            if ref_coords is not None
            else None,
        )
        for dish in dishes
    ]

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
    effective_user_diet = effective_diet(user, diet)
    if effective_user_diet is not None:
        for condition in _diet_conditions(effective_user_diet):
            stmt = stmt.where(condition)
    blocked_allergens = effective_allergens(user, exclude_allergens)
    for allergen in blocked_allergens:
        stmt = stmt.where(not_(_allergen_contains(allergen)))

    if user is not None and (
        not effective_city or effective_city.strip().lower() == user.city.strip().lower()
    ):
        ref_lat, ref_lng = user.lat, user.lng
    else:
        ref_lat, ref_lng = resolve_city_coords(effective_city or "Bengaluru")

    def to_read(dish: Dish, restaurant: Restaurant) -> CatalogDishRead:
        distance_km = haversine_km(ref_lat, ref_lng, restaurant.lat, restaurant.lng)
        return CatalogDishRead(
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
            eta_mins=dish.prep_minutes + estimate_travel_mins(distance_km),
            restaurant_name=restaurant.name,
            restaurant_cuisine=restaurant.cuisine,
            restaurant_city=restaurant.city,
            restaurant_is_open=restaurant.is_open,
        )

    # ETA depends on restaurant coordinates, so only compute it for every match
    # when filtering/sorting by it; otherwise sort and paginate in SQL and
    # compute ETA only for the returned page.
    if max_eta_mins is not None or sort_by == "eta":
        rows = list((await session.exec(stmt)).all())
        items = [to_read(dish, restaurant) for dish, restaurant in rows]
        if sort_by == "eta":
            sort_key = lambda item: (
                item.eta_mins if item.eta_mins is not None else 10_000,
                -item.rating,
            )
        elif sort_by == "price":
            sort_key = lambda item: (item.price, -item.rating, item.name)
        else:
            sort_key = lambda item: (-item.rating, item.price, item.name)
        return _filter_sort_paginate_by_eta(
            items,
            max_eta_mins=max_eta_mins,
            sort_key=sort_key,
            offset=offset,
            limit=limit,
        )

    if sort_by == "price":
        stmt = stmt.order_by(Dish.price, Dish.rating.desc(), Dish.name, Dish.id)
    else:
        stmt = stmt.order_by(Dish.rating.desc(), Dish.price, Dish.name, Dish.id)
    stmt = stmt.limit(limit).offset(offset)
    rows = list((await session.exec(stmt)).all())
    return [to_read(dish, restaurant) for dish, restaurant in rows]
