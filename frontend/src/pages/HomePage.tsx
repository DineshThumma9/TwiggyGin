import { useMemo, type FormEvent } from 'react'
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  MapPin,
  Mic,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react'

import { FoodImage } from '@/components/food/FoodImage'
import { VegMark } from '@/components/food/VegMark'
import { RobotAvatar } from '@/components/genie/RobotAvatar'
import { dishById, demoRestaurants, featuredDishId, formatRupees, restaurantById } from '@/data/demo-catalog'
import type { Dish } from '@/api/schemas/catalog'
import { catalogFilters, filterCatalog, useCatalogStore } from '@/stores/catalog-store'
import { cartCount, useCartStore } from '@/stores/cart-store'
import { useProfileStore } from '@/stores/profile-store'
import { useUiStore } from '@/stores/ui-store'

function dishTag(dish: Dish) {
  if (dish.rating >= 4.7) return 'Top rated'
  if (dish.spice_level >= 4) return 'Spicy pick'
  if (dish.allergens.length === 0) return 'Clean plate'
  if (dish.veg_type === 'veg') return 'Veg favourite'
  return 'Popular'
}

function VegOrNonVegMark({ vegType }: { vegType: Dish['veg_type'] }) {
  if (vegType === 'veg') return <VegMark />
  return (
    <span
      className="inline-flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border border-destructive"
      aria-label="Non-vegetarian"
    >
      <span className="size-1.5 rounded-full bg-destructive" />
    </span>
  )
}

