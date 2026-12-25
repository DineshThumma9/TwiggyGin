import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, Bot, MapPin, Minus, Plus, Search, Utensils, X } from 'lucide-react'

import { FoodImage } from '@/components/food/FoodImage'
import { CitySelect } from '@/components/layout/CitySelect'
import type { CatalogDish } from '@/api/schemas/catalog'
import { catalogFilters, cityOptions, foodPreferenceOptions, useCatalogStore } from '@/stores/catalog-store'
import { useCartStore } from '@/stores/cart-store'
import { useProfileStore } from '@/stores/profile-store'
import { useUiStore } from '@/stores/ui-store'
import { addDishWithToast } from '@/lib/cart-actions'
import { cn, formatRupees } from '@/lib/utils'

const panel = 'rounded-[8px] border border-line bg-card'
const primary = 'rounded-[6px] bg-pine text-white font-medium hover:opacity-90'
const control = 'rounded-[6px] border border-line bg-paper px-3 py-1 text-xs font-medium hover:bg-mist'
const badge = 'absolute rounded-[6px] border border-line bg-paper px-2 py-0.5 text-xs font-medium'
const title = 'text-base leading-[22px] font-semibold tracking-[-0.2px]'

function DishActions({ dish, featured = false }: { dish: CatalogDish; featured?: boolean }) {
  const quantity = useCartStore((state) => state.lines.find((line) => line.dishId === dish.id)?.quantity ?? 0)
  const changeQuantity = async (direction: 'increment' | 'decrement') => {
    const result = await useCartStore.getState()[direction](dish.id)
    if (!result.ok) useUiStore.getState().showToast(result.error ?? 'Could not update quantity')
  }
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={cn('tabular-nums', featured ? title : 'text-sm font-medium')}>
        {formatRupees(dish.price)}
      </span>
      {quantity > 0 ? (
        <div className="flex items-center rounded-[6px] bg-mist text-xs font-medium">
          <button type="button" aria-label={`Remove one ${dish.name}`} onClick={() => void changeQuantity('decrement')} className="p-1.5 hover:text-online">
            <Minus size={13} />
          </button>
          <span className="min-w-5 text-center tabular-nums">{quantity}</span>
          <button type="button" aria-label={`Add one more ${dish.name}`} onClick={() => void changeQuantity('increment')} className="p-1.5 hover:text-online">
            <Plus size={13} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Add ${dish.name} to cart`}
          onClick={() => void addDishWithToast(dish)}
          className={cn(
            'rounded-[6px] px-3 py-1 text-xs font-medium',
            featured ? primary : 'border border-line bg-mist hover:bg-pine hover:text-white',
          )}
        >
          + Add
        </button>
      )}
    </div>
  )
}

export function HomePage({ searchMode = false }: { searchMode?: boolean }) {
  const query = useCatalogStore((state) => state.query)
  const selectedCity = useCatalogStore((state) => state.selectedCity)
  const foodPreference = useCatalogStore((state) => state.foodPreference)
  const activeFilters = useCatalogStore((state) => state.activeFilters)
  const dishes = useCatalogStore((state) => state.dishes)
  const restaurants = useCatalogStore((state) => state.restaurants)
  const isLoadingDishes = useCatalogStore((state) => state.isLoadingDishes)
  const isLoadingRestaurants = useCatalogStore((state) => state.isLoadingRestaurants)
  const catalogError = useCatalogStore((state) => state.error)
  const restaurantError = useCatalogStore((state) => state.restaurantError)
  const setQuery = useCatalogStore((state) => state.setQuery)
  const setFoodPreference = useCatalogStore((state) => state.setFoodPreference)
  const toggleFilter = useCatalogStore((state) => state.toggleFilter)
  const clearFilters = useCatalogStore((state) => state.clearFilters)
  const fetchDishes = useCatalogStore((state) => state.fetchDishes)
  const fetchRestaurants = useCatalogStore((state) => state.fetchRestaurants)

  const locality = useProfileStore((state) => state.locality)
  const profileCity = useProfileStore((state) => state.city)
  const updateCity = useProfileStore((state) => state.updateCity)
  const city = selectedCity ?? profileCity
  const cityChoices = useMemo(() => {
    const choices = new Set<string>([profileCity, ...cityOptions])
    return [...choices]
  }, [profileCity])

  const setActivePage = useUiStore((state) => state.setActivePage)
  const openRestaurant = useUiStore((state) => state.openRestaurant)
  const showToast = useUiStore((state) => state.showToast)
  const askGenie = () => setActivePage('genie')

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

  const [showAll, setShowAll] = useState(false)
  const location = city === profileCity ? locality : city
  const featuredDish = dishes.find((dish) => dish.eta_mins != null && dish.eta_mins < 30) ?? dishes[0]
  const fastDelivery = dishes.length > 0 && dishes.every((dish) => dish.eta_mins != null && dish.eta_mins < 30)
  const hasFilters = query.trim().length > 0 || activeFilters.length > 0 || foodPreference !== 'all'
  const filterLabels = catalogFilters
    .filter((filter) => activeFilters.includes(filter.id))
    .map((filter) => filter.label)
  const foodLabel = foodPreferenceOptions.find((option) => option.id === foodPreference)?.label
  const preferences = [foodPreference !== 'all' ? foodLabel : null, ...filterLabels].filter(Boolean)
  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!searchMode) {
      setActivePage('search')
      return
    }
    void fetchRestaurants(city)
    void fetchDishes(city)
  }

  return (
    <div className="h-full overflow-y-auto text-[13px] leading-[18px] app-scrollbar">
      <header className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        {searchMode ? (
          <button type="button" onClick={() => setActivePage('home')} className={control} aria-label="Back to home">
            <ArrowLeft size={16} />
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.35px]">Order in</h1>
              <CitySelect
                value={city}
                options={cityChoices}
                ariaLabel="Filter by location"
                icon={<MapPin size={16} className="shrink-0" />}
                triggerClassName="w-auto rounded-[8px] border border-pine/40 bg-pine/15 px-2.5 py-0.5 text-[20px] leading-7 font-semibold tracking-[-0.35px] text-online hover:border-pine/70 hover:bg-pine/25"
                onChange={(nextCity) => {
                  if (nextCity === city) return
                  void updateCity(nextCity).then((result) => {
                    if (!result.ok) showToast(result.error ?? 'Could not update city')
                  })
                }}
              />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-line bg-card px-2 py-0.5 text-xs font-medium text-ink-soft">
              <span className="size-1.5 rounded-full bg-online" />
              {location}{!restaurantError && !isLoadingRestaurants && ` · ${restaurants.length} open`}
            </span>
          </div>
        )}
        <form onSubmit={handleSearch} className={cn('flex min-w-[220px] flex-1 items-center gap-2', searchMode ? 'max-w-2xl' : 'max-w-md')}>
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-[6px] border border-line bg-card px-3 py-1 focus-within:border-ink-soft">
            <Search size={16} className="shrink-0 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden"
              placeholder="Search dishes or kitchens..."
              aria-label="Search dishes and kitchens"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="text-ink-soft hover:text-ink">
                <X size={15} />
              </button>
            )}
          </label>
          <button type="submit" className={cn(primary, 'px-3 py-1')}>Search</button>
        </form>
        {searchMode && !catalogError && !restaurantError && (
          <span className="text-xs text-ink-soft">{restaurants.length + dishes.length} results in {location}</span>
        )}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-card px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Food type" className="flex rounded-[6px] border border-line bg-paper p-0.5">
            {foodPreferenceOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFoodPreference(option.id)}
                aria-pressed={foodPreference === option.id}
                className={cn(
                  'rounded-[4px] px-3 py-1 text-xs font-medium',
                  foodPreference === option.id ? 'bg-mist dark:bg-[#222228]' : 'text-ink-soft hover:text-ink',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          {catalogFilters.map((filter) => {
            const active = activeFilters.includes(filter.id)
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleFilter(filter.id)}
                className={cn(control, active ? 'border-pine/50 bg-mist-deep dark:text-[#8ce0b8]' : 'text-ink-soft hover:text-ink')}
              >
                {filter.label}
              </button>
            )
          })}
          {hasFilters && <button type="button" className="text-xs text-online hover:underline" onClick={clearFilters}>Clear</button>}
        </div>
        <button type="button" onClick={askGenie} className="flex items-center gap-1.5 text-xs font-medium hover:text-ink-soft">
          <Bot size={15} className="text-online" />
          {searchMode ? 'Ask Genie instead →' : 'Ask Genie with guardrails →'}
        </button>
      </div>

      <div className="flex flex-col gap-7 p-4 sm:p-6">
        {!searchMode && (
          <section className={cn(panel, 'grid items-center gap-6 p-4 sm:p-6 lg:grid-cols-12')}>
            <div className="flex flex-col gap-3 lg:col-span-7">
              <span className="flex items-center gap-1.5 text-xs font-medium text-online">
                <span className="size-1.5 rounded-full bg-online" />
                Featured in {location}
                {featuredDish && !catalogError && ` · ${formatRupees(featuredDish.price)}`}
              </span>
              <div className="space-y-1">
                <h2 className="text-2xl leading-[30px] font-semibold tracking-[-0.6px] sm:text-[32px] sm:leading-[38px]">
                  {fastDelivery && !catalogError
                    ? 'Freshly cooked, under 30 minutes.'
                    : 'Freshly cooked, near you.'}
                </h2>
                <p className="text-sm leading-[21px] text-ink-soft">
                  {preferences.length ? `Active filters: ${preferences.join(' · ')}` : 'Explore dishes and kitchens that match your preferences.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={() => document.getElementById('search-results')?.scrollIntoView({ behavior: 'smooth' })} className={cn(primary, 'px-4 py-2')}>
                  Explore open kitchens →
                </button>
                <button type="button" onClick={askGenie} className="rounded-[6px] border border-line bg-paper px-4 py-2 font-medium hover:bg-mist">
                  Ask Genie
                </button>
              </div>
            </div>
            {featuredDish && !catalogError && (
              <article className="flex items-center gap-3 rounded-[8px] bg-mist p-3 lg:col-span-5">
                <button type="button" onClick={() => openRestaurant(featuredDish.restaurant_id)} className="h-28 w-1/3 max-w-36 shrink-0 overflow-hidden rounded-[6px] xl:w-36" aria-label={`Open ${featuredDish.restaurant_name}`}>
                  <FoodImage dish={featuredDish} cuisine={featuredDish.restaurant_cuisine} className="size-full object-cover" />
                </button>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <span className="text-xs font-medium text-ink-soft">Top pick</span>
                    <h3 className={cn(title, 'truncate')}>{featuredDish.name}</h3>
                    <p className="truncate text-ink-soft">
                      {featuredDish.restaurant_name} · <span className="text-amber">★ {featuredDish.rating.toFixed(1)}</span>
                    </p>
                  </div>
                  <DishActions dish={featuredDish} featured />
                </div>
              </article>
            )}
          </section>
        )}

        <section id="search-results" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className={title}>{searchMode ? `Matching kitchens (${restaurants.length})` : 'Open kitchens'}</h2>
            {!searchMode && restaurants.length > 8 && (
              <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="text-xs font-medium text-ink-soft hover:text-ink">
                {showAll ? 'Show fewer' : `View all ${restaurants.length} →`}
              </button>
            )}
          </div>
          {restaurantError ? (
            <p role="alert" className="text-danger">{restaurantError} <button type="button" className="underline" onClick={() => void fetchRestaurants(city)}>Retry</button></p>
          ) : !restaurants.length ? (
            <p className="text-ink-soft">{isLoadingRestaurants ? 'Loading kitchens…' : 'No matching kitchens.'}</p>
          ) : (
            <div className={cn('grid gap-3 md:grid-cols-2', searchMode ? 'xl:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-4')}>
              {restaurants.slice(0, searchMode || showAll ? restaurants.length : 8).map((restaurant) => {
                const dish = sampleDishByRestaurant.get(restaurant.id)
                return (
                  <button key={restaurant.id} type="button" onClick={() => openRestaurant(restaurant.id)} className={cn(panel, 'flex items-center gap-3 p-3 text-left hover:bg-mist')}>
                    {dish ? (
                      <FoodImage dish={dish} cuisine={restaurant.cuisine} className="size-11 shrink-0 rounded-[6px] object-cover" />
                    ) : (
                      <span className="grid size-11 shrink-0 place-items-center rounded-[6px] bg-mist text-ink-soft"><Utensils size={16} /></span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="truncate text-sm leading-[19px] font-medium">{restaurant.name}</h3>
                        <span className="shrink-0 text-xs font-medium text-amber">★ {restaurant.rating.toFixed(1)}</span>
                      </div>
                      <p className="truncate text-ink-soft">
                        {restaurant.cuisine} · {restaurant.eta_mins != null && `${restaurant.eta_mins} min · `}{'₹'.repeat(restaurant.price_band)}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={title}>{searchMode ? `Matching dishes (${dishes.length})` : 'Dishes near you'}</h2>
            {!searchMode && <span className="text-xs font-medium text-ink-soft">{dishes.length} dishes · {location}</span>}
          </div>
          {catalogError ? (
            <p role="alert" className="text-danger">{catalogError} <button type="button" onClick={() => void fetchDishes(city)} className="underline">Retry</button></p>
          ) : !dishes.length ? (
            <p className="text-ink-soft">{isLoadingDishes ? 'Loading dishes…' : 'No matching dishes.'}</p>
          ) : (
            <div className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-3', !searchMode && 'xl:grid-cols-4')}>
              {dishes.map((dish) => (
                <article key={dish.id} className={cn(panel, 'flex flex-col overflow-hidden')}>
                  <button type="button" onClick={() => openRestaurant(dish.restaurant_id)} className="relative" aria-label={`View ${dish.restaurant_name} menu`}>
                    <FoodImage dish={dish} cuisine={dish.restaurant_cuisine} className={cn('w-full object-cover', searchMode ? 'aspect-[16/10]' : 'h-36')} />
                    {!searchMode && dish.id === featuredDish?.id && <span className={cn(badge, 'top-2 left-2')}>Top pick</span>}
                    {dish.eta_mins != null && <span className={cn(badge, 'right-2 bottom-2')}>{dish.eta_mins} min</span>}
                  </button>
                  <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="truncate text-sm leading-[19px] font-medium">{dish.name}</h3>
                        <span className="shrink-0 text-xs font-medium text-amber">★ {dish.rating.toFixed(1)}</span>
                      </div>
                      <p className="text-ink-soft">
                        {dish.restaurant_name} · {dish.jain_friendly ? 'Jain' : { veg: 'Veg', egg: 'Egg', nonveg: 'Non-veg' }[dish.veg_type]}
                        {dish.allergens.length > 0 && ` · ${dish.allergens.join(', ').replaceAll('_', ' ')}`}
                      </p>
                    </div>
                    <div className="border-t border-line pt-1"><DishActions dish={dish} /></div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
