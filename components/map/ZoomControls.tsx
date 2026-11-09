interface ZoomControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  /** What the third button does, in words. */
  fitLabel?: string;
}

export function ZoomControls({ onZoomIn, onZoomOut, onFit, fitLabel = "Show the whole map" }: ZoomControlsProps) {
  return (
    <div className="zoom-controls" role="group" aria-label="Map zoom">
      <button type="button" className="ink-button" onClick={onZoomIn} aria-label="Zoom in">
        +
      </button>
      <button type="button" className="ink-button" onClick={onZoomOut} aria-label="Zoom out">
        −
      </button>
      <button type="button" className="ink-button zoom-controls__fit" onClick={onFit} aria-label={fitLabel} title={fitLabel}>
        ⤢
      </button>
    </div>
  );
}
