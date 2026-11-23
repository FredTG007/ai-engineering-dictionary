const STORAGE_KEY = "aied:3d-intro";
const SEEN = "seen";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * True the first time the 3D map is opened in this browser, and only then,
 * so the opening reveal plays once. Readers who prefer reduced motion never
 * get it. Client-only: reads localStorage.
 */
export function takeFirstVisit(): boolean {
  if (window.matchMedia(REDUCED_MOTION).matches) return false;
  const first = window.localStorage.getItem(STORAGE_KEY) !== SEEN;
  window.localStorage.setItem(STORAGE_KEY, SEEN);
  return first;
}