export function HomePage() {
  const query = useCatalogStore((state) => state.query)
  const activeFilters = useCatalogStore((state) => state.activeFilters)
  const setQuery = useCatalogStore((state) => state.setQuery)
  const toggleFilter = useCatalogStore((state) => state.toggleFilter)
  const clearFilters = useCatalogStore((state) => state.clearFilters)

  const lines = useCartStore((state) => state.lines)
  const addDish = useCartStore((state) => state.addDish)
  const increment = useCartStore((state) => state.increment)
  const decrement = useCartStore((state) => state.decrement)
  const totalItems = cartCount(lines)

  const locality = useProfileStore((state) => state.locality)
  const city = useProfileStore((state) => state.city)

  const setActivePage = useUiStore((state) => state.setActivePage)
  const setGenieWindowOpen = useUiStore((state) => state.setGenieWindowOpen)
  const showToast = useUiStore((state) => state.showToast)

  const filteredDishes = useMemo(
    () => filterCatalog(query, activeFilters),
    [query, activeFilters],
  )

  const featuredDish = dishById.get(featuredDishId)
  const featuredRestaurant = featuredDish
    ? restaurantById.get(featuredDish.restaurant_id)
    : undefined
  const featuredQty = featuredDish
    ? (lines.find((line) => line.dishId === featuredDish.id)?.quantity ?? 0)
    : 0

  const handleAdd = (dish: Dish) => {
    const otherRestaurant =
      lines.length > 0 && lines[0].restaurantId !== dish.restaurant_id
    addDish(dish, 1)
    showToast(
      otherRestaurant
        ? `Started a new basket at ${restaurantById.get(dish.restaurant_id)?.name ?? 'this kitchen'}`
        : `${dish.name} added to cart`,
    )
  }

  const scrollToMenu = () => {
    document.getElementById('popular-dishes')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    scrollToMenu()
  }

  const hasActiveFilter = query.trim().length > 0 || activeFilters.length > 0

  return (
    <div className="h-full overflow-y-auto app-scrollbar">
      <div className="mx-auto max-w-[1240px] px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pt-8">
        <section className="overflow-hidden rounded-[32px] border border-line bg-card p-5 shadow-[0_22px_60px_-42px_rgba(22,84,63,0.45)] sm:p-8 lg:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
            <div>
              <p className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} className="text-pine" />
                  Delivering to {locality}, {city}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mist px-2.5 py-1 text-[11px] text-pine">
                  <Clock size={11} />
                  Open now
                </span>
              </p>
              <h1 className="mt-4 max-w-[14ch] font-display text-[42px] leading-[0.96] font-bold tracking-[-0.045em] text-ink sm:text-[56px]">
                What sounds
                <br />
                <span className="text-pine">good today?</span>
              </h1>
              <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-ink-soft">
                Search a dish, or tell Genie your mood, budget and timing. It checks every rule
                before anything lands in your basket.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-6 flex items-center gap-2 rounded-full border border-line bg-paper p-1.5 pl-2 shadow-[0_16px_36px_-28px_rgba(22,84,63,0.55)] transition focus-within:border-pine/30"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-pine">
                  <Search size={17} />
                </span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent px-1 text-sm text-ink outline-none placeholder:text-ink-soft/55"
                  placeholder="Search biryani, pani puri, dosa…"
                  aria-label="Search dishes and restaurants"
                />
                <button
                  type="button"
                  className="hidden size-10 shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-card hover:text-pine sm:flex"
                  aria-label="Use voice input"
                >
                  <Mic size={17} />
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-pine px-4 text-xs font-semibold text-paper transition hover:bg-pine-soft"
                >
                  Find food
                  <ArrowRight size={14} />
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {catalogFilters.map((filter) => {
                  const active = activeFilters.includes(filter.id)
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => toggleFilter(filter.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-mist-deep bg-mist text-pine'
                          : 'border-line bg-card text-ink-soft hover:border-pine/25 hover:text-pine'
                      }`}
                    >
                      {active && <Check size={12} strokeWidth={2.8} />}
                      {filter.label}
                    </button>
                  )
                })}
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-pine/80 transition hover:text-pine"
                  >
                    Clear
                  </button>
                )}
              </div>

              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-ink-soft/85">
                <ShieldCheck size={13} className="text-pine" />
                Genie checks diet, allergens and budget before anything lands in your basket.
              </p>
            </div>

            {featuredDish && featuredRestaurant && (
              <div className="relative overflow-hidden rounded-[28px] border border-line bg-paper">
                <FoodImage
                  dish={featuredDish}
                  cuisine={featuredRestaurant.cuisine}
                  className="h-[290px] w-full object-cover sm:h-[318px]"
                />
                <div className="absolute inset-x-3 bottom-3 rounded-[22px] border border-line-soft bg-card p-4 shadow-[0_18px_38px_-24px_rgba(22,84,63,0.55)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber">
                        <Sparkles size={11} />
                        Today&apos;s pick
                      </p>
                      <p className="mt-1 line-clamp-1 font-display text-[18px] leading-tight font-bold tracking-[-0.025em] text-ink sm:text-[20px]">
                        {featuredDish.name}
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-soft">
                        <span className="inline-flex items-center gap-1.5">
                          <VegMark />
                          {featuredRestaurant.name}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Star size={11} className="fill-amber text-amber" />
                          {featuredDish.rating.toFixed(1)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} />
                          {featuredDish.eta_mins} min
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className="font-display text-[22px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
                        {formatRupees(featuredDish.price)}
                      </span>
                      {featuredQty > 0 ? (
                        <div className="inline-flex items-center rounded-full border border-line bg-paper">
                          <button
                            type="button"
                            onClick={() => decrement(featuredDish.id)}
                            className="flex size-9 items-center justify-center rounded-full text-pine transition hover:bg-mist"
                            aria-label={`Remove one ${featuredDish.name}`}
                          >
                            <Minus size={14} />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums">
                            {featuredQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => increment(featuredDish.id)}
                            className="flex size-9 items-center justify-center rounded-full text-pine transition hover:bg-mist"
                            aria-label={`Add one more ${featuredDish.name}`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAdd(featuredDish)}
                          className="flex size-10 items-center justify-center rounded-full bg-pine text-paper transition hover:bg-pine-soft"
                          aria-label={`Add ${featuredDish.name} to cart`}
                        >
                          <Plus size={18} strokeWidth={2.4} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section id="popular-dishes" className="mt-9 scroll-mt-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-[26px] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[30px]">
                Popular near you
              </h2>
              <p className="mt-1 text-xs text-ink-soft">
                {filteredDishes.length} {filteredDishes.length === 1 ? 'dish' : 'dishes'}
                {hasActiveFilter ? ' matched to your search' : ' · Real Twiggy menu data · Bengaluru'}
                {totalItems > 0 ? ` · ${totalItems} in cart` : ''}
              </p>
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-xs font-semibold text-pine transition hover:bg-mist"
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredDishes.length === 0 ? (
            <div className="mt-5 flex flex-col items-center justify-center rounded-[28px] border border-dashed border-line bg-card px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-mist text-pine">
                <Search size={20} />
              </span>
              <h3 className="mt-3 font-display text-xl font-bold tracking-[-0.02em]">
                No dishes match those filters
              </h3>
              <p className="mt-1.5 max-w-[38ch] text-sm text-ink-soft">
                Try a broader search, or let Genie find something within your budget.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-10 items-center rounded-full bg-pine px-4 text-xs font-semibold text-paper transition hover:bg-pine-soft"
                >
                  Clear filters
                </button>
                <button
                  type="button"
                  onClick={() => setGenieWindowOpen(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-4 text-xs font-semibold text-pine transition hover:bg-mist"
                >
                  <Sparkles size={13} className="text-amber" />
                  Ask Genie
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filteredDishes.map((dish, index) => {
                const restaurant = restaurantById.get(dish.restaurant_id)
                const qty = lines.find((line) => line.dishId === dish.id)?.quantity ?? 0
                const containsPeanut = dish.allergens.includes('peanut')
                return (
                  <article
                    key={dish.id}
                    className="rise-in group flex flex-col rounded-[26px] border border-line bg-card p-3 transition duration-200 hover:-translate-y-0.5 hover:border-pine/25 hover:shadow-[0_18px_38px_-26px_rgba(22,84,63,0.5)]"
                    style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                  >
                    <div className="relative h-40 overflow-hidden rounded-[20px] bg-mist">
                      <FoodImage
                        dish={dish}
                        cuisine={restaurant?.cuisine}
                        className="size-full object-cover transition duration-300 group-hover:scale-[1.04]"
                      />
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-card/95 px-2.5 py-1 text-[10px] font-semibold text-pine shadow-[0_2px_8px_rgba(23,23,21,0.1)]">
                        {dishTag(dish)}
                      </span>
                      <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-card/95 px-2.5 py-1 text-[10px] font-semibold text-ink shadow-[0_2px_8px_rgba(23,23,21,0.1)]">
                        <Clock size={10} className="text-pine" />
                        {dish.eta_mins ?? 28} min
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col px-1 pt-3.5 pb-1">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5">
                          <VegOrNonVegMark vegType={dish.veg_type} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-[17px] leading-snug font-bold tracking-[-0.02em] text-ink">
                            {dish.name}
                          </h3>
                          <p className="mt-0.5 truncate text-xs text-ink-soft">
                            {restaurant?.name} · {restaurant?.cuisine}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-soft">
                        <span className="inline-flex items-center gap-1 font-semibold text-ink">
                          <Star size={11} className="fill-amber text-amber" />
                          {dish.rating.toFixed(1)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame size={11} className="text-amber" />
                          Spice {dish.spice_level}
                        </span>
                        {containsPeanut ? (
                          <span className="rounded-full bg-amber-soft px-2 py-0.5 font-medium text-warn">
                            Contains peanut
                          </span>
                        ) : dish.allergens.length === 0 ? (
                          <span className="rounded-full bg-mist px-2 py-0.5 font-medium text-pine">
                            No allergens
                          </span>
                        ) : (
                          <span className="truncate">Has {dish.allergens.join(', ')}</span>
                        )}
                      </div>

                      <div className="mt-auto pt-3.5">
                        <div className="flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                          <span className="font-display text-[20px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
                            {formatRupees(dish.price)}
                          </span>
                          {qty > 0 ? (
                            <div className="inline-flex items-center rounded-full border border-line bg-paper">
                              <button
                                type="button"
                                onClick={() => decrement(dish.id)}
                                className="flex size-8 items-center justify-center rounded-full text-pine transition hover:bg-mist"
                                aria-label={`Decrease ${dish.name} quantity`}
                              >
                                <Minus size={13} />
                              </button>
                              <span className="w-5 text-center text-xs font-semibold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => increment(dish.id)}
                                className="flex size-8 items-center justify-center rounded-full text-pine transition hover:bg-mist"
                                aria-label={`Increase ${dish.name} quantity`}
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAdd(dish)}
                              className="inline-flex h-9 items-center gap-1 rounded-full bg-mist px-3.5 text-xs font-semibold text-pine transition hover:bg-pine hover:text-paper"
                              aria-label={`Add ${dish.name} to cart`}
                            >
                              <Plus size={13} strokeWidth={2.4} />
                              Add
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="mt-11">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-[26px] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[30px]">
                Open kitchens near you
              </h2>
              <p className="mt-1 text-xs text-ink-soft">
                {demoRestaurants.length} open places in {city} · sorted by rating
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[...demoRestaurants]
              .sort((a, b) => b.rating - a.rating)
              .slice(0, 6)
              .map((restaurant, index) => {
                const sampleDish = dishById.get(
                  // first demo dish for this restaurant
                  [...dishById.values()].find((dish) => dish.restaurant_id === restaurant.id)?.id ?? '',
                )
                return (
                  <button
                    key={restaurant.id}
                    type="button"
                    onClick={() => {
                      setQuery(restaurant.name)
                      scrollToMenu()
                    }}
                    className="rise-in flex items-center gap-3 rounded-[24px] border border-line bg-card p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-pine/25 hover:bg-mist/35"
                    style={{ animationDelay: `${Math.min(index, 6) * 55}ms` }}
                  >
                    {sampleDish ? (
                      <FoodImage
                        dish={sampleDish}
                        cuisine={restaurant.cuisine}
                        className="size-14 shrink-0 rounded-[18px] object-cover"
                      />
                    ) : (
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-[18px] bg-mist text-pine">
                        <Sparkles size={20} />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-display text-[16px] leading-tight font-bold tracking-[-0.02em] text-ink">
                          {restaurant.name}
                        </p>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold text-pine">
                          <Star size={9} className="fill-amber text-amber" />
                          {restaurant.rating.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-soft">
                        {restaurant.cuisine} · {restaurant.open_hours}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2.5 text-[11px] text-ink-soft">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} className="text-pine" />
                          {restaurant.eta_mins ?? 28} min
                        </span>
                        <span>·</span>
                        <span>{restaurant.distance_km ?? 2} km</span>
                        <span>·</span>
                        <span className="font-semibold text-pine">{'₹'.repeat(restaurant.price_band)}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
          </div>
        </section>

        <section className="mt-11 flex flex-col items-start justify-between gap-5 rounded-[30px] bg-pine p-6 text-paper shadow-[0_24px_56px_-36px_rgba(22,84,63,0.9)] sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-4 sm:items-center">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-paper/10">
              <RobotAvatar size={34} />
            </span>
            <div>
              <h2 className="font-display text-[24px] leading-tight font-bold tracking-[-0.025em] sm:text-[28px]">
                Not sure what to order?
              </h2>
              <p className="mt-1.5 max-w-[50ch] text-sm leading-relaxed text-mist/85">
                Tell Genie your budget, diet and timing. It compares dishes, checks allergens and
                waits for your yes before placing an order.
              </p>
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-wrap gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setActivePage('genie')}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-card px-5 text-sm font-semibold text-pine transition hover:bg-mist sm:flex-none"
            >
              Open Genie
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => setGenieWindowOpen(true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-paper/25 px-5 text-sm font-semibold text-paper transition hover:bg-paper/10 sm:flex-none"
            >
              Quick chat
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
