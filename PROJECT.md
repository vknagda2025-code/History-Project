# Rajputana Atlas — Primary-Source Historical Atlas (500 BCE–1949 CE)

## Vision & Goal
Rather than duplicating broad world/India map overlays already well served by [OldMapsOnline.org](https://www.oldmapsonline.org), **Rajputana Atlas** focuses deeply on **Rajputana**—built from primary historical sources (Ojha's state histories, *Muhnot Nainsi ri Khyat*, *Vir Vinod*, inscriptions, farmans, parganas, forts, and thikanas).

Surrounding imperial powers (Maurya, Gupta, Gurjara-Pratihara, Delhi/Malwa/Gujarat Sultanates, Mughal Empire, Marathas, and British India) appear as subtle, muted context washes so the Rajputana states stand out cleanly.

## Current Scope (500 BCE–1949 CE)
- **Viewport & Styling:** Centered on Rajputana (`74.0°E, 26.05°N`, zoom `5.4` desktop / `4.65` mobile, max zoom `12`), antique parchment basemap with zero paid API keys.
- **Timeline:** `500 BCE` (Sibi / Madhyamika) through `1949 CE` (Greater Rajasthan integration, 30 March 1949), defaulting to **1520 CE** with Play/Pause (`1×`, `2×`, `4×`), keyboard shortcuts, deep-linkable URLs (`?year=1520&select=mewar-1509`), and Rajputana era jumps (**Sibi**, **Guhila**, **Kumbha**, **Sanga**, **Pratap**, **1615**, **Jaipur**, **1949**).
- **Modular Data Pipeline (`data/` → `scripts/build-data.mjs` → `public/data/`):**
  - `data/polities/mewar.geojson` & `data/events/mewar.json` — **10 phases & 21 events verified from G. H. Ojha, *Udaipur Rajya ka Itihas — Part I***.
  - `data/polities/marwar.geojson` & `data/events/marwar.json` — starter module (Pali, Mandore, Jodhpur).
  - `data/polities/amber-jaipur.geojson` & `data/events/amber-jaipur.json` — starter module (Amber, Jaipur, 1949 Rajasthan integration).
  - `data/polities/hadoti.geojson` & `data/events/hadoti.json` — starter module (Bundi & Kota Hadas).
  - `data/polities/bikaner.geojson` & `data/events/bikaner.json` — starter module (Jangladesh / Bikaner).
  - `data/polities/jaisalmer.geojson` & `data/events/jaisalmer.json` — starter module (Bhatis of Jaisalmer).
  - `data/polities/vagad-sirohi.geojson` & `data/events/vagad-sirohi.json` — starter module (Dungarpur, Banswara, Sirohi).
  - `data/polities/neighbors.geojson` & `data/events/neighbors.json` — subtle surrounding context empires.
  - `data/sources.json` — primary-source registry (`extracted_and_integrated` vs `planned`).

## Storage & Scaling
See [DATA_GUIDE.md](./DATA_GUIDE.md) for the Drive → Git → GitHub Pages / Cloudflare R2 + PMTiles architecture.

## Commands
- `npm run dev` — start the Vite dev server
- `npm run data:validate` — validate modular datasets (0 errors, 0 timeline gaps)
- `npm run data:build` — build `public/data/manifest.json`, 4 era shards, and fallbacks
- `npm run lint` — run oxlint
- `npm run build` — build data, type-check, and bundle `dist/`

## Next Primary-Source Milestones
1. Extract Ojha's *Jodhpur Rajya ka Itihas* (`marwar`) and *Bikaner Rajya ka Itihas* (`bikaner`).
2. Extract Ojha's *Sirohi Rajya ka Itihas* (`vagad-sirohi`) and *Udaipur Rajya ka Itihas — Part II* (1620–1921 CE).
3. Add Alwar, Bharatpur, Dholpur, Karauli, Kishangarh, Jhalawar, Tonk, and Ajmer-Merwara modules.
4. Refine starter polygons to exact pargana/tehsil boundaries with citation links per feature.
