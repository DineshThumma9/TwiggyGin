import type { Dish, Restaurant } from '@/api/schemas/catalog'

/**
 * Demo catalog slice generated from backend/data/twiggy_genie_v1 without modifying it.
 * IDs, names, prices, ratings, allergens and spice levels are verbatim dataset records.
 * Only presentation fields (distance_km, eta_mins) are derived for the demo city.
 */
export const demoRestaurants: Restaurant[] = [
  {
    "id": "R109",
    "name": "Urban Junction 109",
    "city": "Bengaluru",
    "cuisine": "Street Food",
    "description": "Street Food favourites in Bengaluru, cooked fresh.",
    "lat": 12.99499,
    "lng": 77.61288,
    "rating": 4.4,
    "open_hours": "10:00-23:00",
    "is_open": true,
    "price_band": 1,
    "distance_km": 1.8,
    "eta_mins": 26
  },
  {
    "id": "R001",
    "name": "Chaat Hub 1",
    "city": "Bengaluru",
    "cuisine": "South Indian",
    "description": "South Indian favourites in Bengaluru, cooked fresh.",
    "lat": 13.04221,
    "lng": 77.61355,
    "rating": 4.7,
    "open_hours": "10:00-23:00",
    "is_open": true,
    "price_band": 2,
    "distance_km": 3.1,
    "eta_mins": 31
  },
  {
    "id": "R085",
    "name": "Sweet Corner 85",
    "city": "Bengaluru",
    "cuisine": "South Indian",
    "description": "South Indian favourites in Bengaluru, cooked fresh.",
    "lat": 12.98349,
    "lng": 77.57642,
    "rating": 4.6,
    "open_hours": "10:00-23:00",
    "is_open": true,
    "price_band": 3,
    "distance_km": 3.6,
    "eta_mins": 33
  },
  {
    "id": "R019",
    "name": "Royal Co 19",
    "city": "Bengaluru",
    "cuisine": "Chinese",
    "description": "Chinese favourites in Bengaluru, cooked fresh.",
    "lat": 12.94113,
    "lng": 77.65974,
    "rating": 4.4,
    "open_hours": "10:00-23:00",
    "is_open": true,
    "price_band": 2,
    "distance_km": 2.7,
    "eta_mins": 29
  },
  {
    "id": "R073",
    "name": "Tadka Cafe 73",
    "city": "Bengaluru",
    "cuisine": "North Indian",
    "description": "North Indian favourites in Bengaluru, cooked fresh.",
    "lat": 12.91922,
    "lng": 77.58158,
    "rating": 4.6,
    "open_hours": "10:00-23:00",
    "is_open": true,
    "price_band": 3,
    "distance_km": 4.2,
    "eta_mins": 35
  },
  {
    "id": "R049",
    "name": "Chaat House 49",
    "city": "Bengaluru",
    "cuisine": "North Indian",
    "description": "North Indian favourites in Bengaluru, cooked fresh.",
    "lat": 12.97958,
    "lng": 77.51566,
    "rating": 4.1,
    "open_hours": "10:00-23:00",
    "is_open": true,
    "price_band": 1,
    "distance_km": 2.2,
    "eta_mins": 24
  },
  {
    "id": "R031",
    "name": "Biryani Express 31",
    "city": "Bengaluru",
    "cuisine": "Desserts",
    "description": "Desserts favourites in Bengaluru, cooked fresh.",
    "lat": 13.03664,
    "lng": 77.59841,
    "rating": 4.7,
    "open_hours": "10:00-23:00",
    "is_open": true,
    "price_band": 2,
    "distance_km": 2.9,
    "eta_mins": 27
  }
]

