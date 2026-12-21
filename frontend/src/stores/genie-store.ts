import { create } from 'zustand'

import type { Allergen, VegType } from '@/api/schemas/common'
import { dishById, restaurantById } from '@/data/demo-catalog'
import { planGenieOrder } from '@/lib/genie-engine'
import { useCartStore } from './cart-store'
import { useProfileStore } from './profile-store'
import { useUiStore } from './ui-store'

export interface GenieToolCall {
  name: string
  summary: string
  detail: string
  duration: string
  done: boolean
}

export interface GenieCheck {
  label: string
  detail: string
  ok: boolean
}

export interface GenieRecommendation {
  dishId: string
  dishName: string
  restaurantName: string
  cuisine: string
  quantity: number
  unitPrice: number
  lineTotal: number
  etaMins: number
  spiceLevel: number
  vegType: VegType
  allergens: Allergen[]
  confirmationId: string
  placedOrderId: string | null
  addedToCart: boolean
}

export interface GenieMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  toolCalls?: GenieToolCall[]
  checks?: GenieCheck[]
  recommendation?: GenieRecommendation
}

interface GenieState {
  messages: GenieMessage[]
  isThinking: boolean
  pendingPrompt: string | null
  sendPrompt: (prompt: string) => void
  confirmRecommendation: (messageId: string) => string | null
  addRecommendationToCart: (messageId: string) => void
  resetChat: () => void
}

let messageCounter = 0
function nextMessageId(prefix: 'u' | 'a') {
  messageCounter += 1
  return `${prefix}-${Date.now()}-${messageCounter}`
}

function nextConfirmationId() {
  return `CF-${Math.random().toString(36).slice(2, 8).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 8)
    .toUpperCase()}`
}

const quantityWords: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
}

