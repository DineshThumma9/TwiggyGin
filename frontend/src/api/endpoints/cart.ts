import { apiRequest, type ApiCallOptions } from '../http'
import {
  cartItemAddSchema,
  cartItemUpdateSchema,
  cartSchema,
  type CartItemAdd,
  type CartItemUpdate,
} from '../schemas/commerce'

export function getCart(options: ApiCallOptions = {}) {
  return apiRequest(cartSchema, '/api/cart', options)
}

export function addToCart(payload: CartItemAdd, options: ApiCallOptions = {}) {
  const body = cartItemAddSchema.parse(payload)
  return apiRequest(cartSchema, '/api/cart/items', {
    ...options,
    method: 'POST',
    body,
  })
}

export function updateCartItem(
  itemId: string,
  payload: CartItemUpdate,
  options: ApiCallOptions = {},
) {
  const body = cartItemUpdateSchema.parse(payload)
  return apiRequest(cartSchema, `/api/cart/items/${encodeURIComponent(itemId)}`, {
    ...options,
    method: 'PATCH',
    body,
  })
}

export function removeCartItem(itemId: string, options: ApiCallOptions = {}) {
  return apiRequest(cartSchema, `/api/cart/items/${encodeURIComponent(itemId)}`, {
    ...options,
    method: 'DELETE',
  })
}

export function clearCart(options: ApiCallOptions = {}) {
  return apiRequest(cartSchema, '/api/cart', {
    ...options,
    method: 'DELETE',
  })
}
