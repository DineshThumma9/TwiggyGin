import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Allergen, DietType } from '@/api/schemas/common'

interface ProfileState {
  name: string
  email: string
  city: string
  locality: string
  diet: DietType
  allergens: Allergen[]
  defaultBudget: number
  setDiet: (diet: DietType) => void
  toggleAllergen: (allergen: Allergen) => void
  setDefaultBudget: (amount: number) => void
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

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      name: 'Aarav',
      email: 'aarav@example.com',
      city: 'Bengaluru',
      locality: 'Indiranagar',
      diet: 'veg',
      allergens: ['peanut'],
      defaultBudget: 300,
      setDiet: (diet) => set({ diet }),
      toggleAllergen: (allergen) =>
        set((state) => ({
          allergens: state.allergens.includes(allergen)
            ? state.allergens.filter((item) => item !== allergen)
            : [...state.allergens, allergen],
        })),
      setDefaultBudget: (defaultBudget) =>
        set({ defaultBudget: Math.max(50, Math.min(5000, Math.round(defaultBudget) || 300)) }),
    }),
    {
      name: 'twiggy-genie-profile',
      partialize: (state) => ({
        diet: state.diet,
        allergens: state.allergens,
        defaultBudget: state.defaultBudget,
      }),
    },
  ),
)
