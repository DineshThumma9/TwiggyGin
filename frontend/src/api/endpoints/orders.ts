import { apiRequest, type ApiCallOptions } from '../http'
import {
  orderListSchema,
  orderPreviewSchema,
  orderSchema,
  placeOrderRequestSchema,
  type PlaceOrderRequest,
} from '../schemas/commerce'

export function previewOrder(options: ApiCallOptions = {}) {
  return apiRequest(orderPreviewSchema, '/api/orders/preview', {
    ...options,
    method: 'POST',
  })
}

export function placeOrder(payload: PlaceOrderRequest, options: ApiCallOptions = {}) {
  const body = placeOrderRequestSchema.parse(payload)
  return apiRequest(orderSchema, '/api/orders', {
    ...options,
    method: 'POST',
    body,
  })
}

export function listOrders(options: ApiCallOptions = {}) {
  return apiRequest(orderListSchema, '/api/orders', options)
}

export function getOrder(orderId: string, options: ApiCallOptions = {}) {
  return apiRequest(orderSchema, `/api/orders/${encodeURIComponent(orderId)}`, options)
}

export function cancelOrder(orderId: string, options: ApiCallOptions = {}) {
  return apiRequest(orderSchema, `/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    ...options,
    method: 'POST',
  })
}
