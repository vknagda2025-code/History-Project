import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FeatureCollection } from 'geojson';
import { Compass } from 'lucide-react';
import { AtlasMap, type AtlasMapHandle } from './components/AtlasMap';
import { InfoPanel } from './components/InfoPanel';
import { MapControls } from './components/MapControls';
import { TimelineBar } from './components/TimelineBar';
import {
  INITIAL_YEAR,
  MAX_YEAR,
  MIN_YEAR,
  getManualStepSize,
  getPlaybackStep,
  normalizeYear,
  stepYear,
} from './data/eras';
import {
  fetchFallbackDatasets,
  fetchManifest,
  fetchModernStates,
  fetchShard,
  findShardForYear,
  mergeEvents,
  mergePolities,
  type AtlasManifest,
} from './data/atlasLoader';
import type { HistoricalEvent, PolityCollection, PolityProperties, Selection } from './types';

const PLAYBACK_SPEEDS = [1, 2, 4] as const;

function readInitialUrlState(): { year: number; selectId: string | null } {
  if (typeof window === 'undefined') return { year: INITIAL_YEAR, selectId: null };
  const params = new URLSearchParams(window.location.search);
  const rawYear = params.get('year');
  const parsed = rawYear !== null ? Number(rawYear) : NaN;
  const year = Number.isFinite(parsed) ? normalizeYear(parsed) : INITIAL_YEAR;
  const selectId = params.get('select');
  return { year, selectId: selectId && selectId.trim() ? selectId.trim() : null };
}

