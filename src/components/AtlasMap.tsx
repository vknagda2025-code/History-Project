import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { Feature, FeatureCollection } from 'geojson';
import * as maplibregl from 'maplibre-gl';
import type { FilterSpecification, GeoJSONSource, MapLayerMouseEvent, MapMouseEvent } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  RAJPUTANA_INITIAL_CENTER,
  RAJPUTANA_INITIAL_ZOOM,
  RAJPUTANA_MAX_BOUNDS,
  PARCHMENT_STYLE,
} from '../map/parchmentStyle';
import { formatYear, isEventNearYear } from '../data/eras';
import type { HistoricalEvent, PolityCollection, PolityProperties, Selection } from '../types';

maplibregl.setWorkerUrl(workerUrl);

export interface AtlasMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  flyTo: (lon: number, lat: number, zoom?: number) => void;
}

interface AtlasMapProps {
  year: number;
  polities: PolityCollection | null;
  events: HistoricalEvent[];
  modernStates: FeatureCollection | null;
  showModernStates: boolean;
  selection: Selection;
  onSelectPolity: (polity: PolityProperties) => void;
  onSelectEvent: (event: HistoricalEvent) => void;
  onClearSelection: () => void;
}

const POLITY_SOURCE_ID = 'polities-source';
const POLITY_FILL_LAYER = 'polities-fill';
const POLITY_BORDER_LAYER = 'polities-border';
const POLITY_LABEL_SOURCE_ID = 'polities-label-source';
const POLITY_LABEL_LAYER = 'polities-label';
const MODERN_STATES_SOURCE_ID = 'modern-states-source';
const MODERN_STATES_LINE_LAYER = 'modern-states-line';
const MODERN_STATES_LABEL_LAYER = 'modern-states-label';

function buildLabelGeoJSON(polities: PolityCollection | null, year: number): FeatureCollection {
  if (!polities) return { type: 'FeatureCollection', features: [] };
  const active = polities.features.filter(
    (f) => f.properties.start_year <= year && f.properties.end_year >= year,
  );
  return {
    type: 'FeatureCollection',
    features: active.map((f) => ({
      type: 'Feature',
      properties: {
        id: f.properties.id,
        label: f.properties.short_name.toUpperCase(),
        border_color: f.properties.border_color,
        z_index: f.properties.z_index,
        is_neighbor: f.properties.polity_group === 'neighbor' ? 1 : 0,
        is_small:
          f.properties.polity_group === 'neighbor' || f.properties.territory_type === 'kingdom' ? 0 : 1,
      },
      geometry: {
        type: 'Point',
        coordinates: [f.properties.label_lon, f.properties.label_lat],
      },
    })),
  };
}

function getPolityFilter(year: number): FilterSpecification {
  return [
    'all',
    ['<=', ['get', 'start_year'], year],
    ['>=', ['get', 'end_year'], year],
  ];
}

function buildStateLabelGeoJSON(states: FeatureCollection | null): FeatureCollection {
  if (!states) return { type: 'FeatureCollection', features: [] };
  const points: Feature[] = [];
  for (const feat of states.features) {
    const name = feat.properties?.name;
    const geom = feat.geometry;
    if (!name || !geom) continue;
    // Skip tiny union territories from labeling to avoid clutter
    if (['Chandigarh', 'Dadara & Nagar Havelli', 'Daman & Diu', 'Puducherry', 'Lakshadweep'].includes(name)) {
      continue;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const scan = (coords: unknown) => {
      if (!Array.isArray(coords)) return;
      if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
        minX = Math.min(minX, coords[0]);
        maxX = Math.max(maxX, coords[0]);
        minY = Math.min(minY, coords[1]);
        maxY = Math.max(maxY, coords[1]);
      } else {
        for (const item of coords) scan(item);
      }
    };
    scan(geom.type === 'Polygon' ? geom.coordinates : geom.type === 'MultiPolygon' ? geom.coordinates : []);
    if (Number.isFinite(minX)) {
      points.push({
        type: 'Feature',
        properties: { name: name.replace('NCT of ', '').replace('Andaman & Nicobar Island', 'Andaman & Nicobar') },
        geometry: { type: 'Point', coordinates: [(minX + maxX) / 2, (minY + maxY) / 2] },
      });
    }
  }
  return { type: 'FeatureCollection', features: points };
}

