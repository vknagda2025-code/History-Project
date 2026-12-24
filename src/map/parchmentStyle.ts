import type { StyleSpecification } from 'maplibre-gl';

/**
 * Custom antique parchment MapLibre style built on free OpenFreeMap vector tiles
 * and Natural Earth shaded relief raster tiles (no API key required).
 * Uses strict MapLibre GL JS v6 expression syntax.
 */
export const PARCHMENT_STYLE: StyleSpecification = {
  version: 8,
  name: 'Rajputana Antique Parchment',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    ne2_shaded: {
      type: 'raster',
      tiles: ['https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 6,
      attribution: 'Natural Earth',
    },
    openmaptiles: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet',
      attribution: '© OpenStreetMap · OpenFreeMap',
    },
  },
  layers: [
    // Warm aged vellum landmass background
    {
      id: 'background',
      type: 'background',
      paint: {
        'background-color': '#EFE5CE',
      },
    },
    // Subtle physical terrain shading (Himalayas, Western Ghats, Deccan plateau)
    {
      id: 'relief-shading',
      type: 'raster',
      source: 'ne2_shaded',
      maxzoom: 7,
      paint: {
        'raster-opacity': 0.36,
        'raster-saturation': -0.82,
        'raster-contrast': 0.18,
        'raster-brightness-min': 0.12,
        'raster-brightness-max': 0.96,
        'raster-fade-duration': 200,
      },
    },
    // Soft pale parchment tint for forested areas
    {
      id: 'landcover-wood',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landcover',
      filter: [
        'all',
        ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false],
        ['match', ['get', 'class'], ['wood', 'forest'], true, false],
      ],
      paint: {
        'fill-color': '#DFD5B6',
        'fill-opacity': 0.28,
      },
    },
    // Himalayan snow caps & glaciers in soft ivory
    {
      id: 'landcover-ice',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landcover',
      filter: [
        'all',
        ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false],
        ['==', ['get', 'class'], 'ice'],
      ],
      paint: {
        'fill-color': '#F8F4E9',
        'fill-opacity': 0.65,
      },
    },
    // Muted antique cerulean oceans, seas & lakes
    {
      id: 'water',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      filter: [
        'all',
        ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false],
        ['!=', ['get', 'brunnel'], 'tunnel'],
      ],
      paint: {
        'fill-antialias': true,
        'fill-color': '#A8BFC7',
      },
    },
    // Subtle engraved antique shoreline border
    {
      id: 'water-outline',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'water',
      filter: [
        'all',
        ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false],
        ['!=', ['get', 'brunnel'], 'tunnel'],
      ],
      paint: {
        'line-color': '#6E858C',
        'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.75, 8, 1.35],
        'line-opacity': 0.78,
      },
    },
    // Major rivers (Ganges, Indus, Brahmaputra, Godavari, Krishna, Narmada)
    {
      id: 'waterway-river',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'waterway',
      filter: [
        'all',
        ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false],
        ['match', ['get', 'class'], ['river', 'canal'], true, false],
      ],
      paint: {
        'line-color': '#7A97A0',
        'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.5, 7, 1.35, 11, 2.2],
        'line-opacity': 0.75,
      },
    },
    // Faint neutral continental context line (modern non-highlighted international outline)
    {
      id: 'context-country-borders',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'boundary',
      filter: [
        'all',
        ['==', ['get', 'admin_level'], 2],
        ['!=', ['get', 'maritime'], 1],
      ],
      paint: {
        'line-color': '#9E8B6E',
        'line-width': 0.75,
        'line-dasharray': [3, 3],
        'line-opacity': 0.34,
      },
    },
    // Sea & ocean labels
    {
      id: 'water-name-point',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'water_name',
      filter: ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false],
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Italic'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 3, 11, 6, 15],
        'text-letter-spacing': 0.22,
        'text-transform': 'uppercase',
        'text-max-width': 8,
      },
      paint: {
        'text-color': '#425C64',
        'text-halo-color': 'rgba(218, 229, 232, 0.7)',
        'text-halo-width': 1.2,
      },
    },
    {
      id: 'water-name-line',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'water_name',
      filter: ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false],
      layout: {
        'symbol-placement': 'line',
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Italic'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10, 8, 12],
        'text-letter-spacing': 0.14,
      },
      paint: {
        'text-color': '#466169',
        'text-halo-color': 'rgba(218, 229, 232, 0.65)',
        'text-halo-width': 1,
      },
    },
    // Subtle historic river labels
    {
      id: 'waterway-label',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'waterway',
      minzoom: 6,
      layout: {
        'symbol-placement': 'line',
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Italic'],
        'text-size': 10,
        'text-letter-spacing': 0.08,
      },
      paint: {
        'text-color': '#4B666D',
        'text-halo-color': 'rgba(239, 229, 206, 0.85)',
        'text-halo-width': 1.1,
      },
    },
    // Quiet neighboring country labels for geographical orientation
    {
      id: 'label-country',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      filter: [
        'all',
        ['==', ['get', 'class'], 'country'],
        ['!=', ['get', 'iso_a2'], 'IN'],
      ],
      minzoom: 2,
      maxzoom: 6,
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 3, 9.5, 5, 11.5],
        'text-letter-spacing': 0.2,
        'text-transform': 'uppercase',
      },
      paint: {
        'text-color': '#6E5A43',
        'text-opacity': 0.56,
        'text-halo-color': 'rgba(239, 229, 206, 0.88)',
        'text-halo-width': 1.2,
      },
    },
    // Subtle city reference labels only when zoomed closer
    {
      id: 'label-city-ref',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      filter: ['==', ['get', 'class'], 'city'],
      minzoom: 5.5,
      layout: {
        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 5.5, 9.5, 9, 12],
        'text-padding': 4,
      },
      paint: {
        'text-color': '#4F3D2C',
        'text-opacity': 0.72,
        'text-halo-color': 'rgba(242, 234, 215, 0.85)',
        'text-halo-width': 1.2,
      },
    },
  ],
};

export const RAJPUTANA_INITIAL_CENTER: [number, number] = [74.0, 26.05];
export const RAJPUTANA_INITIAL_ZOOM = 5.4;
export const RAJPUTANA_MAX_BOUNDS: [[number, number], [number, number]] = [
  [62.0, 17.5],
  [85.5, 34.5],
];
