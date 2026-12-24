import type { CatalogDish } from '@/api/schemas/catalog'
import { getStoredToken } from '@/lib/token-storage'
import { useCartStore } from '@/stores/cart-store'
import { useUiStore } from '@/stores/ui-store'

export async function addDishWithToast(
  dish: CatalogDish,
  quantity = 1,
): Promise<boolean> {
  const { lines, addDish } = useCartStore.getState()
  const { showToast } = useUiStore.getState()
  const otherRestaurant =
    lines.length > 0 && lines[0].restaurantId !== dish.restaurant_id

  const result = await addDish(dish, quantity)
  if (!result.ok) {
    showToast(result.error ?? 'Could not add dish')
    return false
  }

  showToast(
    otherRestaurant && !getStoredToken()
      ? `Started a new basket at ${dish.restaurant_name}`
      : `${dish.name} added to cart`,
  )
  return true
}
