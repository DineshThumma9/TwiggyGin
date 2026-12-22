#!/usr/bin/env node
/**
 * Fetch one reusable photo per dish family for the Twiggy Genie frontend.
 *
 * - Reads the seed dataset READ-ONLY from backend/data/twiggy_genie_v1.
 * - Collapses 3,000 dishes (Regular / Special / Combo / Large variants) into
 *   unique dish-family slugs.
 * - Sources freely-licensed photos from Openverse (Wikimedia fallback),
 *   center-crops + resizes to WebP under public/food/dishes/.
 * - Updates src/data/dish-images.json with attribution metadata. Nothing in
 *   the seed dataset is ever written.
 *
 * Usage:
 *   npm run images:fetch
 *   npm run images:fetch -- --dry-run
 *   npm run images:fetch -- --force --only=pav-bhaji,gulab-jamun
 *   npm run images:fetch -- --contact-sheet
 */

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

const ROOT = path.resolve(__dirname, '../..')
const FRONTEND = path.resolve(__dirname, '..')
const DATASET_DIR =
  process.env.TWIGGY_DATASET_DIR || path.join(ROOT, 'backend', 'data', 'twiggy_genie_v1')
const DISHES_PATH = path.join(DATASET_DIR, 'dishes.json')
const RESTAURANTS_PATH = path.join(DATASET_DIR, 'restaurants.json')
const MANIFEST_PATH = path.join(FRONTEND, 'src', 'data', 'dish-images.json')
const PUBLIC_DISHES_DIR = path.join(FRONTEND, 'public', 'food', 'dishes')
const PUBLIC_DISHES_URL = '/food/dishes'
const OUTPUT_DIR = path.join(FRONTEND, 'node_modules', '.cache', 'twiggy-food-images')
const RAW_CACHE_DIR = path.join(OUTPUT_DIR, 'raw')

const USER_AGENT =
  'TwiggyGenieAssetFetcher/1.0 (hackathon demo; read-only recipe image lookup)'
const VARIANT_PATTERN = /\s*\((Regular|Special|Combo|Large)\)\s*$/i
const STOPWORDS = new Set(['and', 'with', 'the', 'of', 'a', 'an', 'in', 'style'])
const BLOCKED_WORDS = [
  'logo',
  'map',
  'diagram',
  'chart',
  'poster',
  'book',
  'stamp',
  'coin',
  'flag',
  'portrait',
  'menu',
  'packaging',
  'label',
  'business card',
  'infographic',
  'ingredients',
  'making',
  'uncooked',
  'raw ',
  'burrito',
  'dumpling',
  'tart',
  'custard apple',
  'apple',
  'factory',
  'dragon',
]

// Curated query hints for families whose plain prefix lookup finds nothing
// (or matches the wrong dish). Extra keys are harmless; delete or extend freely.
const FAMILY_QUERIES = {
  'grilled-chicken-bowl': ['Grilled chicken'],
  'paneer-tikka-salad': ['Paneer tikka'],
  'veg-dum-biryani': ['Veg biryani'],
  'paneer-biryani': ['Paneer pulao'],
  'sprouts-chaat': ['Sprouts salad'],
  'millet-khichdi': ['Khichdi'],
  'lemon-rice': ['Lemon rice'],
  'vada-pav': ['Vada pav'],
  'mutton-biryani': ['Mutton biryani'],
  'prawn-curry': ['Prawn curry with rice', 'Prawn curry'],
  'masala-dosa': ['Masala dosa'],
  'fruit-custard': ['Fruit custard', 'Custard'],
}
const EXT_BY_TYPE = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

const DEFAULT_OPTIONS = {
  dryRun: false,
  force: false,
  only: null,
  limit: null,
  contactSheet: false,
  quality: 78,
  width: 800,
  height: 600,
  concurrency: 3,
  timeoutMs: 25_000,
}

