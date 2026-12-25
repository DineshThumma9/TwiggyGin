import httpx
import pytest

from app.db import get_session
from app.main import app
from app.models import VegType
from tests.factories import make_dish, make_restaurant, persist


@pytest.fixture
def wired_app(db_factory):
    async def override_get_session():
        async with db_factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_get_session
    try:
        yield app
    finally:
        app.dependency_overrides.clear()


async def _seed_catalog(session):
    r_open = await persist(
        session,
        make_restaurant(
            id="R001",
            name="Spice Garden",
            city="Bengaluru",
            cuisine="South Indian",
            rating=4.7,
            is_open=True,
        ),
    )
    r_north = await persist(
        session,
        make_restaurant(
            id="R002",
            name="Punjab Rasoi",
            city="Bengaluru",
            cuisine="North Indian",
            rating=4.2,
            is_open=True,
        ),
    )
    r_closed = await persist(
        session,
        make_restaurant(
            id="R003",
            name="Midnight Kitchen",
            city="Bengaluru",
            cuisine="North Indian",
            rating=4.9,
            is_open=False,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D001",
            restaurant_id=r_open.id,
            name="Masala Dosa",
            veg_type=VegType.VEG,
            jain_friendly=True,
            allergens=[],
            price=180,
            rating=4.8,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D002",
            restaurant_id=r_open.id,
            name="Peanut Chutney Idli",
            veg_type=VegType.VEG,
            jain_friendly=False,
            allergens=["peanut"],
            price=120,
            rating=4.5,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D003",
            restaurant_id=r_north.id,
            name="Butter Chicken",
            veg_type=VegType.NONVEG,
            jain_friendly=False,
            allergens=["dairy"],
            price=380,
            rating=4.4,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D004",
            restaurant_id=r_closed.id,
            name="Late Night Biryani",
            veg_type=VegType.NONVEG,
            jain_friendly=False,
            allergens=[],
            price=250,
            rating=4.9,
        ),
    )


async def test_restaurants_search_and_filters(wired_app, session):
    await _seed_catalog(session)
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        by_name = await client.get("/api/restaurants", params={"city": "Bengaluru", "q": "spice", "open_only": True})
        assert by_name.status_code == 200
        assert [r["id"] for r in by_name.json()] == ["R001"]

        by_cuisine = await client.get("/api/restaurants", params={"city": "Bengaluru", "q": "north", "open_only": True})
        assert [r["id"] for r in by_cuisine.json()] == ["R002"]

        by_dish = await client.get("/api/restaurants", params={"city": "Bengaluru", "q": "dosa", "open_only": True})
        assert [r["id"] for r in by_dish.json()] == ["R001"]

        jain_only = await client.get("/api/restaurants", params={"city": "Bengaluru", "diet": "jain", "open_only": True})
        assert [r["id"] for r in jain_only.json()] == ["R001"]

        under_200 = await client.get("/api/restaurants", params={"city": "Bengaluru", "max_price": 200, "open_only": True})
        assert [r["id"] for r in under_200.json()] == ["R001"]

        top_rated = await client.get("/api/restaurants", params={"city": "Bengaluru", "min_rating": 4.5, "open_only": True})
        assert [r["id"] for r in top_rated.json()] == ["R001"]


async def test_restaurant_detail_and_menu_endpoints(wired_app, session):
    await _seed_catalog(session)
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        missing = await client.get("/api/restaurants/NOPE")
        assert missing.status_code == 404

        missing_menu = await client.get("/api/restaurants/NOPE/menu")
        assert missing_menu.status_code == 404

        closed_detail = await client.get("/api/restaurants/R003")
        assert closed_detail.status_code == 200
        assert closed_detail.json()["is_open"] is False

        menu = await client.get("/api/restaurants/R001/menu", params={"jain_only": True})
        assert menu.status_code == 200
        payload = menu.json()
        assert payload["restaurant"]["id"] == "R001"
        assert [d["id"] for d in payload["dishes"]] == ["D001"]

        peanut_free = await client.get(
            "/api/restaurants/R001/menu",
            params={"exclude_allergen": ["peanut"]},
        )
        assert [d["id"] for d in peanut_free.json()["dishes"]] == ["D001"]


