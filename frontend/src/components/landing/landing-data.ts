export interface LoudDish {
  name: string
  svg: string
}

export interface CitySkyline {
  name: string
  sub: string
  svg: string
}

export interface ParsedOrderItem {
  name: string
  qty: number
  unitPrice: number
  total: number
}

export const QUICK_CHIPS = [
  '2 Masala Dosa + Filter Coffee',
  'Hyderabadi Dum Biryani & Coke',
  'Double Cheese Burger & Fries',
] as const

export const LOUD_DISHES: LoudDish[] = [
  {
    name: 'Overloaded Burger',
    svg: `<svg viewBox="0 0 110 110" class="w-full h-full drop-shadow-xl">
      <ellipse cx="55" cy="86" rx="42" ry="11" fill="#E2E8F0" stroke="#1B2240" stroke-width="3"/>
      <rect x="20" y="70" width="70" height="14" rx="7" fill="#F59E0B" stroke="#1B2240" stroke-width="3"/>
      <rect x="18" y="57" width="74" height="14" rx="6" fill="#78350F" stroke="#1B2240" stroke-width="3"/>
      <path d="M18 57 L 32 66 L 46 55 L 60 66 L 74 55 L 92 61 L 92 52 L 18 52 Z" fill="#FACC15" stroke="#1B2240" stroke-width="2.5"/>
      <rect x="22" y="45" width="66" height="9" rx="4" fill="#EF4444" stroke="#1B2240" stroke-width="2.5"/>
      <path d="M18 46 Q 34 38 55 46 Q 76 38 92 46" fill="none" stroke="#22C55E" stroke-width="7" stroke-linecap="round"/>
      <path d="M20 42 C 20 14, 90 14, 90 42 Z" fill="#F59E0B" stroke="#1B2240" stroke-width="3"/>
      <circle cx="42" cy="26" r="2.5" fill="#FEF3C7"/><circle cx="58" cy="22" r="2.5" fill="#FEF3C7"/><circle cx="72" cy="30" r="2.5" fill="#FEF3C7"/>
    </svg>`,
  },
  {
    name: 'Loaded Salad Bowl',
    svg: `<svg viewBox="0 0 110 110" class="w-full h-full drop-shadow-xl">
      <path d="M14 62 C 18 94, 92 94, 96 62 Z" fill="#FFFFFF" stroke="#1B2240" stroke-width="3.2"/>
      <ellipse cx="55" cy="62" rx="41" ry="14" fill="#DCFCE7" stroke="#1B2240" stroke-width="2.8"/>
      <circle cx="36" cy="52" r="15" fill="#22C55E" stroke="#1B2240" stroke-width="2.5"/>
      <circle cx="72" cy="50" r="16" fill="#16A34A" stroke="#1B2240" stroke-width="2.5"/>
      <circle cx="54" cy="44" r="15" fill="#4ADE80" stroke="#1B2240" stroke-width="2.5"/>
      <circle cx="44" cy="50" r="6" fill="#EF4444" stroke="#1B2240" stroke-width="2.2"/>
      <circle cx="66" cy="54" r="6" fill="#F59E0B" stroke="#1B2240" stroke-width="2.2"/>
      <circle cx="56" cy="38" r="5" fill="#EF4444" stroke="#1B2240" stroke-width="2"/>
    </svg>`,
  },
  {
    name: 'Sizzling Biryani',
    svg: `<svg viewBox="0 0 110 110" class="w-full h-full drop-shadow-xl">
      <path d="M18 60 C 18 92, 92 92, 92 60 Z" fill="#B45309" stroke="#1B2240" stroke-width="3.2"/>
      <ellipse cx="55" cy="60" rx="37" ry="13" fill="#FEF3C7" stroke="#1B2240" stroke-width="2.8"/>
      <path d="M24 58 C 34 36, 76 36, 86 58 Z" fill="#F59E0B" stroke="#1B2240" stroke-width="2.6"/>
      <ellipse cx="46" cy="48" rx="8" ry="5" fill="#FFFFFF" stroke="#1B2240" stroke-width="2"/>
      <circle cx="46" cy="48" r="2.8" fill="#FACC15"/>
      <circle cx="66" cy="49" r="4" fill="#22C55E"/>
      <path d="M40 32 Q 44 22 38 16 M58 28 Q 62 18 56 12 M72 34 Q 76 24 70 18" stroke="#94A3B8" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
  },
  {
    name: 'Creamy Pasta',
    svg: `<svg viewBox="0 0 110 110" class="w-full h-full drop-shadow-xl">
      <path d="M16 58 C 16 92, 94 92, 94 58 Z" fill="#FFFFFF" stroke="#1B2240" stroke-width="3.2"/>
      <ellipse cx="55" cy="58" rx="39" ry="14" fill="#FDE68A" stroke="#1B2240" stroke-width="2.6"/>
      <path d="M24 56 Q 40 36 55 54 Q 70 36 86 56" fill="none" stroke="#F59E0B" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M30 62 Q 55 44 80 62" fill="none" stroke="#F59E0B" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="46" cy="48" r="6.5" fill="#DC2626" stroke="#1B2240" stroke-width="2.2"/>
      <circle cx="66" cy="50" r="6.5" fill="#DC2626" stroke="#1B2240" stroke-width="2.2"/>
      <circle cx="55" cy="40" r="3.5" fill="#22C55E"/>
    </svg>`,
  },
  {
    name: 'Crispy Masala Dosa',
    svg: `<svg viewBox="0 0 110 110" class="w-full h-full drop-shadow-xl">
      <ellipse cx="55" cy="76" rx="44" ry="14" fill="#E2E8F0" stroke="#1B2240" stroke-width="2.8"/>
      <path d="M14 70 L 94 38 L 98 66 L 22 82 Z" fill="#F59E0B" stroke="#1B2240" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="96" cy="52" rx="6" ry="14" fill="#B45309" stroke="#1B2240" stroke-width="2.5"/>
      <circle cx="34" cy="52" r="10" fill="#FFFFFF" stroke="#1B2240" stroke-width="2.4"/>
      <circle cx="34" cy="52" r="6" fill="#22C55E"/>
      <circle cx="56" cy="42" r="10" fill="#FFFFFF" stroke="#1B2240" stroke-width="2.4"/>
      <circle cx="56" cy="42" r="6" fill="#EF4444"/>
    </svg>`,
  },
  {
    name: 'Sushi Platter',
    svg: `<svg viewBox="0 0 110 110" class="w-full h-full drop-shadow-xl">
      <rect x="12" y="56" width="86" height="28" rx="7" fill="#1B2240" stroke="#1B2240" stroke-width="2.5"/>
      <rect x="20" y="42" width="22" height="26" rx="5" fill="#FFFFFF" stroke="#1B2240" stroke-width="2.5"/>
      <rect x="20" y="42" width="22" height="10" rx="3" fill="#F45B49" stroke="#1B2240" stroke-width="2.2"/>
      <rect x="46" y="42" width="22" height="26" rx="5" fill="#FFFFFF" stroke="#1B2240" stroke-width="2.5"/>
      <rect x="46" y="42" width="22" height="10" rx="3" fill="#FB923C" stroke="#1B2240" stroke-width="2.2"/>
      <circle cx="82" cy="56" r="11" fill="#1B2240"/>
      <circle cx="82" cy="56" r="7.5" fill="#FFFFFF"/>
      <circle cx="82" cy="56" r="4" fill="#22C55E"/>
    </svg>`,
  },
  {
    name: 'Choco Lava Cake',
    svg: `<svg viewBox="0 0 110 110" class="w-full h-full drop-shadow-xl">
      <ellipse cx="55" cy="80" rx="38" ry="12" fill="#FFFFFF" stroke="#1B2240" stroke-width="2.8"/>
      <path d="M28 76 L 34 38 H 76 L 82 76 Z" fill="#451A03" stroke="#1B2240" stroke-width="3" stroke-linejoin="round"/>
      <path d="M34 38 Q 44 54 55 42 Q 66 56 76 38" fill="#78350F" stroke="#1B2240" stroke-width="2.5"/>
      <circle cx="55" cy="30" r="8" fill="#EF4444" stroke="#1B2240" stroke-width="2.4"/>
      <path d="M55 22 Q 60 14 66 16" stroke="#22C55E" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  },
]

