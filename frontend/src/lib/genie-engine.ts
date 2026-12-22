import type { CatalogDish } from '@/api/schemas/catalog'
import type { Allergen, DietType } from '@/api/schemas/common'

export interface GenieProfile {
  city: string
  diet: DietType
  allergens: Allergen[]
  defaultBudget: number
}

export interface PlannedToolCall {
  name: string
  summary: string
  detail: string
  duration: string
}

export interface PlannedCheck {
  label: string
  detail: string
  ok: boolean
}

export interface PlannedRecommendation {
  dish: CatalogDish
  restaurantName: string
  quantity: number
  lineTotal: number
  confirmationId: string
}

export interface GeniePlan {
  reply: string
  toolCalls: PlannedToolCall[]
  checks: PlannedCheck[]
  recommendation: PlannedRecommendation | null
  followUp: string | null
}

function shortId() {
  return Math.random().toString(36).slice(2, 8).toUpperCase()
}

function parseBudget(text: string): number | null {
  const match = text.match(/(?:under|below|max|upto|up to|within|budget of)\s*(?:₹|rs\.?|inr)?\s*(\d{2,5})/i)
  return match ? Number(match[1]) : null
}

function parseMinutes(text: string): number | null {
  const match = text.match(/(\d{1,2})\s*(?:min|mins|minutes)/i)
  return match ? Number(match[1]) : null
}

