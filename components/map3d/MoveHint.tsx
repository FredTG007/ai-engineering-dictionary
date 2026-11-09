"use client";

import { useState } from "react";

const STORAGE_KEY = "aied:3d-hint";
const DISMISSED = "dismissed";

/** A one-time note on how to move around the 3D map. Client-only: it reads localStorage as it mounts. */
export function MoveHint() {
  const [open, setOpen] = useState(() => window.localStorage.getItem(STORAGE_KEY) !== DISMISSED);
  if (!open) return null;

  const dismiss = () => {
    window.localStorage.setItem(STORAGE_KEY, DISMISSED);
    setOpen(false);
  };

  return (
    <aside className="map-note move-hint" aria-label="How to move around the map">
      <p className="map-note__text">
        Drag to orbit · scroll or pinch to zoom · right-drag or two fingers to pan · tap a station to read it
      </p>
      <button type="button" className="map-note__dismiss" onClick={dismiss} aria-label="Dismiss the hint">
        ×
      </button>
    </aside>
  );
}