function parseArgs(argv) {
  const opts = { ...DEFAULT_OPTIONS }
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true
    else if (arg === '--force') opts.force = true
    else if (arg === '--contact-sheet') opts.contactSheet = true
    else if (arg === '--help' || arg === '-h') opts.help = true
    else if (arg === '--no-cache') opts.force = true
    else if (arg.startsWith('--only=')) {
      opts.only = new Set(
        arg
          .slice('--only='.length)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      )
    } else if (arg.startsWith('--limit=')) {
      const value = Number(arg.slice('--limit='.length))
      if (Number.isFinite(value) && value > 0) opts.limit = Math.floor(value)
    } else if (arg.startsWith('--quality=')) {
      const value = Number(arg.slice('--quality='.length))
      if (value >= 30 && value <= 100) opts.quality = Math.round(value)
    } else if (arg.startsWith('--width=')) {
      const value = Number(arg.slice('--width='.length))
      if (value >= 200) opts.width = Math.round(value)
    } else if (arg.startsWith('--height=')) {
      const value = Number(arg.slice('--height='.length))
      if (value >= 150) opts.height = Math.round(value)
    } else if (arg.startsWith('--concurrency=')) {
      const value = Number(arg.slice('--concurrency='.length))
      if (value >= 1 && value <= 8) opts.concurrency = Math.floor(value)
    } else if (arg.startsWith('--')) {
      console.warn(`Ignoring unknown option ${arg}`)
    }
  }
  return opts
}

function printHelp() {
  console.log(`Fetch dish-family photos into public/food/dishes and update the manifest.

Options:
  --dry-run            Plan families and queries only; no network or writes.
  --only=a,b           Restrict to comma-separated family slugs.
  --limit=N            Process at most N families (useful for spot checks).
  --force              Ignore cached downloads / existing output and refetch.
  --contact-sheet      Write an HTML (+ PNG when available) contact sheet.
  --quality=78         WebP quality (30-100).
  --width=800          Output width in px.
  --height=600         Output height in px.
  --concurrency=3      Parallel family workers (1-8).

Environment:
  TWIGGY_DATASET_DIR   Override seed dataset directory (read-only).`)
}

/* ------------------------------------------------------------------ */
/* Dataset + manifest helpers                                          */
/* ------------------------------------------------------------------ */

export function dishFamilyName(name) {
  // Keep in sync with dishFamilyName / dishFamilySlug in src/lib/dish-images.ts
  const clean = String(name ?? '').replace(VARIANT_PATTERN, '').trim()
  return clean || String(name ?? '').trim()
}

export function dishFamilySlug(name) {
  return dishFamilyName(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function tokens(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((word) => word.length > 1 && !STOPWORDS.has(word))
}

async function loadDataset() {
  const [dishesRaw, restaurantsRaw] = await Promise.all([
    fs.readFile(DISHES_PATH, 'utf8'),
    fs.readFile(RESTAURANTS_PATH, 'utf8'),
  ])
  const dishes = JSON.parse(dishesRaw)
  const restaurants = JSON.parse(restaurantsRaw)
  if (!Array.isArray(dishes) || !Array.isArray(restaurants)) {
    throw new Error('Expected dishes.json and restaurants.json to be arrays')
  }
  const restaurantById = new Map(restaurants.map((r) => [r.id, r]))
  return { dishes, restaurantById }
}

/** Build deduped family plan from the seed dataset (no mutation). */
export function buildFamilyPlan(dishes, restaurantById) {
  const families = new Map()
  for (const dish of dishes) {
    const slug = dishFamilySlug(dish.name)
    if (!slug) continue
    const restaurant = restaurantById.get(dish.restaurant_id)
    const cuisine = restaurant?.cuisine || 'Indian'
    let family = families.get(slug)
    if (!family) {
      family = {
        slug,
        displayName: dishFamilyName(dish.name),
        cuisineCounts: new Map(),
        dishCount: 0,
        sampleDishId: dish.id,
      }
      families.set(slug, family)
    }
    family.dishCount += 1
    family.cuisineCounts.set(cuisine, (family.cuisineCounts.get(cuisine) ?? 0) + 1)
  }

  return [...families.values()]
    .map((family) => {
      const [cuisine] = [...family.cuisineCounts.entries()].sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
      )[0]
      return {
        slug: family.slug,
        displayName: family.displayName,
        cuisine,
        dishCount: family.dishCount,
        sampleDishId: family.sampleDishId,
        queries: buildQueries(family.displayName, cuisine, family.slug),
      }
    })
    .sort((a, b) => a.slug.localeCompare(b.slug))
}

function buildQueries(displayName, cuisine, slug) {
  const words = displayName.trim().split(/\s+/).filter(Boolean)
  const queries = [...(FAMILY_QUERIES[slug] ?? []), displayName]
  if (words.length > 2) queries.push(words.slice(0, 2).join(' '))
  if (words.length > 1) queries.push(words.slice(-2).join(' '))
  if (words.length > 3) queries.push(words[0])
  if (cuisine) queries.push(cuisine === 'Street Food' ? 'indian street food' : `${cuisine} indian food`)
  return [...new Set(queries)]
}

async function readManifest() {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, 'utf8')
    const parsed = JSON.parse(raw)
    return normalizeManifest(parsed)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
    return normalizeManifest({})
  }
}

