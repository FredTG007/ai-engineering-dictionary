/** What window.visualViewport says about the part of the page on screen. */
export interface VisualViewportReading {
  height: number;
  /** How far the visible part has moved down the layout viewport, as when iOS slides the page up for the keyboard. */
  offsetTop: number;
  /** Above 1 while the reader has pinched in. */
  scale: number;
}

/** The custom properties the app shell is sized from (see `.app` in app/globals.css). */
export interface ViewportBox {
  "--viewport-top": string;
  "--viewport-height": string;
}

/** Pinch zoom moves the visual viewport over the page; the app should stay put rather than follow it. */
const ZOOMED_IN = 1.01;

/**
 * Pure: where the app shell should sit so it fills what is visible, or null
 * to leave it to the stylesheet's 100dvh (no visualViewport, or the reader
 * has pinched in).
 */
export function visibleViewportBox(reading: VisualViewportReading | null): ViewportBox | null {
  if (!reading || reading.scale > ZOOMED_IN || reading.height <= 0) return null;
  return { "--viewport-top": `${Math.max(0, Math.round(reading.offsetTop))}px`, "--viewport-height": `${Math.round(reading.height)}px` };
}
