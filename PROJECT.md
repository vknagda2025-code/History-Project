# Bharatvarsha — Interactive Historical Atlas of India

## Vision & Goal
Build a **GeaCron-style interactive historical atlas for Indian history** — a fast, lightweight, mobile-friendly static web application that lets students, educators, and history enthusiasts scrub smoothly through centuries of South Asian geopolitics and explore how empires, confederacies, sultanates, presidencies, and princely states evolved over time.

Every interaction centers directly on the map: scrubbing time visibly shifts territorial frontiers, clicking any polity or event opens a concise historical dossier, and modern state boundaries can be toggled on or off for contemporary geographic orientation.

## Phase 1 Scope (1800 BCE–1947 CE)
- **Zero-key antique parchment basemap** rendered with MapLibre GL JS, centered on the Indian subcontinent.
- **Smooth timeline scrubber (1800 BCE–1947 CE)** with adaptive Play/Pause playback, variable speed (`1×`, `2×`, `4×`), keyboard shortcuts (`Space`, `←`, `→`, `Esc`), and era-jump buttons (**Vedic**, **Maurya**, **Gupta**, **Chola**, **Mughal**, **Maratha**, **Raj**, **1947**).
- **Interactive historical layers** backed by static data files:
  - `/public/data/polities.geojson` — 46 simplified placeholder snapshots covering **Late Harappan**, **Early/Later Vedic**, **Magadha & Mahajanapadas**, **Avanti**, **Sangam Tamil Kingdoms**, **Maurya**, **Shunga**, **Satavahana**, **Kushan**, **Gupta**, **Vakataka**, **Harsha**, **Chalukya**, **Pallava**, **Gurjara-Pratihara**, **Pala**, **Rashtrakuta**, **Chola**, **Delhi Sultanate**, **Bahmani & Deccan Sultanates**, **Vijayanagara**, **Kingdom of Mewar (728–1947 CE)**, **Mughal Empire**, **Maratha Confederacy**, and **British India**.
  - `/public/data/events.json` — 30 major historical events (1800 BCE–1947 CE) with exact geographic coordinates, dates, categories, key figures, and concise context.
  - `/public/data/india-states.geojson` — simplified modern Indian state & UT boundary lines for geographic reference.
- **Slide-out cartographic info panel** (right drawer on desktop, bottom sheet on mobile) displaying rich metadata when tapping any polity polygon or event marker.
- **Modern Indian state boundaries toggle** for instant geographic reference against historical territories.
- **Static & mobile-friendly**: zero backend required, zero paid API keys, clean responsive layout for desktop and touch screens.

## Architecture
- **Frontend**: Vite + React + TypeScript + Vanilla CSS (antique parchment design system).
- **Mapping**: MapLibre GL JS v6 with explicit Vite ES worker bundling (`setWorkerUrl` via `?worker&url`), custom warm parchment vector styling over free OpenFreeMap tiles + Natural Earth shaded relief raster tiles, and coastline clipping (placing polity layers beneath the `water` layer).
- **Data Schema** (designed for easy expansion to 300 BCE–2026 CE):
  - **Polities GeoJSON (`FeatureCollection`)**: each feature represents a polity territory snapshot during `[start_year, end_year]` with `id`, `polity_group`, `name`, `short_name`, `era`, `territory_type` (`empire` | `confederacy` | `sultanate` | `kingdom` | `colonial`), `color`, `border_color`, `capital`, `ruler`, `summary`, `peak_year`, `label_lon`, `label_lat`, and `z_index` for clean cartographic layering.
  - **Events JSON (`Array<HistoricalEvent>`)**: each entry includes `id`, `title`, `year`, `date_label`, `type` (`battle` | `treaty` | `founding` | `uprising` | `turning_point` | `independence`), `location`, `lat`, `lon`, `polities`, `key_figures`, and `summary`.

## Data Accuracy Roadmap
The starter polygons in `/public/data/polities.geojson` are **simplified placeholder geometries** intended to validate the timeline engine, layering, and UX. Future iterations should:
1. Replace placeholder polygons with vetted, historically digitized MultiPolygons (e.g., Schwartzberg Atlas / HGIS / OpenHistoricalMap references) at higher temporal granularity (every 5–25 years and key treaty dates such as 1757, 1761, 1799, 1818, 1858, and 1947).
2. Incorporate princely states, regional kingdoms (Rajput states, Ahom, Sikh Empire, Travancore, Mysore, Nizam of Hyderabad, Bengal/Awadh successor states), and European coastal enclaves (Portuguese Goa, French Pondicherry, Dutch/Danish factories).
3. Expand the timeline back to the Maurya, Gupta, Chola, and Delhi Sultanate periods.
4. Add bilingual/indic place-name toggles, historical trade routes (Silk Road, Indian Ocean monsoon network, Grand Trunk Road), and battle campaign arrows.
5. Add deep-linkable URL state (`?year=1758&select=maratha-1720`) and citation metadata for every polygon and event.

## Tech Stack & Commands
- `npm install` — install dependencies
- `npm run dev` — start the Vite development server
- `npm run build` — type-check and build static assets to `dist/`
- `npm run preview` — preview the production build locally
