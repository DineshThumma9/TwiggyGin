import { create } from 'zustand'

import { searchDishes, searchRestaurants } from '@/api/endpoints/catalog'
import { isApiError } from '@/api/errors'
import type { CatalogDish, DishSearchParams, Restaurant } from '@/api/schemas/catalog'

export type FilterId = 'veg-only' | 'no-peanuts' | 'under-30' | 'under-300' | 'top-rated'

export interface FilterDefinition {
  id: FilterId
  label: string
}

export const catalogFilters: FilterDefinition[] = [
  { id: 'veg-only', label: 'Veg only' },
  { id: 'no-peanuts', label: 'No peanuts' },
  { id: 'under-30', label: 'Under 30 min' },
  { id: 'under-300', label: 'Under ₹300' },
  { id: 'top-rated', label: 'Top rated' },
]

interface CatalogState {
  query: string
  activeFilters: FilterId[]
  dishes: CatalogDish[]
  restaurants: Restaurant[]
  featuredDish: CatalogDish | null
  featuredCity: string | null
  isLoadingDishes: boolean
  isLoadingRestaurants: boolean
  error: string | null
  setQuery: (query: string) => void
  toggleFilter: (filter: FilterId) => void
  clearFilters: () => void
  fetchDishes: (city: string) => Promise<void>
  fetchRestaurants: (city: string) => Promise<void>
}

let dishRequestCounter = 0
let restaurantRequestCounter = 0

function buildDishParams(
  city: string,
  query: string,
  activeFilters: FilterId[],
): DishSearchParams {
  const active = new Set(activeFilters)
  const params: DishSearchParams = {
    city,
    open_only: true,
    sort_by: 'rating',
    limit: 24,
  }
  const trimmed = query.trim()
  if (trimmed) params.q = trimmed
  if (active.has('veg-only')) params.veg_type = 'veg'
  if (active.has('no-peanuts')) params.exclude_allergen = ['peanut']
  if (active.has('under-30')) params.max_eta_mins = 30
  if (active.has('under-300')) params.max_price = 300
  if (active.has('top-rated')) params.min_rating = 4.4
  return params
}

export const useCatalogStore = create<CatalogState>()((set, get) => ({
  query: '',
  activeFilters: [],
  dishes: [],
  restaurants: [],
  featuredDish: null,
  featuredCity: null,
  isLoadingDishes: false,
  isLoadingRestaurants: false,
  error: null,
  setQuery: (query) => set({ query }),
  toggleFilter: (filter) =>
    set((state) => ({
      activeFilters: state.activeFilters.includes(filter)
        ? state.activeFilters.filter((item) => item !== filter)
        : [...state.activeFilters, filter],
    })),
  clearFilters: () => set({ query: '', activeFilters: [] }),
  fetchDishes: async (city) => {
    const requestId = ++dishRequestCounter
    const { query, activeFilters, featuredDish, featuredCity } = get()
    const hasFilter = query.trim().length > 0 || activeFilters.length > 0
    const cityChanged = featuredCity !== city
    set({ isLoadingDishes: true, error: null })
    try {
      const dishes = await searchDishes(buildDishParams(city, query, activeFilters))
      if (requestId !== dishRequestCounter) return
      const shouldRefreshFeatured = !hasFilter || cityChanged || !featuredDish
      set({
        dishes,
        featuredDish: shouldRefreshFeatured ? (dishes[0] ?? null) : featuredDish,
        featuredCity: shouldRefreshFeatured ? city : featuredCity,
        isLoadingDishes: false,
      })
    } catch (error) {
      if (requestId !== dishRequestCounter) return
      set({
        isLoadingDishes: false,
        error: isApiError(error) ? error.message : 'Could not load dishes right now.',
      })
    }
  },
  fetchRestaurants: async (city) => {
    const requestId = ++restaurantRequestCounter
    set({ isLoadingRestaurants: true })
    try {
      const restaurants = await searchRestaurants({
        city,
        open_only: true,
        sort_by: 'rating',
        limit: 20,
      })
      if (requestId !== restaurantRequestCounter) return
      set({ restaurants, isLoadingRestaurants: false })
    } catch {
      if (requestId !== restaurantRequestCounter) return
      set({ isLoadingRestaurants: false })
    }
  },
}))
