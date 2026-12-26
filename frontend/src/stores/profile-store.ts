import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { getMe, updateMe } from '@/api/endpoints/auth'
import { isApiError } from '@/api/errors'
import type { Allergen, DietType } from '@/api/schemas/common'
import type { User } from '@/api/schemas/auth'
import { getStoredToken } from '@/lib/token-storage'
import { useAuthStore } from './auth-store'
import { useCartStore } from './cart-store'
import { useCatalogStore } from './catalog-store'

interface ProfileSaveResult {
  ok: boolean
  error?: string
}

interface ProfileState {
  name: string
  email: string
  city: string
  address: string
  locality: string
  diet: DietType
  allergens: Allergen[]
  defaultBudget: number
  isSaving: boolean
  isAuthenticated: boolean
  setCity: (city: string) => void
  setAddress: (address: string) => void
  setDiet: (diet: DietType) => void
  toggleAllergen: (allergen: Allergen) => void
  setDefaultBudget: (amount: number) => void
  loadProfile: () => Promise<void>
  updateCity: (city: string) => Promise<ProfileSaveResult>
  savePreferences: () => Promise<ProfileSaveResult>
  syncFromUser: (user: User) => void
  clearAccount: () => void
}

export const allergenOptions: { id: Allergen; label: string }[] = [
  { id: 'peanut', label: 'Peanut' },
  { id: 'gluten', label: 'Gluten' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'egg', label: 'Egg' },
  { id: 'soy', label: 'Soy' },
  { id: 'tree_nut', label: 'Tree nut' },
  { id: 'shellfish', label: 'Shellfish' },
]

export const dietOptions: { id: DietType; label: string; hint: string }[] = [
  { id: 'veg', label: 'Vegetarian', hint: 'Veg dishes only' },
  { id: 'jain', label: 'Jain', hint: 'No root vegetables' },
  { id: 'eggetarian', label: 'Eggetarian', hint: 'Veg + egg' },
  { id: 'nonveg', label: 'Non-veg', hint: 'Everything' },
]

const guestProfile = {
  name: 'Guest',
  email: '',
  city: 'Bengaluru',
  address: '',
  locality: 'City centre',
  diet: 'veg' as DietType,
  allergens: [] as Allergen[],
  defaultBudget: 300,
}

function displayNameFromEmail(email: string): string {
  const localPart = email.split('@')[0]?.split('+')[0] ?? ''
  const words = localPart.split(/[._-]+/).filter(Boolean)
  if (words.length === 0) return 'Twiggy member'
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

function localityFromAddress(address: string): string {
  const trimmed = address.trim()
  if (!trimmed) return 'City centre'
  return trimmed.split(',')[0]?.trim() || trimmed
}

function profileFieldsFromUser(user: User) {
  return {
    name: displayNameFromEmail(user.email),
    email: user.email,
    city: user.city,
    address: user.address,
    locality: localityFromAddress(user.address),
    diet: user.diet,
    allergens: user.allergens,
    defaultBudget: user.default_budget,
    isAuthenticated: true,
  }
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      ...guestProfile,
      isSaving: false,
      isAuthenticated: Boolean(getStoredToken()),
      setCity: (city) => set({ city }),
      setAddress: (address) => set({ address, locality: localityFromAddress(address) }),
      setDiet: (diet) => set({ diet }),
      toggleAllergen: (allergen) =>
        set((state) => ({
          allergens: state.allergens.includes(allergen)
            ? state.allergens.filter((item) => item !== allergen)
            : [...state.allergens, allergen],
        })),
      setDefaultBudget: (defaultBudget) =>
        set({ defaultBudget: Math.max(50, Math.min(5000, Math.round(defaultBudget) || 300)) }),
      loadProfile: async () => {
        if (!getStoredToken()) {
          set({ isAuthenticated: false })
          return
        }
        try {
          const user = await getMe()
          set(profileFieldsFromUser(user))
        } catch (error) {
          if (isApiError(error) && error.status === 401) {
            useAuthStore.getState().signOut('expired')
          }
        }
      },
      updateCity: async (rawCity) => {
        const cleanCity = rawCity.trim() || 'Bengaluru'
        useCatalogStore.getState().setSelectedCity(null)
        if (!getStoredToken()) {
          set({ city: cleanCity, isAuthenticated: false })
          return { ok: true }
        }
        set({ isSaving: true })
        try {
          const user = await updateMe({ city: cleanCity })
          set(profileFieldsFromUser(user))
          useAuthStore.setState((state) => (state.user ? { user } : {}))
          void useCartStore.getState().fetchCart()
          return { ok: true }
        } catch (error) {
          if (isApiError(error) && error.status === 401) useAuthStore.getState().signOut('expired')
          return {
            ok: false,
            error: isApiError(error)
              ? error.message
              : 'Could not update city. Please try again.',
          }
        } finally {
          set({ isSaving: false })
        }
      },
      savePreferences: async () => {
        const { city, address, diet, allergens, defaultBudget } = get()
        const cleanCity = city.trim() || 'Bengaluru'
        const cleanAddress = address.trim()
        useCatalogStore.getState().setSelectedCity(null)
        if (!getStoredToken()) {
          set({
            city: cleanCity,
            address: cleanAddress,
            locality: localityFromAddress(cleanAddress),
            isAuthenticated: false,
          })
          return { ok: true }
        }
        set({ isSaving: true })
        try {
          const user = await updateMe({
            city: cleanCity,
            address: cleanAddress,
            diet,
            allergens,
            default_budget: defaultBudget,
          })
          set(profileFieldsFromUser(user))
          useAuthStore.setState((state) => (state.user ? { user } : {}))
          void useCartStore.getState().fetchCart()
          return { ok: true }
        } catch (error) {
          if (isApiError(error) && error.status === 401) useAuthStore.getState().signOut('expired')
          return {
            ok: false,
            error: isApiError(error)
              ? error.message
              : 'Could not save preferences. Please try again.',
          }
        } finally {
          set({ isSaving: false })
        }
      },
      syncFromUser: (user) => set(profileFieldsFromUser(user)),
      clearAccount: () => set({ ...guestProfile, isSaving: false, isAuthenticated: false }),
    }),
    {
      name: 'twiggy-genie-profile',
      partialize: (state) => ({
        name: state.name,
        email: state.email,
        city: state.city,
        address: state.address,
        locality: state.locality,
        diet: state.diet,
        allergens: state.allergens,
        defaultBudget: state.defaultBudget,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