export default function App() {
  const mapHandleRef = useRef<AtlasMapHandle | null>(null);
  const initialUrl = useMemo(() => readInitialUrlState(), []);
  const pendingSelectRef = useRef<string | null>(initialUrl.selectId);
  const manifestRef = useRef<AtlasManifest | null>(null);

  const [year, setYear] = useState<number>(initialUrl.year);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1); // default 2x (comfortable pacing)
  const [showModernStates, setShowModernStates] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  const [polities, setPolities] = useState<PolityCollection | null>(null);
  const [events, setEvents] = useState<HistoricalEvent[]>([]);
  const [modernStates, setModernStates] = useState<FeatureCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const speed = PLAYBACK_SPEEDS[speedIndex];

  // Progressively load era shards (initial era first, then background prefetch)
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function loadData() {
      try {
        const manifest = await fetchManifest(controller.signal);
        if (cancelled) return;
        manifestRef.current = manifest;

        if (!manifest || manifest.shards.length === 0) {
          const fallback = await fetchFallbackDatasets(controller.signal);
          if (cancelled) return;
          setPolities(fallback.polities);
          setEvents(fallback.events);
          setLoading(false);
          return;
        }

        const primaryShard = findShardForYear(manifest, initialUrl.year);
        const initial = await fetchShard(primaryShard, controller.signal);
        if (cancelled) return;
        setPolities(initial.polities);
        setEvents(initial.events);
        setLoading(false);

        // Prefetch remaining shards in the background for seamless timeline scrubbing
        const remaining = manifest.shards.filter((s) => s.id !== primaryShard.id);
        for (const shard of remaining) {
          if (cancelled) break;
          try {
            const chunk = await fetchShard(shard, controller.signal);
            if (cancelled) break;
            setPolities((prev) => mergePolities(prev, chunk.polities));
            setEvents((prev) => mergeEvents(prev, chunk.events));
          } catch {
            // Keep app responsive even if a background shard fails transiently
          }
        }
      } catch (err) {
        if (!cancelled && !controller.signal.aborted) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load atlas data.');
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [initialUrl.year]);

  // Lazy-load modern Indian state boundaries only when the user enables the toggle
  useEffect(() => {
    if (!showModernStates || modernStates) return;
    const controller = new AbortController();
    fetchModernStates(manifestRef.current, controller.signal)
      .then((data) => {
        if (data && !controller.signal.aborted) setModernStates(data);
      })
      .catch(() => {
        // Non-fatal reference overlay
      });
    return () => controller.abort();
  }, [showModernStates, modernStates]);

  // Restore deep-linked selection (?select=id) once its shard finishes loading
  useEffect(() => {
    const targetId = pendingSelectRef.current;
    if (!targetId) return;
    const foundPolity = polities?.features.find((f) => f.properties.id === targetId);
    if (foundPolity) {
      pendingSelectRef.current = null;
      setSelection({ kind: 'polity', data: foundPolity.properties });
      setHasInteracted(true);
      return;
    }
    const foundEvent = events.find((e) => e.id === targetId);
    if (foundEvent) {
      pendingSelectRef.current = null;
      setSelection({ kind: 'event', data: foundEvent });
      setHasInteracted(true);
    }
  }, [polities, events]);

  // Sync deep-linkable URL state without polluting browser history stack
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    params.set('year', String(year));
    if (selection) {
      params.set('select', selection.data.id);
    } else {
      params.delete('select');
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [year, selection]);

  // Active polities for the current year (for legend & keeping selected polity in sync)
  const activePolities = useMemo<PolityProperties[]>(() => {
    if (!polities) return [];
    return polities.features
      .filter((f) => f.properties.start_year <= year && f.properties.end_year >= year)
      .map((f) => f.properties)
      .sort((a, b) => b.z_index - a.z_index);
  }, [polities, year]);

  // Keep selected polity card synced if the user scrubs across dynasty phases
  useEffect(() => {
    if (selection?.kind !== 'polity' || !polities) return;
    const { polity_group, start_year, end_year } = selection.data;
    if (year >= start_year && year <= end_year) return;
    const nextPhase = polities.features.find(
      (f) =>
        f.properties.polity_group === polity_group &&
        f.properties.start_year <= year &&
        f.properties.end_year >= year,
    );
    if (nextPhase) {
      setSelection({ kind: 'polity', data: nextPhase.properties });
    }
  }, [year, polities, selection]);

  // Adaptive timeline playback timer (brisk in antiquity, fine-grained in modern era)
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setYear((prev) => {
        if (prev >= MAX_YEAR) {
          setIsPlaying(false);
          return MAX_YEAR;
        }
        return stepYear(prev, getPlaybackStep(prev, speed));
      });
    }, 240);
    return () => window.clearInterval(id);
  }, [isPlaying, speed]);

  // Keyboard shortcuts: Space (play/pause), Left/Right arrows (step year), Escape (close panel)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (e.key === 'Escape') {
        setSelection(null);
        setShowLegend(false);
        return;
      }
      if (inInput) return;
      if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => {
          if (!p && year >= MAX_YEAR) setYear(MIN_YEAR);
          return !p;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setYear((y) => stepYear(y, -(e.shiftKey ? getManualStepSize(y) * 5 : getManualStepSize(y))));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setYear((y) => stepYear(y, e.shiftKey ? getManualStepSize(y) * 5 : getManualStepSize(y)));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [year]);

  const handleTogglePlay = useCallback(() => {
    setHasInteracted(true);
    setIsPlaying((prev) => {
      if (!prev && year >= MAX_YEAR) {
        setYear(MIN_YEAR);
      }
      return !prev;
    });
  }, [year]);

  const handleYearChange = useCallback((nextYear: number) => {
    setHasInteracted(true);
    setIsPlaying(false);
    setYear(normalizeYear(nextYear));
  }, []);

  const handleJumpEra = useCallback((targetYear: number) => {
    setHasInteracted(true);
    setIsPlaying(false);
    setYear(targetYear);
  }, []);

  const handleSelectPolity = useCallback((polity: PolityProperties) => {
    setHasInteracted(true);
    setSelection({ kind: 'polity', data: polity });
    setShowLegend(false);
  }, []);

  const handleSelectEvent = useCallback((event: HistoricalEvent) => {
    setHasInteracted(true);
    setSelection({ kind: 'event', data: event });
    setShowLegend(false);
  }, []);

  const handleSelectEventFromTimeline = useCallback((event: HistoricalEvent) => {
    setHasInteracted(true);
    setIsPlaying(false);
    setYear(event.year);
    setSelection({ kind: 'event', data: event });
    setShowLegend(false);
    mapHandleRef.current?.flyTo(event.lon, event.lat, Math.max(4.8, window.innerWidth < 768 ? 4.3 : 5.2));
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelection(null);
  }, []);

  return (
    <main className="atlas-shell">
      <AtlasMap
        ref={mapHandleRef}
        year={year}
        polities={polities}
        events={events}
        modernStates={modernStates}
        showModernStates={showModernStates}
        selection={selection}
        onSelectPolity={handleSelectPolity}
        onSelectEvent={handleSelectEvent}
        onClearSelection={handleClearSelection}
      />

      {/* Subtle antique paper vignette & grain */}
      <div className="atlas-paper-overlay" aria-hidden="true" />
      <div className="atlas-paper-grain" aria-hidden="true" />

      {/* Top-Left Cartographic Title Cartouche */}
      <header className="parchment-panel atlas-header">
        <div className="atlas-crest" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="28" fill="none" stroke="#8a6c48" strokeWidth="2.5" strokeDasharray="3 3" />
            <polygon points="32,6 37,29 32,24 27,29" fill="#942e27" />
            <polygon points="32,58 37,35 32,40 27,35" fill="#4a3728" />
            <polygon points="6,32 29,27 24,32 29,37" fill="#4a3728" />
            <polygon points="58,32 35,27 40,32 35,37" fill="#4a3728" />
            <circle cx="32" cy="32" r="4" fill="#c4952c" stroke="#2c2015" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="atlas-title-block">
          <h1 className="atlas-title">Bharatvarsha</h1>
          <p className="atlas-subtitle">Historical Atlas of India · 1800 BCE–1947 CE</p>
        </div>
      </header>

      {!hasInteracted && !loading && (
        <div className="atlas-hint">
          Tap a kingdom or crimson seal to inspect · Scrub time below
        </div>
      )}

      {/* Top-Right Controls: Modern States Toggle, Legend & Zoom */}
      <MapControls
        showModernStates={showModernStates}
        onToggleModernStates={() => {
          setHasInteracted(true);
          setShowModernStates((v) => !v);
        }}
        showLegend={showLegend}
        onToggleLegend={() => {
          setHasInteracted(true);
          setShowLegend((v) => {
            if (!v) setSelection(null);
            return !v;
          });
        }}
        activePolities={activePolities}
        onSelectPolity={handleSelectPolity}
        onZoomIn={() => mapHandleRef.current?.zoomIn()}
        onZoomOut={() => mapHandleRef.current?.zoomOut()}
        onResetView={() => mapHandleRef.current?.resetView()}
      />

      {/* Slide-out Info Panel (Desktop right drawer / Mobile bottom sheet) */}
      <InfoPanel
        selection={selection}
        currentYear={year}
        onClose={() => setSelection(null)}
        onJumpToYear={handleYearChange}
      />

      {/* Bottom Timeline Scrubber Bar */}
      <TimelineBar
        year={year}
        isPlaying={isPlaying}
        speed={speed}
        events={events}
        onYearChange={handleYearChange}
        onTogglePlay={handleTogglePlay}
        onCycleSpeed={() => setSpeedIndex((i) => (i + 1) % PLAYBACK_SPEEDS.length)}
        onJumpEra={handleJumpEra}
        onSelectEventFromTimeline={handleSelectEventFromTimeline}
      />

      {/* Initial Loading / Error State */}
      {(loading || loadError) && (
        <div className="atlas-loading" role="status">
          <div className="atlas-loading-inner">
            <Compass size={32} className="atlas-loading-spinner" />
            <span className="atlas-loading-text">
              {loadError ?? 'Unrolling the atlas…'}
            </span>
          </div>
        </div>
      )}
    </main>
  );
}
