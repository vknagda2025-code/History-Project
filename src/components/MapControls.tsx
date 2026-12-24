import { Layers, Minus, Plus, RotateCcw, X } from 'lucide-react';
import type { PolityProperties } from '../types';

interface MapControlsProps {
  showModernStates: boolean;
  onToggleModernStates: () => void;
  showLegend: boolean;
  onToggleLegend: () => void;
  activePolities: PolityProperties[];
  onSelectPolity: (polity: PolityProperties) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
}

export function MapControls({
  showModernStates,
  onToggleModernStates,
  showLegend,
  onToggleLegend,
  activePolities,
  onSelectPolity,
  onZoomIn,
  onZoomOut,
  onResetView,
}: MapControlsProps) {
  // Deduplicate active polity groups for clean legend display
  const uniquePolities = activePolities.filter(
    (item, idx, arr) => arr.findIndex((p) => p.polity_group === item.polity_group) === idx,
  );

  return (
    <div className="map-controls">
      <div className="controls-bar">
        <button
          id="toggle-modern-states"
          type="button"
          role="switch"
          aria-checked={showModernStates}
          className={`parchment-panel toggle-chip ${showModernStates ? 'active' : ''}`}
          onClick={onToggleModernStates}
          title="Toggle modern Indian state boundaries for reference"
        >
          <span className="toggle-label-text">Modern States</span>
          <span className="toggle-label-short">States</span>
          <span className="toggle-switch" aria-hidden="true" />
        </button>

        <button
          id="toggle-legend"
          type="button"
          className={`parchment-panel icon-btn ${showLegend ? 'active' : ''}`}
          onClick={onToggleLegend}
          aria-label="Toggle map legend"
          aria-expanded={showLegend}
          title="Map legend & active polities"
        >
          <Layers size={17} />
        </button>
      </div>

      {showLegend && (
        <aside className="parchment-panel legend-popover" aria-label="Map Legend">
          <div className="legend-heading">
            <span>Active Polities</span>
            <button
              type="button"
              onClick={onToggleLegend}
              aria-label="Close legend"
              style={{ color: 'var(--ink-muted)', display: 'grid', placeItems: 'center' }}
            >
              <X size={13} />
            </button>
          </div>

          {uniquePolities.length > 0 ? (
            <ul className="legend-list">
              {uniquePolities.map((polity) => (
                <li key={polity.id}>
                  <button
                    type="button"
                    className="legend-item-btn"
                    onClick={() => onSelectPolity(polity)}
                  >
                    <span
                      className="legend-swatch"
                      style={{ backgroundColor: polity.color }}
                    />
                    <span className="legend-label">{polity.short_name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="legend-empty">No placeholder polities mapped for this year.</p>
          )}

          <div className="legend-divider" />

          <div className="legend-heading" style={{ marginBottom: 6 }}>
            <span>Historical Events</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="legend-event-row">
              <span className="legend-dot active" />
              <span>Active near current year</span>
            </div>
            <div className="legend-event-row">
              <span className="legend-dot past" />
              <span>Earlier event</span>
            </div>
            <div className="legend-event-row">
              <span className="legend-dot future" />
              <span>Later event</span>
            </div>
          </div>

          <p className="legend-disclaimer">
            Placeholder borders shown for prototype exploration. Tap any kingdom or marker for details.
          </p>
        </aside>
      )}

      <div className="parchment-panel zoom-stack" aria-label="Map zoom controls">
        <button
          id="map-zoom-in"
          type="button"
          className="icon-btn"
          onClick={onZoomIn}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Plus size={16} />
        </button>
        <button
          id="map-zoom-out"
          type="button"
          className="icon-btn"
          onClick={onZoomOut}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Minus size={16} />
        </button>
        <button
          id="map-reset-view"
          type="button"
          className="icon-btn"
          onClick={onResetView}
          aria-label="Reset view to Rajputana"
          title="Reset view to Rajputana"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  );
}
