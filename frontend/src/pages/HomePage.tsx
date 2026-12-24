import { useEffect, useMemo, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Flame,
  MapPin,
  Minus,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react'

import { FoodImage } from '@/components/food/FoodImage'
import { VegTypeMark } from '@/components/food/VegTypeMark'
import { RobotAvatar } from '@/components/genie/RobotAvatar'
import type { CatalogDish } from '@/api/schemas/catalog'
import {
  catalogFilters,
  cityOptions,
  foodPreferenceOptions,
  useCatalogStore,
} from '@/stores/catalog-store'
import { cartCount, useCartStore } from '@/stores/cart-store'
import { useProfileStore } from '@/stores/profile-store'
import { useUiStore } from '@/stores/ui-store'
import { formatRupees } from '@/lib/utils'

export function HomePage() {
  const query = useCatalogStore((state) => state.query)
  const selectedCity = useCatalogStore((state) => state.selectedCity)
  const foodPreference = useCatalogStore((state) => state.foodPreference)
  const activeFilters = useCatalogStore((state) => state.activeFilters)
  const dishes = useCatalogStore((state) => state.dishes)
  const restaurants = useCatalogStore((state) => state.restaurants)
  const featuredDish = useCatalogStore((state) => state.featuredDish)
  const isLoadingDishes = useCatalogStore((state) => state.isLoadingDishes)
  const isLoadingRestaurants = useCatalogStore((state) => state.isLoadingRestaurants)
  const catalogError = useCatalogStore((state) => state.error)
  const restaurantError = useCatalogStore((state) => state.restaurantError)
  const setQuery = useCatalogStore((state) => state.setQuery)
  const setSelectedCity = useCatalogStore((state) => state.setSelectedCity)
  const setFoodPreference = useCatalogStore((state) => state.setFoodPreference)
  const toggleFilter = useCatalogStore((state) => state.toggleFilter)
  const clearFilters = useCatalogStore((state) => state.clearFilters)
  const fetchDishes = useCatalogStore((state) => state.fetchDishes)
  const fetchRestaurants = useCatalogStore((state) => state.fetchRestaurants)

  const lines = useCartStore((state) => state.lines)
  const addDish = useCartStore((state) => state.addDish)
  const increment = useCartStore((state) => state.increment)
  const decrement = useCartStore((state) => state.decrement)
  const totalItems = cartCount(lines)

  const locality = useProfileStore((state) => state.locality)
  const profileCity = useProfileStore((state) => state.city)
  const city = selectedCity ?? profileCity
  const cityChoices = useMemo(() => {
    const choices = new Set<string>([profileCity, ...cityOptions])
    return [...choices]
  }, [profileCity])

  const setActivePage = useUiStore((state) => state.setActivePage)
  const openRestaurant = useUiStore((state) => state.openRestaurant)
  const setGenieWindowOpen = useUiStore((state) => state.setGenieWindowOpen)
  const showToast = useUiStore((state) => state.showToast)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchRestaurants(city)
      void fetchDishes(city)
    }, query.trim() ? 220 : 0)
    return () => window.clearTimeout(timer)
  }, [city, query, foodPreference, activeFilters, fetchRestaurants, fetchDishes])

  const sampleDishByRestaurant = useMemo(() => {
    const map = new Map<string, CatalogDish>()
    for (const dish of dishes) {
      if (!map.has(dish.restaurant_id)) map.set(dish.restaurant_id, dish)
    }
    return map
  }, [dishes])

  const featuredQty = featuredDish
    ? (lines.find((line) => line.dishId === featuredDish.id)?.quantity ?? 0)
    : 0

  const handleQuantityChange = async (action: () => Promise<{ ok: boolean; error?: string }>) => {
    const result = await action()
    if (!result.ok) {
      showToast(result.error ?? 'Could not update quantity')
    }
  }

  const handleAdd = async (dish: CatalogDish) => {
    const otherRestaurant =
      lines.length > 0 && lines[0].restaurantId !== dish.restaurant_id
    const result = await addDish(dish, 1)
    if (!result.ok) {
      showToast(result.error ?? 'Could not add dish')
      return
    }
    showToast(
      otherRestaurant && !lines.some((line) => line.itemId)
        ? `Started a new basket at ${dish.restaurant_name}`
        : `${dish.name} added to cart`,
    )
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void fetchRestaurants(city)
    void fetchDishes(city)
    document.getElementById('search-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const hasActiveFilter =
    query.trim().length > 0 || activeFilters.length > 0 || foodPreference !== 'all'

  return (
    <div className="h-full overflow-y-auto app-scrollbar">
      <div className="mx-auto max-w-[1440px] px-4 pt-6 pb-20 sm:px-6 lg:px-10">
        <section className="overflow-hidden rounded-xl border border-line bg-card p-6 sm:p-8">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)] lg:gap-8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-ink-soft" />
                  {city === profileCity ? `${locality}, ${city}` : city}
                </span>
                <span className="text-line">|</span>
                <span className="inline-flex items-center gap-1.5 text-pine">
                  <span className="size-1.5 rounded-full bg-online" />
                  Open now
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl leading-[1.06] font-semibold tracking-[-0.03em] text-ink sm:text-4xl">
                Order food in {city}
              </h1>
              <p className="mt-2 max-w-[52ch] text-sm text-ink-soft">
                Browse open kitchens or ask Genie with your budget, diet, and delivery time.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-paper p-1 pl-3 transition-colors focus-within:border-pine/50"
              >
                <Search size={16} className="shrink-0 text-ink-soft" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-ink outline-none placeholder:text-ink-soft/60"
                  placeholder="Search dishes or restaurants"
                  aria-label="Search dishes and restaurants"
                />
                {query.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-card hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-pine px-4 text-xs font-medium text-paper transition-colors hover:bg-pine-soft"
                >
                  Search
                  <ArrowRight size={13} />
                </button>
              </form>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 text-xs font-medium text-ink">
                  <MapPin size={12} className="text-ink-soft" />
                  <span className="sr-only">Location</span>
                  <select
                    value={city}
                    onChange={(event) => {
                      const next = event.target.value
                      setSelectedCity(next === profileCity ? null : next)
                    }}
                    aria-label="Filter by location"
                    className="cursor-pointer appearance-none bg-transparent pr-1 text-xs font-medium text-ink outline-none"
                  >
                    {cityChoices.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>

                <div
                  className="inline-flex h-8 items-center rounded-lg border border-line bg-paper p-0.5"
                  role="group"
                  aria-label="Food type"
                >
                  {foodPreferenceOptions.map((option) => {
                    const active = foodPreference === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setFoodPreference(option.id)}
                        aria-pressed={active}
                        className={`inline-flex h-full items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-pine text-paper'
                            : 'text-ink-soft hover:bg-card hover:text-ink'
                        }`}
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </div>

                {catalogFilters.map((filter) => {
                  const active = activeFilters.includes(filter.id)
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => toggleFilter(filter.id)}
                      aria-pressed={active}
                      className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-pine bg-pine text-paper'
                          : 'border-line bg-paper text-ink-soft hover:bg-mist hover:text-pine'
                      }`}
                    >
                      {active && <Check size={11} />}
                      {filter.label}
                    </button>
                  )
                })}

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-8 px-2 text-xs font-medium text-pine hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {featuredDish && (
              <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-paper sm:flex-row lg:flex-col xl:flex-row">
                <button
                  type="button"
                  onClick={() => openRestaurant(featuredDish.restaurant_id)}
                  className="h-44 shrink-0 overflow-hidden bg-mist sm:h-auto sm:w-44 lg:h-40 lg:w-full xl:h-auto xl:w-48"
                  aria-label={`Open ${featuredDish.restaurant_name}`}
                >
                  <FoodImage
                    dish={featuredDish}
                    cuisine={featuredDish.restaurant_cuisine}
                    className="size-full object-cover"
                  />
                </button>
                <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] font-medium text-ink-soft">Top pick</p>
                    <p className="mt-1 line-clamp-1 font-display text-lg leading-snug font-semibold text-ink">
                      {featuredDish.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => openRestaurant(featuredDish.restaurant_id)}
                      className="mt-1 inline-flex items-center gap-1.5 text-xs text-pine hover:underline"
                    >
                      <VegTypeMark vegType={featuredDish.veg_type} />
                      <span className="truncate">{featuredDish.restaurant_name}</span>
                    </button>
                    <div className="mt-2 flex items-center gap-3 text-xs text-ink-soft tabular-nums">
                      <span className="inline-flex items-center gap-1 text-ink">
                        <Star size={11} className="fill-amber text-amber" />
                        {featuredDish.rating.toFixed(1)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {featuredDish.eta_mins ?? 28} min
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="text-lg font-medium text-ink tabular-nums">
                      {formatRupees(featuredDish.price)}
                    </span>
                    {featuredQty > 0 ? (
                      <div className="inline-flex items-center rounded-lg border border-line bg-card">
                        <button
                          type="button"
                          onClick={() => void handleQuantityChange(() => decrement(featuredDish.id))}
                          className="flex size-8 items-center justify-center rounded-l-lg text-pine hover:bg-mist"
                          aria-label={`Remove one ${featuredDish.name}`}
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-6 text-center text-xs font-medium tabular-nums">
                          {featuredQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleQuantityChange(() => increment(featuredDish.id))}
                          className="flex size-8 items-center justify-center rounded-r-lg text-pine hover:bg-mist"
                          aria-label={`Add one more ${featuredDish.name}`}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleAdd(featuredDish)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-pine px-3 text-xs font-medium text-paper transition-colors hover:bg-pine-soft"
                        aria-label={`Add ${featuredDish.name} to cart`}
                      >
                        <Plus size={13} />
                        Add
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section id="search-results" className="mt-12 scroll-mt-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                Open kitchens
              </h2>
              <p className="mt-0.5 text-xs text-ink-soft">
                {isLoadingRestaurants && restaurants.length === 0
                  ? `Loading kitchens in ${city}`
                  : `${restaurants.length} ${restaurants.length === 1 ? 'kitchen' : 'kitchens'}${
                      hasActiveFilter ? ' matched' : ` open in ${city}`
                    } · click any kitchen to view its menu`}
              </p>
            </div>
          </div>

          {restaurantError ? (
            <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-8 text-center">
              <AlertCircle size={18} className="text-warn" />
              <h3 className="mt-2 text-base font-medium text-ink">Could not load kitchens</h3>
              <p className="mt-1 max-w-[38ch] text-xs text-ink-soft">{restaurantError}</p>
              <button
                type="button"
                onClick={() => void fetchRestaurants(city)}
                className="mt-4 inline-flex h-9 items-center rounded-lg bg-pine px-4 text-xs font-medium text-paper hover:bg-pine-soft"
              >
                Retry
              </button>
            </div>
          ) : restaurants.length === 0 && !isLoadingRestaurants ? (
            <div className="mt-3 rounded-xl border border-line bg-card px-4 py-6 text-center text-xs text-ink-soft">
              No kitchens match “{query.trim() || 'your filters'}” in {city}.
            </div>
          ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {restaurants.slice(0, 12).map((restaurant) => {
              const sampleDish = sampleDishByRestaurant.get(restaurant.id)
              return (
                <button
                  key={restaurant.id}
                  type="button"
                  onClick={() => openRestaurant(restaurant.id)}
                  className="flex items-center gap-4 rounded-lg border border-line bg-card p-4 text-left transition-colors hover:border-pine/40 hover:bg-mist/30"
                >
                  {sampleDish ? (
                    <FoodImage
                      dish={sampleDish}
                      cuisine={restaurant.cuisine}
                      className="size-12 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-mist text-pine">
                      <Sparkles size={16} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-ink">{restaurant.name}</p>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-ink tabular-nums">
                        <Star size={10} className="fill-amber text-amber" />
                        {restaurant.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-soft">
                      {restaurant.cuisine}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-soft tabular-nums">
                      <span>{restaurant.eta_mins ?? 28} min</span>
                      <span>·</span>
                      <span>{restaurant.distance_km ?? 2} km</span>
                      <span>·</span>
                      <span className="text-pine">{'₹'.repeat(restaurant.price_band)}</span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
          )}
        </section>

        <section id="popular-dishes" className="mt-12 scroll-mt-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                Dishes near you
              </h2>
              <p className="mt-0.5 text-xs text-ink-soft tabular-nums">
                {isLoadingDishes && dishes.length === 0
                  ? `Loading dishes in ${city}`
                  : `${dishes.length} ${dishes.length === 1 ? 'dish' : 'dishes'}${
                      hasActiveFilter ? ' matched' : ` · ${city}`
                    }${totalItems > 0 ? ` · ${totalItems} in cart` : ''}`}
              </p>
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-8 items-center rounded-lg border border-line bg-card px-3 text-xs font-medium text-pine transition-colors hover:bg-mist"
              >
                Reset filters
              </button>
            )}
          </div>

          {catalogError ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-10 text-center">
              <AlertCircle size={18} className="text-warn" />
              <h3 className="mt-2 text-base font-medium text-ink">Could not load the menu</h3>
              <p className="mt-1 max-w-[38ch] text-xs text-ink-soft">{catalogError}</p>
              <button
                type="button"
                onClick={() => void fetchDishes(city)}
                className="mt-4 inline-flex h-9 items-center rounded-lg bg-pine px-4 text-xs font-medium text-paper hover:bg-pine-soft"
              >
                Retry
              </button>
            </div>
          ) : isLoadingDishes && dishes.length === 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[260px] animate-pulse rounded-xl border border-line bg-card"
                />
              ))}
            </div>
          ) : dishes.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-line bg-card px-6 py-12 text-center">
              <Search size={18} className="text-ink-soft" />
              <h3 className="mt-2 text-base font-medium text-ink">No dishes match those filters</h3>
              <p className="mt-1 max-w-[38ch] text-xs text-ink-soft">
                Try a broader search, or ask Genie to find something within your budget.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-9 items-center rounded-lg bg-pine px-4 text-xs font-medium text-paper hover:bg-pine-soft"
                >
                  Clear filters
                </button>
                <button
                  type="button"
                  onClick={() => setGenieWindowOpen(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-paper px-4 text-xs font-medium text-ink hover:bg-mist"
                >
                  Ask Genie
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {dishes.map((dish) => {
                const qty = lines.find((line) => line.dishId === dish.id)?.quantity ?? 0
                const containsPeanut = dish.allergens.includes('peanut')
                return (
                  <article
                    key={dish.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-line bg-card"
                  >
                    <button
                      type="button"
                      onClick={() => openRestaurant(dish.restaurant_id)}
                      className="relative h-44 overflow-hidden bg-paper text-left"
                      aria-label={`View ${dish.restaurant_name} menu`}
                    >
                      <FoodImage
                        dish={dish}
                        cuisine={dish.restaurant_cuisine}
                        className="size-full object-cover"
                      />
                      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-card/95 px-2 py-0.5 text-[11px] font-medium text-ink tabular-nums">
                        <Clock size={10} />
                        {dish.eta_mins ?? 28} min
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start gap-1.5">
                        <span className="mt-0.5 shrink-0">
                          <VegTypeMark vegType={dish.veg_type} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm leading-snug font-medium text-ink">
                            {dish.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => openRestaurant(dish.restaurant_id)}
                            className="mt-0.5 block max-w-full truncate text-left text-xs text-ink-soft hover:text-pine hover:underline"
                          >
                            {dish.restaurant_name}
                          </button>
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
                        {containsPeanut ? (
                          <span className="rounded bg-amber-soft px-1.5 py-0.5 text-[10px] font-medium text-warn">
                            Peanut
                          </span>
                        ) : dish.allergens.length > 0 ? (
                          <span className="truncate">{dish.allergens.join(', ')}</span>
                        ) : null}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                        <span className="text-base font-medium text-ink tabular-nums">
                          {formatRupees(dish.price)}
                        </span>
                        {qty > 0 ? (
                          <div className="inline-flex items-center rounded-lg border border-line bg-paper">
                            <button
                              type="button"
                              onClick={() => void handleQuantityChange(() => decrement(dish.id))}
                              className="flex size-8 items-center justify-center rounded-l-lg text-pine transition-colors hover:bg-mist"
                              aria-label={`Decrease ${dish.name} quantity`}
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-5 text-center text-xs font-medium tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleQuantityChange(() => increment(dish.id))}
                              className="flex size-8 items-center justify-center rounded-r-lg text-pine transition-colors hover:bg-mist"
                              aria-label={`Increase ${dish.name} quantity`}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleAdd(dish)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-mist px-2.5 text-xs font-medium text-pine transition-colors hover:bg-pine hover:text-paper"
                            aria-label={`Add ${dish.name} to cart`}
                          >
                            <Plus size={13} />
                            Add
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

        <section className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-card p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <RobotAvatar size={32} />
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
                Not sure what to order?
              </h2>
              <p className="text-xs text-ink-soft">
                Tell Genie your budget, diet, and ETA. It waits for confirmation before ordering.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setActivePage('genie')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-pine px-4 text-xs font-medium text-paper transition-colors hover:bg-pine-soft"
            >
              Open Genie
              <ArrowRight size={13} />
            </button>
            <button
              type="button"
              onClick={() => setGenieWindowOpen(true)}
              className="inline-flex h-9 items-center rounded-lg border border-line bg-paper px-4 text-xs font-medium text-ink transition-colors hover:bg-mist"
            >
              Quick chat
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
