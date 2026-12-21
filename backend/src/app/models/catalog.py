from pydantic import field_validator
from sqlalchemy import Column, Enum as SAEnum, JSON
from sqlmodel import Field, Relationship, SQLModel

from app.models.enums import VegType, normalize_allergens


class RestaurantBase(SQLModel):
    id: str = Field(primary_key=True, max_length=16)
    name: str = Field(index=True, max_length=200)
    city: str = Field(index=True, max_length=100)
    cuisine: str = Field(index=True, max_length=100)
    description: str = Field(default="")
    lat: float = Field(ge=-90.0, le=90.0)
    lng: float = Field(ge=-180.0, le=180.0)
    rating: float = Field(ge=0.0, le=5.0)
    open_hours: str = Field(max_length=32)
    is_open: bool = Field(default=True, index=True)
    price_band: int = Field(ge=1, le=4)


class Restaurant(RestaurantBase, table=True):
    __tablename__ = "restaurants"

    dishes: list["Dish"] = Relationship(back_populates="restaurant")


class DishBase(SQLModel):
    id: str = Field(primary_key=True, max_length=16)
    restaurant_id: str = Field(foreign_key="restaurants.id", index=True, max_length=16)
    name: str = Field(index=True, max_length=200)
    veg_type: VegType = Field(
        sa_column=Column(
            SAEnum(
                VegType,
                name="veg_type",
                values_callable=lambda cls: [m.value for m in cls],
            ),
            nullable=False,
            index=True,
        ),
    )
    jain_friendly: bool = Field(default=False, index=True)
    spice_level: int = Field(ge=0, le=5, index=True)
    allergens: list[str] = Field(default_factory=list, sa_column=Column(JSON, nullable=False))
    price: int = Field(gt=0, index=True)
    prep_minutes: int = Field(gt=0)
    rating: float = Field(ge=0.0, le=5.0)

    @field_validator("allergens", mode="before")
    @classmethod
    def clean_allergens(cls, value: list[str] | None) -> list[str]:
        return normalize_allergens(value)


class Dish(DishBase, table=True):
    __tablename__ = "dishes"

    restaurant: Restaurant = Relationship(back_populates="dishes")