async def test_dishes_search_matches_dish_restaurant_and_cuisine(wired_app, session):
    await _seed_catalog(session)
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        by_dish = await client.get("/api/dishes", params={"city": "Bengaluru", "q": "dosa"})
        assert by_dish.status_code == 200
        assert [d["id"] for d in by_dish.json()] == ["D001"]

        by_restaurant = await client.get("/api/dishes", params={"city": "Bengaluru", "q": "punjab"})
        assert [d["id"] for d in by_restaurant.json()] == ["D003"]

        by_cuisine = await client.get(
            "/api/dishes",
            params={"city": "Bengaluru", "q": "south indian", "exclude_allergen": ["peanut"]},
        )
        assert [d["id"] for d in by_cuisine.json()] == ["D001"]

        # Closed restaurant dishes are excluded by default (open_only=True)
        biryani = await client.get("/api/dishes", params={"city": "Bengaluru", "q": "biryani"})
        assert biryani.json() == []


async def test_search_restaurants_combines_dish_name_diet_and_price_on_same_row(wired_app, session):
    r_mixed = await persist(
        session,
        make_restaurant(
            id="R101",
            name="Royal Kitchen",
            city="Bengaluru",
            cuisine="North Indian",
            rating=4.5,
            is_open=True,
        ),
    )
    r_match = await persist(
        session,
        make_restaurant(
            id="R102",
            name="Green Bowl",
            city="Bengaluru",
            cuisine="South Indian",
            rating=4.3,
            is_open=True,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D101",
            restaurant_id=r_mixed.id,
            name="Chicken Biryani",
            veg_type=VegType.NONVEG,
            price=400,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D102",
            restaurant_id=r_mixed.id,
            name="Papad",
            veg_type=VegType.VEG,
            price=50,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D103",
            restaurant_id=r_match.id,
            name="Veg Biryani",
            veg_type=VegType.VEG,
            price=180,
        ),
    )

    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.get(
            "/api/restaurants",
            params={"city": "Bengaluru", "q": "biryani", "diet": "veg", "max_price": 200},
        )
        assert resp.status_code == 200
        assert [r["id"] for r in resp.json()] == ["R102"]


async def test_cross_city_eta_uses_target_city_coords(wired_app, session):
    from app.security import create_access_token
    from tests.factories import make_user

    user = await persist(session, make_user(city="Bengaluru"))
    delhi_rest = await persist(
        session,
        make_restaurant(
            id="R201",
            name="Delhi Dosa",
            city="Delhi",
            cuisine="South Indian",
            lat=28.62,
            lng=77.21,
            is_open=True,
        ),
    )
    await persist(
        session,
        make_dish(
            id="D201",
            restaurant_id=delhi_rest.id,
            name="Delhi Masala Dosa",
            veg_type=VegType.VEG,
            prep_minutes=15,
        ),
    )

    token = create_access_token(user.id)
    headers = {"Authorization": f"Bearer {token}"}
    transport = httpx.ASGITransport(app=wired_app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        restaurants = (
            await client.get("/api/restaurants", params={"city": "Delhi"}, headers=headers)
        ).json()
        assert len(restaurants) == 1
        assert restaurants[0]["eta_mins"] < 60

        dishes = (
            await client.get("/api/dishes", params={"city": "Delhi"}, headers=headers)
        ).json()
        assert len(dishes) == 1
        assert dishes[0]["eta_mins"] < 60

        menu = (
            await client.get(f"/api/restaurants/{delhi_rest.id}/menu", headers=headers)
        ).json()
        assert menu["restaurant"]["eta_mins"] < 60
        assert menu["dishes"][0]["eta_mins"] < 60