function normalizeManifest(input) {
  return {
    families: isPlainObject(input?.families) ? { ...input.families } : {},
    dishOverrides: isPlainObject(input?.dishOverrides) ? { ...input.dishOverrides } : {},
    cuisines: isPlainObject(input?.cuisines) ? { ...input.cuisines } : {},
    fallback: typeof input?.fallback === 'string' ? input.fallback : null,
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function entryFile(entry) {
  if (!entry) return null
  return typeof entry === 'string' ? entry : (entry.file ?? null)
}

function manifestEntry(manifest, slug) {
  const entry = manifest.families[slug]
  if (!entry || typeof entry === 'string') return null
  return {
    ...entry,
    file: entry.file ?? `${PUBLIC_DISHES_URL}/${slug}.webp`,
  }
}

/* ------------------------------------------------------------------ */
/* Image providers                                                     */
/* ------------------------------------------------------------------ */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

class RateLimitError extends Error {
  constructor(url, retryAfter = 0) {
    super(`HTTP 429 for ${url}`)
    this.name = 'RateLimitError'
    this.retryAfterMs = retryAfter * 1000
  }
}

async function fetchJson(url, { retries = 2 } = {}) {
  let lastError
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(DEFAULT_OPTIONS.timeoutMs),
      })
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('retry-after')) || 0
        throw new RateLimitError(url, retryAfter)
      }
      if (response.status >= 500) {
        const retryAfter = Number(response.headers.get('retry-after')) || 0
        const waitMs = Math.max(retryAfter * 1000, 1200 * 2 ** attempt)
        if (attempt < retries) {
          await sleep(waitMs)
          continue
        }
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${url}`)
      }
      return await response.json()
    } catch (error) {
      lastError = error
      if (error instanceof RateLimitError) throw error
      if (attempt < retries) await sleep(900 * 2 ** attempt)
    }
  }
  throw lastError ?? new Error(`Request failed: ${url}`)
}

// Openverse aggressively rate-limits anonymous traffic. When it does, cool
// down and fall through to Wikimedia instead of retrying every query.
let openverseBlockedUntil = 0
const OPENVERSE_COOLDOWN_MS = 120_000

function stripHtml(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function scoreCandidate(candidate, family, usedUrls) {
  const familyTokens = tokens(family.displayName)
  const haystackTokens = new Set([
    ...tokens(candidate.title),
    ...tokens((candidate.tags ?? []).join(' ')),
  ])
  const matched = familyTokens.filter((token) => haystackTokens.has(token)).length
  const title = String(candidate.title ?? '').toLowerCase()

  if (BLOCKED_WORDS.some((word) => title.includes(word))) return -100
  if (!candidate.url) return -100

  const width = Number(candidate.width) || 0
  const height = Number(candidate.height) || 0
  if (width && height && (Math.min(width, height) < 480 || Math.max(width, height) < 720)) {
    return -50
  }

  let score = 0
  const phrase = family.displayName.toLowerCase()
  const phraseMatch = title.includes(phrase)
  if (familyTokens.length > 0 && matched === 0 && !phraseMatch) return -100
  if (familyTokens.length > 0) score += (matched / familyTokens.length) * 60
  // Full phrase in title is a strong signal.
  if (phraseMatch) score += 28
  else if (matched === familyTokens.length && matched > 0) score += 10

  // Prefer naturally landscape / 4:3-ish photos that crop cleanly.
  if (width && height) {
    const ratio = width / height
    if (ratio >= 0.85 && ratio <= 1.8) score += 12
    else if (ratio >= 0.65 && ratio <= 2.2) score += 4
    if (width >= 1000 && height >= 700) score += 8
    else if (width >= 700) score += 3
  }

  const haystack = `${title} ${(candidate.tags ?? []).join(' ')}`.toLowerCase()
  if (haystack.includes(family.cuisine.toLowerCase())) score += 4
  if (candidate.provider === 'wikimedia' || candidate.provider === 'flickr') score += 2
  if (candidate.license && /^(cc0|pdm)$/i.test(candidate.license)) score += 2
  if (usedUrls.has(candidate.url)) score -= 45

  return score
}

async function searchOpenverse(query, family) {
  const params = new URLSearchParams({
    q: query,
    page_size: '15',
    license_type: 'commercial',
    mature: 'false',
    filter_dead: 'true',
  })
  const data = await fetchJson(`https://api.openverse.org/v1/images/?${params}`)
  const results = Array.isArray(data?.results) ? data.results : []
  const candidates = []
  for (const result of results) {
    if (!result?.url) continue
    if (result.filetype && !['jpg', 'jpeg', 'png', 'webp'].includes(String(result.filetype).toLowerCase())) {
      continue
    }
    const rawLicense = String(result.license ?? '').toLowerCase()
    const version = result.license_version ? ` ${result.license_version}` : ''
    const license =
      rawLicense === 'cc0'
        ? `CC0${version}`
        : rawLicense === 'pdm'
          ? 'Public domain'
          : rawLicense
            ? `CC ${rawLicense.toUpperCase()}${version}`
            : 'See source'
    candidates.push({
      provider: 'openverse',
      providerLabel: result.provider || 'openverse',
      title: result.title || family.displayName,
      url: result.url,
      landingUrl: result.foreign_landing_url || result.url,
      width: result.width,
      height: result.height,
      license: license || 'See source',
      licenseUrl: result.license_url || null,
      creator: result.creator || 'Unknown',
      tags: Array.isArray(result.tags) ? result.tags.map((tag) => tag?.name ?? tag) : [],
    })
  }
  return candidates
}