export const useGenieStore = create<GenieState>()((set, get) => ({
  messages: [],
  isThinking: false,
  pendingPrompt: null,
  sendPrompt: (rawPrompt) => {
    const prompt = rawPrompt.trim()
    if (!prompt || get().isThinking) return
    const userMessage: GenieMessage = { id: nextMessageId('u'), role: 'user', text: prompt }
    set((state) => ({
      messages: [...state.messages, userMessage],
      isThinking: true,
      pendingPrompt: prompt,
    }))

    window.setTimeout(() => {
      const profile = useProfileStore.getState()
      const previous = [...get().messages]
        .reverse()
        .find(
          (message) =>
            message.role === 'assistant' &&
            message.recommendation &&
            !message.recommendation.placedOrderId,
        )
      const quantityMatch = prompt.match(
        /(?:make (?:it|that)|set (?:it|that) to|change (?:it|that) to|i(?:'ll| will) take)\s+(one|two|three|four|[1-4])\b/i,
      )
      const requestedQuantity = quantityMatch
        ? quantityWords[quantityMatch[1].toLowerCase()]
        : undefined
      if (previous?.recommendation && requestedQuantity) {
        const base = previous.recommendation
        const lineTotal = base.unitPrice * requestedQuantity
        const eta = base.etaMins
        const updated: GenieRecommendation = {
          ...base,
          quantity: requestedQuantity,
          lineTotal,
          confirmationId: nextConfirmationId(),
          placedOrderId: null,
          addedToCart: false,
        }
        const assistantMessage: GenieMessage = {
          id: nextMessageId('a'),
          role: 'assistant',
          text: `Updated to ${requestedQuantity} ${
            requestedQuantity > 1 ? 'plates' : 'plate'
          } of ${base.dishName} at ${base.restaurantName}. Total is ₹${lineTotal}, arriving in about ${eta} minutes. Shall I place the order?`,
          toolCalls: [
            {
              name: 'view_cart',
              summary: `Quantity set to ${requestedQuantity}`,
              detail: `dish_id=${base.dishId} · quantity=${requestedQuantity}`,
              duration: '96ms',
              done: true,
            },
            {
              name: 'preview_order',
              summary: `Confirmation ${updated.confirmationId.slice(0, 9)} · ₹${lineTotal}`,
              detail: `total=₹${lineTotal} · eta=${eta} min`,
              duration: '141ms',
              done: true,
            },
          ],
          checks: [
            { label: 'Veg only', detail: 'vegetarian only', ok: base.vegType === 'veg' },
            {
              label: 'Peanut-free',
              detail: 'no peanuts',
              ok: !base.allergens.includes('peanut'),
            },
            {
              label: `Under ₹${profile.defaultBudget}`,
              detail: `₹${lineTotal} total`,
              ok: lineTotal <= profile.defaultBudget,
            },
            { label: `${eta} min ETA`, detail: 'fast delivery', ok: true },
          ],
          recommendation: updated,
        }
        set((state) => ({
          messages: [...state.messages, assistantMessage],
          isThinking: false,
          pendingPrompt: null,
        }))
        return
      }

      const plan = planGenieOrder(prompt, {
        city: profile.city,
        diet: profile.diet,
        allergens: profile.allergens,
        defaultBudget: profile.defaultBudget,
      })
      const recommendation: GenieRecommendation | undefined = plan.recommendation
        ? {
            dishId: plan.recommendation.dish.id,
            dishName: plan.recommendation.dish.name,
            restaurantName: plan.recommendation.restaurantName,
            cuisine: restaurantById.get(plan.recommendation.dish.restaurant_id)?.cuisine ?? '',
            quantity: plan.recommendation.quantity,
            unitPrice: plan.recommendation.dish.price,
            lineTotal: plan.recommendation.lineTotal,
            etaMins: plan.recommendation.dish.eta_mins ?? 28,
            spiceLevel: plan.recommendation.dish.spice_level,
            vegType: plan.recommendation.dish.veg_type,
            allergens: plan.recommendation.dish.allergens,
            confirmationId: plan.recommendation.confirmationId,
            placedOrderId: null,
            addedToCart: false,
          }
        : undefined

      const assistantMessage: GenieMessage = {
        id: nextMessageId('a'),
        role: 'assistant',
        text: plan.reply,
        toolCalls: plan.toolCalls.map((call) => ({ ...call, done: true })),
        checks: plan.checks,
        recommendation,
      }
      set((state) => ({
        messages: [...state.messages, assistantMessage],
        isThinking: false,
        pendingPrompt: null,
      }))
    }, 850)
  },
  confirmRecommendation: (messageId) => {
    const message = get().messages.find((item) => item.id === messageId)
    const recommendation = message?.recommendation
    if (!recommendation || recommendation.placedOrderId) return null
    const dish = dishById.get(recommendation.dishId)
    if (!dish) return null

    const cart = useCartStore.getState()
    useCartStore.setState({ lines: [] })
    cart.addDish(dish, recommendation.quantity)
    const order = useCartStore.getState().placeOrder()
    if (!order) return null

    const shortOrder = order.id.slice(0, 8)
    set((state) => ({
      messages: state.messages.map((item) => {
        if (item.id !== messageId || !item.recommendation) return item
        return {
          ...item,
          toolCalls: [
            ...(item.toolCalls ?? []),
            {
              name: 'place_order',
              summary: `Confirmed · ${shortOrder}`,
              detail: `confirmation_id=${item.recommendation.confirmationId} · order_id=${shortOrder}`,
              duration: '204ms',
              done: true,
            },
          ],
          recommendation: {
            ...item.recommendation,
            placedOrderId: order.id,
            addedToCart: true,
          },
        }
      }),
    }))
    useUiStore.getState().showToast('Order placed — Genie is tracking it')
    return order.id
  },
  addRecommendationToCart: (messageId) => {
    const message = get().messages.find((item) => item.id === messageId)
    const recommendation = message?.recommendation
    if (!recommendation) return
    const dish = dishById.get(recommendation.dishId)
    if (!dish) return
    const cart = useCartStore.getState()
    const hasOtherRestaurant =
      cart.lines.length > 0 && cart.lines[0].restaurantId !== dish.restaurant_id
    if (hasOtherRestaurant) cart.clearCart()
    cart.addDish(dish, recommendation.quantity)
    set((state) => ({
      messages: state.messages.map((item) =>
        item.id === messageId && item.recommendation
          ? { ...item, recommendation: { ...item.recommendation, addedToCart: true } }
          : item,
      ),
    }))
    useUiStore.getState().showToast(`${dish.name} × ${recommendation.quantity} added to cart`)
  },
  resetChat: () => set({ messages: [], isThinking: false, pendingPrompt: null }),
}))