export const CITIES_DATA: CitySkyline[] = [
  {
    name: 'Bangalore',
    sub: 'Vidhana Soudha • UB City • Garden City Express',
    svg: `<svg viewBox="0 0 380 140" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full">
      <line x1="8" y1="128" x2="372" y2="128" stroke-width="3"/>
      <path d="M22 128 V90 H34 V76 H44 V90 H56 V128"/>
      <path d="M26 76 L39 62 L52 76"/>
      <rect x="66" y="66" width="30" height="62"/>
      <line x1="76" y1="78" x2="76" y2="118"/><line x1="86" y1="78" x2="86" y2="118"/>
      <path d="M108 128 V88 H126 V74 H188 V88 H206 V128"/>
      <path d="M136 74 C136 46, 178 46, 178 74" fill="var(--lp-accent)" fill-opacity="0.16"/>
      <line x1="157" y1="46" x2="157" y2="30"/>
      <line x1="122" y1="96" x2="122" y2="128"/><line x1="139" y1="96" x2="139" y2="128"/>
      <line x1="157" y1="96" x2="157" y2="128"/><line x1="175" y1="96" x2="175" y2="128"/>
      <line x1="192" y1="96" x2="192" y2="128"/>
      <path d="M220 128 V38 L235 20 L250 38 V128"/>
      <line x1="235" y1="20" x2="235" y2="8"/>
      <line x1="227" y1="52" x2="243" y2="52"/><line x1="227" y1="68" x2="243" y2="68"/>
      <line x1="227" y1="84" x2="243" y2="84"/><line x1="227" y1="100" x2="243" y2="100"/>
      <rect x="264" y="58" width="36" height="70"/>
      <path d="M312 128 V88 Q336 70 360 88 V128"/>
      <path d="M328 128 V104 Q336 94 344 104 V128"/>
    </svg>`,
  },
  {
    name: 'Hyderabad',
    sub: 'Charminar • Golconda Fort • HITEC City',
    svg: `<svg viewBox="0 0 380 140" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full">
      <line x1="8" y1="128" x2="372" y2="128" stroke-width="3"/>
      <path d="M20 128 V92 H36 V100 H52 V92 H68 V100 H84 V92 H100 V128"/>
      <path d="M132 128 V44 L138 30 L144 44 V128"/>
      <path d="M210 128 V44 L216 30 L222 44 V128"/>
      <path d="M154 128 V56 L159 46 L164 56 V128"/>
      <path d="M190 128 V56 L195 46 L200 56 V128"/>
      <rect x="144" y="76" width="66" height="52" fill="var(--lp-accent)" fill-opacity="0.16"/>
      <path d="M160 128 V98 Q177 82 194 98 V128"/>
      <path d="M246 128 V54 C246 40, 290 40, 290 54 V128"/>
      <line x1="254" y1="68" x2="282" y2="68"/><line x1="254" y1="84" x2="282" y2="84"/>
      <line x1="254" y1="100" x2="282" y2="100"/>
      <rect x="304" y="66" width="28" height="62"/>
      <path d="M340 128 V86 L356 74 L366 86 V128"/>
    </svg>`,
  },
  {
    name: 'Chennai',
    sub: 'Kapaleeshwarar Gopuram • Ripon Building • Marina Lighthouse',
    svg: `<svg viewBox="0 0 380 140" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full">
      <line x1="8" y1="128" x2="372" y2="128" stroke-width="3"/>
      <path d="M24 128 V86 H108 V128"/>
      <rect x="56" y="56" width="20" height="30"/>
      <circle cx="66" cy="68" r="4.5"/>
      <path d="M56 56 L66 42 L76 56"/>
      <path d="M138 128 L154 36 H194 L210 128 Z" fill="var(--lp-accent)" fill-opacity="0.16"/>
      <line x1="150" y1="56" x2="198" y2="56"/>
      <line x1="146" y1="76" x2="202" y2="76"/>
      <line x1="142" y1="96" x2="206" y2="96"/>
      <path d="M162 128 V104 H186 V128"/>
      <path d="M156 36 Q174 22 192 36"/>
      <path d="M244 128 L252 38 H270 L278 128"/>
      <rect x="250" y="24" width="22" height="14"/>
      <path d="M250 24 L261 12 L272 24"/>
      <rect x="296" y="76" width="28" height="52"/>
      <rect x="334" y="88" width="26" height="40"/>
    </svg>`,
  },
  {
    name: 'Mumbai',
    sub: 'Gateway of India • Sea Link • Maximum City',
    svg: `<svg viewBox="0 0 380 140" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full">
      <line x1="8" y1="128" x2="372" y2="128" stroke-width="3"/>
      <path d="M16 128 L60 46 L104 128"/>
      <line x1="60" y1="46" x2="60" y2="128"/>
      <line x1="60" y1="62" x2="34" y2="128"/><line x1="60" y1="62" x2="86" y2="128"/>
      <path d="M132 128 V58 H216 V128" fill="var(--lp-accent)" fill-opacity="0.16"/>
      <path d="M154 128 V90 Q174 68 194 90 V128"/>
      <path d="M132 58 L138 46 L144 58 M204 58 L210 46 L216 58"/>
      <path d="M158 58 C158 42, 190 42, 190 58"/>
      <path d="M234 128 V78 H282 V128"/>
      <path d="M242 78 C242 52, 274 52, 274 78"/>
      <line x1="258" y1="52" x2="258" y2="38"/>
      <rect x="296" y="34" width="28" height="94"/>
      <rect x="332" y="56" width="26" height="72"/>
    </svg>`,
  },
]

