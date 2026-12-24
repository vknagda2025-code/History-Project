# Bharatvarsha — Data Pipeline & Scaling Guide

## Recommended Storage Architecture (Google Drive vs Git vs CDN)

Use each tool for what it is best at:

| Layer | Best Tool | What Belongs Here | Why |
| --- | --- | --- | --- |
| **1. Raw Research Archive** | **Google Drive** | Scanned PDFs (e.g., Ojha Vol. I–II), searchable OCR PDFs, raw `.txt` dumps, QGIS project files, draft spreadsheets, high-res reference maps | Generous free storage, easy mobile access, good for large binaries (10–500 MB) that should **not** bloat Git |
| **2. Curated Source of Truth** | **GitHub (`data/`)** | Clean, cited GeoJSON polygons (`data/polities/*.geojson`), events (`data/events/*.json`), and bibliography (`data/sources.json`) | Full diff/version history, PR review, automated validation on every push, deterministic builds |
| **3. Live Atlas Runtime** | **GitHub Pages (now)** → **Cloudflare R2 / S3 CDN (later)** | Generated `public/data/manifest.json`, sharded `shards/*.geojson` & `*.events.json`, and later `PMTiles` vector tiles | Zero CORS/auth friction, global edge caching, fast on iPad & Pixel phones |

> **Why not load directly from Google Drive inside the live web app?**
> Google Drive links enforce rate limits, redirects, virus-scan interstitials for large files, CORS issues, and lack spatial/temporal indexing. Panning or scrubbing a GeaCron-style atlas against Drive URLs quickly breaks or stalls on mobile. Keep **Google Drive as your archive/workspace** and publish **only validated static shards** (or `PMTiles`) to GitHub Pages / Cloudflare R2.

---

## Adding a New Region, Dynasty, or Book

Never edit `public/data/polities.geojson`, `public/data/events.json`, or `public/data/shards/*` directly — they are build outputs.

1. **Register the source** in `data/sources.json` (author, title, language, coverage, Google Drive/archive reference).
2. **Create modular files:**
   - `data/polities/<region>.geojson` — GeoJSON `FeatureCollection` (each feature has `id`, `polity_group`, `name`, `short_name`, `era`, `territory_type`, `start_year`, `end_year`, `peak_year`, `color`, `border_color`, `capital`, `ruler`, `label_lon`, `label_lat`, `z_index`, `summary`, optional `source`).
   - `data/events/<region>.json` — JSON array of `HistoricalEvent` objects (`id`, `title`, `year`, `date_label`, `type`, `location`, `lat`, `lon`, `polities`, `key_figures`, `summary`, optional `source`).
3. **Validate & rebuild shards:**
   ```bash
   npm run data:validate   # schema, ring closure, coords, duplicate IDs, timeline gaps
   npm run data:build      # merges data/* -> public/data/manifest.json + era shards + fallbacks
   ```
4. **Commit & push:** GitHub Actions (`.github/workflows/deploy.yml`) automatically validates data, lints code, builds shards + Vite bundle, and redeploys GitHub Pages.

---

## Scaling Path (As the Atlas Grows)

1. **Stage 1 — Up to ~5,000 polities/events (~5–20 MB total) [CURRENT]:**
   - Modular `data/` files → `scripts/build-data.mjs` → **4 era shards** (`ancient`, `medieval`, `early-modern`, `modern`) loaded progressively on GitHub Pages.
   - `india-states.geojson` lazy-loads only when **Modern States** is toggled ON.
   - Deep links (`?year=1520&select=mewar-1509`) work out of the box.
2. **Stage 2 — 20 MB to multi-GB historical borders:**
   - Convert large polygons to **PMTiles** (using `tippecanoe`) and host `public/data/` + `.pmtiles` on **Cloudflare R2** (generous free tier, zero egress fees).
   - Set `VITE_DATA_BASE_URL=https://data.yourdomain.com/` at build time — zero code changes required in the frontend (see `.env.example`).
3. **Stage 3 — Collaborative editing / live queries:**
   - Introduce **PostGIS** (e.g., Supabase) for multi-editor drafting & spatial review, while still publishing immutable static shards/`PMTiles` snapshots for fast, cheap public viewing.
