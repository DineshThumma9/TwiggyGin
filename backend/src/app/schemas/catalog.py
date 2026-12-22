from sqlmodel import SQLModel

from app.models.enums import VegType


class RestaurantRead(SQLModel):
    id: str
    name: str
    city: str
    cuisine: str
    description: str
    lat: float
    lng: float
    rating: float
    open_hours: str
    is_open: bool
    price_band: int
    distance_km: float | None = None
    eta_mins: int | None = None


class DishRead(SQLModel):
    id: str
    restaurant_id: str
    name: str
    veg_type: VegType
    jain_friendly: bool
    spice_level: int
    allergens: list[str]
    price: int
    prep_minutes: int
    rating: float
    eta_mins: int | None = None


class CatalogDishRead(DishRead):
    restaurant_name: str
    restaurant_cuisine: str
    restaurant_city: str
    restaurant_is_open: bool


class MenuResponse(SQLModel):
    restaurant: RestaurantRead
    dishes: list[DishRead]
