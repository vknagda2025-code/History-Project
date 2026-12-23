import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import {
  ERA_JUMPS,
  MAX_YEAR,
  MIN_YEAR,
  MOBILE_TIMELINE_TICKS,
  TIMELINE_TICKS,
  formatYear,
  formatYearShort,
  getManualStepSize,
  getPeriodLabel,
  isEventNearYear,
  normalizeYear,
  stepYear,
} from '../data/eras';
import type { HistoricalEvent } from '../types';

interface TimelineBarProps {
  year: number;
  isPlaying: boolean;
  speed: number;
  events: HistoricalEvent[];
  onYearChange: (year: number) => void;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onJumpEra: (year: number) => void;
  onSelectEventFromTimeline: (event: HistoricalEvent) => void;
}

export function TimelineBar({
  year,
  isPlaying,
  speed,
  events,
  onYearChange,
  onTogglePlay,
  onCycleSpeed,
  onJumpEra,
  onSelectEventFromTimeline,
}: TimelineBarProps) {
  const span = MAX_YEAR - MIN_YEAR;
  const pct = ((year - MIN_YEAR) / span) * 100;
  const period = getPeriodLabel(year);
  const manualStep = getManualStepSize(year);

  const isEraActive = (eraId: string, eraYear: number) => {
    if (eraId === 'vedic') return year >= -1500 && year <= -601;
    if (eraId === 'maurya') return year >= -322 && year <= -185;
    if (eraId === 'gupta') return year >= 320 && year <= 550;
    if (eraId === 'chola') return year >= 850 && year <= 1205;
    if (eraId === 'mughal') return year >= 1526 && year <= 1707;
    if (eraId === 'maratha') return year >= 1720 && year <= 1817;
    if (eraId === 'british') return year >= 1858 && year <= 1946;
    return year === eraYear;
  };

  return (
    <section className="timeline-wrapper" aria-label="Historical Timeline Controls">
      <div className="parchment-panel timeline-card">
        <div className="timeline-top-row">
          <div className="year-readout">
            <span className="year-number" id="current-year-display">
              {formatYear(year)}
            </span>
            <div className="year-meta">
              <span className="year-era">{period.era}</span>
              <span className="year-context">{period.context}</span>
            </div>
          </div>

          <div className="era-buttons" role="group" aria-label="Jump to historical era">
            {ERA_JUMPS.map((era) => (
              <button
                key={era.id}
                id={`era-jump-${era.id}`}
                type="button"
                className={`era-btn ${isEraActive(era.id, era.year) ? 'active' : ''}`}
                onClick={() => onJumpEra(era.year)}
                title={`${formatYear(era.year)}: ${era.subtitle}`}
              >
                {era.label}
              </button>
            ))}
          </div>
        </div>

        <div className="timeline-control-row">
          <div className="playback-group">
            <button
              id="timeline-prev-year"
              type="button"
              className="step-btn"
              onClick={() => onYearChange(stepYear(year, -manualStep))}
              disabled={year <= MIN_YEAR}
              aria-label={`Step back ${manualStep} years`}
              title={`Step back ${manualStep} yrs (←)`}
            >
              <ChevronLeft size={16} />
            </button>

            <button
              id="timeline-play-toggle"
              type="button"
              className="play-btn"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause timeline playback' : 'Play timeline from current year'}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            >
              {isPlaying ? (
                <Pause size={16} fill="currentColor" />
              ) : (
                <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />
              )}
            </button>

            <button
              id="timeline-next-year"
              type="button"
              className="step-btn"
              onClick={() => onYearChange(stepYear(year, manualStep))}
              disabled={year >= MAX_YEAR}
              aria-label={`Step forward ${manualStep} years`}
              title={`Step forward ${manualStep} yrs (→)`}
            >
              <ChevronRight size={16} />
            </button>

            <button
              id="timeline-speed-btn"
              type="button"
              className="speed-btn"
              onClick={onCycleSpeed}
              aria-label={`Playback speed ${speed}x`}
              title="Change playback speed"
            >
              {speed}×
            </button>
          </div>

          <div className="slider-stage">
            <div className="slider-track-bg" aria-hidden="true" />
            <div
              className="slider-track-fill"
              style={{ width: `${pct}%` }}
              aria-hidden="true"
            />

            {events.map((evt) => {
              const evtPct = ((evt.year - MIN_YEAR) / span) * 100;
              const isNear = isEventNearYear(evt.year, year);
              const label = `${formatYear(evt.year)} — ${evt.title}`;
              return (
                <button
                  key={evt.id}
                  type="button"
                  className={`slider-event-pip ${isNear ? 'near' : ''}`}
                  style={{ left: `${evtPct}%` }}
                  onClick={() => onSelectEventFromTimeline(evt)}
                  aria-label={`Jump to ${label}`}
                  title={label}
                />
              );
            })}

            <input
              id="timeline-slider"
              className="timeline-input"
              type="range"
              min={MIN_YEAR}
              max={MAX_YEAR}
              step={1}
              value={year}
              onChange={(e) => onYearChange(normalizeYear(Number(e.target.value)))}
              aria-label="Year slider from 1800 BCE to 1947 CE"
            />

            <div className="slider-ticks" aria-hidden="true">
              {TIMELINE_TICKS.map((tick) => {
                const tickPct = ((tick - MIN_YEAR) / span) * 100;
                const edgeClass =
                  tick === MIN_YEAR ? 'edge-left' : tick === MAX_YEAR ? 'edge-right' : '';
                const mobileClass = MOBILE_TIMELINE_TICKS.has(tick) ? '' : 'mobile-hide';
                return (
                  <span
                    key={tick}
                    className={`slider-tick-label ${edgeClass} ${mobileClass}`}
                    style={{ left: `${tickPct}%` }}
                  >
                    {formatYearShort(tick)}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
