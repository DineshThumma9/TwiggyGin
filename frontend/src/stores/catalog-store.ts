import { create } from 'zustand'

import { demoDishes, demoRestaurants } from '@/data/demo-catalog'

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
  setQuery: (query: string) => void
  toggleFilter: (filter: FilterId) => void
  clearFilters: () => void
}

export const useCatalogStore = create<CatalogState>()((set) => ({
  query: '',
  activeFilters: [],
  setQuery: (query) => set({ query }),
  toggleFilter: (filter) =>
    set((state) => ({
      activeFilters: state.activeFilters.includes(filter)
        ? state.activeFilters.filter((item) => item !== filter)
        : [...state.activeFilters, filter],
    })),
  clearFilters: () => set({ query: '', activeFilters: [] }),
}))

export function filterCatalog(query: string, activeFilters: FilterId[]) {
  const normalized = query.trim().toLowerCase()
  const restaurantNames = new Map(demoRestaurants.map((r) => [r.id, r.name]))
  const cuisines = new Map(demoRestaurants.map((r) => [r.id, r.cuisine]))
  const active = new Set(activeFilters)

  return demoDishes.filter((dish) => {
    const restaurantName = restaurantNames.get(dish.restaurant_id) ?? ''
    const cuisine = cuisines.get(dish.restaurant_id) ?? ''
    if (
      normalized &&
      !`${dish.name} ${restaurantName} ${cuisine}`.toLowerCase().includes(normalized)
    ) {
      return false
    }
    if (active.has('veg-only') && dish.veg_type !== 'veg') return false
    if (active.has('no-peanuts') && dish.allergens.includes('peanut')) return false
    if (active.has('under-30') && (dish.eta_mins ?? 99) > 30) return false
    if (active.has('under-300') && dish.price > 300) return false
    if (active.has('top-rated') && dish.rating < 4.4) return false
    return true
  })
}
