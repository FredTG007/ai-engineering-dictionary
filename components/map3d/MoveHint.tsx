"use client";

import { useCoarsePointer } from "@/hooks/useCoarsePointer";

const MOUSE_HINT = "Drag to orbit · scroll or pinch to zoom · right-drag or two fingers to pan · tap a station to read it";
const TOUCH_HINT = "Drag to orbit · pinch to zoom · two fingers to pan · tap a station to read it";

/** A one-time note on how to move around the 3D map, worded for fingers or a mouse. Client-only. */
export function MoveHint({ onDismiss }: { onDismiss: () => void }) {
  const touch = useCoarsePointer();
  return (
    <aside className="map-note move-hint" aria-label="How to move around the map">
      <p className="map-note__text">{touch ? TOUCH_HINT : MOUSE_HINT}</p>
      <button type="button" className="map-note__dismiss" onClick={onDismiss} aria-label="Dismiss the hint">
        ×
      </button>
    </aside>
  );
}
