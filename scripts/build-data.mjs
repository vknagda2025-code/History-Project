#!/usr/bin/env node
/**
 * Bharatvarsha Data Pipeline
 *
 * Merges modular source files under data/polities/*.geojson and data/events/*.json,
 * validates schemas, geometry rings, coordinate bounds, unique IDs, and timeline
 * coverage, then emits:
 *   - public/data/manifest.json          (shard index & dataset metadata)
 *   - public/data/polities.geojson       (full combined fallback)
 *   - public/data/events.json            (full combined fallback)
 *   - public/data/shards/<era>.polities.geojson
 *   - public/data/shards/<era>.events.json
 *
 * Usage:
 *   node scripts/build-data.mjs                  # validate + build outputs
 *   node scripts/build-data.mjs --validate-only  # CI schema/geometry check only
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const OUT_DIR = path.join(ROOT, 'public', 'data');
const SHARD_DIR = path.join(OUT_DIR, 'shards');

const VALIDATE_ONLY = process.argv.includes('--validate-only');

const MIN_YEAR = -500;
const MAX_YEAR = 1949;

const VALID_TERRITORY_TYPES = new Set([
  'civilization',
  'empire',
  'confederacy',
  'sultanate',
  'kingdom',
  'colonial',
]);

const VALID_EVENT_TYPES = new Set([
  'battle',
  'treaty',
  'founding',
  'uprising',
  'turning_point',
  'independence',
]);

// Era shards balance historical density across 500 BCE – 1949 CE so mobile clients
// only fetch the active slice before prefetching adjacent eras in the background.
const SHARDS = [
  { id: 'ancient', label: 'Ancient Janapadas & Early Guhilas', start_year: -500, end_year: 1149 },
  { id: 'medieval', label: 'Rise of Rajput Kingdoms', start_year: 1150, end_year: 1525 },
  { id: 'early-modern', label: 'Sanga, Pratap & Mughal Era', start_year: 1526, end_year: 1817 },
  { id: 'modern', label: 'Princely States & Rajasthan (1949)', start_year: 1818, end_year: 1949 },
];

function listFiles(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(ext) && !f.startsWith('_'))
    .sort()
    .map((f) => path.join(dir, f));
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n', 'utf-8');
  return fs.statSync(filePath).size;
}

function validateRing(ring, context, errors) {
  if (!Array.isArray(ring) || ring.length < 4) {
    errors.push(`${context}: linear ring must have >= 4 positions`);
    return;
  }
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    errors.push(`${context}: linear ring is not closed`);
  }
  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    if (
      typeof lon !== 'number' ||
      typeof lat !== 'number' ||
      !Number.isFinite(lon) ||
      !Number.isFinite(lat) ||
      lon < -180 ||
      lon > 180 ||
      lat < -90 ||
      lat > 90
    ) {
      errors.push(`${context}: invalid coordinate [${lon}, ${lat}] at vertex ${i}`);
      break;
    }
  }
}

function validatePolity(feature, sourceFile, seenIds, errors) {
  const ctx = `${path.basename(sourceFile)}:${feature?.properties?.id ?? 'unknown'}`;
  if (feature?.type !== 'Feature') {
    errors.push(`${ctx}: must be a GeoJSON Feature`);
    return;
  }
  const p = feature.properties;
  if (!p || typeof p !== 'object') {
    errors.push(`${ctx}: missing properties`);
    return;
  }
  for (const key of ['id', 'polity_group', 'name', 'short_name', 'era', 'color', 'border_color', 'capital', 'ruler', 'summary']) {
    if (typeof p[key] !== 'string' || !p[key].trim()) {
      errors.push(`${ctx}: missing or empty string property "${key}"`);
    }
  }
  if (seenIds.has(p.id)) {
    errors.push(`${ctx}: duplicate polity id "${p.id}"`);
  }
  seenIds.add(p.id);

  if (!VALID_TERRITORY_TYPES.has(p.territory_type)) {
    errors.push(`${ctx}: invalid territory_type "${p.territory_type}"`);
  }
  if (!Number.isInteger(p.start_year) || !Number.isInteger(p.end_year)) {
    errors.push(`${ctx}: start_year/end_year must be integers`);
  } else if (p.start_year > p.end_year) {
    errors.push(`${ctx}: start_year (${p.start_year}) > end_year (${p.end_year})`);
  } else if (p.start_year < MIN_YEAR || p.end_year > MAX_YEAR) {
    errors.push(`${ctx}: year span [${p.start_year}, ${p.end_year}] outside [${MIN_YEAR}, ${MAX_YEAR}]`);
  }
  if (typeof p.peak_year !== 'number' || p.peak_year < p.start_year || p.peak_year > p.end_year) {
    errors.push(`${ctx}: peak_year (${p.peak_year}) outside [${p.start_year}, ${p.end_year}]`);
  }
  if (typeof p.label_lon !== 'number' || typeof p.label_lat !== 'number') {
    errors.push(`${ctx}: label_lon/label_lat must be numbers`);
  }
  if (typeof p.z_index !== 'number') {
    errors.push(`${ctx}: z_index must be a number`);
  }

  const g = feature.geometry;
  if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) {
    errors.push(`${ctx}: geometry must be Polygon or MultiPolygon`);
    return;
  }
  if (g.type === 'Polygon') {
    g.coordinates.forEach((ring, i) => validateRing(ring, `${ctx}.ring[${i}]`, errors));
  } else {
    g.coordinates.forEach((poly, pi) =>
      poly.forEach((ring, ri) => validateRing(ring, `${ctx}.poly[${pi}].ring[${ri}]`, errors)),
    );
  }
}

function validateEvent(evt, sourceFile, seenIds, errors) {
  const ctx = `${path.basename(sourceFile)}:${evt?.id ?? 'unknown'}`;
  for (const key of ['id', 'title', 'date_label', 'location', 'summary']) {
    if (typeof evt?.[key] !== 'string' || !evt[key].trim()) {
      errors.push(`${ctx}: missing or empty string property "${key}"`);
    }
  }
  if (seenIds.has(evt.id)) {
    errors.push(`${ctx}: duplicate event id "${evt.id}"`);
  }
  seenIds.add(evt.id);

  if (!VALID_EVENT_TYPES.has(evt.type)) {
    errors.push(`${ctx}: invalid event type "${evt.type}"`);
  }
  if (!Number.isInteger(evt.year) || evt.year < MIN_YEAR || evt.year > MAX_YEAR || evt.year === 0) {
    errors.push(`${ctx}: invalid year ${evt.year}`);
  }
  if (
    typeof evt.lat !== 'number' ||
    typeof evt.lon !== 'number' ||
    evt.lat < 5 ||
    evt.lat > 38 ||
    evt.lon < 60 ||
    evt.lon > 98
  ) {
    errors.push(`${ctx}: coordinates (${evt.lat}, ${evt.lon}) outside South Asia bounds`);
  }
  if (!Array.isArray(evt.polities) || !Array.isArray(evt.key_figures)) {
    errors.push(`${ctx}: polities and key_figures must be arrays`);
  }
}

function overlapsShard(feature, shard) {
  const { start_year, end_year } = feature.properties;
  return start_year <= shard.end_year && end_year >= shard.start_year;
}

function main() {
  const errors = [];
  const polityFiles = listFiles(path.join(DATA_DIR, 'polities'), '.geojson');
  const eventFiles = listFiles(path.join(DATA_DIR, 'events'), '.json');

  if (polityFiles.length === 0) errors.push('No .geojson files found in data/polities/');
  if (eventFiles.length === 0) errors.push('No .json files found in data/events/');

  const seenPolityIds = new Set();
  const seenEventIds = new Set();
  const allPolities = [];
  const allEvents = [];

  for (const file of polityFiles) {
    const fc = readJson(file);
    if (fc?.type !== 'FeatureCollection' || !Array.isArray(fc.features)) {
      errors.push(`${path.basename(file)}: must be a GeoJSON FeatureCollection`);
      continue;
    }
    for (const feat of fc.features) {
      validatePolity(feat, file, seenPolityIds, errors);
      allPolities.push(feat);
    }
  }

  for (const file of eventFiles) {
    const arr = readJson(file);
    if (!Array.isArray(arr)) {
      errors.push(`${path.basename(file)}: must be a JSON array`);
      continue;
    }
    for (const evt of arr) {
      validateEvent(evt, file, seenEventIds, errors);
      allEvents.push(evt);
    }
  }

  // Timeline gap check (-1800..1947, skipping year 0)
  const emptyYears = [];
  for (let y = MIN_YEAR; y <= MAX_YEAR; y++) {
    if (y === 0) continue;
    const covered = allPolities.some(
      (f) => f.properties.start_year <= y && f.properties.end_year >= y,
    );
    if (!covered) emptyYears.push(y);
  }
  if (emptyYears.length > 0) {
    errors.push(
      `Timeline coverage gaps detected (${emptyYears.length} years, first 10: ${emptyYears.slice(0, 10).join(', ')})`,
    );
  }

  if (errors.length > 0) {
    console.error(`Validation failed with ${errors.length} error(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  allPolities.sort((a, b) => {
    const zDiff = a.properties.z_index - b.properties.z_index;
    if (zDiff !== 0) return zDiff;
    return a.properties.start_year - b.properties.start_year;
  });
  allEvents.sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));

  const sourcesPath = path.join(DATA_DIR, 'sources.json');
  const sources = fs.existsSync(sourcesPath) ? readJson(sourcesPath) : {};

  console.log(
    `Validated ${allPolities.length} polities (${polityFiles.length} modules) and ${allEvents.length} events (${eventFiles.length} modules) — 0 errors, 0 timeline gaps.`,
  );

  if (VALIDATE_ONLY) return;

  const fullPolities = {
    type: 'FeatureCollection',
    metadata: {
      note: 'Generated by scripts/build-data.mjs from modular files in data/. Do not edit public/data/ outputs directly.',
      timeline: [MIN_YEAR, MAX_YEAR],
      source_count: Object.keys(sources).length,
    },
    features: allPolities,
  };

  const polBytes = writeJson(path.join(OUT_DIR, 'polities.geojson'), fullPolities);
  const evtBytes = writeJson(path.join(OUT_DIR, 'events.json'), allEvents);

  const manifestShards = [];
  for (const shard of SHARDS) {
    const shardPolities = allPolities.filter((f) => overlapsShard(f, shard));
    const shardEvents = allEvents.filter(
      (e) => e.year >= shard.start_year && e.year <= shard.end_year,
    );
    const polFile = `shards/${shard.id}.polities.geojson`;
    const evtFile = `shards/${shard.id}.events.json`;
    const pSize = writeJson(path.join(OUT_DIR, polFile), {
      type: 'FeatureCollection',
      metadata: {
        shard: shard.id,
        timeline: [shard.start_year, shard.end_year],
      },
      features: shardPolities,
    });
    const eSize = writeJson(path.join(OUT_DIR, evtFile), shardEvents);
    manifestShards.push({
      ...shard,
      polities_file: polFile,
      events_file: evtFile,
      polity_count: shardPolities.length,
      event_count: shardEvents.length,
      bytes: pSize + eSize,
    });
  }

  const manifest = {
    schema_version: 1,
    generated_at: new Date().toISOString(),
    timeline: [MIN_YEAR, MAX_YEAR],
    totals: {
      polities: allPolities.length,
      events: allEvents.length,
      polity_modules: polityFiles.map((f) => path.basename(f)),
      event_modules: eventFiles.map((f) => path.basename(f)),
      fallback_bytes: polBytes + evtBytes,
    },
    sources,
    reference_layers: {
      modern_states: 'india-states.geojson',
    },
    fallback: {
      polities: 'polities.geojson',
      events: 'events.json',
    },
    shards: manifestShards,
  };

  writeJson(path.join(OUT_DIR, 'manifest.json'), manifest);
  console.log(`Built ${SHARDS.length} era shards + manifest.json in ${SHARD_DIR}`);
  for (const s of manifestShards) {
    console.log(
      `  - ${s.id.padEnd(12)} [${s.start_year}..${s.end_year}] ${s.polity_count} polities, ${s.event_count} events (${(s.bytes / 1024).toFixed(1)} KB)`,
    );
  }
}

main();
