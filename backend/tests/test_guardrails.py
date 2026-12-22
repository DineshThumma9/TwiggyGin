import pytest

from app.exceptions import GuardrailError
from app.models import DietType, Dish, Restaurant, User, VegType
from app.services.guardrails import (
    check_diet_allowed,
    ensure_restaurant_open,
    estimate_travel_mins,
    find_allergen_conflicts,
    haversine_km,
    resolve_city_coords,
    validate_dish_for_user,
)


def make_dish(
    *,
    name: str = "Dish",
    veg_type: VegType = VegType.VEG,
    jain_friendly: bool = True,
    allergens: list[str] | None = None,
) -> Dish:
    return Dish(
        id="D1",
        restaurant_id="R1",
        name=name,
        veg_type=veg_type,
        jain_friendly=jain_friendly,
        spice_level=2,
        allergens=allergens or [],
        price=200,
        prep_minutes=10,
        rating=4.5,
    )


def make_user(*, diet: DietType, allergens: list[str] | None = None) -> User:
    return User(
        email="test@example.com",
        password_hash="hash",
        city="Bengaluru",
        address="",
        lat=12.9716,
        lng=77.5946,
        diet=diet,
        allergens=allergens or [],
        default_budget=500,
    )


def test_resolve_city_coords_and_haversine():
    assert resolve_city_coords("bengaluru") == (12.9716, 77.5946)
    assert resolve_city_coords("unknown-city") == (12.9716, 77.5946)
    assert resolve_city_coords("Mumbai", 19.0, 72.0) == (19.0, 72.0)
    assert haversine_km(12.9716, 77.5946, 12.9716, 77.5946) == 0.0
    assert haversine_km(12.9716, 77.5946, 19.0760, 72.8777) > 800


def test_estimate_travel_mins_has_five_minute_floor():
    assert estimate_travel_mins(0) == 5
    assert estimate_travel_mins(1.25) == 5
    assert estimate_travel_mins(1.26) == 6


def test_ensure_restaurant_open_rejects_closed_and_accepts_open():
    restaurant = Restaurant(
        id="R1",
        name="Closed Kitchen",
        city="Bengaluru",
        cuisine="Indian",
        description="",
        lat=12.9716,
        lng=77.5946,
        rating=4.0,
        open_hours="09:00-23:00",
        is_open=False,
        price_band=2,
    )
    with pytest.raises(GuardrailError) as exc:
        ensure_restaurant_open(restaurant)
    assert exc.value.code == "restaurant_closed"

    restaurant.is_open = True
    ensure_restaurant_open(restaurant)


@pytest.mark.parametrize(
    ("diet", "veg_type", "jain_friendly", "allergens", "expected"),
    [
        (DietType.NONVEG, VegType.NONVEG, False, ["peanut"], True),
        (DietType.NONVEG, VegType.VEG, True, [], True),
        (DietType.EGGETARIAN, VegType.VEG, True, [], True),
        (DietType.EGGETARIAN, VegType.EGG, False, [], True),
        (DietType.EGGETARIAN, VegType.NONVEG, True, [], False),
        (DietType.VEG, VegType.VEG, True, [], True),
        (DietType.VEG, VegType.EGG, False, [], False),
        (DietType.VEG, VegType.NONVEG, True, [], False),
        (DietType.VEG, VegType.VEG, True, ["egg"], False),
        (DietType.JAIN, VegType.VEG, True, [], True),
        (DietType.JAIN, VegType.VEG, False, [], False),
        (DietType.JAIN, VegType.EGG, True, [], False),
        (DietType.JAIN, VegType.VEG, True, ["egg"], False),
    ],
)
def test_check_diet_allowed_matches_rules(
    diet: DietType,
    veg_type: VegType,
    jain_friendly: bool,
    allergens: list[str],
    expected: bool,
):
    dish = make_dish(veg_type=veg_type, jain_friendly=jain_friendly, allergens=allergens)
    assert check_diet_allowed(diet, dish) is expected


def test_find_allergen_conflicts_normalizes_aliases_and_sorts():
    conflicts = find_allergen_conflicts(
        ["Peanuts", "Tree nut", "dairy"],
        ["groundnut", "tree_nut", "gluten"],
    )
    assert conflicts == ["peanut", "tree_nut"]


def test_validate_dish_for_user_raises_allergen_before_diet():
    dish = make_dish(veg_type=VegType.NONVEG, allergens=["peanut"])
    user = make_user(diet=DietType.VEG, allergens=["peanuts"])

    with pytest.raises(GuardrailError) as exc:
        validate_dish_for_user(user, dish)
    assert exc.value.code == "allergen_conflict"


def test_validate_dish_for_user_raises_diet_violation():
    dish = make_dish(veg_type=VegType.NONVEG)
    user = make_user(diet=DietType.VEG)

    with pytest.raises(GuardrailError) as exc:
        validate_dish_for_user(user, dish)
    assert exc.value.code == "diet_violation"


def test_validate_dish_for_user_allows_safe_dish():
    dish = make_dish(veg_type=VegType.VEG, allergens=["dairy"])
    user = make_user(diet=DietType.JAIN, allergens=["peanut"])
    validate_dish_for_user(user, dish)
