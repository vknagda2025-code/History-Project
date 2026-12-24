import { Calendar, Crown, Landmark, MapPin, Navigation, Users, X } from 'lucide-react';
import { EVENT_TYPE_LABELS, TERRITORY_TYPE_LABELS, formatYear } from '../data/eras';
import type { Selection } from '../types';

interface InfoPanelProps {
  selection: Selection;
  currentYear: number;
  onClose: () => void;
  onJumpToYear: (year: number) => void;
}

export function InfoPanel({ selection, currentYear, onClose, onJumpToYear }: InfoPanelProps) {
  const isOpen = selection !== null;

  return (
    <aside
      id="info-panel"
      className={`parchment-panel info-panel ${isOpen ? 'open' : ''}`}
      aria-label="Historical details panel"
      aria-hidden={!isOpen}
    >
      {selection?.kind === 'polity' && (() => {
        const p = selection.data;
        const typeLabel = TERRITORY_TYPE_LABELS[p.territory_type] ?? p.territory_type;
        return (
          <>
            <div className="info-panel-accent" style={{ backgroundColor: p.color }} />
            <div className="info-panel-body">
              <div className="info-header">
                <div>
                  <div className="info-eyebrow">
                    <span className="info-eyebrow-swatch" style={{ backgroundColor: p.color }} />
                    <span>{typeLabel} · {p.era}</span>
                  </div>
                  <h2 className="info-title">{p.name}</h2>
                </div>
                <button
                  id="info-panel-close"
                  type="button"
                  className="info-close-btn"
                  onClick={onClose}
                  aria-label="Close details panel"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="info-meta-grid">
                <div className="info-meta-item">
                  <Crown size={14} className="info-meta-icon" />
                  <div>
                    <span className="info-meta-label">Ruler / Leadership</span>
                    <span className="info-meta-value">{p.ruler}</span>
                  </div>
                </div>
                <div className="info-meta-item">
                  <Landmark size={14} className="info-meta-icon" />
                  <div>
                    <span className="info-meta-label">Capital</span>
                    <span className="info-meta-value">{p.capital}</span>
                  </div>
                </div>
                <div className="info-meta-item">
                  <Calendar size={14} className="info-meta-icon" />
                  <div>
                    <span className="info-meta-label">Phase Span</span>
                    <span className="info-meta-value">
                      {formatYear(p.start_year)} – {formatYear(p.end_year)}
                    </span>
                  </div>
                </div>
              </div>

              <p className="info-summary">{p.summary}</p>

              {currentYear !== p.peak_year && (
                <button
                  type="button"
                  className="info-action-btn"
                  onClick={() => onJumpToYear(p.peak_year)}
                >
                  <Navigation size={13} />
                  <span>Jump to Peak ({formatYear(p.peak_year)})</span>
                </button>
              )}

              <p className="info-placeholder-note">
                {p.source
                  ? `Source: ${p.source}. Polygon geometry is simplified for interactive mapping.`
                  : 'Territorial bounds shown are simplified starter placeholders from /data/polities.geojson.'}
              </p>
            </div>
          </>
        );
      })()}

      {selection?.kind === 'event' && (() => {
        const evt = selection.data;
        const typeLabel = EVENT_TYPE_LABELS[evt.type] ?? evt.type;
        return (
          <>
            <div
              className="info-panel-accent"
              style={{ backgroundColor: 'var(--seal-crimson)' }}
            />
            <div className="info-panel-body">
              <div className="info-header">
                <div>
                  <div className="info-eyebrow" style={{ color: 'var(--seal-crimson)' }}>
                    <span>{typeLabel} · {formatYear(evt.year)}</span>
                  </div>
                  <h2 className="info-title">{evt.title}</h2>
                </div>
                <button
                  id="info-panel-close"
                  type="button"
                  className="info-close-btn"
                  onClick={onClose}
                  aria-label="Close details panel"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="info-meta-grid">
                <div className="info-meta-item">
                  <Calendar size={14} className="info-meta-icon" />
                  <div>
                    <span className="info-meta-label">Date</span>
                    <span className="info-meta-value">{evt.date_label}</span>
                  </div>
                </div>
                <div className="info-meta-item">
                  <MapPin size={14} className="info-meta-icon" />
                  <div>
                    <span className="info-meta-label">Location</span>
                    <span className="info-meta-value">
                      {evt.location} ({evt.lat.toFixed(2)}°N, {evt.lon.toFixed(2)}°E)
                    </span>
                  </div>
                </div>
                {evt.key_figures.length > 0 && (
                  <div className="info-meta-item">
                    <Users size={14} className="info-meta-icon" />
                    <div>
                      <span className="info-meta-label">Key Figures</span>
                      <span className="info-meta-value">{evt.key_figures.join(' · ')}</span>
                    </div>
                  </div>
                )}
              </div>

              <p className="info-summary">{evt.summary}</p>

              {evt.polities.length > 0 && (
                <div className="info-tags">
                  {evt.polities.map((name) => (
                    <span key={name} className="info-tag">
                      {name}
                    </span>
                  ))}
                </div>
              )}

              {currentYear !== evt.year && (
                <button
                  type="button"
                  className="info-action-btn"
                  onClick={() => onJumpToYear(evt.year)}
                >
                  <Navigation size={13} />
                  <span>Jump Timeline to {formatYear(evt.year)}</span>
                </button>
              )}

              {evt.source && (
                <p className="info-placeholder-note">Source: {evt.source}</p>
              )}
            </div>
          </>
        );
      })()}
    </aside>
  );
}
