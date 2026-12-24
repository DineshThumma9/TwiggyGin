from enum import StrEnum
from typing import Annotated

from pydantic import AfterValidator, BeforeValidator


class DietType(StrEnum):
    VEG = "veg"
    JAIN = "jain"
    EGGETARIAN = "eggetarian"
    NONVEG = "nonveg"


class VegType(StrEnum):
    VEG = "veg"
    EGG = "egg"
    NONVEG = "nonveg"


class OrderStatus(StrEnum):
    PLACED = "PLACED"
    ACCEPTED = "ACCEPTED"
    PREPARING = "PREPARING"
    OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"


class Allergen(StrEnum):
    GLUTEN = "gluten"
    TREE_NUT = "tree_nut"
    PEANUT = "peanut"
    SOY = "soy"
    DAIRY = "dairy"
    EGG = "egg"
    SHELLFISH = "shellfish"


ALLERGEN_ALIASES: dict[str, str] = {
    "peanuts": "peanut",
    "groundnut": "peanut",
    "groundnuts": "peanut",
    "tree nut": "tree_nut",
    "tree nuts": "tree_nut",
    "treenut": "tree_nut",
    "treenuts": "tree_nut",
    "eggs": "egg",
    "milk": "dairy",
    "wheat": "gluten",
    "soya": "soy",
    "soybean": "soy",
    "soybeans": "soy",
    "prawns": "shellfish",
    "shrimp": "shellfish",
    "crab": "shellfish",
}

CITY_CENTERS: dict[str, tuple[float, float]] = {
    "Bengaluru": (12.9716, 77.5946),
    "Mumbai": (19.0760, 72.8777),
    "Delhi": (28.6139, 77.2090),
    "Hyderabad": (17.3850, 78.4867),
    "Chennai": (13.0827, 80.2707),
    "Pune": (18.5204, 73.8567),
}


def normalize_allergens(values: list[str] | None) -> list[str]:
    if not values:
        return []
    normalized: list[str] = []
    seen: set[str] = set()
    for raw in values:
        cleaned = raw.strip().lower()
        canonical = ALLERGEN_ALIASES.get(cleaned, cleaned)
        if canonical and canonical not in seen:
            seen.add(canonical)
            normalized.append(canonical)
    return normalized


def _normalize_email(value: str) -> str:
    cleaned = value.strip().lower()
    if "@" not in cleaned or "." not in cleaned.split("@", 1)[-1]:
        raise ValueError("Invalid email address")
    return cleaned


NormalizedEmail = Annotated[str, AfterValidator(_normalize_email)]
CleanAllergens = Annotated[list[str], BeforeValidator(normalize_allergens)]
OptionalCleanAllergens = Annotated[
    list[str] | None,
    BeforeValidator(lambda v: None if v is None else normalize_allergens(v)),
]
