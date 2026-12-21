from fastapi import APIRouter, Depends, Query
from sqlmodel.ext.asyncio.session import AsyncSession

from app.db import get_session
from app.deps import get_optional_user
from app.models import DietType, User, VegType
from app.schemas import MenuResponse, RestaurantRead
from app.services import get_menu, get_restaurant, search_restaurants

router = APIRouter(prefix="/api/restaurants", tags=["catalog"])


@router.get("", response_model=list[RestaurantRead])
async def list_restaurants(
    city: str | None = None,
    cuisine: str | None = None,
    q: str | None = None,
    min_rating: float | None = Query(default=None, ge=0.0, le=5.0),
    max_price_band: int | None = Query(default=None, ge=1, le=4),
    open_only: bool = False,
    diet: DietType | None = None,
    max_price: int | None = Query(default=None, gt=0),
    max_eta_mins: int | None = Query(default=None, gt=0),
    sort_by: str = Query(default="rating", pattern="^(rating|eta|price_band)$"),
    limit: int = Query(default=20, ge=1, le=120),
    offset: int = Query(default=0, ge=0),
    user: User | None = Depends(get_optional_user),
    session: AsyncSession = Depends(get_session),
) -> list[RestaurantRead]:
    return await search_restaurants(
        session,
        user=user,
        city=city,
        cuisine=cuisine,
        query=q,
        min_rating=min_rating,
        max_price_band=max_price_band,
        open_only=open_only,
        diet=diet,
        max_price=max_price,
        max_eta_mins=max_eta_mins,
        sort_by=sort_by,
        limit=limit,
        offset=offset,
    )


@router.get("/{restaurant_id}", response_model=RestaurantRead)
async def read_restaurant(
    restaurant_id: str,
    user: User | None = Depends(get_optional_user),
    session: AsyncSession = Depends(get_session),
) -> RestaurantRead:
    return await get_restaurant(session, restaurant_id, user=user)


@router.get("/{restaurant_id}/menu", response_model=MenuResponse)
async def read_restaurant_menu(
    restaurant_id: str,
    veg_type: VegType | None = None,
    jain_only: bool = False,
    diet: DietType | None = None,
    exclude_allergen: list[str] | None = Query(default=None),
    max_price: int | None = Query(default=None, gt=0),
    min_spice: int | None = Query(default=None, ge=0, le=5),
    max_spice: int | None = Query(default=None, ge=0, le=5),
    q: str | None = None,
    user: User | None = Depends(get_optional_user),
    session: AsyncSession = Depends(get_session),
) -> MenuResponse:
    return await get_menu(
        session,
        restaurant_id,
        user=user,
        veg_type=veg_type,
        jain_only=jain_only,
        diet=diet,
        exclude_allergens=exclude_allergen,
        max_price=max_price,
        min_spice=min_spice,
        max_spice=max_spice,
        query=q,
    )