export const AtlasMap = forwardRef<AtlasMapHandle, AtlasMapProps>(function AtlasMap(
  {
    year,
    polities,
    events,
    modernStates,
    showModernStates,
    selection,
    onSelectPolity,
    onSelectEvent,
    onClearSelection,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>>(new Map());
  const hoveredIdRef = useRef<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  // Keep latest callbacks in refs for MapLibre event handlers
  const callbacksRef = useRef({ onSelectPolity, onSelectEvent, onClearSelection });
  callbacksRef.current = { onSelectPolity, onSelectEvent, onClearSelection };

  const politiesRef = useRef(polities);
  politiesRef.current = polities;

  const yearRef = useRef(year);
  yearRef.current = year;

  // Apply gentle visual offset only when multiple events share identical coordinates (e.g. Panipat 1526/1556/1761)
  const positionedEvents = useMemo(() => {
    const groups = new Map<string, HistoricalEvent[]>();
    for (const evt of events) {
      const key = `${evt.lat.toFixed(2)},${evt.lon.toFixed(2)}`;
      const list = groups.get(key) ?? [];
      list.push(evt);
      groups.set(key, list);
    }
    const result: Array<{ event: HistoricalEvent; displayLon: number; displayLat: number }> = [];
    for (const list of groups.values()) {
      if (list.length === 1) {
        result.push({ event: list[0], displayLon: list[0].lon, displayLat: list[0].lat });
      } else {
        list.forEach((evt, idx) => {
          const angle = (idx / list.length) * Math.PI * 2 - Math.PI / 2;
          const radius = 0.36;
          result.push({
            event: evt,
            displayLon: evt.lon + Math.cos(angle) * radius,
            displayLat: evt.lat + Math.sin(angle) * radius * 0.72,
          });
        });
      }
    }
    return result;
  }, [events]);

  useImperativeHandle(ref, () => ({
    zoomIn: () => mapRef.current?.zoomIn({ duration: 260 }),
    zoomOut: () => mapRef.current?.zoomOut({ duration: 260 }),
    resetView: () =>
      mapRef.current?.flyTo({
        center: RAJPUTANA_INITIAL_CENTER,
        zoom: window.innerWidth < 768 ? 4.65 : RAJPUTANA_INITIAL_ZOOM,
        duration: 550,
      }),
    flyTo: (lon: number, lat: number, zoom?: number) =>
      mapRef.current?.flyTo({
        center: [lon, lat],
        zoom: zoom ?? Math.max(mapRef.current.getZoom(), 6.2),
        duration: 600,
      }),
  }));

  // Initialize MapLibre map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialZoom = window.innerWidth < 768 ? 4.65 : RAJPUTANA_INITIAL_ZOOM;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: PARCHMENT_STYLE,
      center: RAJPUTANA_INITIAL_CENTER,
      zoom: initialZoom,
      minZoom: 4.1,
      maxZoom: 12.0,
      maxBounds: RAJPUTANA_MAX_BOUNDS,
      attributionControl: false,
      pitchWithRotate: false,
      dragRotate: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: 'Rajputana Atlas · Primary-source & starter borders',
      }),
      'bottom-right',
    );

    // Collapse attribution toggle by default on desktop so it stays clear of the timeline
    requestAnimationFrame(() => {
      const attribEl = containerRef.current?.querySelector('.maplibregl-ctrl-attrib');
      attribEl?.classList.remove('maplibregl-compact-show');
    });

    map.on('error', (e) => {
      console.warn('[AtlasMap]', e.error?.message ?? e);
    });

    let initialized = false;
    const setupCustomLayers = () => {
      if (initialized) return;
      initialized = true;
      // Historical polity layers placed BELOW 'water' so OpenStreetMap coastlines
      // cleanly clip every silhouette along real shorelines & lakes.
      const beforeWater = map.getLayer('water') ? 'water' : undefined;

      map.addSource(POLITY_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        promoteId: 'id',
      });

      map.addLayer(
        {
          id: POLITY_FILL_LAYER,
          type: 'fill',
          source: POLITY_SOURCE_ID,
          filter: getPolityFilter(yearRef.current),
          layout: {
            'fill-sort-key': ['get', 'z_index'],
          },
          paint: {
            'fill-color': ['get', 'color'],
            'fill-opacity': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              ['case', ['==', ['get', 'polity_group'], 'neighbor'], 0.28, 0.84],
              ['boolean', ['feature-state', 'hover'], false],
              ['case', ['==', ['get', 'polity_group'], 'neighbor'], 0.22, 0.76],
              ['==', ['get', 'polity_group'], 'neighbor'],
              0.12,
              ['==', ['get', 'polity_group'], 'mewar'],
              0.76,
              0.62,
            ],
            'fill-opacity-transition': { duration: 220 },
          },
        },
        beforeWater,
      );

      map.addLayer(
        {
          id: POLITY_BORDER_LAYER,
          type: 'line',
          source: POLITY_SOURCE_ID,
          filter: getPolityFilter(yearRef.current),
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
            'line-sort-key': ['get', 'z_index'],
          },
          paint: {
            'line-color': ['get', 'border_color'],
            'line-width': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              2.8,
              ['boolean', ['feature-state', 'hover'], false],
              2.3,
              ['==', ['get', 'polity_group'], 'neighbor'],
              0.9,
              ['==', ['get', 'polity_group'], 'mewar'],
              2.1,
              1.6,
            ],
            'line-opacity': [
              'case',
              ['==', ['get', 'polity_group'], 'neighbor'],
              0.3,
              0.9,
            ],
          },
        },
        beforeWater,
      );

      // Modern Indian state boundaries (toggled on/off for contemporary orientation)
      map.addSource(MODERN_STATES_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addSource('modern-states-labels-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: MODERN_STATES_LINE_LAYER,
        type: 'line',
        source: MODERN_STATES_SOURCE_ID,
        layout: {
          visibility: 'none',
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#2B4249',
          'line-width': ['interpolate', ['linear'], ['zoom'], 3.5, 0.85, 7, 1.35],
          'line-dasharray': [3, 2],
          'line-opacity': 0.72,
        },
      });

      map.addLayer({
        id: MODERN_STATES_LABEL_LAYER,
        type: 'symbol',
        source: 'modern-states-labels-source',
        minzoom: 4.5,
        layout: {
          visibility: 'none',
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 4.5, 8.5, 7, 10.5],
          'text-letter-spacing': 0.05,
          'text-max-width': 8,
        },
        paint: {
          'text-color': '#283F46',
          'text-halo-color': 'rgba(247, 240, 224, 0.88)',
          'text-halo-width': 1.2,
          'text-opacity': 0.82,
        },
      });

      // Historical polity heartland labels
      map.addSource(POLITY_LABEL_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: POLITY_LABEL_LAYER,
        type: 'symbol',
        source: POLITY_LABEL_SOURCE_ID,
        layout: {
          'text-field': ['get', 'label'],
          'text-font': ['Noto Sans Bold'],
          'text-size': [
            'interpolate',
            ['linear'],
            ['zoom'],
            4.5,
            ['case', ['==', ['get', 'is_neighbor'], 1], 9.5, 11],
            7.5,
            ['case', ['==', ['get', 'is_neighbor'], 1], 11.5, 15.5],
          ],
          'text-letter-spacing': 0.16,
          'text-max-width': 9,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
          'symbol-sort-key': ['*', -1, ['get', 'z_index']],
        },
        paint: {
          'text-color': [
            'case',
            ['==', ['get', 'is_neighbor'], 1],
            '#5F4C3C',
            '#24180F',
          ],
          'text-opacity': [
            'case',
            ['==', ['get', 'is_neighbor'], 1],
            0.48,
            0.96,
          ],
          'text-halo-color': 'rgba(249, 242, 226, 0.92)',
          'text-halo-width': 2.0,
          'text-halo-blur': 0.5,
        },
      });

      // Pointer hover state for historical polities
      map.on('mousemove', POLITY_FILL_LAYER, (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat) return;
        const id = String(feat.properties?.id ?? '');
        map.getCanvas().style.cursor = 'pointer';
        if (hoveredIdRef.current && hoveredIdRef.current !== id) {
          map.setFeatureState({ source: POLITY_SOURCE_ID, id: hoveredIdRef.current }, { hover: false });
        }
        hoveredIdRef.current = id;
        map.setFeatureState({ source: POLITY_SOURCE_ID, id }, { hover: true });
      });

      map.on('mouseleave', POLITY_FILL_LAYER, () => {
        map.getCanvas().style.cursor = '';
        if (hoveredIdRef.current) {
          map.setFeatureState({ source: POLITY_SOURCE_ID, id: hoveredIdRef.current }, { hover: false });
          hoveredIdRef.current = null;
        }
      });

      // Click handler for polity polygons (selects topmost feature by z_index)
      map.on('click', (e: MapMouseEvent) => {
        const hits = map.queryRenderedFeatures(e.point, { layers: [POLITY_FILL_LAYER] });
        if (!hits.length) {
          callbacksRef.current.onClearSelection();
          return;
        }
        // Pick the topmost polity (highest z_index)
        hits.sort((a, b) => Number(b.properties?.z_index ?? 0) - Number(a.properties?.z_index ?? 0));
        const clickedId = String(hits[0].properties?.id ?? '');
        const fullFeature = politiesRef.current?.features.find((f) => f.properties.id === clickedId);
        if (fullFeature) {
          callbacksRef.current.onSelectPolity(fullFeature.properties);
        }
      });

      setMapReady(true);
    };

    if (map.isStyleLoaded()) {
      setupCustomLayers();
    } else {
      map.once('style.load', setupCustomLayers);
    }

    mapRef.current = map;

    return () => {
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Push polities GeoJSON into MapLibre source when loaded
  useEffect(() => {
    if (!mapReady || !mapRef.current || !polities) return;
    const src = mapRef.current.getSource(POLITY_SOURCE_ID) as GeoJSONSource | undefined;
    src?.setData(polities as FeatureCollection);
  }, [mapReady, polities]);

  // Push modern India state boundaries into MapLibre source when loaded
  useEffect(() => {
    if (!mapReady || !mapRef.current || !modernStates) return;
    const src = mapRef.current.getSource(MODERN_STATES_SOURCE_ID) as GeoJSONSource | undefined;
    src?.setData(modernStates);
    const labelSrc = mapRef.current.getSource('modern-states-labels-source') as
      | GeoJSONSource
      | undefined;
    labelSrc?.setData(buildStateLabelGeoJSON(modernStates));
  }, [mapReady, modernStates]);

  // Update timeline filter & heartland labels when year changes
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    const filter = getPolityFilter(year);
    if (map.getLayer(POLITY_FILL_LAYER)) map.setFilter(POLITY_FILL_LAYER, filter);
    if (map.getLayer(POLITY_BORDER_LAYER)) map.setFilter(POLITY_BORDER_LAYER, filter);
    const labelSrc = map.getSource(POLITY_LABEL_SOURCE_ID) as GeoJSONSource | undefined;
    labelSrc?.setData(buildLabelGeoJSON(polities, year));
  }, [mapReady, year, polities]);

  // Toggle modern Indian state boundaries visibility
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;
    const vis = showModernStates ? 'visible' : 'none';
    if (map.getLayer(MODERN_STATES_LINE_LAYER)) {
      map.setLayoutProperty(MODERN_STATES_LINE_LAYER, 'visibility', vis);
    }
    if (map.getLayer(MODERN_STATES_LABEL_LAYER)) {
      map.setLayoutProperty(MODERN_STATES_LABEL_LAYER, 'visibility', vis);
    }
  }, [mapReady, showModernStates]);

  // Highlight selected polity feature state
  useEffect(() => {
    if (!mapReady || !mapRef.current || !polities) return;
    const map = mapRef.current;
    for (const f of polities.features) {
      map.setFeatureState(
        { source: POLITY_SOURCE_ID, id: f.properties.id },
        { selected: selection?.kind === 'polity' && selection.data.id === f.properties.id },
      );
    }
  }, [mapReady, polities, selection]);

  // Render & update interactive HTML event markers
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    const map = mapRef.current;

    // Create markers once per positioned event list
    if (markersRef.current.size !== positionedEvents.length) {
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();

      for (const { event, displayLon, displayLat } of positionedEvents) {
        const el = document.createElement('div');
        el.className = 'event-marker';
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', `${formatYear(event.year)}: ${event.title}`);

        const pin = document.createElement('div');
        pin.className = 'event-pin';
        el.appendChild(pin);

        const label = document.createElement('div');
        label.className = 'event-pin-label';
        const titleSpan = document.createTextNode(event.title);
        const yearSpan = document.createElement('span');
        yearSpan.textContent = formatYear(event.year);
        label.appendChild(titleSpan);
        label.appendChild(yearSpan);
        el.appendChild(label);

        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          callbacksRef.current.onSelectEvent(event);
        });
        el.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            ev.stopPropagation();
            callbacksRef.current.onSelectEvent(event);
          }
        });

        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([displayLon, displayLat])
          .addTo(map);

        markersRef.current.set(event.id, { marker, el });
      }
    }

    // Update marker states for current year & selection
    for (const { event } of positionedEvents) {
      const entry = markersRef.current.get(event.id);
      if (!entry) continue;
      const isSelected = selection?.kind === 'event' && selection.data.id === event.id;
      const isActive = isEventNearYear(event.year, year);
      const isFuture = event.year > year && !isActive;

      entry.el.classList.toggle('is-selected', isSelected);
      entry.el.classList.toggle('is-active', isActive);
      entry.el.classList.toggle('is-future', isFuture && !isSelected);
    }
  }, [mapReady, positionedEvents, year, selection]);

  return <div ref={containerRef} className="atlas-map-container" aria-label="Interactive historical map of Rajputana" />;
});
