import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Check,
  Clock,
  Cookie,
  MapPin,
  Plus,
  ReceiptText,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'

import { FoodImage } from '@/components/food/FoodImage'
import { VegTypeMark } from '@/components/food/VegTypeMark'
import type { OrderStatus } from '@/api/schemas/common'
import type { CatalogDish } from '@/api/schemas/catalog'
import { pickDishesForProfile } from '@/lib/dish-picks'
import { useCartStore, type Order } from '@/stores/cart-store'
import { dietOptions, useProfileStore } from '@/stores/profile-store'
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

function OrderCard({ order, index, locality }: { order: Order; index: number; locality: string }) {
  const cancelOrder = useCartStore((state) => state.cancelOrder)
  const showToast = useUiStore((state) => state.showToast)
  const cancelled = order.status === 'CANCELLED'
  const currentIndex = cancelled
    ? -1
    : stages.findIndex((stage) => stage.id === order.status)
  const active = order.status !== 'DELIVERED' && !cancelled
  const cancellable = order.status === 'PLACED' || order.status === 'ACCEPTED'

  return (
    <article
      className="rise-in rounded-[28px] bg-card p-4 shadow-card sm:p-6"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[21px] leading-tight font-bold tracking-[-0.025em] text-ink">
              {order.restaurantName}
            </h2>
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-semibold',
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
            <span className="text-ink-soft/40">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock size={11} className="text-pine" />
              ETA {order.etaMins} min
            </span>
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-[24px] leading-none font-bold tracking-[-0.03em] text-ink tabular-nums">
            {formatRupees(order.totalAmount)}
          </p>
          <p className="mt-1.5 text-[11px] text-ink-soft">
            {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 rounded-[20px] bg-paper/80 p-3.5 sm:p-4">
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

      {cancelled ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-[18px] bg-danger-soft px-3.5 py-3 text-xs font-medium text-danger">
          <X size={14} />
          This order was cancelled. Nothing was charged.
        </div>
      ) : (
        <div className="mt-5">
          <div className="flex items-start">
            {stages.map((stage, index) => {
              const reached = index <= currentIndex
              const complete = index < currentIndex || order.status === 'DELIVERED'
              const current = index === currentIndex
              return (
                <div key={stage.id} className="flex flex-1 items-start last:flex-none">
                  <div className="flex w-14 flex-col items-center gap-1.5 sm:w-20">
                    <span
                      className={cn(
                        'flex size-6 items-center justify-center rounded-full text-[10px] font-semibold transition-colors duration-300',
                        reached
                          ? 'bg-pine text-paper'
                          : 'bg-mist/45 text-ink-soft/60',
                        current && 'shadow-[0_0_0_4px_var(--mist)]',
                      )}
                    >
                      {complete ? <Check size={12} strokeWidth={2.8} /> : index + 1}
                    </span>
                    <span
                      className={cn(
                        'text-center text-[10px] leading-tight font-medium transition-colors duration-300',
                        reached ? 'text-ink' : 'text-ink-soft/60',
                        current && 'font-semibold text-pine',
                      )}
                    >
                      {stage.label}
                    </span>
                  </div>
                  {index < stages.length - 1 && (
                    <span
                      className={cn(
                        'mt-3 mr-1.5 ml-1.5 h-0.5 flex-1 rounded-full transition-colors duration-500 sm:mr-2 sm:ml-2',
                        index < currentIndex ? 'bg-pine' : 'bg-line',
                      )}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {active && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-paper/70 px-3.5 py-3">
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
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-3.5 text-xs font-semibold text-danger shadow-soft transition hover:bg-danger-soft"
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

function QuickAddRow({ dish, onAdd }: { dish: CatalogDish; onAdd: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-[20px] bg-paper/80 p-2.5">
      <FoodImage
        dish={dish}
        cuisine={dish.restaurant_cuisine}
        className="size-12 shrink-0 rounded-[14px] object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5">
          <VegTypeMark vegType={dish.veg_type} />
          <span className="truncate text-xs font-semibold text-ink">{dish.name}</span>
        </p>
        <p className="mt-0.5 truncate text-[11px] text-ink-soft">
          {dish.restaurant_name} · {formatRupees(dish.price)}
        </p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`Add ${dish.name} to cart`}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mist text-pine transition hover:bg-pine hover:text-paper"
      >
        <Plus size={14} strokeWidth={2.5} />
      </button>
    </div>
  )
}

export function OrdersPage() {
  const orders = useCartStore((state) => state.orders)
  const fetchOrders = useCartStore((state) => state.fetchOrders)
  const addDish = useCartStore((state) => state.addDish)
  const clearCart = useCartStore((state) => state.clearCart)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const showToast = useUiStore((state) => state.showToast)
  const diet = useProfileStore((state) => state.diet)
  const allergens = useProfileStore((state) => state.allergens)
  const locality = useProfileStore((state) => state.locality)
  const city = useProfileStore((state) => state.city)

  useEffect(() => {
    void fetchOrders()
  }, [fetchOrders])

  const hasActiveOrder = orders.some(
    (order) => order.status !== 'DELIVERED' && order.status !== 'CANCELLED',
  )

  useEffect(() => {
    if (!hasActiveOrder) return
    const interval = window.setInterval(() => {
      void fetchOrders()
    }, 10_000)
    return () => window.clearInterval(interval)
  }, [hasActiveOrder, fetchOrders])

  const dietLabel = dietOptions.find((option) => option.id === diet)?.label ?? diet
  const [quickPicks, setQuickPicks] = useState<CatalogDish[]>([])

  useEffect(() => {
    let cancelled = false
    pickDishesForProfile({ city, diet, allergens, limit: 3 })
      .then((dishes) => {
        if (!cancelled) setQuickPicks(dishes)
      })
      .catch(() => {
        if (!cancelled) setQuickPicks([])
      })
    return () => {
      cancelled = true
    }
  }, [city, diet, allergens])

  const activeCount = orders.filter(
    (order) => order.status !== 'DELIVERED' && order.status !== 'CANCELLED',
  ).length
  const cancelledCount = orders.filter((order) => order.status === 'CANCELLED').length
  const totalPaid = orders
    .filter((order) => order.status !== 'CANCELLED')
    .reduce((sum, order) => sum + order.totalAmount, 0)

  const latest = orders[0]
  const latestItems = latest?.items ?? []
  const canReorder = latestItems.length > 0 && latest?.status !== 'CANCELLED'

  const handleQuickAdd = async (dish: CatalogDish) => {
    const result = await addDish(dish, 1)
    showToast(result.ok ? `${dish.name} added to cart` : (result.error ?? 'Could not add dish'))
  }

  const handleReorder = async () => {
    if (!latest || latestItems.length === 0) return
    await clearCart()
    for (const item of latestItems) {
      const result = await addDish(orderItemToCatalogDish(latest, item), item.quantity)
      if (!result.ok) {
        showToast(result.error ?? 'Could not restore basket')
        return
      }
    }
    showToast(`${latest.restaurantName} basket restored`)
    setActivePage('cart')
  }

  return (
    <div className="h-full overflow-y-auto app-scrollbar">
      <div className="mx-auto flex min-h-full max-w-[1120px] flex-col px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[34px] leading-tight font-bold tracking-[-0.035em] text-ink">
              Orders
            </h1>
            <p className="mt-1.5 text-sm text-ink-soft">
              Track live orders and revisit past cravings.
            </p>
          </div>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => setActivePage('home')}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-card px-4 text-xs font-semibold text-pine shadow-soft transition hover:bg-mist"
            >
              Order more food
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
            <div className="rise-in flex min-h-[460px] flex-col items-center justify-center rounded-[30px] bg-card px-6 py-10 text-center shadow-card">
              <span className="flex size-14 items-center justify-center rounded-[22px] bg-mist text-pine">
                <ReceiptText size={24} />
              </span>
              <h2 className="mt-4 font-display text-[25px] font-bold tracking-[-0.025em] text-ink">
                No orders yet
              </h2>
              <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-ink-soft">
                When you place an order from your basket or through Genie, it will show up here
                with live status updates.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActivePage('home')}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-pine px-5 text-sm font-semibold text-paper transition hover:bg-pine-soft"
                >
                  Browse food
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('genie')}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-mist/70 px-5 text-sm font-semibold text-pine transition hover:bg-mist"
                >
                  <Sparkles size={14} className="text-amber" />
                  Ask Genie
                </button>
              </div>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-[20px] bg-paper/70 px-4 py-3 text-[11px] text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex size-4 items-center justify-center rounded-full bg-mist font-mono text-[9px] font-semibold text-pine">
                    1
                  </span>
                  Place an order
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex size-4 items-center justify-center rounded-full bg-mist font-mono text-[9px] font-semibold text-pine">
                    2
                  </span>
                  Track live stages
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex size-4 items-center justify-center rounded-full bg-mist font-mono text-[9px] font-semibold text-pine">
                    3
                  </span>
                  Reorder in one tap
                </span>
              </div>

              <div className="mt-7 w-full max-w-[430px] rounded-[24px] bg-paper/70 p-4 text-left">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-ink">Live tracking preview</p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold text-pine">
                    <span className="size-1.5 rounded-full bg-online" />
                    Preparing
                  </span>
                </div>
                <div className="mt-3.5 flex items-center">
                  {['Placed', 'Accepted', 'Preparing', 'On the way'].map((label, step) => (
                    <div key={label} className="flex flex-1 items-center last:flex-none">
                      <div className="flex flex-col items-center gap-1">
                        <span
                          className={cn(
                            'flex size-5 items-center justify-center rounded-full text-[9px] font-semibold',
                            step <= 2
                              ? 'bg-pine text-paper'
                              : 'bg-mist text-ink-soft/60',
                          )}
                        >
                          {step < 2 ? <Check size={10} strokeWidth={3} /> : step + 1}
                        </span>
                        <span
                          className={cn(
                            'text-[9.5px] leading-tight',
                            step <= 2 ? 'font-semibold text-ink' : 'text-ink-soft/60',
                          )}
                        >
                          {label}
                        </span>
                      </div>
                      {step < 3 && (
                        <span
                          className={cn(
                            'mx-1.5 mb-3 h-0.5 flex-1 rounded-full',
                            step < 2 ? 'bg-pine' : 'bg-mist-deep/60',
                          )}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[10.5px] leading-relaxed text-ink-soft">
                  Every order shows these stages, with Genie watching for delays.
                </p>
              </div>
            </div>

            <aside className="flex flex-col gap-4">
              <section
                className="rise-in rounded-[28px] bg-card p-5 shadow-card"
                style={{ animationDelay: '80ms' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 font-display text-[18px] font-bold tracking-[-0.02em] text-ink">
                    <Cookie size={16} className="text-pine" />
                    Start with a favourite
                  </h2>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
                  {dietLabel} picks that avoid your allergen filters. Add one and it lands
                  straight in your basket.
                </p>
                <div className="mt-3.5 space-y-2">
                  {quickPicks.map((dish) => (
                    <QuickAddRow
                      key={dish.id}
                      dish={dish}
                      onAdd={() => handleQuickAdd(dish)}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('home')}
                  className="mt-3.5 inline-flex items-center gap-1 text-[11px] font-semibold text-pine transition hover:gap-1.5"
                >
                  Browse all {dietLabel.toLowerCase()} dishes
                  <ArrowRight size={12} />
                </button>
              </section>

              <section
                className="rise-in rounded-[28px] bg-card p-5 shadow-card"
                style={{ animationDelay: '140ms' }}
              >
                <h2 className="flex items-center gap-1.5 font-display text-[18px] font-bold tracking-[-0.02em] text-ink">
                  <MapPin size={15} className="text-pine" />
                  Delivery details
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  {locality}, {city}
                  <br />
                  Live orders show stage-by-stage updates and can be cancelled while the kitchen
                  is preparing them.
                </p>
              </section>
            </aside>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div
                className="rise-in flex items-center gap-3 rounded-[22px] bg-card p-4 shadow-soft"
                style={{ animationDelay: '40ms' }}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-mist text-pine">
                  <Clock size={17} />
                </span>
                <div>
                  <p className="font-display text-[22px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
                    {activeCount}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-soft">In progress</p>
                </div>
              </div>
              <div
                className="rise-in flex items-center gap-3 rounded-[22px] bg-card p-4 shadow-soft"
                style={{ animationDelay: '90ms' }}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-mist text-pine">
                  <ReceiptText size={17} />
                </span>
                <div>
                  <p className="font-display text-[22px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
                    {orders.length}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-soft">
                    Total orders{cancelledCount > 0 ? ` · ${cancelledCount} cancelled` : ''}
                  </p>
                </div>
              </div>
              <div
                className="rise-in flex items-center gap-3 rounded-[22px] bg-card p-4 shadow-soft"
                style={{ animationDelay: '140ms' }}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-mist text-pine">
                  <Sparkles size={17} className="text-amber" />
                </span>
                <div>
                  <p className="font-display text-[22px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
                    {formatRupees(totalPaid)}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-soft">Total value</p>
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="space-y-4">
                {orders.map((order, index) => (
                  <OrderCard key={order.id} order={order} index={index} locality={locality} />
                ))}
              </div>

              <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
                {canReorder && latest && (
                  <section
                    className="rise-in rounded-[26px] bg-card p-5 shadow-card"
                    style={{ animationDelay: '80ms' }}
                  >
                    <h2 className="flex items-center gap-1.5 font-display text-[18px] font-bold tracking-[-0.02em] text-ink">
                      <RotateCcw size={15} className="text-pine" />
                      Order again
                    </h2>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
                      Your last basket from {latest.restaurantName}.
                    </p>
                    <div className="mt-3.5 space-y-1.5 rounded-[18px] bg-paper/80 p-3">
                      {latestItems.map((item) => (
                        <div
                          key={item.dishId}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="min-w-0 truncate text-ink-soft">
                            <span className="font-semibold text-ink">{item.quantity}×</span>{' '}
                            {item.name}
                          </span>
                          <span className="shrink-0 font-medium text-ink tabular-nums">
                            {formatRupees(item.lineTotal)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleReorder}
                      className="mt-3.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-pine text-xs font-semibold text-paper transition hover:bg-pine-soft"
                    >
                      Reorder · {formatRupees(latest.totalAmount)}
                      <ArrowRight size={13} />
                    </button>
                  </section>
                )}

                <section
                  className="rise-in rounded-[26px] bg-card p-5 shadow-card"
                  style={{ animationDelay: '140ms' }}
                >
                  <h2 className="flex items-center gap-1.5 font-display text-[18px] font-bold tracking-[-0.02em] text-ink">
                    <MapPin size={15} className="text-pine" />
                    Delivery details
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                    {locality}, {city}
                    <br />
                    Pay on delivery · Free delivery on every order
                  </p>
                </section>

                <section
                  className="rise-in rounded-[26px] bg-pine p-5 text-paper"
                  style={{ animationDelay: '200ms' }}
                >
                  <h2 className="flex items-center gap-1.5 font-display text-[18px] font-bold tracking-[-0.02em]">
                    <Sparkles size={15} className="text-amber" />
                    Ordering again?
                  </h2>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-mist/85">
                    Ask Genie to plan the next meal around your budget and diet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActivePage('genie')}
                    className="mt-3.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-card text-xs font-semibold text-pine transition hover:bg-mist"
                  >
                    Ask Genie
                    <ArrowRight size={13} />
                  </button>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
