import manifestJson from '@/data/dish-images.json'

/**
 * Separate image manifest keyed by dish family (variant suffix stripped).
 * The seed dataset in backend/data/twiggy_genie_v1 is never modified.
 * `npm run images:fetch` populates/refreshes this file from the dataset.
 */
export interface DishImageSource {
  file: string
  source?: string
  license?: string
  creator?: string
  provider?: string
  title?: string
  width?: number
  height?: number
}

export interface DishImageManifest {
  families: Record<string, string | DishImageSource>
  dishOverrides: Record<string, string>
  cuisines: Record<string, string>
  fallback: string | null
}

export const dishImageManifest = manifestJson as DishImageManifest

const variantPattern = /\s*\((Regular|Special|Combo|Large)\)\s*$/i

export function dishFamilyName(name: string): string {
  return name.replace(variantPattern, '').trim()
}

export function dishFamilySlug(name: string): string {
  return dishFamilyName(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function entryFile(entry: string | DishImageSource | undefined): string | undefined {
  if (!entry) return undefined
  return typeof entry === 'string' ? entry : entry.file
}

/**
 * Resolution order: per-dish override → dish family → cuisine cover → fallback.
 * Returns null when nothing matches, so the UI renders a neutral tile instead of a broken image.
 */
export function resolveDishImage(
  dish: { id: string; name: string },
  cuisine?: string | null,
): string | null {
  const override = dishImageManifest.dishOverrides[dish.id]
  if (override) return override

  const family = entryFile(dishImageManifest.families[dishFamilySlug(dish.name)])
  if (family) return family

  if (cuisine) {
    const cuisineCover = dishImageManifest.cuisines[cuisine]
    if (cuisineCover) return cuisineCover
  }

  return dishImageManifest.fallback
}