// Wikimedia enforces tight per-IP API pacing, so API calls go through one
// polite queue with Retry-After handling. Image downloads are independent.
let wikimediaQueue = Promise.resolve()
let wikimediaNextAt = 0
const WIKIMEDIA_MIN_INTERVAL_MS = 900
const WIKIMEDIA_MAX_RETRIES = 6

const sleepUntil = (time) => sleep(Math.max(0, time - Date.now()))

function wikimediaUrl(params) {
  return `https://commons.wikimedia.org/w/api.php?${params.toString().replace(/\+/g, '%20')}`
}

function wikimediaApi(url) {
  const run = async () => {
    let lastError
    for (let attempt = 0; attempt <= WIKIMEDIA_MAX_RETRIES; attempt += 1) {
      await sleepUntil(wikimediaNextAt)
      wikimediaNextAt = Date.now() + WIKIMEDIA_MIN_INTERVAL_MS
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
          signal: AbortSignal.timeout(DEFAULT_OPTIONS.timeoutMs),
        })
        if (response.status === 429) {
          const retryAfter = Number(response.headers.get('retry-after')) || 0
          const waitMs = Math.max(retryAfter * 1000, 4000) + attempt * 750
          console.warn(`  Wikimedia API cooling down ${Math.ceil(waitMs / 1000)}s`)
          wikimediaNextAt = Date.now() + waitMs
          lastError = new RateLimitError(url, retryAfter)
          continue
        }
        if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
        const data = await response.json()
        if (data?.error) {
          // CirrusSearch intermittently reports itself busy; treat as transient.
          if (String(data.error.code || '').includes('busy')) {
            throw new Error('Wikimedia search busy')
          }
          throw new Error(`Wikimedia API error: ${data.error.code || data.error.info}`)
        }
        return data
      } catch (error) {
        lastError = error
        if (error instanceof RateLimitError) continue
        if (attempt < WIKIMEDIA_MAX_RETRIES) {
          await sleep(2000 * 2 ** attempt)
          continue
        }
      }
    }
    throw lastError ?? new Error(`Wikimedia request failed: ${url}`)
  }
  const next = wikimediaQueue.then(run, run)
  wikimediaQueue = next.catch(() => {})
  return next
}

