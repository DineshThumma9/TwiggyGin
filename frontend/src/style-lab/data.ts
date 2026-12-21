export const mockOrder = {
  userPrompt: 'Order me something spicy and vegetarian under ₹300 — no peanuts.',
  restaurant: {
    id: 'R109',
    name: 'Urban Junction 109',
    cuisine: 'Street Food',
    rating: 4.4,
    distanceKm: 3.3,
    etaMins: 26,
  },
  item: {
    id: 'D2707',
    name: 'Pani Puri (Regular)',
    price: 92,
    quantity: 2,
    lineTotal: 184,
    spiceLevel: 3,
  },
  totals: {
    subtotal: 184,
    delivery: 0,
    total: 184,
  },
  budget: 300,
  user: {
    name: 'Aarav',
    city: 'Bengaluru',
    locality: 'Indiranagar',
  },
} as const

export const mockToolCalls = [
  {
    name: 'search_restaurants',
    summary: 'Found 4 open places in Bengaluru',
    detail: 'city=Bengaluru · open_only=true',
    duration: '412ms',
  },
  {
    name: 'get_menu',
    summary: '8 veg dishes, peanut-free',
    detail: 'restaurant_id=R109 · exclude=peanut',
    duration: '218ms',
  },
  {
    name: 'add_to_cart',
    summary: 'Pani Puri (Regular) × 2',
    detail: 'dish_id=D2707 · quantity=2',
    duration: '146ms',
  },
  {
    name: 'preview_order',
    summary: 'Confirmation ready · ₹184',
    detail: 'total=₹184 · eta=26 min',
    duration: '164ms',
  },
] as const

export const mockChecks = [
  { label: 'Veg only', detail: 'vegetarian only' },
  { label: 'Peanut-free', detail: 'no peanuts' },
  { label: 'Under ₹300', detail: '₹184 total' },
  { label: '26 min ETA', detail: 'within 30 min' },
] as const

export const quickFilters = [
  'Veg only',
  'No peanuts',
  'Under 30 min',
  'Under ₹300',
  'Top rated',
] as const

export const sampleFoods = [
  {
    id: 'D2707',
    name: 'Samosa Chaat',
    place: 'Urban Junction 109',
    image: '/food/samosa.jpg',
    price: 92,
    rating: 4.4,
    etaMins: 26,
    spice: 3,
    veg: true,
    tag: 'Spicy pick',
  },
  {
    id: 'D2712',
    name: 'Pav Bhaji (Special)',
    place: 'Urban Junction 109',
    image: '/food/pav-bhaji.jpg',
    price: 138,
    rating: 4.4,
    etaMins: 32,
    spice: 2,
    veg: true,
    tag: 'Comfort',
  },
  {
    id: 'D1804',
    name: 'Hyderabadi Biryani',
    place: 'Spice Route Kitchen',
    image: '/food/biryani.jpg',
    price: 249,
    rating: 4.5,
    etaMins: 34,
    spice: 3,
    veg: true,
    tag: 'Bestseller',
  },
  {
    id: 'D2210',
    name: 'Garden Protein Bowl',
    place: 'Green Fork',
    image: '/food/salad.jpg',
    price: 219,
    rating: 4.3,
    etaMins: 22,
    spice: 1,
    veg: true,
    tag: 'Fresh',
  },
] as const
