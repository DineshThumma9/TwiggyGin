import { apiRequest, type ApiCallOptions } from '../http'
import {
  catalogDishListSchema,
  dishSearchParamsSchema,
  menuQuerySchema,
  menuResponseSchema,
  restaurantListSchema,
  restaurantSchema,
  restaurantSearchParamsSchema,
  type DishSearchParams,
  type MenuQuery,
  type RestaurantSearchParams,
} from '../schemas/catalog'

export function searchRestaurants(
  params: RestaurantSearchParams = {},
  options: ApiCallOptions = {},
) {
  const query = restaurantSearchParamsSchema.parse(params)
  return apiRequest(restaurantListSchema, '/api/restaurants', { ...options, query })
}

export function getRestaurant(restaurantId: string, options: ApiCallOptions = {}) {
  return apiRequest(
    restaurantSchema,
    `/api/restaurants/${encodeURIComponent(restaurantId)}`,
    options,
  )
}

export function getMenu(
  restaurantId: string,
  params: MenuQuery = {},
  options: ApiCallOptions = {},
) {
  const query = menuQuerySchema.parse(params)
  return apiRequest(
    menuResponseSchema,
    `/api/restaurants/${encodeURIComponent(restaurantId)}/menu`,
    { ...options, query },
  )
}

export function searchDishes(params: DishSearchParams = {}, options: ApiCallOptions = {}) {
  const query = dishSearchParamsSchema.parse(params)
  return apiRequest(catalogDishListSchema, '/api/dishes', { ...options, query })
}
