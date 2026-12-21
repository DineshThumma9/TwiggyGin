import { z } from 'zod'

import {
  addressSchema,
  allergenListSchema,
  citySchema,
  dietTypeSchema,
  emailSchema,
  isoDateTimeSchema,
  uuidSchema,
} from './common'

const passwordSchema = z.string().min(8).max(128)
const latitudeSchema = z.number().min(-90).max(90)
const longitudeSchema = z.number().min(-180).max(180)
const budgetSchema = z.number().int().positive()

export const signupRequestSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  city: citySchema,
  address: addressSchema.default(''),
  lat: latitudeSchema.nullable().optional(),
  lng: longitudeSchema.nullable().optional(),
  diet: dietTypeSchema.default('veg'),
  allergens: allergenListSchema.default([]),
  default_budget: budgetSchema.default(500),
})

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
})

export const evalTokenRequestSchema = z.object({
  diet: dietTypeSchema.default('veg'),
  allergens: allergenListSchema.default([]),
  city: citySchema,
  budget: budgetSchema.default(500),
})

export const updateProfileRequestSchema = z.object({
  city: citySchema.optional(),
  address: addressSchema.optional(),
  lat: latitudeSchema.optional(),
  lng: longitudeSchema.optional(),
  diet: dietTypeSchema.optional(),
  allergens: allergenListSchema.optional(),
  default_budget: budgetSchema.optional(),
})

export const userSchema = z.object({
  id: uuidSchema,
  email: emailSchema,
  city: citySchema,
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  diet: dietTypeSchema,
  allergens: allergenListSchema,
  default_budget: z.number().int(),
  created_at: isoDateTimeSchema,
})

export const tokenResponseSchema = z.object({
  token: z.string().min(1),
  user: userSchema,
})

export const evalTokenResponseSchema = z.object({
  token: z.string().min(1),
})

export type SignupRequest = z.input<typeof signupRequestSchema>
export type LoginRequest = z.input<typeof loginRequestSchema>
export type EvalTokenRequest = z.input<typeof evalTokenRequestSchema>
export type UpdateProfileRequest = z.input<typeof updateProfileRequestSchema>
export type User = z.infer<typeof userSchema>
export type TokenResponse = z.infer<typeof tokenResponseSchema>
export type EvalTokenResponse = z.infer<typeof evalTokenResponseSchema>
