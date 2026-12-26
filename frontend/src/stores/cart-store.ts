import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  addToCart as apiAddToCart,
  clearCart as apiClearCart,
  getCart as apiGetCart,
  removeCartItem as apiRemoveCartItem,
  updateCartItem as apiUpdateCartItem,
} from '@/api/endpoints/cart'
import {
  cancelOrder as apiCancelOrder,
  listOrders as apiListOrders,
  placeOrder as apiPlaceOrder,
  previewOrder as apiPreviewOrder,
} from '@/api/endpoints/orders'
import { isApiError } from '@/api/errors'
import type { CatalogDish, Dish } from '@/api/schemas/catalog'
import type { Cart as ServerCart, Order as ServerOrder, OrderPreview } from '@/api/schemas/commerce'
import type { Allergen, OrderStatus, VegType } from '@/api/schemas/common'
import { getStoredToken } from '@/lib/token-storage'
import { useAuthStore } from './auth-store'

export interface CartLine {
  itemId?: string
  dishId: string
  name: string
  restaurantId: string
  restaurantName: string
  cuisine: string
  unitPrice: number
  quantity: number
  vegType: VegType
  jainFriendly: boolean
  spiceLevel: number
  allergens: Allergen[]
  etaMins: number | null
}

export interface OrderItem {
  dishId: string
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
  vegType: VegType
  jainFriendly: boolean
  spiceLevel: number
  allergens: Allergen[]
  cuisine: string
}

export interface Order {
  id: string
  restaurantId: string
  restaurantName: string
  restaurantCuisine: string
  deliveryInstructions?: string
  status: OrderStatus
  totalAmount: number
  etaMins: number | null
  createdAt: string
  cancelledAt: string | null
  items: OrderItem[]
}

export interface ActionResult {
  ok: boolean
  error?: string
  code?: string
}

interface CartState {
  lines: CartLine[]
  orders: Order[]
  preview: OrderPreview | null
  isLoadingCart: boolean
  isLoadingOrders: boolean
  isSubmitting: boolean
  lastError: string | null
  fetchCart: () => Promise<void>
  fetchOrders: () => Promise<void>
  syncFromServer: () => Promise<void>
  resetLocalState: () => void
  addDish: (dish: Dish | CatalogDish, quantity?: number, options?: { replaceCart?: boolean }) => Promise<ActionResult>
  increment: (dishId: string) => Promise<ActionResult>
  decrement: (dishId: string) => Promise<ActionResult>
  removeLine: (dishId: string) => Promise<ActionResult>
  clearCart: () => Promise<ActionResult>
  previewCheckout: () => Promise<{ ok: boolean; preview?: OrderPreview; error?: string; code?: string }>
  clearPreview: () => void
  confirmCheckout: (confirmHighValue?: boolean, deliveryInstructions?: string) => Promise<{ ok: boolean; order?: Order; error?: string; code?: string }>
  placeOrder: (deliveryInstructions?: string) => Order | null
  cancelOrder: (orderId: string) => Promise<ActionResult>
}

function createId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function mapServerCart(cart: ServerCart): CartLine[] {
  const restaurantName = cart.restaurant_name ?? 'Twiggy kitchen'
  return cart.items.map((item) => ({
    itemId: item.id,
    dishId: item.dish_id,
    name: item.dish_name,
    restaurantId: item.restaurant_id,
    restaurantName,
    cuisine: '',
    unitPrice: item.unit_price,
    quantity: item.quantity,
    vegType: item.veg_type,
    jainFriendly: item.jain_friendly,
    spiceLevel: item.spice_level,
    allergens: item.allergens,
    etaMins: cart.eta_mins,
  }))
}

function mapServerOrder(order: ServerOrder): Order {
  return {
    id: order.id,
    restaurantId: order.restaurant_id,
    restaurantName: order.restaurant_name,
    restaurantCuisine: order.restaurant_cuisine,
    deliveryInstructions: order.delivery_instructions,
    status: order.status,
    totalAmount: order.total_amount,
    etaMins: order.eta_mins,
    createdAt: order.created_at,
    cancelledAt: order.cancelled_at,
    items: order.items.map((item) => ({
      dishId: item.dish_id,
      name: item.dish_name,
      unitPrice: item.unit_price,
      quantity: item.quantity,
      lineTotal: item.line_total,
      vegType: item.veg_type,
      jainFriendly: item.jain_friendly,
      spiceLevel: item.spice_level,
      allergens: item.allergens,
      cuisine: order.restaurant_cuisine,
    })),
  }
}

