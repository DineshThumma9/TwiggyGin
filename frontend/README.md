# Twiggy Genie · frontend

A Vite + React + TypeScript front end for Twiggy's AI ordering agent. The app
ships with a small demo slice of the real Twiggy dataset so the full ordering
flow works without a backend: browse dishes, ask Genie, preview a basket, place
an order and track it.

## Run

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build
npm run lint         # oxlint
```

The real app lives at `/`. The four exploratory visual directions remain
available at `/style-lab`.

## Stack

- React 19, TypeScript, Vite
- Tailwind CSS v4 with semantic light/dark tokens in `src/index.css`
- Zustand stores in `src/stores/` (UI, catalog, cart, profile, Genie, theme)
- Radix primitives via `src/components/ui/`
- Demo data in `src/data/demo-catalog.ts` (7 Bengaluru restaurants, 12 dishes)

## Dish images

The seed dataset in `backend/data/twiggy_genie_v1/` is treated as read-only.
Images are resolved through a separate manifest so the dataset never has to be
edited:

```
dishOverrides[dish.id] → families[family-slug] → cuisines[cuisine] → fallback
```

- `src/data/dish-images.json` — manifest (families, per-dish overrides, cuisine covers)
- `src/lib/dish-images.ts` — slugging + resolver used by `FoodImage`
- `public/food/` — hand-picked starter photos
- `public/food/dishes/` — family photos produced by the fetch script

Family slugs strip the `(Regular | Special | Combo | Large)` variant suffix, so
all 3,000 dishes collapse to **46 families**.

### Fetch family photos

```bash
npm run images:fetch                 # fetch all missing families
npm run images:fetch:dry             # plan only, no network or writes
npm run images:fetch -- --force      # refresh everything
npm run images:fetch -- --only=pav-bhaji,gulab-jamun
npm run images:fetch -- --contact-sheet
```

The script reads the seed dataset read-only, searches Openverse (with Wikimedia
Commons as a fallback), center-crops each photo to 4:3, converts it to WebP in
`public/food/dishes/`, and records `source`, `license`, `creator` and `provider`
metadata in the manifest. Downloads are cached under
`node_modules/.cache/twiggy-food-images/`; a generated contact sheet is written
there too.

Use `TWIGGY_DATASET_DIR=/path/to/twiggy_genie_v1` to point at another copy of
the dataset.

## Theme

Light/dark tokens live in `src/index.css` (`:root` and `.dark`). The persisted
Zustand store (`src/stores/theme-store.ts`) applies the `dark` class, and a small
inline script in `index.html` sets it before hydration to avoid a flash. Toggles
live in the top bar and in Profile → Appearance.
