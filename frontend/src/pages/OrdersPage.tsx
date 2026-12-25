import { useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  Clock,
  MapPin,
  Plus,
  X,
} from 'lucide-react'

import { FoodImage } from '@/components/food/FoodImage'
import type { OrderStatus } from '@/api/schemas/common'
import type { CatalogDish } from '@/api/schemas/catalog'
import { addDishWithToast } from '@/lib/cart-actions'
import { dishFitsProfile, pickDishesForProfile } from '@/lib/dish-picks'
import { useCartStore, type Order } from '@/stores/cart-store'
import { allergenOptions, dietOptions, useProfileStore } from '@/stores/profile-store'
import { useUiStore } from '@/stores/ui-store'
import { cn, formatRupees } from '@/lib/utils'

const stages: { id: OrderStatus; label: string }[] = [
  { id: 'PLACED', label: 'Placed' },
  { id: 'ACCEPTED', label: 'Accepted' },
  { id: 'PREPARING', label: 'Preparing' },
  { id: 'OUT_FOR_DELIVERY', label: 'On the way' },
  { id: 'DELIVERED', label: 'Delivered' },
]

const statusLabel: Record<OrderStatus, string> = {
  PLACED: 'Order placed',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'On the way',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

const statusStyle: Record<OrderStatus, string> = {
  PLACED: 'bg-warn-soft text-warn',
  ACCEPTED: 'bg-mist text-pine',
  PREPARING: 'bg-mist text-pine',
  OUT_FOR_DELIVERY: 'bg-mist text-pine',
  DELIVERED: 'bg-pine text-paper',
  CANCELLED: 'bg-danger-soft text-danger',
}

function formatOrderTime(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Just now'
  return `${date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })} · ${date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
}

const panel = 'rounded-[8px] border border-line bg-card p-4'
const action = 'rounded-[6px] border border-line bg-mist text-ink transition-colors duration-100 hover:bg-pine hover:text-white'

function TrackingStages({ current, preview = false }: { current: number; preview?: boolean }) {
  const steps = preview ? stages.slice(0, 4) : stages
  return (
    <ol className={cn(
      'grid grid-cols-2 items-center gap-3 rounded-[6px] border border-line bg-paper p-3',
      preview ? 'sm:grid-cols-4' : 'xl:grid-cols-5',
    )}>
      {steps.map((stage, index) => (
        <li
          key={stage.id}
          aria-current={index === current ? 'step' : undefined}
          className={cn('flex items-center gap-2 text-xs font-medium', index > current && 'text-ink-soft')}
        >
          <span className={cn(
            'flex size-5 shrink-0 items-center justify-center rounded-full',
            index < current && 'bg-online text-[#022c22]',
            index === current && 'bg-pine text-white',
            index > current && 'border border-line bg-mist',
          )}>
            {index < current ? <Check size={13} aria-label="Complete" /> : index + 1}
          </span>
          {stage.label}
        </li>
      ))}
    </ol>
  )
}

function OrderCard({ order, locality }: { order: Order; locality: string }) {
  const cancelOrder = useCartStore((state) => state.cancelOrder)
  const showToast = useUiStore((state) => state.showToast)
  const [restoring, setRestoring] = useState(false)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const cancelled = order.status === 'CANCELLED'
  const currentIndex = cancelled
    ? -1
    : stages.findIndex((stage) => stage.id === order.status)
  const active = order.status !== 'DELIVERED' && !cancelled
  const restoreBasket = async () => {
    const { lines, clearCart, addDish } = useCartStore.getState()
    if (lines.length && !window.confirm('Replace your current cart with this order?')) return
    setRestoring(true)
    try {
      if (lines.length) {
        const result = await clearCart()
        if (!result.ok) {
          showToast(result.error ?? 'Could not clear your cart')
          return
        }
      }
      for (const item of order.items) {
        const result = await addDish(orderItemToCatalogDish(order, item), item.quantity)
        if (!result.ok) {
          showToast(result.error ?? 'Could not restore your basket')
          return
        }
      }
      setActivePage('cart')
    } finally {
      setRestoring(false)
    }
  }

  const cancellable = order.status === 'PLACED' || order.status === 'ACCEPTED'

  return (
    <article className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[15px] leading-5 font-semibold tracking-[-0.025em] text-ink">
              {order.restaurantName}
            </h2>
            <span
              className={cn(
                'inline-flex items-center rounded-[6px] px-2 py-0.5 text-xs font-medium',
                statusStyle[order.status],
              )}
            >
              {statusLabel[order.status]}
            </span>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-soft">
            <span className="font-mono text-[11px]">#{order.id.slice(0, 8)}</span>
            <span className="text-ink-soft/40">·</span>
            <span>{formatOrderTime(order.createdAt)}</span>
            {order.etaMins != null && (
              <span className="inline-flex items-center gap-1">
                <Clock size={11} className="text-online" />
                ETA {order.etaMins} min
              </span>
            )}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-base leading-5 font-semibold tracking-[-0.03em] text-ink tabular-nums">
            {formatRupees(order.totalAmount)}
          </p>
          <p className="mt-1.5 text-[11px] text-ink-soft">
            {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 border-t border-line pt-4">
        {order.items.map((item) => (
          <div key={item.dishId} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink-soft">
              <span className="font-semibold text-ink">{item.quantity}×</span> {item.name}
            </span>
            <span className="shrink-0 text-xs font-medium text-ink tabular-nums">
              {formatRupees(item.lineTotal)}
            </span>
          </div>
        ))}
      </div>

      {order.deliveryInstructions && (
        <p className="mt-3 break-words text-xs text-ink-soft">
          Delivery instructions · {order.deliveryInstructions}
        </p>
      )}

      {cancelled ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-lg bg-danger-soft px-3.5 py-3 text-xs font-medium text-danger">
          <X size={14} />
          This order was cancelled. Nothing was charged.
        </div>
      ) : order.status !== 'DELIVERED' ? (
        <div className="mt-3">
          <TrackingStages current={currentIndex} />
        </div>
      ) : null}

      {!cancelled && order.items.length > 1 && (
        <button
          type="button"
          disabled={restoring}
          onClick={() => void restoreBasket()}
          className={cn(action, 'mt-3 px-3 py-1 text-xs font-medium disabled:opacity-50')}
        >
          {restoring ? 'Restoring…' : 'Reorder basket'}
        </button>
      )}

      {active && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[6px] bg-paper px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[11px] text-ink-soft">
            <MapPin size={12} className="text-pine" />
            Delivering to {locality} · Genie is tracking updates
          </p>
          {cancellable && (
            <button
              type="button"
              onClick={() => {
                void cancelOrder(order.id).then((res) => {
                  showToast(res.ok ? 'Order cancelled' : (res.error ?? 'Could not cancel order'))
                })
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-card px-3.5 text-xs font-semibold text-danger shadow-soft transition hover:bg-danger-soft"
            >
              <X size={13} />
              Cancel order
            </button>
          )}
        </div>
      )}
    </article>
  )
}

function orderItemToCatalogDish(order: Order, item: Order['items'][number]): CatalogDish {
  return {
    id: item.dishId,
    restaurant_id: order.restaurantId,
    name: item.name,
    veg_type: item.vegType,
    jain_friendly: false,
    spice_level: item.spiceLevel,
    allergens: item.allergens,
    price: item.unitPrice,
    prep_minutes: 1,
    rating: 0,
    eta_mins: order.etaMins,
    restaurant_name: order.restaurantName,
    restaurant_cuisine: order.restaurantCuisine,
    restaurant_city: '',
    restaurant_is_open: true,
  }
}

function ReorderRow({ dish, children }: { dish: CatalogDish; children: ReactNode }) {
  const diet = dish.jain_friendly
    ? 'Jain'
    : { veg: 'Veg', egg: 'Egg', nonveg: 'Non-veg' }[dish.veg_type]
  return (
    <div className="flex items-center justify-between gap-3 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <FoodImage dish={dish} cuisine={dish.restaurant_cuisine} className="size-11 shrink-0 rounded-[6px] object-cover" />
        <div className="min-w-0">
          <p className="truncate text-sm leading-[19px] font-medium">{dish.name}</p>
          <p className="text-[13px] leading-[18px] text-ink-soft tabular-nums">
            {dish.restaurant_name} · {dish.eta_mins != null && `${dish.eta_mins} min · `}{diet}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
        <span className="text-sm leading-[19px] font-medium tabular-nums">{formatRupees(dish.price)}</span>
        {children}
      </div>
    </div>
  )
}

export function OrdersPage() {
  const orders = useCartStore((state) => state.orders)
  const fetchOrders = useCartStore((state) => state.fetchOrders)
  const showToast = useUiStore((state) => state.showToast)
  const isLoading = useCartStore((state) => state.isLoadingOrders)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const diet = useProfileStore((state) => state.diet)
  const allergens = useProfileStore((state) => state.allergens)
  const locality = useProfileStore((state) => state.locality)
  const city = useProfileStore((state) => state.city)

  useEffect(() => {
    void fetchOrders()
  }, [fetchOrders])

  const activeOrders = orders.filter(
    (order) => order.status !== 'DELIVERED' && order.status !== 'CANCELLED',
  )

  const hasActiveOrder = activeOrders.length > 0

  useEffect(() => {
    if (!hasActiveOrder) return
    const interval = window.setInterval(() => {
      void fetchOrders()
    }, 10_000)
    return () => window.clearInterval(interval)
  }, [hasActiveOrder, fetchOrders])

  const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet
  const [suggestions, setSuggestions] = useState<CatalogDish[]>([])
  const quickPicks = suggestions.filter(
    (dish) => dish.restaurant_city === city && dishFitsProfile(dish, { diet, allergens }),
  )

  useEffect(() => {
    let cancelled = false
    pickDishesForProfile({ city, diet, allergens, limit: 3 })
      .then((dishes) => {
        if (!cancelled) setSuggestions(dishes)
      })
      .catch(() => {
        if (!cancelled) setSuggestions([])
      })
    return () => {
      cancelled = true
    }
  }, [city, diet, allergens])

  const history = orders.filter(
    (order) => order.status === 'DELIVERED' || order.status === 'CANCELLED',
  )
  const previousDishes = new Map<string, CatalogDish>()
  for (const order of orders) {
    if (order.status === 'CANCELLED') continue
    for (const item of order.items) {
      if (!previousDishes.has(item.dishId)) {
        previousDishes.set(item.dishId, orderItemToCatalogDish(order, item))
      }
    }
  }
  const reorders = [
    ...previousDishes.values(),
    ...quickPicks.filter((dish) => !previousDishes.has(dish.id)),
  ].slice(0, 3)
  const exclusions = allergenOptions
    .filter((option) => allergens.includes(option.id))
    .map((option) => option.label.toLowerCase())
  const picksLabel = exclusions.length
    ? `${exclusions.join(', ')}-free ${dietLabel.toLowerCase()}`
    : dietLabel

  const addToCart = async (dish: CatalogDish, review: boolean) => {
    const [first] = useCartStore.getState().lines
    if (first && first.restaurantId !== dish.restaurant_id) {
      showToast('Your cart contains dishes from another kitchen. Review it before reordering.')
      setActivePage('cart')
      return
    }
    if (await addDishWithToast(dish) && review) setActivePage('cart')
  }

  return (
    <div className="h-full overflow-y-auto text-ink app-scrollbar">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
        <div>
          <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.35px]">Orders</h1>
          <p className="mt-0.5 text-[13px] leading-[18px] text-ink-soft">
            Live order tracking and one-tap reorders in {locality}.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[13px] leading-[18px] font-medium">
          <button
            type="button"
            onClick={() => setActivePage('home')}
            className="rounded-[6px] bg-pine px-3 py-1 text-white transition-opacity duration-100 hover:opacity-90"
          >
            Browse food
          </button>
          <button
            type="button"
            onClick={() => setActivePage('genie')}
            className="rounded-[6px] border border-line bg-card px-3 py-1 transition-colors duration-100 hover:bg-mist"
          >
            Ask Genie
          </button>
        </div>
      </header>

      <div className="grid items-start gap-6 p-4 sm:p-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
          {hasActiveOrder ? (
            activeOrders.map((order) => <OrderCard key={order.id} order={order} locality={locality} />)
          ) : (
            <section className={cn(panel, 'space-y-3')}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.1px]">
                    {isLoading ? 'Loading orders…' : 'No active orders'}
                  </h2>
                  <p className="text-[13px] leading-[18px] text-ink-soft">
                    Live stage updates appear here once an order is placed.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-line bg-paper px-2 py-0.5 text-xs font-medium text-online">
                  <span className="size-1.5 rounded-full bg-online" />
                  Preview
                </span>
              </div>
              <TrackingStages current={2} preview />
            </section>
          )}

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base leading-[22px] font-semibold tracking-[-0.2px]">Quick reorder</h2>
              <button type="button" onClick={() => setActivePage('home')} className="text-xs font-medium text-ink-soft hover:text-ink">
                Explore all →
              </button>
            </div>
            <div className="divide-y divide-line rounded-[8px] border border-line bg-card">
              {reorders.map((dish) => (
                <ReorderRow key={dish.id} dish={dish}>
                  <button
                    type="button"
                    aria-label={`Reorder ${dish.name}`}
                    onClick={() => void addToCart(dish, true)}
                    className={cn(action, 'px-3 py-1 text-xs font-medium')}
                  >
                    Reorder
                  </button>
                </ReorderRow>
              ))}
              {reorders.length === 0 && (
                <p className="p-3 text-[13px] text-ink-soft">Browse food to find dishes in {city}.</p>
              )}
            </div>
          </section>

          {history.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-semibold">Past orders</h2>
              {history.map((order) => <OrderCard key={order.id} order={order} locality={locality} />)}
            </section>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-3 lg:col-span-4">
          <section className={cn(panel, 'space-y-3')}>
            <div>
              <h2 className="text-[15px] leading-5 font-semibold tracking-[-0.1px]">Start with a favourite</h2>
              <p className="mt-0.5 text-[13px] leading-[18px] text-ink-soft first-letter:uppercase">
                {picksLabel} picks.
              </p>
            </div>
            <div className="space-y-2">
              {quickPicks.slice(0, 2).map((dish) => (
                <div key={dish.id} className="flex items-center gap-2 rounded-[6px] border border-line bg-paper p-2">
                  <FoodImage dish={dish} cuisine={dish.restaurant_cuisine} className="size-9 shrink-0 rounded-[6px] object-cover" />
                  <div className="min-w-0 flex-1 font-medium">
                    <p className="truncate text-[13px] leading-[18px]">{dish.name}</p>
                    <p className="text-xs text-ink-soft tabular-nums">
                      {dish.restaurant_name} · {formatRupees(dish.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Add ${dish.name}`}
                    onClick={() => void addToCart(dish, false)}
                    className={cn(action, 'flex size-7 shrink-0 items-center justify-center')}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>
          <section className={cn(panel, 'space-y-1')}>
            <h3 className="text-sm leading-[19px] font-medium">Delivery details</h3>
            <p className="text-[13px] leading-[18px] font-medium">{locality}, {city}</p>
            <p className="text-[13px] leading-[18px] text-balance text-ink-soft">
              Live orders show stage-by-stage updates and can be cancelled before preparation begins.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}
