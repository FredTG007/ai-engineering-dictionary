/**
 * Whether frames are coming too slowly, judged from the gaps between them.
 * The map draws on demand, so a long gap is usually just nothing moving;
 * only gaps short enough to be part of an animation (a flight, a drag, the
 * sky's drift) count.
 */

/** Longer than this between two frames is idle time, not a slow frame. */
const IDLE_GAP_MS = 250;
/** A sustained rate under this many frames a second is struggling. The sky asks for 20–30, so a device keeping up with it never trips this. */
const STRUGGLING_FPS = 16;
/** How many gaps are judged together, so one hitch does not count. */
export const FRAME_SAMPLE = 40;

/** Pure: keeps the most recent animation gaps, dropping idle ones. */
export function recordGap(gaps: readonly number[], gapMs: number): number[] {
  if (gapMs <= 0 || gapMs > IDLE_GAP_MS) return [...gaps];
  return [...gaps, gapMs].slice(-FRAME_SAMPLE);
}

/** Pure: with a full sample, is the typical (median) gap longer than a struggling frame? */
export function isStruggling(gaps: readonly number[]): boolean {
  if (gaps.length < FRAME_SAMPLE) return false;
  const sorted = [...gaps].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] > 1000 / STRUGGLING_FPS;
}
