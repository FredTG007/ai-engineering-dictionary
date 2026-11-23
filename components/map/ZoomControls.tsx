interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  /** What the fit button does, in words. */
  fitLabel?: string;
  /** Clears the zoom and the selected term; omitted where the view has no reset. */
  onResetView?: () => void;
}

export function ZoomControls({ onZoomIn, onZoomOut, onFit, fitLabel = "Show the whole map", onResetView }: ZoomControlsProps) {
  return (
    <div className="zoom-controls" role="group" aria-label="Map controls">
      <button type="button" className="ink-button" onClick={onZoomIn} aria-label="Zoom in">
        +
      </button>
      <button type="button" className="ink-button" onClick={onZoomOut} aria-label="Zoom out">
        −
      </button>
      <button type="button" className="ink-button zoom-controls__fit" onClick={onFit} aria-label={fitLabel} title={fitLabel}>
        ⤢
      </button>
      {onResetView && (
        <button type="button" className="ink-button ink-button--label" onClick={onResetView} title="Reset view">
          Reset view
        </button>
      )}
    </div>
  );
}