async function searchWikimedia(query) {
  const searchParams = new URLSearchParams({
    action: 'opensearch',
    format: 'json',
    origin: '*',
    search: query,
    namespace: '6',
    limit: '10',
  })
  const searchData = await wikimediaApi(wikimediaUrl(searchParams))
  const titles = Array.isArray(searchData?.[1]) ? searchData[1].slice(0, 10) : []
  if (titles.length === 0) return []

  const infoParams = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    titles: titles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1200',
  })
  const data = await wikimediaApi(wikimediaUrl(infoParams))
  const pages = Object.values(data?.query?.pages ?? {})
  const candidates = []
  for (const page of pages) {
    const info = page?.imageinfo?.[0]
    if (!info) continue
    const mime = String(info.mime ?? '')
    if (mime && !mime.startsWith('image/')) continue
    if (mime && !['image/jpeg', 'image/png', 'image/webp'].includes(mime)) continue
    const meta = info.extmetadata ?? {}
    const license = stripHtml(meta.LicenseShortName?.value) || 'Wikimedia Commons'
    const creator = stripHtml(meta.Artist?.value) || 'Unknown'
    candidates.push({
      provider: 'wikimedia',
      providerLabel: 'wikimedia',
      title: stripHtml(page.title).replace(/^File:/i, ''),
      url: info.thumburl || info.url,
      landingUrl: info.descriptionurl || info.url,
      width: info.thumbwidth || info.width,
      height: info.thumbheight || info.height,
      license,
      licenseUrl: meta.LicenseUrl?.value || null,
      creator,
      tags: [page.title],
    })
  }
  return candidates
}

async function findBestCandidate(family, usedUrls) {
  const providerErrors = []
  for (const query of family.queries) {
    const providers = [
      { name: 'wikimedia', fn: searchWikimedia },
      { name: 'openverse', fn: searchOpenverse },
    ]
    for (const provider of providers) {
      if (provider.name === 'openverse' && Date.now() < openverseBlockedUntil) continue
      try {
        const candidates = await provider.fn(query, family)
        if (candidates.length > 0) {
          const ranked = candidates
            .map((candidate) => ({
              candidate,
              score: scoreCandidate(candidate, family, usedUrls),
            }))
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score)
          if (ranked.length > 0) return ranked.slice(0, 3).map((entry) => entry.candidate)
        }
      } catch (error) {
        if (error instanceof RateLimitError && provider.name === 'openverse') {
          openverseBlockedUntil = Date.now() + Math.max(error.retryAfterMs, OPENVERSE_COOLDOWN_MS)
          console.warn(`  [${family.slug}] Openverse rate-limited; skipping it for a while`)
        } else {
          providerErrors.push(`${provider.name}: ${error.message}`)
        }
      }
    }
  }
  if (providerErrors.length > 0) {
    console.warn(`  [${family.slug}] provider issues: ${providerErrors.join('; ')}`)
  }
  return []
}

/* ------------------------------------------------------------------ */
/* Download + conversion                                               */
/* ------------------------------------------------------------------ */

async function downloadImage(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'image/*,*/*;q=0.8' },
    redirect: 'follow',
    signal: AbortSignal.timeout(DEFAULT_OPTIONS.timeoutMs),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
  if (contentType && !contentType.startsWith('image/')) {
    throw new Error(`Not an image (${contentType})`)
  }
  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.length < 8_000) throw new Error('Image too small')
  if (buffer.length > 25_000_000) throw new Error('Image too large')
  return { buffer, contentType }
}

let magickBinary = null
let magickChecked = false

async function resolveMagickBinary() {
  if (magickChecked) return magickBinary
  magickChecked = true
  for (const bin of ['magick', 'convert']) {
    try {
      await execFileAsync(bin, ['--version'], { timeout: 5000 })
      magickBinary = bin
      break
    } catch {
      // Try next binary.
    }
  }
  if (!magickBinary) {
    console.warn('ImageMagick not found; downloaded photos will be saved without conversion.')
  }
  return magickBinary
}

