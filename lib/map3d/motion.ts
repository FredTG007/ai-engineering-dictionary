/**
 * The scene only draws when asked, so the first frame after a pause reports
 * the whole pause as its delta. Animations step by at most this much, which
 * makes them start smoothly instead of jumping to their end.
 */
export const MAX_FRAME_SECONDS = 1 / 20;
/** Closer than this to its target, a value is there. */
const SETTLED = 0.001;

/** Pure: the time an animation should advance for a frame that took `delta` seconds. */
export function frameSeconds(delta: number): number {
  return Math.min(Math.max(delta, 0), MAX_FRAME_SECONDS);
}

/**
 * Pure: moves `current` towards `target` with an exponential ease that covers
 * about two thirds of the remaining way every `smoothTime` seconds, at any
 * frame rate. It never overshoots and lands exactly once it is close.
 */
export function glide(current: number, target: number, smoothTime: number, delta: number): number {
  if (smoothTime <= 0) return target;
  const next = target + (current - target) * Math.exp(-frameSeconds(delta) / smoothTime);
  return Math.abs(target - next) < SETTLED ? target : next;
}

/** Pure: slow start, slow finish, for `t` from 0 to 1. */
export function easeInOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped < 0.5 ? 4 * clamped ** 3 : 1 - (-2 * clamped + 2) ** 3 / 2;
}

/** Pure: fast start, slow finish, for `t` from 0 to 1. */
export function easeOutCubic(t: number): number {
  return 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
}
