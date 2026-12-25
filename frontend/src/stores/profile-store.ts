import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { getMe, updateMe } from '@/api/endpoints/auth'
import { isApiError } from '@/api/errors'
import type { Allergen, DietType } from '@/api/schemas/common'
import type { User } from '@/api/schemas/auth'
import { handleUnauthorized } from '@/lib/handle-unauthorized'
import { getStoredToken } from '@/lib/token-storage'

interface ProfileSaveResult {
  ok: boolean
  error?: string
}

interface ProfileState {
  name: string
  email: string
  city: string
  locality: string
  diet: DietType
  allergens: Allergen[]
  defaultBudget: number
  isSaving: boolean
  isAuthenticated: boolean
  setDiet: (diet: DietType) => void
  toggleAllergen: (allergen: Allergen) => void
  setDefaultBudget: (amount: number) => void
  loadProfile: () => Promise<void>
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

const demoProfile = {
  name: 'Aarav',
  email: 'aarav@example.com',
  city: 'Bengaluru',
  locality: 'Indiranagar',
  diet: 'veg' as DietType,
  allergens: ['peanut'] as Allergen[],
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

function localityFromUser(user: User): string {
  const address = user.address.trim()
  if (!address) return 'City centre'
  return address.split(',')[0]?.trim() || address
}

function profileFieldsFromUser(user: User) {
  return {
    name: displayNameFromEmail(user.email),
    email: user.email,
    city: user.city,
    locality: localityFromUser(user),
    diet: user.diet,
    allergens: user.allergens,
    defaultBudget: user.default_budget,
    isAuthenticated: true,
  }
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      ...demoProfile,
      isSaving: false,
      isAuthenticated: Boolean(getStoredToken()),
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
            await handleUnauthorized()
          }
        }
      },
      savePreferences: async () => {
        const { diet, allergens, defaultBudget } = get()
        if (!getStoredToken()) {
          set({ isAuthenticated: false })
          return { ok: true }
        }
        set({ isSaving: true })
        try {
          const user = await updateMe({
            diet,
            allergens,
            default_budget: defaultBudget,
          })
          set(profileFieldsFromUser(user))
          return { ok: true }
        } catch (error) {
          if (isApiError(error) && error.status === 401) await handleUnauthorized()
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
      clearAccount: () => set({ ...demoProfile, isSaving: false, isAuthenticated: false }),
    }),
    {
      name: 'twiggy-genie-profile',
      partialize: (state) => ({
        name: state.name,
        email: state.email,
        city: state.city,
        locality: state.locality,
        diet: state.diet,
        allergens: state.allergens,
        defaultBudget: state.defaultBudget,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
