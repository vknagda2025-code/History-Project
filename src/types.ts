import type { MultiPolygon, Polygon } from 'geojson';

export type TerritoryType =
  | 'civilization'
  | 'empire'
  | 'confederacy'
  | 'sultanate'
  | 'kingdom'
  | 'colonial';

export interface PolityProperties {
  id: string;
  polity_group: string;
  name: string;
  short_name: string;
  era: string;
  territory_type: TerritoryType;
  start_year: number;
  end_year: number;
  color: string;
  border_color: string;
  capital: string;
  ruler: string;
  peak_year: number;
  label_lon: number;
  label_lat: number;
  z_index: number;
  summary: string;
  source?: string;
}

export interface PolityFeature {
  type: 'Feature';
  properties: PolityProperties;
  geometry: Polygon | MultiPolygon;
}

export interface PolityCollection {
  type: 'FeatureCollection';
  metadata?: {
    note?: string;
    timeline?: [number, number];
  };
  features: PolityFeature[];
}

export type EventType =
  | 'battle'
  | 'treaty'
  | 'founding'
  | 'uprising'
  | 'turning_point'
  | 'independence';

export interface HistoricalEvent {
  id: string;
  title: string;
  year: number;
  date_label: string;
  type: EventType;
  location: string;
  lat: number;
  lon: number;
  polities: string[];
  key_figures: string[];
  summary: string;
  source?: string;
}

export type Selection =
  | { kind: 'polity'; data: PolityProperties }
  | { kind: 'event'; data: HistoricalEvent }
  | null;

export interface EraJump {
  id: string;
  label: string;
  year: number;
  subtitle: string;
}
