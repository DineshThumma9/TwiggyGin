import { z } from 'zod'

import {
  allergenListSchema,
  isoDateTimeSchema,
  orderStatusSchema,
  uuidSchema,
  vegTypeSchema,
} from './common'

export const cartItemAddSchema = z.object({
  dish_id: z.string().trim().min(1).max(16),
  quantity: z.number().int().min(1).max(50).default(1),
  replace_cart: z.boolean().optional(),
})

export const cartItemUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(50),
})

export const cartItemSchema = z.object({
  id: uuidSchema,
  restaurant_id: z.string(),
  dish_id: z.string(),
  dish_name: z.string(),
  veg_type: vegTypeSchema,
  jain_friendly: z.boolean(),
  spice_level: z.number().int().min(0).max(5),
  allergens: allergenListSchema,
  unit_price: z.number().int().positive(),
  quantity: z.number().int().positive(),
  line_total: z.number().int().positive(),
})

export const cartSchema = z.object({
  restaurant_id: z.string().nullable(),
  restaurant_name: z.string().nullable(),
  items: z.array(cartItemSchema),
  item_count: z.number().int().nonnegative(),
  total_amount: z.number().int().nonnegative(),
  eta_mins: z.number().int().nullable(),
})

export const orderPreviewSchema = z.object({
  confirmation_id: uuidSchema,
  restaurant_id: z.string(),
  restaurant_name: z.string(),
  items: z.array(cartItemSchema),
  total_amount: z.number().int().positive(),
  eta_mins: z.number().int().positive(),
  requires_high_value_confirm: z.boolean(),
  high_value_threshold: z.number().int().positive(),
  expires_at: isoDateTimeSchema,
  confirmed_once: z.boolean().optional(),
})

export const placeOrderRequestSchema = z.object({
  confirmation_id: uuidSchema,
  confirm_high_value: z.boolean().default(false),
  delivery_instructions: z.string().trim().max(500).optional(),
})

export const orderItemSchema = z.object({
  id: uuidSchema,
  dish_id: z.string(),
  dish_name: z.string(),
  veg_type: vegTypeSchema,
  jain_friendly: z.boolean().default(false),
  spice_level: z.number().int().min(0).max(5),
  allergens: allergenListSchema,
  unit_price: z.number().int().positive(),
  quantity: z.number().int().positive(),
  line_total: z.number().int().positive(),
})

export const orderSchema = z.object({
  id: uuidSchema,
  restaurant_id: z.string(),
  restaurant_name: z.string(),
  restaurant_cuisine: z.string().default(''),
  delivery_instructions: z.string().default(''),
  status: orderStatusSchema,
  total_amount: z.number().int().positive(),
  eta_mins: z.number().int().positive(),
  cancelled_at: isoDateTimeSchema.nullable(),
  created_at: isoDateTimeSchema,
  items: z.array(orderItemSchema),
})

export const orderListSchema = z.array(orderSchema)

export type CartItemAdd = z.input<typeof cartItemAddSchema>
export type CartItemUpdate = z.input<typeof cartItemUpdateSchema>
export type CartItem = z.infer<typeof cartItemSchema>
export type Cart = z.infer<typeof cartSchema>
export type OrderPreview = z.infer<typeof orderPreviewSchema>
export type PlaceOrderRequest = z.input<typeof placeOrderRequestSchema>
export type OrderItem = z.infer<typeof orderItemSchema>
export type Order = z.infer<typeof orderSchema>
