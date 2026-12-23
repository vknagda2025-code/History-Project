# Bharatvarsha — Interactive Historical Atlas of India (1800 BCE–1947 CE)

A lightweight, mobile-friendly, GeaCron-style interactive historical atlas built with **Vite**, **React**, **TypeScript**, and **MapLibre GL JS**. No backend or paid API keys required.

## Features
- **Antique Parchment Basemap:** Custom MapLibre GL JS v6 style built over free **OpenFreeMap** vector tiles and **Natural Earth** shaded relief, with historical polity polygons clipped cleanly along India's real coastlines.
- **Interactive Timeline (1800 BCE–1947 CE):** Smooth scrubber with event diamond pips, Play/Pause with adaptive pacing across eras, speed toggle (`1×`, `2×`, `4×`), keyboard shortcuts (`Space`, `←`, `→`, `Esc`), and era jumps (**Vedic**, **Maurya**, **Gupta**, **Chola**, **Mughal**, **Maratha**, **Raj**, **1947**).
- **Rich Historical Data:**
  - `public/data/polities.geojson` — 46 multi-phase simplified placeholder polygons covering **Late Harappan**, **Vedic**, **Magadha**, **Avanti**, **Sangam Tamil Kingdoms**, **Maurya**, **Shunga**, **Satavahana**, **Kushan**, **Gupta**, **Vakataka**, **Harsha**, **Chalukya**, **Pallava**, **Gurjara-Pratihara**, **Pala**, **Rashtrakuta**, **Chola**, **Delhi Sultanate**, **Bahmani & Deccan Sultanates**, **Vijayanagara**, **Kingdom of Mewar (728–1947 CE)**, **Mughal Empire**, **Maratha Confederacy**, and **British India**.
  - `public/data/events.json` — 30 major historical events (1800 BCE–1947 CE) with exact coordinates and dates.
  - `public/data/india-states.geojson` — simplified modern Indian state & UT reference boundaries.
- **Slide-Out Info Panel:** Right drawer on desktop and bottom sheet on mobile when tapping any kingdom, legend item, or event seal.
- **Modern State Boundaries Toggle:** Overlay contemporary Indian state borders for instant geographic reference.

See [`PROJECT.md`](./PROJECT.md) for the full project vision, data schemas, and accuracy roadmap.

## Local Development

```bash
npm install
npm run dev
```

To test on an iPad or phone over the same Wi-Fi network:

```bash
npm run dev -- --host
```

Then open the printed `Network` URL (`http://<your-computer-ip>:5173`) in Safari.

## Build

```bash
npm run build
npm run preview
```

> **Note:** Historical polity polygons are simplified starter placeholders intended for prototyping and interactive exploration.
