import { z } from 'zod'

export const uuidSchema = z.uuid()
export const isoDateTimeSchema = z.iso.datetime({ offset: true })

export const dietTypeSchema = z.enum(['veg', 'jain', 'eggetarian', 'nonveg'])
export const vegTypeSchema = z.enum(['veg', 'egg', 'nonveg'])
export const orderStatusSchema = z.enum([
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
])
export const allergenSchema = z.enum([
  'gluten',
  'tree_nut',
  'peanut',
  'soy',
  'dairy',
  'egg',
  'shellfish',
])

export const emailSchema = z.string().trim().toLowerCase().email().max(255)
export const citySchema = z.string().trim().min(1).max(100)
export const addressSchema = z.string().trim().max(500)
export const allergenListSchema = z.array(allergenSchema)

export type DietType = z.infer<typeof dietTypeSchema>
export type VegType = z.infer<typeof vegTypeSchema>
export type OrderStatus = z.infer<typeof orderStatusSchema>
export type Allergen = z.infer<typeof allergenSchema>
