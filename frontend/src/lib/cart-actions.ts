import type { CatalogDish } from '@/api/schemas/catalog'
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

  let result = await addDish(dish, quantity)
  if (!result.ok && result.code === 'different_restaurant') {
    const currentRestaurant = lines[0]?.restaurantName ?? 'another kitchen'
    const confirmed = window.confirm(
      `Your cart has items from ${currentRestaurant}. Replace your basket with ${dish.name} from ${dish.restaurant_name}?`,
    )
    if (!confirmed) return false
    result = await addDish(dish, quantity, { replaceCart: true })
  }

  if (!result.ok) {
    showToast(result.error ?? 'Could not add dish')
    return false
  }

  showToast(
    otherRestaurant
      ? `Started a new basket at ${dish.restaurant_name}`
      : `${dish.name} added to cart`,
  )
  return true
}