async function toActionError(error: unknown, fallback: string): Promise<ActionResult> {
  if (isApiError(error)) {
    if (error.status === 401) useAuthStore.getState().signOut('expired')
    return { ok: false, error: error.message, code: error.code }
  }
  return { ok: false, error: fallback }
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      orders: [],
      preview: null,
      isLoadingCart: false,
      isLoadingOrders: false,
      isSubmitting: false,
      lastError: null,
      fetchCart: async () => {
        if (!getStoredToken()) return
        set({ isLoadingCart: true, lastError: null })
        try {
          const cart = await apiGetCart()
          set({ lines: mapServerCart(cart), preview: null, isLoadingCart: false })
        } catch (error) {
          if (isApiError(error) && error.status === 401) {
            useAuthStore.getState().signOut('expired')
            return
          }
          set({
            isLoadingCart: false,
            lastError: isApiError(error) ? error.message : 'Could not load cart.',
          })
        }
      },
      fetchOrders: async () => {
        if (!getStoredToken()) return
        set({ isLoadingOrders: true })
        try {
          const orders = await apiListOrders()
          set({ orders: orders.map(mapServerOrder), isLoadingOrders: false })
        } catch (error) {
          if (isApiError(error) && error.status === 401) {
            useAuthStore.getState().signOut('expired')
            return
          }
          set({ isLoadingOrders: false })
        }
      },
      syncFromServer: async () => {
        if (!getStoredToken()) return
        await Promise.all([get().fetchCart(), get().fetchOrders()])
      },
      resetLocalState: () =>
        set({
          lines: [],
          orders: [],
          preview: null,
          isLoadingCart: false,
          isLoadingOrders: false,
          isSubmitting: false,
          lastError: null,
        }),
      addDish: async (dish, quantity = 1, options) => {
        if (getStoredToken()) {
          set({ lastError: null })
          try {
            const cart = await apiAddToCart({
              dish_id: dish.id,
              quantity,
              ...(options?.replaceCart ? { replace_cart: true } : {}),
            })
            set({ lines: mapServerCart(cart), preview: null })
            return { ok: true }
          } catch (error) {
            const result = await toActionError(error, 'Could not add dish to cart.')
            set({ lastError: result.error ?? null })
            return result
          }
        }

        set((state) => {
          const restaurantName =
            ('restaurant_name' in dish ? dish.restaurant_name : undefined) ?? 'Twiggy kitchen'
          const cuisine = ('restaurant_cuisine' in dish ? dish.restaurant_cuisine : undefined) ?? ''
          const existing = state.lines.find((line) => line.dishId === dish.id)
          if (existing) {
            return {
              preview: null,
              lines: state.lines.map((line) =>
                line.dishId === dish.id
                  ? { ...line, quantity: Math.min(50, line.quantity + quantity) }
                  : line,
              ),
            }
          }
          const nextLine: CartLine = {
            dishId: dish.id,
            name: dish.name,
            restaurantId: dish.restaurant_id,
            restaurantName,
            cuisine,
            unitPrice: dish.price,
            quantity,
            vegType: dish.veg_type,
            jainFriendly: dish.jain_friendly,
            spiceLevel: dish.spice_level,
            allergens: dish.allergens,
            etaMins: dish.eta_mins,
          }
          const otherRestaurant =
            state.lines.length > 0 && state.lines[0].restaurantId !== dish.restaurant_id
          return { preview: null, lines: otherRestaurant ? [nextLine] : [...state.lines, nextLine] }
        })
        return { ok: true }
      },
      increment: async (dishId) => {
        const line = get().lines.find((item) => item.dishId === dishId)
        if (!line) return { ok: false, error: 'Item not found in cart.' }
        const nextQty = Math.min(50, line.quantity + 1)

        if (getStoredToken() && line.itemId) {
          try {
            const cart = await apiUpdateCartItem(line.itemId, { quantity: nextQty })
            set({ lines: mapServerCart(cart), preview: null })
            return { ok: true }
          } catch (error) {
            const result = await toActionError(error, 'Could not update quantity.')
            set({ lastError: result.error ?? null })
            return result
          }
        }

        set((state) => ({
          preview: null,
          lines: state.lines.map((item) =>
            item.dishId === dishId ? { ...item, quantity: nextQty } : item,
          ),
        }))
        return { ok: true }
      },
      decrement: async (dishId) => {
        const line = get().lines.find((item) => item.dishId === dishId)
        if (!line) return { ok: false, error: 'Item not found in cart.' }
        const nextQty = line.quantity - 1

        if (getStoredToken() && line.itemId) {
          try {
            const cart =
              nextQty <= 0
                ? await apiRemoveCartItem(line.itemId)
                : await apiUpdateCartItem(line.itemId, { quantity: nextQty })
            set({ lines: mapServerCart(cart), preview: null })
            return { ok: true }
          } catch (error) {
            const result = await toActionError(error, 'Could not update quantity.')
            set({ lastError: result.error ?? null })
            return result
          }
        }

        set((state) => ({
          preview: null,
          lines: state.lines
            .map((item) =>
              item.dishId === dishId ? { ...item, quantity: nextQty } : item,
            )
            .filter((item) => item.quantity > 0),
        }))
        return { ok: true }
      },
      removeLine: async (dishId) => {
        const line = get().lines.find((item) => item.dishId === dishId)
        if (!line) return { ok: true }

        if (getStoredToken() && line.itemId) {
          try {
            const cart = await apiRemoveCartItem(line.itemId)
            set({ lines: mapServerCart(cart), preview: null })
            return { ok: true }
          } catch (error) {
            const result = await toActionError(error, 'Could not remove item.')
            set({ lastError: result.error ?? null })
            return result
          }
        }

        set((state) => ({
          preview: null,
          lines: state.lines.filter((item) => item.dishId !== dishId),
        }))
        return { ok: true }
      },
      clearCart: async () => {
        if (getStoredToken()) {
          try {
            const cart = await apiClearCart()
            set({ lines: mapServerCart(cart), preview: null, lastError: null })
            return { ok: true }
          } catch (error) {
            return await toActionError(error, 'Could not clear cart.')
          }
        }
        set({ lines: [], preview: null, lastError: null })
        return { ok: true }
      },
      previewCheckout: async () => {
        if (!getStoredToken()) {
          return { ok: false, error: 'Please log in to preview and place orders.', code: 'unauthorized' }
        }
        set({ isSubmitting: true, lastError: null })
        try {
          const preview = await apiPreviewOrder()
          set({ preview, isSubmitting: false })
          return { ok: true, preview }
        } catch (error) {
          const result = await toActionError(error, 'Could not preview order.')
          set({ isSubmitting: false, lastError: result.error ?? null })
          return result
        }
      },
      clearPreview: () => set({ preview: null }),
      confirmCheckout: async (confirmHighValue = false, deliveryInstructions = "") => {
        const preview = get().preview
        if (!preview) {
          return { ok: false, error: 'Preview your order first.', code: 'missing_preview' }
        }
        set({ isSubmitting: true, lastError: null })
        try {
          const serverOrder = await apiPlaceOrder({
            confirmation_id: preview.confirmation_id,
            confirm_high_value: confirmHighValue,
            delivery_instructions: deliveryInstructions,
          })
          const order = mapServerOrder(serverOrder)
          set((state) => ({
            orders: [order, ...state.orders.filter((item) => item.id !== order.id)],
            lines: [],
            preview: null,
            isSubmitting: false,
          }))
          return { ok: true, order }
        } catch (error) {
          const result = await toActionError(error, 'Could not place order.')
          const shouldClearPreview =
            result.code === 'confirmation_expired' ||
            result.code === 'confirmation_used' ||
            result.code === 'invalid_confirmation' ||
            result.code === 'cart_changed'
          set({
            isSubmitting: false,
            lastError: result.error ?? null,
            ...(shouldClearPreview ? { preview: null } : {}),
          })
          return result
        }
      },
      placeOrder: (deliveryInstructions) => {
        const { lines, orders } = get()
        if (lines.length === 0) return null
        const totalAmount = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
        const first = lines[0]
        const order: Order = {
          id: createId(),
          restaurantId: first.restaurantId,
          restaurantName: first.restaurantName,
          restaurantCuisine: first.cuisine,
          deliveryInstructions: deliveryInstructions?.trim(),
          status: 'PLACED',
          totalAmount,
          etaMins: cartEta(lines),
          createdAt: new Date().toISOString(),
          cancelledAt: null,
          items: lines.map((line) => ({
            dishId: line.dishId,
            name: line.name,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.unitPrice * line.quantity,
            vegType: line.vegType,
            jainFriendly: line.jainFriendly,
            spiceLevel: line.spiceLevel,
            allergens: line.allergens,
            cuisine: line.cuisine,
          })),
        }
        set({ orders: [order, ...orders], lines: [], preview: null })
        return order
      },
      cancelOrder: async (orderId) => {
        if (getStoredToken()) {
          try {
            const updated = mapServerOrder(await apiCancelOrder(orderId))
            set((state) => ({
              orders: state.orders.map((order) => (order.id === orderId ? updated : order)),
            }))
            return { ok: true }
          } catch (error) {
            return await toActionError(error, 'Could not cancel order.')
          }
        }
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId
              ? { ...order, status: 'CANCELLED', cancelledAt: new Date().toISOString() }
              : order,
          ),
        }))
        return { ok: true }
      },
    }),
    {
      name: 'twiggy-genie-cart',
      partialize: (state) => ({ lines: state.lines, orders: state.orders }),
    },
  ),
)

export function cartEta(lines: CartLine[]) {
  if (!lines.length || lines.some((line) => line.etaMins == null)) return null
  return Math.max(...lines.map((line) => line.etaMins ?? 0))
}

export function cartSubtotal(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.quantity, 0)
}
