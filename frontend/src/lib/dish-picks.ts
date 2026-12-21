import type { Dish } from '@/api/schemas/catalog'
import type { Allergen, DietType } from '@/api/schemas/common'
import { demoDishes } from '@/data/demo-catalog'

export function dishFitsProfile(
  dish: Dish,
  profile: { diet: DietType; allergens: Allergen[] },
): boolean {
  if (profile.diet === 'veg' && dish.veg_type !== 'veg') return false
  if (profile.diet === 'jain' && (dish.veg_type !== 'veg' || !dish.jain_friendly)) return false
  if (
    profile.diet === 'eggetarian' &&
    dish.veg_type === 'nonveg' &&
    !/egg/i.test(dish.name)
  ) {
    return false
  }
  return !dish.allergens.some((allergen) => profile.allergens.includes(allergen))
}

/**
 * Picks real catalog dishes that respect the user's saved diet and allergen rules.
 * Used for quick-add recommendations in empty cart/orders states and cart pairings.
 */
export function pickDishesForProfile({
  diet,
  allergens,
  excludeIds = [],
  restaurantId,
  limit = 4,
}: {
  diet: DietType
  allergens: Allergen[]
  excludeIds?: string[]
  restaurantId?: string
  limit?: number
}): Dish[] {
  const excluded = new Set(excludeIds)
  return demoDishes
    .filter(
      (dish) =>
        !excluded.has(dish.id) &&
        (!restaurantId || dish.restaurant_id === restaurantId) &&
        dishFitsProfile(dish, { diet, allergens }),
    )
    .sort((a, b) => b.rating - a.rating || a.price - b.price)
    .slice(0, limit)
}
