import { z } from 'zod'

import { allergenSchema, citySchema, dietTypeSchema, vegTypeSchema } from './common'

export const restaurantSortSchema = z.enum(['rating', 'eta', 'price_band'])
export const dishSortSchema = z.enum(['rating', 'price', 'eta'])

export const restaurantSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  cuisine: z.string(),
  description: z.string(),
  lat: z.number(),
  lng: z.number(),
  rating: z.number(),
  open_hours: z.string(),
  is_open: z.boolean(),
  price_band: z.number().int().min(1).max(4),
  distance_km: z.number().nullable(),
  eta_mins: z.number().int().nullable(),
})

export const restaurantListSchema = z.array(restaurantSchema)

export const dishSchema = z.object({
  id: z.string(),
  restaurant_id: z.string(),
  name: z.string(),
  veg_type: vegTypeSchema,
  jain_friendly: z.boolean(),
  spice_level: z.number().int().min(0).max(5),
  allergens: z.array(allergenSchema),
  price: z.number().int().positive(),
  prep_minutes: z.number().int().positive(),
  rating: z.number(),
  eta_mins: z.number().int().nullable(),
})

export const catalogDishSchema = dishSchema.extend({
  restaurant_name: z.string(),
  restaurant_cuisine: z.string(),
  restaurant_city: z.string(),
  restaurant_is_open: z.boolean(),
})

export const catalogDishListSchema = z.array(catalogDishSchema)

export const menuResponseSchema = z.object({
  restaurant: restaurantSchema,
  dishes: z.array(dishSchema),
})

export const restaurantSearchParamsSchema = z.object({
  city: citySchema.optional(),
  cuisine: z.string().trim().min(1).max(100).optional(),
  q: z.string().trim().max(200).optional(),
  min_rating: z.number().min(0).max(5).optional(),
  max_price_band: z.number().int().min(1).max(4).optional(),
  open_only: z.boolean().optional(),
  diet: dietTypeSchema.optional(),
  max_price: z.number().int().positive().optional(),
  max_eta_mins: z.number().int().positive().optional(),
  sort_by: restaurantSortSchema.optional(),
  limit: z.number().int().min(1).max(120).optional(),
  offset: z.number().int().min(0).optional(),
})

export const menuQuerySchema = z.object({
  veg_type: vegTypeSchema.optional(),
  jain_only: z.boolean().optional(),
  diet: dietTypeSchema.optional(),
  exclude_allergen: z.array(allergenSchema).optional(),
  max_price: z.number().int().positive().optional(),
  min_spice: z.number().int().min(0).max(5).optional(),
  max_spice: z.number().int().min(0).max(5).optional(),
  q: z.string().trim().max(200).optional(),
})

export const dishSearchParamsSchema = z.object({
  city: citySchema.optional(),
  q: z.string().trim().max(200).optional(),
  veg_type: vegTypeSchema.optional(),
  jain_only: z.boolean().optional(),
  diet: dietTypeSchema.optional(),
  exclude_allergen: z.array(allergenSchema).optional(),
  max_price: z.number().int().positive().optional(),
  min_rating: z.number().min(0).max(5).optional(),
  min_spice: z.number().int().min(0).max(5).optional(),
  max_spice: z.number().int().min(0).max(5).optional(),
  max_eta_mins: z.number().int().positive().optional(),
  open_only: z.boolean().optional(),
  sort_by: dishSortSchema.optional(),
  limit: z.number().int().min(1).max(120).optional(),
  offset: z.number().int().min(0).optional(),
})

export type RestaurantSort = z.infer<typeof restaurantSortSchema>
export type DishSort = z.infer<typeof dishSortSchema>
export type Restaurant = z.infer<typeof restaurantSchema>
export type Dish = z.infer<typeof dishSchema>
export type CatalogDish = z.infer<typeof catalogDishSchema>
export type MenuResponse = z.infer<typeof menuResponseSchema>
export type RestaurantSearchParams = z.input<typeof restaurantSearchParamsSchema>
export type MenuQuery = z.input<typeof menuQuerySchema>
export type DishSearchParams = z.input<typeof dishSearchParamsSchema>
