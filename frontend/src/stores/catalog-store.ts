import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { searchDishes, searchRestaurants } from '@/api/endpoints/catalog'
import { isApiError } from '@/api/errors'
import type {
  CatalogDish,
  DishSearchParams,
  Restaurant,
  RestaurantSearchParams,
} from '@/api/schemas/catalog'
import type { Allergen } from '@/api/schemas/common'

export type FoodPreference = 'all' | 'veg' | 'egg' | 'nonveg'
export type FilterId = 'jain' | 'no-peanuts' | 'no-dairy' | 'under-30' | 'under-300' | 'top-rated'

export interface FilterDefinition {
  id: FilterId
  label: string
}

export const cityOptions = [
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Hyderabad',
  'Chennai',
  'Pune',
] as const

export const foodPreferenceOptions: { id: FoodPreference; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'veg', label: 'Veg' },
  { id: 'egg', label: 'Egg' },
  { id: 'nonveg', label: 'Non-veg' },
]

export const catalogFilters: FilterDefinition[] = [
  { id: 'jain', label: 'Jain' },
  { id: 'no-peanuts', label: 'No peanuts' },
  { id: 'no-dairy', label: 'No dairy' },
  { id: 'under-30', label: 'Under 30 min' },
  { id: 'under-300', label: 'Under ₹300' },
  { id: 'top-rated', label: 'Top rated' },
]

interface CatalogState {
  query: string
  selectedCity: string | null
  foodPreference: FoodPreference
  activeFilters: FilterId[]
  dishes: CatalogDish[]
  restaurants: Restaurant[]
  featuredDish: CatalogDish | null
  isLoadingDishes: boolean
  isLoadingRestaurants: boolean
  error: string | null
  restaurantError: string | null
  setQuery: (query: string) => void
  setSelectedCity: (city: string | null) => void
  setFoodPreference: (preference: FoodPreference) => void
  toggleFilter: (filter: FilterId) => void
  clearFilters: () => void
  fetchDishes: (city: string) => Promise<void>
  fetchRestaurants: (city: string) => Promise<void>
}

let dishRequestCounter = 0
let restaurantRequestCounter = 0

function buildRestaurantParams(
  city: string,
  query: string,
  activeFilters: FilterId[],
  foodPreference: FoodPreference,
): RestaurantSearchParams {
  const active = new Set(activeFilters)
  const params: RestaurantSearchParams = {
    city,
    open_only: true,
    sort_by: 'rating',
    limit: 20,
  }
  const trimmed = query.trim()
  if (trimmed) params.q = trimmed
  if (active.has('jain')) params.diet = 'jain'
  else if (foodPreference === 'veg') params.diet = 'veg'
  else if (foodPreference === 'egg') params.diet = 'eggetarian'
  else if (foodPreference === 'nonveg') params.diet = 'nonveg'

  if (active.has('under-30')) params.max_eta_mins = 30
  if (active.has('under-300')) params.max_price = 300
  if (active.has('top-rated')) params.min_rating = 4.4
  return params
}

function buildDishParams(
  city: string,
  query: string,
  activeFilters: FilterId[],
  foodPreference: FoodPreference,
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
  if (foodPreference !== 'all') params.veg_type = foodPreference
  if (active.has('jain')) params.jain_only = true

  const excludedAllergens: Allergen[] = []
  if (active.has('no-peanuts')) excludedAllergens.push('peanut')
  if (active.has('no-dairy')) excludedAllergens.push('dairy')
  if (excludedAllergens.length > 0) params.exclude_allergen = excludedAllergens

  if (active.has('under-30')) params.max_eta_mins = 30
  if (active.has('under-300')) params.max_price = 300
  if (active.has('top-rated')) params.min_rating = 4.4
  return params
}

export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({

      query: '',
      selectedCity: null,
      foodPreference: 'all',
      activeFilters: [],
      dishes: [],
      restaurants: [],
      featuredDish: null,
      isLoadingDishes: false,
      isLoadingRestaurants: false,
      error: null,
      restaurantError: null,
      setQuery: (query) => set({ query }),
      setSelectedCity: (selectedCity) => set({ selectedCity }),
      setFoodPreference: (foodPreference) => set({ foodPreference }),
      toggleFilter: (filter) =>
        set((state) => ({
          activeFilters: state.activeFilters.includes(filter)
            ? state.activeFilters.filter((item) => item !== filter)
            : [...state.activeFilters, filter],
        })),
      clearFilters: () => set({ query: '', foodPreference: 'all', activeFilters: [] }),
      fetchDishes: async (city) => {
        const requestId = ++dishRequestCounter
        const { query, activeFilters, foodPreference } = get()
        set({ isLoadingDishes: true, error: null })
        try {
          const dishes = await searchDishes(
            buildDishParams(city, query, activeFilters, foodPreference),
          )
          if (requestId !== dishRequestCounter) return
          set({
            dishes,
            featuredDish: dishes[0] ?? null,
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
        const { query, activeFilters, foodPreference } = get()
        set({ isLoadingRestaurants: true, restaurantError: null })
        try {
          const restaurants = await searchRestaurants(
            buildRestaurantParams(city, query, activeFilters, foodPreference),
          )
          if (requestId !== restaurantRequestCounter) return
          set({ restaurants, isLoadingRestaurants: false })
        } catch (error) {
          if (requestId !== restaurantRequestCounter) return
          set({
            isLoadingRestaurants: false,
            restaurantError: isApiError(error)
              ? error.message
              : 'Could not load kitchens right now.',
          })
        }
      },
    }),
    {
      name: 'twiggy-genie-catalog',
      partialize: (state) => ({
        query: state.query,
        selectedCity: state.selectedCity,
        foodPreference: state.foodPreference,
        activeFilters: state.activeFilters,
      }),
    },
  ),
)