export const demoDishes: Dish[] = [
  {
    "id": "D2707",
    "restaurant_id": "R109",
    "name": "Pani Puri (Regular)",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 3,
    "allergens": [
      "gluten"
    ],
    "price": 92,
    "prep_minutes": 12,
    "rating": 4,
    "eta_mins": 26
  },
  {
    "id": "D2716",
    "restaurant_id": "R109",
    "name": "Pav Bhaji (Special)",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 3,
    "allergens": [
      "gluten",
      "dairy"
    ],
    "price": 138,
    "prep_minutes": 25,
    "rating": 4.8,
    "eta_mins": 26
  },
  {
    "id": "D2703",
    "restaurant_id": "R109",
    "name": "Bhel Puri",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 3,
    "allergens": [
      "peanut"
    ],
    "price": 138,
    "prep_minutes": 15,
    "rating": 4.5,
    "eta_mins": 26
  },
  {
    "id": "D2712",
    "restaurant_id": "R109",
    "name": "Vada Pav (Large)",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 3,
    "allergens": [
      "gluten",
      "peanut"
    ],
    "price": 92,
    "prep_minutes": 12,
    "rating": 4.3,
    "eta_mins": 26
  },
  {
    "id": "D2709",
    "restaurant_id": "R109",
    "name": "Chicken Kathi Roll (Regular)",
    "veg_type": "nonveg",
    "jain_friendly": false,
    "spice_level": 4,
    "allergens": [
      "gluten",
      "egg"
    ],
    "price": 92,
    "prep_minutes": 20,
    "rating": 4.7,
    "eta_mins": 26
  },
  {
    "id": "D0006",
    "restaurant_id": "R001",
    "name": "Medu Vada",
    "veg_type": "veg",
    "jain_friendly": true,
    "spice_level": 2,
    "allergens": [],
    "price": 343,
    "prep_minutes": 18,
    "rating": 4.7,
    "eta_mins": 31
  },
  {
    "id": "D2101",
    "restaurant_id": "R085",
    "name": "Masala Dosa",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 2,
    "allergens": [],
    "price": 272,
    "prep_minutes": 15,
    "rating": 4.6,
    "eta_mins": 33
  },
  {
    "id": "D2102",
    "restaurant_id": "R085",
    "name": "Idli Sambar",
    "veg_type": "veg",
    "jain_friendly": true,
    "spice_level": 0,
    "allergens": [],
    "price": 409,
    "prep_minutes": 12,
    "rating": 4.7,
    "eta_mins": 33
  },
  {
    "id": "D0451",
    "restaurant_id": "R019",
    "name": "Veg Hakka Noodles",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 1,
    "allergens": [
      "gluten",
      "soy"
    ],
    "price": 286,
    "prep_minutes": 15,
    "rating": 3.9,
    "eta_mins": 29
  },
  {
    "id": "D1815",
    "restaurant_id": "R073",
    "name": "Kadai Paneer (Regular)",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 4,
    "allergens": [
      "dairy"
    ],
    "price": 272,
    "prep_minutes": 10,
    "rating": 4.5,
    "eta_mins": 35
  },
  {
    "id": "D1203",
    "restaurant_id": "R049",
    "name": "Chole Bhature",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 3,
    "allergens": [
      "gluten"
    ],
    "price": 184,
    "prep_minutes": 30,
    "rating": 4.2,
    "eta_mins": 24
  },
  {
    "id": "D0751",
    "restaurant_id": "R031",
    "name": "Gulab Jamun",
    "veg_type": "veg",
    "jain_friendly": false,
    "spice_level": 1,
    "allergens": [
      "dairy",
      "gluten"
    ],
    "price": 187,
    "prep_minutes": 20,
    "rating": 4.8,
    "eta_mins": 27
  }
]

export const featuredDishId = 'D2716'

export const restaurantById = new Map(demoRestaurants.map((restaurant) => [restaurant.id, restaurant]))
export const dishById = new Map(demoDishes.map((dish) => [dish.id, dish]))

export function formatRupees(amount: number) {
  return `₹${amount.toLocaleString('en-IN')}`
}
