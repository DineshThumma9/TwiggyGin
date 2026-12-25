import math

from app.exceptions import GuardrailError
from app.models import CITY_CENTERS, DietType, Dish, Restaurant, User, VegType, normalize_allergens


def resolve_city_coords(city: str, lat: float | None = None, lng: float | None = None) -> tuple[float, float]:
    if lat is not None and lng is not None:
        return lat, lng
    for known_city, coords in CITY_CENTERS.items():
        if known_city.lower() == city.strip().lower():
            return coords
    return CITY_CENTERS["Bengaluru"]


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    earth_radius_km = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lng / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(earth_radius_km * c, 2)


def estimate_travel_mins(distance_km: float) -> int:
    # Assumes ~15 km/h city delivery speed with a 5-minute floor.
    return max(5, math.ceil(distance_km * 4))


def estimate_eta_mins(user: User, restaurant: Restaurant, prep_minutes: int) -> int:
    distance_km = haversine_km(user.lat, user.lng, restaurant.lat, restaurant.lng)
    return prep_minutes + estimate_travel_mins(distance_km)


def ensure_restaurant_open(restaurant: Restaurant) -> None:
    if not restaurant.is_open:
        raise GuardrailError(
            f"{restaurant.name} is currently closed and not accepting orders.",
            code="restaurant_closed",
        )


def check_diet_allowed(diet: DietType, dish: Dish) -> bool:
    dish_allergens = set(normalize_allergens(dish.allergens))
    has_egg_allergen = "egg" in dish_allergens

    if diet == DietType.NONVEG:
        return True
    if diet == DietType.EGGETARIAN:
        return dish.veg_type in (VegType.VEG, VegType.EGG)
    if diet == DietType.VEG:
        return dish.veg_type == VegType.VEG and not has_egg_allergen
    if diet == DietType.JAIN:
        return dish.jain_friendly and dish.veg_type == VegType.VEG and not has_egg_allergen
    return False


def find_allergen_conflicts(user_allergens: list[str], dish_allergens: list[str]) -> list[str]:
    user_set = set(normalize_allergens(user_allergens))
    dish_set = set(normalize_allergens(dish_allergens))
    return sorted(user_set & dish_set)


_DIET_STRICTNESS: dict[DietType, int] = {
    DietType.NONVEG: 0,
    DietType.EGGETARIAN: 1,
    DietType.VEG: 2,
    DietType.JAIN: 3,
}


def effective_diet(user: User | None, requested: DietType | None) -> DietType | None:
    """Apply the saved diet as a hard constraint; explicit filters may only narrow it."""
    if user is None:
        return requested
    if requested is None:
        return user.diet
    return (
        requested
        if _DIET_STRICTNESS[requested] > _DIET_STRICTNESS[user.diet]
        else user.diet
    )


def effective_allergens(
    user: User | None,
    requested: list[str] | None = None,
) -> list[str]:
    """Always exclude saved allergens and any extra allergens requested for this query."""
    merged = set(normalize_allergens(requested))
    if user is not None:
        merged.update(normalize_allergens(user.allergens))
    return sorted(merged)


def validate_dish_for_user(user: User, dish: Dish) -> None:
    conflicts = find_allergen_conflicts(user.allergens, dish.allergens)
    if conflicts:
        joined = ", ".join(conflicts)
        raise GuardrailError(
            f"Cannot add {dish.name}: contains your allergen(s): {joined}.",
            code="allergen_conflict",
        )

    if not check_diet_allowed(user.diet, dish):
        raise GuardrailError(
            f"Cannot add {dish.name}: violates your {user.diet.value} diet preference.",
            code="diet_violation",
        )
