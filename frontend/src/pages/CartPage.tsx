import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Lock,
  MapPin,
  Minus,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react'

import { EmptyCartView } from '@/components/cart/EmptyCartView'
import { FoodImage } from '@/components/food/FoodImage'
import { QuickDishCard } from '@/components/food/QuickDishCard'
import { VegTypeMark } from '@/components/food/VegTypeMark'
import { getRestaurant } from '@/api/endpoints/catalog'
import type { CatalogDish, Restaurant } from '@/api/schemas/catalog'
import { addDishWithToast } from '@/lib/cart-actions'
import { dietAllows, findAllergenConflicts, pickDishesForProfile } from '@/lib/dish-picks'
import { getStoredToken } from '@/lib/token-storage'
import { formatRupees } from '@/lib/utils'
import {
  cartCount,
  cartSubtotal,
  useCartStore,
} from '@/stores/cart-store'
import { dietOptions, useProfileStore } from '@/stores/profile-store'
import { useUiStore } from '@/stores/ui-store'

export function CartPage() {
  const lines = useCartStore((state) => state.lines)
  const preview = useCartStore((state) => state.preview)
  const isSubmitting = useCartStore((state) => state.isSubmitting)
  const lastError = useCartStore((state) => state.lastError)
  const fetchCart = useCartStore((state) => state.fetchCart)
  const increment = useCartStore((state) => state.increment)
  const decrement = useCartStore((state) => state.decrement)
  const removeLine = useCartStore((state) => state.removeLine)
  const clearCart = useCartStore((state) => state.clearCart)
  const previewCheckout = useCartStore((state) => state.previewCheckout)
  const clearPreview = useCartStore((state) => state.clearPreview)
  const confirmCheckout = useCartStore((state) => state.confirmCheckout)
  const placeOrder = useCartStore((state) => state.placeOrder)

  const [highValueConfirmed, setHighValueConfirmed] = useState(false)
  const hasToken = Boolean(getStoredToken())

  useEffect(() => {
    void fetchCart()
  }, [fetchCart])

  const budget = useProfileStore((state) => state.defaultBudget)
  const diet = useProfileStore((state) => state.diet)
  const allergens = useProfileStore((state) => state.allergens)
  const locality = useProfileStore((state) => state.locality)
  const city = useProfileStore((state) => state.city)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const openRestaurant = useUiStore((state) => state.openRestaurant)
  const showToast = useUiStore((state) => state.showToast)

  const items = cartCount(lines)
  const subtotal = cartSubtotal(lines)
  const firstLine = lines[0]
  const firstRestaurantId = firstLine?.restaurantId
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [quickPicks, setQuickPicks] = useState<CatalogDish[]>([])
  const [pairingsState, setPairingsState] = useState<{
    restaurantId: string
    dishes: CatalogDish[]
  } | null>(null)
  const activeRestaurant =
    firstRestaurantId && restaurant?.id === firstRestaurantId ? restaurant : null
  const pairings =
    pairingsState && pairingsState.restaurantId === firstRestaurantId
      ? pairingsState.dishes
      : []
  const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet
  const allergenLabels = allergens.map((item) => item.replace('_', ' '))

  useEffect(() => {
    if (!firstRestaurantId) return
    let cancelled = false
    getRestaurant(firstRestaurantId)
      .then((result) => {
        if (!cancelled) setRestaurant(result)
      })
      .catch(() => {
        if (!cancelled) setRestaurant(null)
      })
    return () => {
      cancelled = true
    }
  }, [firstRestaurantId])

  const needsQuickPicks = lines.length === 0
  const excludeKey = lines
    .map((line) => line.dishId)
    .sort()
    .join(',')

  useEffect(() => {
    if (!needsQuickPicks) return
    let cancelled = false
    pickDishesForProfile({ city, diet, allergens, limit: 4 })
      .then((dishes) => {
        if (!cancelled) setQuickPicks(dishes)
      })
      .catch(() => {
        if (!cancelled) setQuickPicks([])
      })
    return () => {
      cancelled = true
    }
  }, [city, diet, allergens, needsQuickPicks])

  useEffect(() => {
    if (!firstRestaurantId) return
    const restaurantId = firstRestaurantId
    const excludeIds = excludeKey ? excludeKey.split(',') : []
    let cancelled = false
    pickDishesForProfile({
      city,
      diet,
      allergens,
      restaurantId,
      excludeIds,
      limit: 3,
    })
      .then((dishes) => {
        if (!cancelled) setPairingsState({ restaurantId, dishes })
      })
      .catch(() => {
        if (!cancelled) setPairingsState({ restaurantId, dishes: [] })
      })
    return () => {
      cancelled = true
    }
  }, [city, diet, allergens, firstRestaurantId, excludeKey])

  const handleQuickAdd = async (dish: CatalogDish) => {
    await addDishWithToast(dish, 1)
  }

  const handlePreviewCheckout = async () => {
    if (!hasToken) {
      const order = placeOrder()
      if (!order) return
      showToast(`Order placed · ${formatRupees(order.totalAmount)}`)
      setActivePage('orders')
      return
    }
    setHighValueConfirmed(false)
    const result = await previewCheckout()
    if (!result.ok) {
      showToast(result.error ?? 'Could not preview order')
    }
  }

  const handleConfirmOrder = async () => {
    if (!preview) return
    const result = await confirmCheckout(
      preview.requires_high_value_confirm ? highValueConfirmed : false,
    )
    if (!result.ok || !result.order) {
      showToast(result.error ?? 'Could not place order')
      return
    }
    setHighValueConfirmed(false)
    showToast(`Order placed · ${formatRupees(result.order.totalAmount)}`)
    setActivePage('orders')
  }

  const dietSafe = lines.every((line) =>
    dietAllows(diet, {
      veg_type: line.vegType,
      jain_friendly: line.jainFriendly,
      allergens: line.allergens,
    }),
  )
  const allergenConflicts = [
    ...new Set(lines.flatMap((line) => findAllergenConflicts(allergens, line.allergens))),
  ].sort()
  const allergensSafe = allergenConflicts.length === 0
  const withinBudget = subtotal <= budget
  const eta = firstLine?.etaMins ?? 28

  if (lines.length === 0) {
    return (
      <EmptyCartView
        dietLabel={dietLabel}
        allergenLabels={allergenLabels}
        budget={budget}
        quickPicks={quickPicks}
        onQuickAdd={handleQuickAdd}
      />
    )
  }

  return (
    <div className="h-full overflow-y-auto app-scrollbar">
      <div className="mx-auto max-w-[1440px] px-4 py-6 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[34px] leading-tight font-bold tracking-[-0.035em] text-ink">
              Your basket
            </h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              {items} {items === 1 ? 'item' : 'items'} from {firstLine.restaurantName}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('home')}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-paper px-4 text-xs font-semibold text-pine shadow-soft transition hover:bg-mist"
          >
            Add more food
            <Plus size={14} />
          </button>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => openRestaurant(firstLine.restaurantId)}
              className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-4 text-left transition-colors hover:border-pine/40 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-mist font-display text-lg font-semibold text-pine">
                  {firstLine.restaurantName.charAt(0)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-semibold tracking-[-0.02em] text-ink">
                    {firstLine.restaurantName}
                  </p>
                  <p className="truncate text-xs text-ink-soft">
                    {activeRestaurant?.cuisine ?? firstLine.cuisine}
                    {activeRestaurant?.distance_km != null
                      ? ` · ${activeRestaurant.distance_km} km`
                      : ''}
                    {' · View menu'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-mist px-2.5 py-1 text-pine">
                  <Clock size={12} />
                  {eta} min
                </span>
                {activeRestaurant && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-paper px-2.5 py-1 text-ink-soft tabular-nums">
                    <Star size={11} className="fill-amber text-amber" />
                    {activeRestaurant.rating.toFixed(1)}
                  </span>
                )}
              </div>
            </button>

            {lines.map((line) => (
              <article
                key={line.dishId}
                className="rounded-2xl border border-line bg-card p-3.5 sm:p-4"
              >
                <div className="flex gap-3.5">
                  <FoodImage
                    dish={{ id: line.dishId, name: line.name }}
                    cuisine={line.cuisine}
                    className="size-20 shrink-0 rounded-[18px] object-cover sm:size-24"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <VegTypeMark vegType={line.vegType} />
                          <h2 className="truncate font-display text-[17px] leading-snug font-bold tracking-[-0.02em] text-ink">
                            {line.name}
                          </h2>
                        </div>
                        <p className="mt-1 text-xs text-ink-soft">
                          Spice {line.spiceLevel} · {formatRupees(line.unitPrice)} each
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {line.allergens.length === 0 ? (
                            <span className="rounded-full bg-mist px-2 py-0.5 text-[10.5px] font-semibold text-pine">
                              No allergens
                            </span>
                          ) : (
                            line.allergens.map((allergen) => (
                              <span
                                key={allergen}
                                className="rounded-full bg-paper px-2 py-0.5 text-[10.5px] font-medium text-ink-soft"
                              >
                                Has {allergen}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLine(line.dishId)}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper hover:text-danger"
                        aria-label={`Remove ${line.name} from basket`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                      <div className="inline-flex items-center rounded-full bg-paper">
                        <button
                          type="button"
                          onClick={() => decrement(line.dishId)}
                          className="flex size-8 items-center justify-center rounded-full text-pine transition hover:bg-mist"
                          aria-label={`Decrease ${line.name} quantity`}
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-6 text-center text-xs font-semibold tabular-nums">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => increment(line.dishId)}
                          className="flex size-8 items-center justify-center rounded-full text-pine transition hover:bg-mist"
                          aria-label={`Increase ${line.name} quantity`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <span className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink tabular-nums">
                        {formatRupees(line.unitPrice * line.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            ))}

            {pairings.length > 0 && (
              <section className="rise-in pt-2" style={{ animationDelay: '170ms' }}>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[21px] leading-tight font-bold tracking-[-0.03em] text-ink">
                      Pairs well with
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      More from {firstLine.restaurantName} · no extra delivery fee
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {pairings.map((dish, index) => (
                    <QuickDishCard
                      key={dish.id}
                      dish={dish}
                      delay={index * 55}
                      onAdd={() => handleQuickAdd(dish)}
                    />
                  ))}
                </div>
              </section>
            )}

            <div
              className="rise-in flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[24px] bg-card px-4 py-3.5 text-[11px] text-ink-soft shadow-soft"
              style={{ animationDelay: '220ms' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={12} className="text-pine" />
                Delivering to {locality}, {city}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={12} className="text-pine" />
                Arrives in about {eta} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ReceiptText size={12} className="text-pine" />
                Pay on delivery
              </span>
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
            <div className="rounded-2xl border border-line bg-card p-5">
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
                Order summary
              </h2>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-ink-soft">
                  <span>Item total</span>
                  <span className="font-medium text-ink tabular-nums">{formatRupees(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-ink-soft">
                  <span>Delivery</span>
                  <span className="font-semibold text-pine">Free</span>
                </div>
                <div className="mt-3 flex items-end justify-between rounded-[18px] bg-paper px-3.5 py-3">
                  <span className="text-sm font-semibold text-ink">To pay</span>
                  <span className="font-display text-[30px] leading-none font-bold tracking-[-0.03em] text-ink tabular-nums">
                    {formatRupees(subtotal)}
                  </span>
                </div>
              </div>

              <div className="mt-5 rounded-[20px] bg-paper p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
                  <ShieldCheck size={13} className="text-pine" />
                  Guardrails before you pay
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                      dietSafe
                        ? 'bg-mist text-pine'
                        : 'bg-warn-soft text-warn'
                    }`}
                  >
                    {dietSafe && <Check size={10} strokeWidth={2.8} />}
                    {dietSafe ? `${dietLabel} match` : `Not ${dietLabel.toLowerCase()}`}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                      allergensSafe
                        ? 'bg-mist text-pine'
                        : 'bg-warn-soft text-warn'
                    }`}
                  >
                    {allergensSafe && <Check size={10} strokeWidth={2.8} />}
                    {allergensSafe
                      ? allergens.length > 0
                        ? `Free of ${allergenLabels.join(', ')}`
                        : 'No allergen filters'
                      : `Contains ${allergenConflicts
                          .map((allergen) => allergen.replace('_', ' '))
                          .join(', ')}`}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                      withinBudget
                        ? 'bg-mist text-pine'
                        : 'bg-warn-soft text-warn'
                    }`}
                  >
                    {withinBudget && <Check size={10} strokeWidth={2.8} />}
                    {withinBudget ? `Under ${formatRupees(budget)}` : `Over ${formatRupees(budget)}`}
                  </span>
                </div>
              </div>

              {lastError && (
                <div className="mt-4 flex items-start gap-2 rounded-[16px] bg-danger-soft px-3 py-2.5 text-xs font-medium text-danger">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <span>{lastError}</span>
                </div>
              )}

              {preview ? (
                <div className="mt-4 space-y-3 rounded-[20px] bg-paper p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">Ready to confirm</span>
                    <span className="font-mono text-[10.5px] text-ink-soft">
                      #{preview.confirmation_id.slice(0, 8)}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-soft">
                    {preview.restaurant_name} · {formatRupees(preview.total_amount)} · ETA{' '}
                    {preview.eta_mins} min
                  </p>
                  {preview.requires_high_value_confirm && (
                    <label className="flex cursor-pointer items-start gap-2 rounded-[14px] bg-warn-soft p-2.5 text-[11px] font-medium text-warn">
                      <input
                        type="checkbox"
                        checked={highValueConfirmed}
                        onChange={(event) => setHighValueConfirmed(event.target.checked)}
                        className="mt-0.5 accent-pine"
                      />
                      <span>
                        This order exceeds {formatRupees(preview.high_value_threshold)}. I confirm placing an
                        order for {formatRupees(preview.total_amount)}.
                      </span>
                    </label>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={clearPreview}
                      className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-card text-xs font-semibold text-ink-soft transition hover:bg-mist"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={
                        isSubmitting || (preview.requires_high_value_confirm && !highValueConfirmed)
                      }
                      onClick={() => void handleConfirmOrder()}
                      className="inline-flex h-10 flex-[1.5] items-center justify-center gap-1.5 rounded-full bg-pine text-xs font-semibold text-paper transition hover:bg-pine-soft disabled:opacity-50"
                    >
                      {isSubmitting ? 'Placing…' : 'Confirm order'}
                      <Check size={14} strokeWidth={2.6} />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handlePreviewCheckout()}
                  className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-pine text-sm font-semibold text-paper transition hover:bg-pine-soft disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Checking order…'
                    : hasToken
                      ? `Preview order · ${formatRupees(subtotal)}`
                      : `Place order · ${formatRupees(subtotal)}`}
                  <ArrowRight size={15} />
                </button>
              )}

              {hasToken && (
                <button
                  type="button"
                  onClick={() => {
                    void clearCart().then((res) => {
                      showToast(res.ok ? 'Basket cleared' : (res.error ?? 'Could not clear basket'))
                    })
                  }}
                  className="mt-2.5 flex h-9 w-full items-center justify-center rounded-full text-xs font-semibold text-ink-soft transition hover:bg-paper hover:text-danger"
                >
                  Clear basket
                </button>
              )}
              <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <Lock size={11} />
                  Preview confirmation checked
                </span>
                <span>Pay on delivery</span>
              </div>
            </div>

            <div
              className="rise-in rounded-[24px] bg-card p-4 shadow-soft"
              style={{ animationDelay: '90ms' }}
            >
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-mist text-pine">
                  <Sparkles size={15} className="text-amber" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-[16px] font-bold tracking-[-0.02em] text-ink">
                    Want a second opinion?
                  </h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                    Ask Genie to check the basket against your budget and allergens.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActivePage('genie')}
                    className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-pine transition hover:gap-1.5"
                  >
                    Ask Genie
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
