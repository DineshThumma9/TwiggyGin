import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Dish } from '@/api/schemas/catalog'
import type { Allergen, OrderStatus, VegType } from '@/api/schemas/common'
import { restaurantById } from '@/data/demo-catalog'

export interface CartLine {
  dishId: string
  name: string
  restaurantId: string
  restaurantName: string
  cuisine: string
  unitPrice: number
  quantity: number
  vegType: VegType
  spiceLevel: number
  allergens: Allergen[]
  etaMins: number
}

export interface OrderItem {
  dishId: string
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
  vegType: VegType
  spiceLevel: number
  allergens: Allergen[]
  cuisine: string
}

export interface Order {
  id: string
  restaurantId: string
  restaurantName: string
  status: OrderStatus
  totalAmount: number
  etaMins: number
  createdAt: string
  cancelledAt: string | null
  items: OrderItem[]
}

interface CartState {
  lines: CartLine[]
  orders: Order[]
  addDish: (dish: Dish, quantity?: number) => void
  increment: (dishId: string) => void
  decrement: (dishId: string) => void
  removeLine: (dishId: string) => void
  clearCart: () => void
  placeOrder: () => Order | null
  cancelOrder: (orderId: string) => void
}

function createId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      orders: [],
      addDish: (dish, quantity = 1) =>
        set((state) => {
          const restaurant = restaurantById.get(dish.restaurant_id)
          const existing = state.lines.find((line) => line.dishId === dish.id)
          if (existing) {
            return {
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
            restaurantName: restaurant?.name ?? 'Twiggy kitchen',
            cuisine: restaurant?.cuisine ?? '',
            unitPrice: dish.price,
            quantity,
            vegType: dish.veg_type,
            spiceLevel: dish.spice_level,
            allergens: dish.allergens,
            etaMins: dish.eta_mins ?? restaurant?.eta_mins ?? 28,
          }
          const otherRestaurant =
            state.lines.length > 0 && state.lines[0].restaurantId !== dish.restaurant_id
          return { lines: otherRestaurant ? [nextLine] : [...state.lines, nextLine] }
        }),
      increment: (dishId) =>
        set((state) => ({
          lines: state.lines.map((line) =>
            line.dishId === dishId
              ? { ...line, quantity: Math.min(50, line.quantity + 1) }
              : line,
          ),
        })),
      decrement: (dishId) =>
        set((state) => ({
          lines: state.lines
            .map((line) =>
              line.dishId === dishId ? { ...line, quantity: line.quantity - 1 } : line,
            )
            .filter((line) => line.quantity > 0),
        })),
      removeLine: (dishId) =>
        set((state) => ({ lines: state.lines.filter((line) => line.dishId !== dishId) })),
      clearCart: () => set({ lines: [] }),
      placeOrder: () => {
        const { lines, orders } = get()
        if (lines.length === 0) return null
        const totalAmount = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
        const first = lines[0]
        const order: Order = {
          id: createId(),
          restaurantId: first.restaurantId,
          restaurantName: first.restaurantName,
          status: 'PLACED',
          totalAmount,
          etaMins: Math.max(...lines.map((line) => line.etaMins)),
          createdAt: new Date().toISOString(),
          cancelledAt: null,
          items: lines.map((line) => ({
            dishId: line.dishId,
            name: line.name,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.unitPrice * line.quantity,
            vegType: line.vegType,
            spiceLevel: line.spiceLevel,
            allergens: line.allergens,
            cuisine: line.cuisine,
          })),
        }
        set({ orders: [order, ...orders], lines: [] })
        return order
      },
      cancelOrder: (orderId) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId
              ? { ...order, status: 'CANCELLED', cancelledAt: new Date().toISOString() }
              : order,
          ),
        })),
    }),
    {
      name: 'twiggy-genie-cart',
      partialize: (state) => ({ lines: state.lines, orders: state.orders }),
    },
  ),
)

export function cartSubtotal(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.quantity, 0)
}
