# Bharatvarsha — Interactive Historical Atlas of India

## Vision & Goal
Build a **GeaCron-style interactive historical atlas for Indian history** — a fast, lightweight, mobile-friendly static web application that lets students, educators, and history enthusiasts scrub smoothly through centuries of South Asian geopolitics and explore how empires, confederacies, sultanates, presidencies, and princely states evolved over time.

Every interaction centers directly on the map: scrubbing time visibly shifts territorial frontiers, clicking any polity or event opens a concise cited dossier, modern state boundaries toggle lazily on demand, and every view is deep-linkable (`?year=1520&select=mewar-1509`).

## Current Scope (1800 BCE–1947 CE)
- **Zero-key antique parchment basemap** rendered with MapLibre GL JS v6 over free OpenFreeMap vector tiles + Natural Earth shaded relief raster tiles, clipped cleanly beneath the `water` layer.
- **Smooth timeline scrubber (1800 BCE–1947 CE)** with adaptive Play/Pause (`1×`, `2×`, `4×`), keyboard shortcuts (`Space`, `←`, `→`, `Esc`), era-jump buttons (**Vedic**, **Maurya**, **Gupta**, **Chola**, **Mughal**, **Maratha**, **Raj**, **1947**), and **URL deep-linking** (`?year=&select=`).
- **Modular, source-backed data pipeline** (`data/` → `scripts/build-data.mjs` → `public/data/`):
  - `data/polities/mewar.geojson` — **10 verified Mewar / Sibi / Guhila phases** from G. H. Ojha's *Udaipur Rajya ka Itihas — Part I*.
  - `data/polities/pan-india.geojson` — **40 pan-India phases** (Late Harappan through British Raj).
  - `data/events/mewar.json` — **21 Ojha-cited Mewar events** (Nagari, Samoli 646, Bapa Rawal 734, Bhutala 1227, Alauddin 1303, Hammir 1326, Bundi 1341, Zawar 1390, Sarangpur 1437, Kumbhalgarh 1458, Gagron 1519, Khanwa 1527, Second Saka 1535, Udaipur 1559, Chittor 1568, Ranthambore 1569, Haldighati 1576, Dewair 1582, Chavand 1585, Treaty & Farman of 1615).
  - `data/events/pan-india.json` — **27 major pan-India events**.
  - `data/sources.json` — centralized bibliography & archive references.
- **Progressive era-sharded delivery**:
  - `scripts/build-data.mjs` validates schema, closed geometry rings, bounds, unique IDs, and 0 timeline gaps, then emits `public/data/manifest.json` and 4 era shards (`ancient`, `medieval`, `early-modern`, `modern`) plus combined fallbacks.
  - `src/data/atlasLoader.ts` loads only the active era shard first, quietly prefetches remaining shards in the background, lazy-loads `india-states.geojson` only when toggled ON, and supports `VITE_DATA_BASE_URL` for zero-code-change migration to Cloudflare R2 / external CDN.
- **Slide-out cartographic info panel** displaying ruler, capital, span, key figures, summary, and source citations.

## Architecture & Scaling
See [DATA_GUIDE.md](./DATA_GUIDE.md) for the full storage strategy (Google Drive for raw PDFs/OCR archives vs Git for curated GeoJSON vs GitHub Pages / Cloudflare R2 + PMTiles for live serving).

- **Frontend**: Vite 8 + React 19 + TypeScript + Vanilla CSS, split into cached `maplibre`, `react-vendor`, and `icons` chunks.
- **CI/CD**: `.github/workflows/deploy.yml` runs `npm run data:validate`, `npm run lint`, and `npm run build` before deploying to GitHub Pages.

## Commands
- `npm run dev` — start the Vite dev server
- `npm run data:validate` — validate all modular files in `data/` without rebuilding outputs
- `npm run data:build` — validate, merge, and generate `public/data/manifest.json`, shards, and fallbacks
- `npm run lint` — run oxlint
- `npm run build` — run `data:build`, type-check (`tsc -b`), and build `dist/`
- `npm run preview` — preview the production build locally

## Roadmap
1. Add additional Rajputana, Deccan, Maratha, Sikh, Ahom, and coastal enclave modules under `data/polities/` & `data/events/`.
2. Replace starter pan-India polygons with digitized historical boundaries (Schwartzberg / HGIS / OpenHistoricalMap) and higher temporal granularity.
3. Add bilingual/Indic place-name toggles, historical trade routes, and campaign arrows.
4. When total datasets pass ~20 MB, migrate compiled shards and `PMTiles` vector tiles to Cloudflare R2 via `VITE_DATA_BASE_URL`.