async function convertToWebp(inputPath, outputPath, opts) {
  const bin = await resolveMagickBinary()
  if (!bin) {
    throw new Error('ImageMagick (magick/convert) is required to produce WebP files')
  }
  const args = [
    `${inputPath}[0]`,
    '-auto-orient',
    '-strip',
    '-resize',
    `${opts.width}x${opts.height}^`,
    '-gravity',
    'center',
    '-extent',
    `${opts.width}x${opts.height}`,
    '-quality',
    String(opts.quality),
    '-define',
    'webp:method=6',
    `webp:${outputPath}`,
  ]
  await execFileAsync(bin, args, { timeout: 30_000, maxBuffer: 1024 * 1024 })
  const stat = await fs.stat(outputPath)
  if (stat.size < 2_000) throw new Error('Converted image unexpectedly small')
  return stat.size
}

function rawCachePath(slug, contentType) {
  const ext = EXT_BY_TYPE[contentType] || 'jpg'
  return path.join(RAW_CACHE_DIR, `${slug}.${ext}`)
}

async function processFamily(family, context) {
  const { opts, manifest, usedUrls } = context
  const slug = family.slug
  const outputFile = path.join(PUBLIC_DISHES_DIR, `${slug}.webp`)
  const outputUrl = `${PUBLIC_DISHES_URL}/${slug}.webp`
  if (!opts.force && existsSync(outputFile) && manifestEntry(manifest, slug)?.file === outputUrl) {
    return { status: 'skipped', slug, entry: manifestEntry(manifest, slug) }
  }

  const candidates = await findBestCandidate(family, usedUrls)
  if (candidates.length === 0) {
    return { status: 'not-found', slug, family }
  }

  const failures = []
  for (const candidate of candidates) {
    try {
      let rawPath = null
      const cached = await findCachedRaw(slug)
      if (cached && !opts.force && cached.url === candidate.url) {
        rawPath = cached.path
      } else {
        const { buffer, contentType } = await downloadImage(candidate.url)
        rawPath = rawCachePath(slug, contentType)
        await fs.mkdir(RAW_CACHE_DIR, { recursive: true })
        await fs.writeFile(rawPath, buffer)
      }

      await fs.mkdir(PUBLIC_DISHES_DIR, { recursive: true })
      const bytes = await convertToWebp(rawPath, outputFile, opts)
      usedUrls.add(candidate.url)

      const entry = {
        file: outputUrl,
        source: candidate.landingUrl,
        license: candidate.license,
        creator: candidate.creator,
        provider: candidate.providerLabel,
        title: candidate.title.slice(0, 160),
        width: opts.width,
        height: opts.height,
      }
      // Remove raw cache sidecar noise: store the url for cache reuse.
      await fs.writeFile(
        path.join(RAW_CACHE_DIR, `${slug}.json`),
        JSON.stringify({ url: candidate.url, provider: candidate.provider }, null, 2),
      )
      return { status: 'fetched', slug, entry, bytes }
    } catch (error) {
      failures.push(error.message)
      await sleep(400)
    }
  }

  console.warn(`  [${slug}] could not fetch (${failures.join('; ')})`)
  return { status: 'failed', slug, family }
}

async function findCachedRaw(slug) {
  try {
    const metaRaw = await fs.readFile(path.join(RAW_CACHE_DIR, `${slug}.json`), 'utf8')
    const meta = JSON.parse(metaRaw)
    for (const ext of Object.values(EXT_BY_TYPE)) {
      const candidatePath = path.join(RAW_CACHE_DIR, `${slug}.${ext}`)
      if (existsSync(candidatePath)) return { path: candidatePath, url: meta.url }
    }
  } catch {
    // No cache metadata.
  }
  return null
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length)
  let nextIndex = 0
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const current = nextIndex
      nextIndex += 1
      results[current] = await worker(items[current], current)
    }
  })
  await Promise.all(runners)
  return results
}

/* ------------------------------------------------------------------ */
/* Manifest + contact sheet                                            */
/* ------------------------------------------------------------------ */

