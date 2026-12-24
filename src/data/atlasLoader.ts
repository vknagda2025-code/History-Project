import type { FeatureCollection } from 'geojson';
import type { HistoricalEvent, PolityCollection, PolityFeature } from '../types';

export interface AtlasShardMeta {
  id: string;
  label: string;
  start_year: number;
  end_year: number;
  polities_file: string;
  events_file: string;
  polity_count: number;
  event_count: number;
  bytes: number;
}

export interface AtlasManifest {
  schema_version: number;
  generated_at: string;
  timeline: [number, number];
  totals: {
    polities: number;
    events: number;
  };
  reference_layers: {
    modern_states: string;
  };
  fallback: {
    polities: string;
    events: string;
  };
  shards: AtlasShardMeta[];
}

/**
 * Resolves the data root URL.
 * Defaults to the local static `public/data/` bundle, or points to an external
 * CDN (e.g., Cloudflare R2, S3, or Pages asset bucket) when VITE_DATA_BASE_URL is set.
 */
export function getDataBaseUrl(): string {
  const configured = import.meta.env.VITE_DATA_BASE_URL as string | undefined;
  if (configured && configured.trim()) {
    return configured.endsWith('/') ? configured : `${configured}/`;
  }
  return `${import.meta.env.BASE_URL}data/`;
}

export async function fetchManifest(signal?: AbortSignal): Promise<AtlasManifest | null> {
  const base = getDataBaseUrl();
  try {
    const res = await fetch(`${base}manifest.json`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as AtlasManifest;
  } catch {
    return null;
  }
}

export function findShardForYear(manifest: AtlasManifest, year: number): AtlasShardMeta {
  return (
    manifest.shards.find((s) => year >= s.start_year && year <= s.end_year) ??
    manifest.shards[0]
  );
}

export async function fetchShard(
  shard: AtlasShardMeta,
  signal?: AbortSignal,
): Promise<{ polities: PolityCollection; events: HistoricalEvent[] }> {
  const base = getDataBaseUrl();
  const [polRes, evtRes] = await Promise.all([
    fetch(`${base}${shard.polities_file}`, { signal }),
    fetch(`${base}${shard.events_file}`, { signal }),
  ]);
  if (!polRes.ok || !evtRes.ok) {
    throw new Error(`Failed to load era shard "${shard.id}".`);
  }
  const [polities, events] = await Promise.all([
    polRes.json() as Promise<PolityCollection>,
    evtRes.json() as Promise<HistoricalEvent[]>,
  ]);
  return { polities, events };
}

export async function fetchFallbackDatasets(
  signal?: AbortSignal,
): Promise<{ polities: PolityCollection; events: HistoricalEvent[] }> {
  const base = getDataBaseUrl();
  const [polRes, evtRes] = await Promise.all([
    fetch(`${base}polities.geojson`, { signal }),
    fetch(`${base}events.json`, { signal }),
  ]);
  if (!polRes.ok || !evtRes.ok) {
    throw new Error('Failed to load historical atlas datasets.');
  }
  const [polities, events] = await Promise.all([
    polRes.json() as Promise<PolityCollection>,
    evtRes.json() as Promise<HistoricalEvent[]>,
  ]);
  return { polities, events };
}

export async function fetchModernStates(
  manifest: AtlasManifest | null,
  signal?: AbortSignal,
): Promise<FeatureCollection | null> {
  const base = getDataBaseUrl();
  const file = manifest?.reference_layers.modern_states ?? 'india-states.geojson';
  const res = await fetch(`${base}${file}`, { signal });
  if (!res.ok) return null;
  return (await res.json()) as FeatureCollection;
}

export function mergePolities(
  prev: PolityCollection | null,
  incoming: PolityCollection,
): PolityCollection {
  if (!prev) return incoming;
  const byId = new Map<string, PolityFeature>();
  for (const f of prev.features) byId.set(f.properties.id, f);
  for (const f of incoming.features) byId.set(f.properties.id, f);
  const features = Array.from(byId.values()).sort((a, b) => {
    const zDiff = a.properties.z_index - b.properties.z_index;
    if (zDiff !== 0) return zDiff;
    return a.properties.start_year - b.properties.start_year;
  });
  return {
    type: 'FeatureCollection',
    metadata: incoming.metadata ?? prev.metadata,
    features,
  };
}

export function mergeEvents(
  prev: HistoricalEvent[],
  incoming: HistoricalEvent[],
): HistoricalEvent[] {
  const byId = new Map<string, HistoricalEvent>();
  for (const e of prev) byId.set(e.id, e);
  for (const e of incoming) byId.set(e.id, e);
  return Array.from(byId.values()).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
}