const PRICE_CATALOG: { keys: string[]; price: number }[] = [
  { keys: ['dosa', 'masala dosa'], price: 95 },
  { keys: ['idli', 'vada'], price: 65 },
  { keys: ['biryani', 'dum biryani'], price: 249 },
  { keys: ['burger', 'cheese burger'], price: 189 },
  { keys: ['pizza'], price: 299 },
  { keys: ['pasta'], price: 219 },
  { keys: ['sushi'], price: 349 },
  { keys: ['taco', 'tacos'], price: 159 },
  { keys: ['coffee', 'filter coffee', 'cold coffee'], price: 85 },
  { keys: ['coke', 'pepsi', 'soda', 'cola'], price: 60 },
  { keys: ['chai', 'tea'], price: 45 },
  { keys: ['shake', 'mango shake', 'lassi'], price: 135 },
  { keys: ['fries', 'french fries'], price: 110 },
  { keys: ['salad'], price: 169 },
  { keys: ['gulab jamun', 'dessert', 'cake', 'brownie'], price: 95 },
]

const WORD_QTY_MAP: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
}

export function parseOrderText(text: string): ParsedOrderItem[] {
  const cleaned = text.trim() || '2 Masala Dosa + Filter Coffee'
  const parts = cleaned
    .split(/,|\band\b|&|\+/i)
    .map((s) => s.trim())
    .filter(Boolean)

  return parts.map((part) => {
    let qty = 1
    let itemName = part
    const numMatch = part.match(/^(\d+)\s+(.+)/)
    const wordMatch = part.match(/^(a|an|one|two|three|four|five)\s+(.+)/i)

    if (numMatch) {
      qty = Math.max(1, Math.min(20, parseInt(numMatch[1], 10)))
      itemName = numMatch[2]
    } else if (wordMatch) {
      qty = WORD_QTY_MAP[wordMatch[1].toLowerCase()] ?? 1
      itemName = wordMatch[2]
    }

    itemName = itemName.replace(/\b\w/g, (c) => c.toUpperCase())
    const lower = itemName.toLowerCase()
    const matched = PRICE_CATALOG.find((entry) => entry.keys.some((k) => lower.includes(k)))
    const unitPrice = matched ? matched.price : 145
    return { name: itemName, qty, unitPrice, total: qty * unitPrice }
  })
}