export function planGenieOrder(
  prompt: string,
  profile: GenieProfile,
  dishes: CatalogDish[],
): GeniePlan {
  const text = prompt.trim()
  const lower = text.toLowerCase()
  const wantsNonVeg = /chicken|mutton|egg|non[- ]?veg|kathi|biryani/.test(lower)
  const vegOnly = !wantsNonVeg
  const avoidPeanuts = /peanut|nut/.test(lower) || profile.allergens.includes('peanut')
  const budget = parseBudget(lower) ?? profile.defaultBudget
  const maxEta = parseMinutes(lower)
  const wantsSpicy = /spicy|spice|hot|tadka|fiery/.test(lower)
  const wantsSweet = /sweet|dessert|jamun|custard/.test(lower)
  const wantsLight = /light|salad|healthy/.test(lower)
  const wantsNoodles = /noodle|chinese|manchurian/.test(lower)
  const wantsDosa = /dosa/.test(lower)
  const wantsChicken = /chicken|kathi/.test(lower)

  const initial = dishes
  let candidates = initial.filter((dish) => {
    if (vegOnly && dish.veg_type !== 'veg') return false
    if (avoidPeanuts && dish.allergens.includes('peanut')) return false
    if (budget !== null && dish.price > budget) return false
    if (maxEta !== null && (dish.eta_mins ?? 99) > maxEta) return false
    if (wantsSpicy && dish.spice_level < 3) return false
    return true
  })

  if (wantsDosa) candidates = candidates.filter((dish) => /dosa/i.test(dish.name))
  if (wantsChicken) candidates = candidates.filter((dish) => /chicken|kathi/i.test(dish.name))
  if (wantsNoodles) {
    const noodleMatches = candidates.filter((dish) => /noodle|manchurian/i.test(dish.name))
    if (noodleMatches.length > 0) candidates = noodleMatches
  }
  if (wantsSweet) {
    const sweetMatches = candidates.filter((dish) => /jamun|custard|dessert/i.test(dish.name))
    if (sweetMatches.length > 0) candidates = sweetMatches
  }
  if (wantsLight) {
    const lightMatches = candidates.filter((dish) => dish.spice_level <= 2)
    if (lightMatches.length > 0) candidates = lightMatches
  }
  if (candidates.length === 0) {
    candidates = initial.filter(
      (dish) => !(avoidPeanuts && dish.allergens.includes('peanut')) && !(vegOnly && dish.veg_type !== 'veg'),
    )
  }

  candidates = [...candidates].sort((a, b) => {
    const score = (dish: CatalogDish) => {
      let value = dish.rating + dish.spice_level * 0.12 - dish.price * 0.002
      if (wantsSpicy) value += dish.spice_level * 0.35
      if (wantsNoodles && /noodle|manchurian/i.test(dish.name)) value += 2
      if (wantsDosa && /dosa/i.test(dish.name)) value += 2
      if (wantsChicken && /chicken|kathi/i.test(dish.name)) value += 2
      if (wantsSweet && /jamun|custard/i.test(dish.name)) value += 2
      if (wantsLight) value -= dish.spice_level * 0.4
      if (dish.eta_mins !== null && maxEta !== null && dish.eta_mins <= maxEta) value += 0.15
      return value
    }
    return score(b) - score(a)
  })

  const dish = candidates[0]
  const searchTime = 312 + Math.floor(Math.random() * 90)
  const menuTime = 176 + Math.floor(Math.random() * 70)
  const cartTime = 128 + Math.floor(Math.random() * 50)
  const previewTime = 142 + Math.floor(Math.random() * 60)

  const openPlaceCount = new Set(dishes.map((item) => item.restaurant_id)).size

  if (!dish) {
    return {
      reply:
        'I checked the open kitchens nearby and nothing fits every rule yet. Try raising the budget or relaxing one filter and I will look again.',
      toolCalls: [
        {
          name: 'search_restaurants',
          summary: `Found ${openPlaceCount} open places in ${profile.city}`,
          detail: `city=${profile.city} · open_only=true`,
          duration: `${searchTime}ms`,
        },
        {
          name: 'get_menu',
          summary: 'No dishes matched all constraints',
          detail: `diet=veg · budget=₹${budget ?? '—'}`,
          duration: `${menuTime}ms`,
        },
      ],
      checks: [
        { label: 'Veg only', detail: 'vegetarian only', ok: vegOnly },
        { label: 'Peanut-free', detail: 'no peanuts', ok: avoidPeanuts },
        { label: `Under ₹${budget ?? '—'}`, detail: 'no match yet', ok: false },
      ],
      recommendation: null,
      followUp: null,
    }
  }

  const restaurantName = dish.restaurant_name || 'Twiggy kitchen'
  const eta = dish.eta_mins ?? 28
  const quantity = budget !== null && budget >= dish.price * 2 && !wantsSweet ? 2 : 1
  const lineTotal = dish.price * quantity
  const confirmationId = `CF-${shortId()}-${shortId()}`

  const guardrailNotes: string[] = []
  if (vegOnly) guardrailNotes.push('vegetarian')
  if (avoidPeanuts) guardrailNotes.push('no peanuts')
  if (wantsSpicy) guardrailNotes.push(`spicy (level ${dish.spice_level})`)

  const reply = `Found a match at ${restaurantName}. ${dish.name} is ${
    dish.veg_type === 'veg' ? 'vegetarian' : dish.veg_type
  }, spice level ${dish.spice_level}${avoidPeanuts ? ', peanut-free' : ''} — ${quantity} ${
    quantity > 1 ? 'plates' : 'plate'
  } comes to ₹${lineTotal} and arrives in about ${eta} minutes.${
    guardrailNotes.length > 0 ? ` It clears your rules: ${guardrailNotes.join(', ')}.` : ''
  } The basket preview is ready. Shall I place the order?`

  const checkBudgetLabel = `Under ₹${budget ?? lineTotal}`
  const checkEtaLabel = `${eta} min ETA`

  return {
    reply,
    toolCalls: [
      {
        name: 'search_restaurants',
        summary: `Found ${openPlaceCount} open places in ${profile.city}`,
        detail: `city=${profile.city} · open_only=true`,
        duration: `${searchTime}ms`,
      },
      {
        name: 'get_menu',
        summary: `${candidates.length} dishes matched your rules`,
        detail: `restaurant_id=${dish.restaurant_id} · exclude=${avoidPeanuts ? 'peanut' : 'none'}`,
        duration: `${menuTime}ms`,
      },
      {
        name: 'add_to_cart',
        summary: `${dish.name} × ${quantity}`,
        detail: `dish_id=${dish.id} · quantity=${quantity}`,
        duration: `${cartTime}ms`,
      },
      {
        name: 'preview_order',
        summary: `Confirmation ${confirmationId.slice(0, 9)} · ₹${lineTotal}`,
        detail: `total=₹${lineTotal} · eta=${eta} min`,
        duration: `${previewTime}ms`,
      },
    ],
    checks: [
      { label: 'Veg only', detail: 'vegetarian only', ok: vegOnly || dish.veg_type === 'veg' },
      { label: 'Peanut-free', detail: 'no peanuts', ok: avoidPeanuts && !dish.allergens.includes('peanut') },
      {
        label: checkBudgetLabel,
        detail: `₹${lineTotal} total`,
        ok: budget === null ? true : lineTotal <= budget,
      },
      {
        label: checkEtaLabel,
        detail: maxEta ? `within ${maxEta} min` : 'fast delivery',
        ok: maxEta === null ? true : eta <= maxEta,
      },
    ],
    recommendation: {
      dish,
      restaurantName,
      quantity,
      lineTotal,
      confirmationId,
    },
    followUp: null,
  }
}
