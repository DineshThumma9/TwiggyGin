import { getMenu, searchDishes } from '@/api/endpoints/catalog'
import type { CatalogDish, Dish } from '@/api/schemas/catalog'
import type { Allergen, DietType, VegType } from '@/api/schemas/common'

export function dietAllows(
  diet: DietType,
  dish: { veg_type: VegType; jain_friendly: boolean; allergens: Allergen[] },
): boolean {
  const hasEggAllergen = dish.allergens.includes('egg')
  if (diet === 'nonveg') return true
  if (diet === 'eggetarian') return dish.veg_type === 'veg' || dish.veg_type === 'egg'
  if (diet === 'veg') return dish.veg_type === 'veg' && !hasEggAllergen
  if (diet === 'jain') {
    return dish.jain_friendly && dish.veg_type === 'veg' && !hasEggAllergen
  }
  return false
}

export function findAllergenConflicts(
  userAllergens: Allergen[],
  dishAllergens: Allergen[],
): Allergen[] {
  return [...new Set(dishAllergens.filter((allergen) => userAllergens.includes(allergen)))].sort()
}

export function dishFitsProfile(
  dish: Dish,
  profile: { diet: DietType; allergens: Allergen[] },
): boolean {
  return (
    dietAllows(profile.diet, dish) &&
    findAllergenConflicts(profile.allergens, dish.allergens).length === 0
  )
}

/**
 * Picks live catalog dishes that respect the user's saved diet and allergen rules.
 * Used for quick-add recommendations in empty cart/orders states and cart pairings.
 */
export async function pickDishesForProfile({
  city,
  diet,
  allergens,
  excludeIds = [],
  restaurantId,
  limit = 4,
}: {
  city: string
  diet: DietType
  allergens: Allergen[]
  excludeIds?: string[]
  restaurantId?: string
  limit?: number
}): Promise<CatalogDish[]> {
  const excluded = new Set(excludeIds)
  const matches = (dish: Dish) =>
    !excluded.has(dish.id) && dishFitsProfile(dish, { diet, allergens })

  if (restaurantId) {
    const menu = await getMenu(restaurantId, {
      diet,
      exclude_allergen: allergens,
    })
    return menu.dishes
      .filter(matches)
      .sort((a, b) => b.rating - a.rating || a.price - b.price)
      .slice(0, limit)
      .map((dish) => ({
        ...dish,
        restaurant_name: menu.restaurant.name,
        restaurant_cuisine: menu.restaurant.cuisine,
        restaurant_city: menu.restaurant.city,
        restaurant_is_open: menu.restaurant.is_open,
      }))
  }

  const dishes = await searchDishes({
    city,
    open_only: true,
    diet,
    exclude_allergen: allergens,
    sort_by: 'rating',
    limit: Math.min(120, Math.max(limit + excludeIds.length, limit)),
  })
  return dishes
    .filter(matches)
    .sort((a, b) => b.rating - a.rating || a.price - b.price)
    .slice(0, limit)
}
