import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react'

import { FoodImage } from '@/components/food/FoodImage'
import type { CatalogDish } from '@/api/schemas/catalog'
import { addDishWithToast } from '@/lib/cart-actions'
import { dietAllows, findAllergenConflicts, pickDishesForProfile } from '@/lib/dish-picks'
import { getStoredToken } from '@/lib/token-storage'
import { cn, formatRupees } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { cartEta, cartSubtotal, useCartStore } from '@/stores/cart-store'
import { dietOptions, useProfileStore } from '@/stores/profile-store'
import { useUiStore } from '@/stores/ui-store'

const panel = 'rounded-[8px] border border-line bg-card'
const button = 'rounded-[6px] border border-line bg-card px-3 py-1 font-medium hover:bg-mist'
const heading = 'text-[15px] leading-5 font-semibold tracking-[-0.1px]'

export function CartPage() {
  const lines = useCartStore((state) => state.lines)
  const preview = useCartStore((state) => state.preview)
  const isSubmitting = useCartStore((state) => state.isSubmitting)
  const lastError = useCartStore((state) => state.lastError)
  const fetchCart = useCartStore((state) => state.fetchCart)
  const increment = useCartStore((state) => state.increment)
  const decrement = useCartStore((state) => state.decrement)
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

  const subtotal = cartSubtotal(lines)
  const firstLine = lines[0]
  const address = useAuthStore((state) => state.user?.address)
  const [instructions, setInstructions] = useState('')
  const [quickPicks, setQuickPicks] = useState<CatalogDish[]>([])
  const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet
  const allergenLabels = allergens.map((item) => item.replace('_', ' '))
  const needsQuickPicks = lines.length === 0
  const isLoadingCart = useCartStore((state) => state.isLoadingCart)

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

  const handleClearCart = async () => {
    const result = await clearCart()
    if (result.ok) setInstructions('')
    else showToast(result.error ?? 'Could not clear cart')
  }

  const handlePreviewCheckout = async () => {
    if (!hasToken) {
      const order = placeOrder(instructions)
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
      preview.requires_high_value_confirm && highValueConfirmed,
      instructions,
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
  const eta = preview?.eta_mins ?? cartEta(lines)
  const total = preview?.total_amount ?? subtotal
  const withinBudget = total <= budget
  const passes = dietSafe && allergensSafe && withinBudget
  const allergenRule = allergensSafe
    ? allergenLabels.length ? `No ${allergenLabels.join(', ')}` : null
    : `Contains ${allergenConflicts.join(', ').replaceAll('_', ' ')}`
  const guardrails = [
    dietSafe ? dietLabel : `Does not match ${dietLabel.toLowerCase()} diet`,
    allergenRule,
    `${withinBudget ? 'Within' : 'Over'} ${formatRupees(budget)} cap`,
  ].filter(Boolean)

  const changeQuantity = async (dishId: string, direction: 'increment' | 'decrement') => {
    const result = await (direction === 'increment' ? increment(dishId) : decrement(dishId))
    if (!result.ok) showToast(result.error ?? 'Could not update quantity')
  }

  return (
    <div className="h-full overflow-y-auto text-[13px] leading-[18px] app-scrollbar">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
        <div className="space-y-1">
          <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.35px]">Cart</h1>
          <p className="text-ink-soft">Review items, guardrails, and delivery before placing your order.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={button} onClick={() => firstLine ? openRestaurant(firstLine.restaurantId) : setActivePage('home')}>
            Add items
          </button>
          <button type="button" className={button} onClick={() => setActivePage('genie')}>Ask Genie</button>
        </div>
      </header>

      <div className="grid items-start gap-6 p-4 sm:p-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-8">
          {firstLine ? (
            <>
              <section className={cn(panel, 'overflow-hidden')}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className={heading}>{firstLine.restaurantName}</h2>
                    {eta != null && (
                      <span className="flex items-center gap-1 rounded-[6px] bg-mist px-2 py-0.5 text-xs font-medium text-online">
                        <span className="size-1.5 rounded-full bg-online" />
                        {eta} min ETA
                      </span>
                    )}
                  </div>
                  <button type="button" onClick={() => openRestaurant(firstLine.restaurantId)} className="text-xs font-medium text-ink-soft hover:text-ink">
                    View menu →
                  </button>
                </div>
                <ul className="divide-y divide-line">
                  {lines.map((line) => (
                    <li key={line.dishId} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:flex-nowrap">
                      <div className="flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-auto">
                        <FoodImage
                          dish={{ id: line.dishId, name: line.name }}
                          cuisine={line.cuisine}
                          className="size-14 shrink-0 rounded-[6px] object-cover"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className={cn('size-2 shrink-0 rounded-full', {
                              veg: 'bg-online', egg: 'bg-amber', nonveg: 'bg-danger',
                            }[line.vegType])} />
                            <h3 className="truncate text-sm leading-[19px] font-medium">{line.name}</h3>
                          </div>
                          <p className="text-xs font-medium text-ink-soft tabular-nums">
                            {line.jainFriendly ? 'Jain' : { veg: 'Veg', egg: 'Egg', nonveg: 'Non-veg' }[line.vegType]}
                            {line.allergens.length > 0 && ` · ${line.allergens.join(', ').replaceAll('_', ' ')}`}
                            {' · '}{formatRupees(line.unitPrice)} each
                          </p>
                        </div>
                      </div>
                      <div className="ml-auto flex shrink-0 items-center gap-4">
                        <div className="flex items-center rounded-[6px] border border-line bg-mist text-xs font-medium">
                          <button type="button" aria-label={`Decrease ${line.name} quantity`} disabled={isSubmitting} onClick={() => void changeQuantity(line.dishId, 'decrement')} className="px-2 py-1 text-ink-soft hover:text-ink">−</button>
                          <span className="px-2 tabular-nums">{line.quantity}</span>
                          <button type="button" aria-label={`Increase ${line.name} quantity`} disabled={isSubmitting} onClick={() => void changeQuantity(line.dishId, 'increment')} className="px-2 py-1 text-ink-soft hover:text-ink">+</button>
                        </div>
                        <span className="min-w-14 text-right text-sm font-medium tabular-nums">
                          {formatRupees(line.unitPrice * line.quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
              <section className={cn(panel, 'flex flex-col gap-2 p-4')}>
                <label htmlFor="delivery-note" className="text-sm font-medium">Delivery instructions</label>
                <input
                  id="delivery-note"
                  value={instructions}
                  maxLength={500}
                  disabled={isSubmitting}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder="Leave at security desk, call on arrival..."
                  className="w-full rounded-[6px] border border-line bg-paper px-3 py-2 outline-none placeholder:text-ink-soft focus:border-pine"
                />
              </section>
              <div className={cn(panel, 'flex items-center gap-2 px-4 py-3 text-ink-soft')}>
                {passes ? <ShieldCheck size={18} className="shrink-0 text-online" /> : <AlertTriangle size={18} className="shrink-0 text-amber" />}
                <p>{passes ? 'All items pass active guardrails' : 'Check your guardrails'}: {guardrails.join(' · ')}.</p>
              </div>
            </>
          ) : (
            <>
              <section className={cn(panel, 'space-y-2 p-4')}>
                <h2 className={heading}>Your cart is empty</h2>
                <p className="text-ink-soft">Add dishes from a kitchen to review them here.</p>
                <button type="button" onClick={() => setActivePage('home')} className="font-medium text-online hover:underline">Browse kitchens →</button>
              </section>
              {quickPicks.length > 0 && (
                <section className="space-y-3">
                  <h2 className={heading}>Popular with your profile</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {quickPicks.map((dish) => (
                      <div key={dish.id} className={cn(panel, 'flex items-center gap-3 p-3')}>
                        <FoodImage dish={dish} cuisine={dish.restaurant_cuisine} className="size-11 rounded-[6px] object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{dish.name}</p>
                          <p className="text-xs text-ink-soft">{dish.restaurant_name} · {formatRupees(dish.price)}</p>
                        </div>
                        <button type="button" className={button} onClick={() => void addDishWithToast(dish)}>+ Add</button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-3 lg:col-span-4">
          <section className={cn(panel, 'flex flex-col gap-3 p-4')}>
            <h2 className={heading}>Order summary</h2>
            <dl className="space-y-2 text-ink-soft">
              <div className="flex justify-between">
                <dt>Item total</dt>
                <dd className="text-ink tabular-nums">{formatRupees(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery fee</dt>
                <dd className="text-ink">Free</dd>
              </div>
            </dl>
            <div className="flex items-center justify-between border-t border-line pt-3">
              <span className="text-sm font-medium">To pay</span>
              <span className="text-base leading-[22px] font-semibold tabular-nums">{formatRupees(total)}</span>
            </div>
            {lastError && <p role="alert" className="text-danger">{lastError}</p>}
            {preview && (
              <>
                <p className="text-ink-soft">Confirm your order from {preview.restaurant_name} · {preview.eta_mins} min ETA</p>
                {preview.requires_high_value_confirm && (
                  <label className="flex gap-2 text-warn">
                    <input type="checkbox" checked={highValueConfirmed} onChange={(event) => setHighValueConfirmed(event.target.checked)} className="accent-pine" />
                    I confirm this order exceeds {formatRupees(preview.high_value_threshold)}.
                  </label>
                )}
              </>
            )}
            <button
              type="button"
              disabled={!firstLine || isLoadingCart || isSubmitting || (preview?.requires_high_value_confirm && !highValueConfirmed)}
              onClick={() => void (preview ? handleConfirmOrder() : handlePreviewCheckout())}
              className="flex w-full items-center justify-center gap-1 rounded-[6px] bg-pine py-2 font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? 'Processing…' : preview ? 'Confirm order' : hasToken ? 'Review order' : 'Place order'}
              {' · '}{formatRupees(total)} <ArrowRight size={15} />
            </button>
            {preview ? (
              <button type="button" onClick={clearPreview} disabled={isSubmitting} className="text-ink-soft hover:text-ink">Back to cart</button>
            ) : firstLine && (
              <button
                type="button"
                disabled={isSubmitting}
                className="text-xs text-ink-soft hover:text-danger"
                onClick={() => void handleClearCart()}
              >
                Clear cart
              </button>
            )}
          </section>
          <section className={cn(panel, 'space-y-1 p-4')}>
            <h2 className="text-sm font-medium">Delivering to</h2>
            <p className="font-medium">{locality}, {city}</p>
            <p className="break-words text-ink-soft">{address || (hasToken ? 'Loading address…' : 'Demo address')}</p>
          </section>
        </aside>
      </div>
    </div>
  )
}
