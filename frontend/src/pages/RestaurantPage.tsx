import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  Flame,
  MapPin,
  Minus,
  Plus,
  Search,
  Star,
} from 'lucide-react'

import { getMenu } from '@/api/endpoints/catalog'
import type { CatalogDish, Dish, MenuResponse } from '@/api/schemas/catalog'
import { FoodImage } from '@/components/food/FoodImage'
import { VegTypeMark } from '@/components/food/VegTypeMark'
import { addDishWithToast } from '@/lib/cart-actions'
import { formatRupees } from '@/lib/utils'
import { useCartStore } from '@/stores/cart-store'
import { useUiStore } from '@/stores/ui-store'

type MenuVegFilter = 'all' | 'veg' | 'jain'

function dishToCatalogDish(dish: Dish, restaurant: MenuResponse['restaurant']): CatalogDish {
  return {
    ...dish,
    restaurant_name: restaurant.name,
    restaurant_cuisine: restaurant.cuisine,
    restaurant_city: restaurant.city,
    restaurant_is_open: restaurant.is_open,
  }
}

export function RestaurantPage() {
  const restaurantId = useUiStore((state) => state.selectedRestaurantId)
  const setActivePage = useUiStore((state) => state.setActivePage)
  const showToast = useUiStore((state) => state.showToast)

  const lines = useCartStore((state) => state.lines)
  const increment = useCartStore((state) => state.increment)
  const decrement = useCartStore((state) => state.decrement)

  const [fetchState, setFetchState] = useState<{
    restaurantId: string
    data: MenuResponse | null
    error: string | null
  } | null>(null)
  const [query, setQuery] = useState('')
  const [vegFilter, setVegFilter] = useState<MenuVegFilter>('all')

  useEffect(() => {
    if (!restaurantId) return
    let cancelled = false

    getMenu(restaurantId)
      .then((data) => {
        if (!cancelled) {
          setFetchState({ restaurantId, data, error: null })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchState({
            restaurantId,
            data: null,
            error: 'Could not load this restaurant menu.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [restaurantId])

  const loading = Boolean(restaurantId && fetchState?.restaurantId !== restaurantId)
  const menuData =
    restaurantId && fetchState?.restaurantId === restaurantId ? fetchState.data : null
  const error = !restaurantId
    ? 'No restaurant selected.'
    : fetchState?.restaurantId === restaurantId
      ? fetchState.error
      : null

  const filteredDishes = useMemo(() => {
    if (!menuData) return []
    const needle = query.trim().toLowerCase()
    return menuData.dishes.filter((dish) => {
      if (vegFilter === 'veg' && dish.veg_type !== 'veg') return false
      if (vegFilter === 'jain' && !dish.jain_friendly) return false
      if (needle && !dish.name.toLowerCase().includes(needle)) return false
      return true
    })
  }, [menuData, query, vegFilter])

  const handleAdd = async (dish: Dish) => {
    if (!menuData) return
    await addDishWithToast(dishToCatalogDish(dish, menuData.restaurant), 1)
  }

  if (loading) {
    return (
      <div className="h-full overflow-y-auto app-scrollbar">
        <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
          <div className="h-8 w-32 animate-pulse rounded-lg bg-card" />
          <div className="mt-4 h-36 animate-pulse rounded-xl border border-line bg-card" />
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="h-36 animate-pulse rounded-xl border border-line bg-card" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !menuData) {
    return (
      <div className="h-full overflow-y-auto app-scrollbar">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActivePage('home')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:bg-mist hover:text-pine"
          >
            <ArrowLeft size={14} />
            Back to home
          </button>
          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-12 text-center">
            <AlertCircle size={20} className="text-warn" />
            <h1 className="mt-3 text-lg font-medium text-ink">Restaurant unavailable</h1>
            <p className="mt-1 text-sm text-ink-soft">{error ?? 'Restaurant not found.'}</p>
          </div>
        </div>
      </div>
    )
  }

  const { restaurant } = menuData
  const isClosed = !restaurant.is_open

  return (
    <div className="h-full overflow-y-auto app-scrollbar">
      <div className="mx-auto max-w-[1440px] px-4 pt-5 pb-20 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setActivePage('home')}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink-soft transition-colors hover:bg-mist hover:text-pine"
        >
          <ArrowLeft size={14} />
          All kitchens
        </button>

        <section className="mt-5 overflow-hidden border-b border-line">
          <div className="grid gap-6 py-6 md:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-3xl">
                  {restaurant.name}
                </h1>
                <span
                  className={
                    isClosed
                      ? 'rounded-md border border-danger-border bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-danger'
                      : 'rounded-md bg-mist px-2 py-0.5 text-[11px] font-medium text-pine'
                  }
                >
                  {isClosed ? 'Closed' : 'Open'}
                </span>
              </div>

              <p className="mt-1 text-sm text-ink-soft">
                {restaurant.cuisine} · {restaurant.city} · {restaurant.open_hours}
              </p>

              {restaurant.description && (
                <p className="mt-2.5 max-w-[70ch] text-sm leading-relaxed text-ink-soft">
                  {restaurant.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-ink-soft tabular-nums">
                <span className="inline-flex items-center gap-1 font-medium text-ink">
                  <Star size={13} className="fill-amber text-amber" />
                  {restaurant.rating.toFixed(1)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={13} />
                  {restaurant.eta_mins ?? 28} min ETA
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} />
                  {restaurant.distance_km ?? 2} km away
                </span>
                <span className="font-medium text-pine">
                  {'₹'.repeat(restaurant.price_band)}
                </span>
                <span>{menuData.dishes.length} dishes</span>
              </div>
            </div>


          </div>

          {isClosed && (
            <div className="border-t border-danger-border bg-danger-soft px-4 py-2.5 text-xs font-medium text-danger sm:px-6">
              This kitchen is currently closed and cannot accept new orders.
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
              Menu
              <span className="ml-2 font-sans text-xs font-normal text-ink-soft tabular-nums">
                {filteredDishes.length} shown
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-9 items-center gap-2 rounded-lg border border-line bg-card px-3 focus-within:border-pine/50">
                <Search size={14} className="text-ink-soft" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search menu"
                  aria-label="Search restaurant menu"
                  className="w-40 bg-transparent text-xs text-ink outline-none placeholder:text-ink-soft/60 sm:w-52"
                />
              </div>

              <div className="inline-flex h-9 items-center rounded-lg border border-line bg-card p-0.5">
                {(['all', 'veg', 'jain'] as const).map((option) => {
                  const active = vegFilter === option
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setVegFilter(option)}
                      aria-pressed={active}
                      className={`h-full rounded-md px-3 text-xs font-medium capitalize transition-colors ${
                        active
                          ? 'bg-pine text-paper'
                          : 'text-ink-soft hover:bg-paper hover:text-ink'
                      }`}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {filteredDishes.length === 0 ? (
            <div className="mt-4 rounded-xl border border-line bg-card px-6 py-10 text-center">
              <p className="text-sm text-ink-soft">No dishes match your filter.</p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredDishes.map((dish) => {
                const qty = lines.find((line) => line.dishId === dish.id)?.quantity ?? 0
                return (
                  <article
                    key={dish.id}
                    className="flex min-h-40 overflow-hidden rounded-lg border border-line bg-card"
                  >
                    <div className="relative w-32 shrink-0 overflow-hidden bg-paper sm:w-44">
                      <FoodImage
                        dish={dish}
                        cuisine={restaurant.cuisine}
                        className="size-full object-cover"
                      />
                      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-card/95 px-2 py-0.5 text-[11px] font-medium text-ink tabular-nums">
                        <Clock size={10} />
                        {dish.eta_mins ?? restaurant.eta_mins ?? 28} min
                      </span>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col p-4">
                      <div className="flex items-start gap-1.5">
                        <span className="mt-0.5 shrink-0">
                          <VegTypeMark vegType={dish.veg_type} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-1 text-sm font-medium text-ink">
                            {dish.name}
                          </h3>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-ink-soft tabular-nums">
                        <span className="inline-flex items-center gap-1 text-ink">
                          <Star size={11} className="fill-amber text-amber" />
                          {dish.rating.toFixed(1)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame size={11} />
                          Spice {dish.spice_level}
                        </span>
                        {dish.jain_friendly && (
                          <span className="rounded bg-mist px-1.5 py-0.5 text-[10px] font-medium text-pine">
                            Jain
                          </span>
                        )}
                        {dish.allergens.length > 0 && (
                          <span className="truncate text-warn">
                            Has {dish.allergens.join(', ')}
                          </span>
                        )}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                        <span className="text-base font-medium text-ink tabular-nums">
                          {formatRupees(dish.price)}
                        </span>
                        {qty > 0 ? (
                          <div className="inline-flex items-center rounded-lg border border-line bg-paper">
                            <button
                              type="button"
                              onClick={async () => {
                                const result = await decrement(dish.id)
                                if (!result.ok) {
                                  showToast(result.error ?? 'Could not update quantity')
                                }
                              }}
                              className="flex size-8 items-center justify-center rounded-l-lg text-pine transition-colors hover:bg-mist"
                              aria-label={`Decrease ${dish.name} quantity`}
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-6 text-center text-xs font-medium tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={isClosed}
                              onClick={async () => {
                                const result = await increment(dish.id)
                                if (!result.ok) {
                                  showToast(result.error ?? 'Could not update quantity')
                                }
                              }}
                              className="flex size-8 items-center justify-center rounded-r-lg text-pine transition-colors hover:bg-mist disabled:opacity-40"
                              aria-label={`Increase ${dish.name} quantity`}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isClosed}
                            onClick={() => void handleAdd(dish)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-mist px-3 text-xs font-medium text-pine transition-colors hover:bg-pine hover:text-paper disabled:cursor-not-allowed disabled:bg-paper disabled:text-ink-soft"
                          >
                            <Plus size={13} />
                            {isClosed ? 'Closed' : 'Add'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
        <aside className="mt-6 h-fit rounded-lg border border-line bg-card p-4">
          <div className="flex items-center justify-between border-b border-line pb-3"><h2 className="text-base font-semibold text-ink">Basket</h2><span className="text-xs text-ink-soft">{lines.reduce((n, line) => n + line.quantity, 0)} items</span></div>
          {lines.length === 0 ? <p className="py-6 text-sm text-ink-soft">Your basket is empty. Add a dish to get started.</p> : <div className="divide-y divide-line">{lines.map((line) => <div key={line.dishId} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-ink">{line.name}</p><p className="text-xs text-ink-soft">{formatRupees(line.unitPrice)} each</p></div><div className="flex items-center rounded border border-line text-sm"><button type="button" aria-label={`Remove one ${line.name}`} onClick={() => void decrement(line.dishId)} className="px-2 py-1">−</button><span>{line.quantity}</span><button type="button" aria-label={`Add one ${line.name}`} onClick={() => void increment(line.dishId)} className="px-2 py-1">+</button></div></div>)}</div>}
          <div className="flex justify-between border-t border-line py-3 text-sm"><span className="text-ink-soft">Subtotal</span><span className="font-semibold text-ink">{formatRupees(lines.reduce((n, line) => n + line.unitPrice * line.quantity, 0))}</span></div>
          <button type="button" onClick={() => setActivePage('cart')} className="w-full rounded-md bg-pine px-4 py-2.5 text-sm font-medium text-white">Review order →</button>
        </aside>
        </div>
      </div>
    </div>
  )
}