async function writeManifest(manifest) {
  const ordered = {
    families: Object.fromEntries(
      Object.entries(manifest.families).sort(([a], [b]) => a.localeCompare(b)),
    ),
    dishOverrides: Object.fromEntries(
      Object.entries(manifest.dishOverrides).sort(([a], [b]) => a.localeCompare(b)),
    ),
    cuisines: manifest.cuisines,
    fallback: manifest.fallback,
  }
  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(ordered, null, 2)}\n`)
}

async function writeContactSheet(families, manifest, opts) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true })
  const cards = []
  for (const family of families) {
    const entry = manifestEntry(manifest, family.slug)
    const file = entry?.file ?? entryFile(manifest.families[family.slug])
    if (!file) continue
    const abs = file.startsWith('/') ? path.join(FRONTEND, 'public', file) : null
    const rel = abs ? path.relative(OUTPUT_DIR, abs).split(path.sep).join('/') : file
    const license = entry?.license || 'local asset'
    const creator = entry?.creator ? ` · ${entry.creator}` : ''
    const source = entry?.source
    cards.push(`      <figure class="card">
        <img src="${rel}" alt="${escapeHtml(family.displayName)}" loading="lazy" />
        <figcaption>
          <strong>${escapeHtml(family.displayName)}</strong>
          <span>${escapeHtml(family.slug)} · ${escapeHtml(family.cuisine)} · ${family.dishCount} dishes</span>
          <span class="meta">${escapeHtml(license)}${escapeHtml(creator)}${source ? ` · <a href="${escapeHtml(source)}" target="_blank" rel="noreferrer noopener">source</a>` : ''}</span>
        </figcaption>
      </figure>`)
  }
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Twiggy Genie dish family contact sheet</title>
<style>
  body { margin: 0; padding: 32px; font-family: ui-sans-serif, system-ui, sans-serif; background: #f1f2ee; color: #171715; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  p { margin: 0 0 24px; color: #4b514c; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 16px; }
  .card { margin: 0; background: #fff; border-radius: 18px; overflow: hidden; box-shadow: 0 14px 34px -26px rgba(22,84,63,.45); }
  .card img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: #e7f0ec; }
  figcaption { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px 12px; font-size: 12px; }
  figcaption strong { font-size: 13px; }
  figcaption span { color: #4b514c; }
  figcaption .meta { font-size: 10.5px; }
  a { color: #16543f; }
</style>
</head>
<body>
  <h1>Twiggy Genie · dish family contact sheet</h1>
  <p>${families.length} families · ${opts.width}×${opts.height} WebP · generated by scripts/fetch-dish-images.mjs</p>
  <div class="grid">
${cards.join('\n')}
  </div>
</body>
</html>
`
  const htmlPath = path.join(OUTPUT_DIR, 'contact-sheet.html')
  await fs.writeFile(htmlPath, html)

  // Optional PNG grid via ImageMagick for quick sharing.
  let pngPath = null
  const bin = await resolveMagickBinary()
  if (bin) {
    try {
      const imagePaths = families
        .map((family) => manifestEntry(manifest, family.slug)?.file)
        .filter(Boolean)
        .map((file) => path.join(FRONTEND, 'public', file))
        .filter((file) => existsSync(file))
      if (imagePaths.length > 0) {
        const args = [
          'montage',
          ...imagePaths,
          '-thumbnail',
          '220x150^',
          '-gravity',
          'center',
          '-extent',
          '220x150',
          '-tile',
          '6x',
          '-geometry',
          '+10+10',
          '-background',
          '#f1f2ee',
          path.join(OUTPUT_DIR, 'contact-sheet.png'),
        ]
        if (bin === 'convert') args.shift()
        await execFileAsync(bin, args, { timeout: 60_000, maxBuffer: 1024 * 1024 })
        pngPath = path.join(OUTPUT_DIR, 'contact-sheet.png')
      }
    } catch (error) {
      console.warn(`Contact sheet PNG skipped: ${error.message}`)
    }
  }
  return { htmlPath, pngPath }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) {
    printHelp()
    return
  }

  if (!existsSync(DISHES_PATH) || !existsSync(RESTAURANTS_PATH)) {
    throw new Error(
      `Seed dataset not found at ${DATASET_DIR}. Set TWIGGY_DATASET_DIR or run from the repo.`,
    )
  }

  const { dishes, restaurantById } = await loadDataset()
  const manifest = await readManifest()
  let plan = buildFamilyPlan(dishes, restaurantById)

  if (opts.only) {
    const unknown = [...opts.only].filter((slug) => !plan.some((family) => family.slug === slug))
    if (unknown.length > 0) {
      console.warn(`Unknown family slugs: ${unknown.join(', ')}`)
    }
    plan = plan.filter((family) => opts.only.has(family.slug))
  }
  if (opts.limit) plan = plan.slice(0, opts.limit)

  console.log(
    `Twiggy dish images · ${dishes.length} dishes → ${plan.length} families` +
      (opts.only ? ' (filtered)' : ''),
  )
  console.log(`Dataset (read-only): ${path.relative(ROOT, DATASET_DIR)}`)
  console.log(`Output: ${path.relative(ROOT, PUBLIC_DISHES_DIR)}/ · manifest: ${path.relative(ROOT, MANIFEST_PATH)}`)

  if (opts.dryRun) {
    for (const family of plan) {
      const current = entryFile(manifest.families[family.slug]) ?? '—'
      console.log(
        `  ${family.slug.padEnd(34)} ${String(family.dishCount).padStart(3)} dishes  ` +
          `${family.cuisine.padEnd(12)} q="${family.queries[0]}"  current=${current}`,
      )
    }
    console.log('\nDry run complete. No files were written.')
    return
  }

  await fs.mkdir(OUTPUT_DIR, { recursive: true })
  const usedUrls = new Set(
    Object.values(manifest.families)
      .map((entry) => (typeof entry === 'object' && entry?.source ? entry.source : null))
      .filter(Boolean),
  )

  let completed = 0
  let manifestWrite = Promise.resolve()
  const persist = () => {
    manifestWrite = manifestWrite.then(() => writeManifest(manifest))
    return manifestWrite
  }
  const results = await runPool(plan, opts.concurrency, async (family) => {
    const result = await processFamily(family, { opts, manifest, usedUrls })
    completed += 1
    const suffix =
      result.status === 'fetched'
        ? `✓ ${Math.round(result.bytes / 1024)} KB`
        : result.status === 'skipped'
          ? '· cached'
          : result.status === 'not-found'
            ? '✗ no match'
            : '✗ failed'
    console.log(`[${String(completed).padStart(2)}/${plan.length}] ${family.slug.padEnd(34)} ${suffix}`)

    // Persist as we go so an interrupted run never loses finished families.
    if (result.status === 'fetched' && result.entry) {
      manifest.families[result.slug] = result.entry
      await persist()
    } else if (result.status === 'skipped' && result.entry) {
      manifest.families[result.slug] = result.entry
    } else if (result.status === 'not-found' || result.status === 'failed') {
      const existing = manifestEntry(manifest, result.slug)
      const cuisineCover = manifest.cuisines[family.cuisine]
      if (!existing && cuisineCover) {
        manifest.families[result.slug] = cuisineCover
        console.log(`  [${result.slug}] falling back to ${family.cuisine} cover (${cuisineCover})`)
        await persist()
      }
    }
    return result
  })

  await persist()

  const fetched = results.filter((r) => r.status === 'fetched').length
  const skipped = results.filter((r) => r.status === 'skipped').length
  const missing = results.filter((r) => r.status === 'not-found' || r.status === 'failed')
  console.log(
    `\nDone · ${fetched} fetched · ${skipped} already cached · ${missing.length} without a new photo`,
  )
  if (missing.length > 0) {
    console.log(`Needs attention: ${missing.map((r) => r.slug).join(', ')}`)
  }

  const resolvedCoverage = plan.filter((family) => Boolean(entryFile(manifest.families[family.slug]))).length
  console.log(`Manifest coverage for this run: ${resolvedCoverage}/${plan.length} families resolve to an image.`)

  // Preview output paths for Markdown(char) rendering contexts.
  if (opts.contactSheet) {
    const { htmlPath, pngPath } = await writeContactSheet(plan, manifest, opts)
    console.log(`Contact sheet: ${path.relative(ROOT, htmlPath)}`)
    if (pngPath) console.log(`Contact sheet PNG: ${path.relative(ROOT, pngPath)}`)
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectRun) {
  main().catch((error) => {
    console.error(error?.stack || error)
    process.exitCode = 1
  })
}
