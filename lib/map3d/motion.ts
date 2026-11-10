/**
 * The longest step an animation takes in one frame. Below this, animations
 * advance by the time that really passed, so a 0.7 s flight lasts 0.7 s at
 * 15 frames a second too. A longer gap is a stall (a backgrounded tab, a
 * blocked thread), and stepping over it whole would jump to the end.
 */
export const MAX_FRAME_SECONDS = 0.2;
/**
 * The scene only draws when asked, so the first frame of an animation that
 * starts from rest reports the whole idle time as its delta. That frame
 * counts as one ordinary frame instead.
 */
export const FIRST_FRAME_SECONDS = 1 / 60;
/** Closer than this to its target, a value is there. */
const SETTLED = 0.001;

/**
 * Pure: the time an animation should advance for a frame that took `delta`
 * seconds. `underway` is whether the animation was already moving on the
 * previous frame; if not, `delta` measures idleness rather than motion.
 */
export function frameSeconds(delta: number, underway = true): number {
  return Math.min(Math.max(delta, 0), underway ? MAX_FRAME_SECONDS : FIRST_FRAME_SECONDS);
}

/**
 * Pure: moves `current` towards `target` with an exponential ease that covers
 * about two thirds of the remaining way every `smoothTime` seconds, however
 * the `seconds` are cut into frames. It never overshoots and lands exactly
 * once it is close.
 */
export function glide(current: number, target: number, smoothTime: number, seconds: number): number {
  if (smoothTime <= 0) return target;
  const next = target + (current - target) * Math.exp(-Math.max(seconds, 0) / smoothTime);
  return Math.abs(target - next) < SETTLED ? target : next;
}

/** A value on a spring, and how fast it is moving. */
export interface SpringState {
  value: number;
  velocity: number;
}

/** How a spring behaves: `frequency` in radians a second (higher is quicker), `damping` below 1 (lower is bouncier). */
export interface SpringTuning {
  frequency: number;
  damping: number;
}

/**
 * Pure: where a damped spring pulling towards `target` is after `seconds`.
 * The answer is the exact solution rather than a sum of small steps, so it is
 * the same at any frame rate and cannot blow up on a long frame. It comes to
 * rest exactly on the target.
 */
export function stepSpring({ value, velocity }: SpringState, target: number, { frequency, damping }: SpringTuning, seconds: number): SpringState {
  const offset = value - target;
  const decay = damping * frequency;
  const swing = frequency * Math.sqrt(1 - damping * damping);
  const lead = (velocity + decay * offset) / swing;
  const envelope = Math.exp(-decay * Math.max(seconds, 0));
  const cos = Math.cos(swing * seconds);
  const sin = Math.sin(swing * seconds);
  const next = envelope * (offset * cos + lead * sin);
  const speed = envelope * ((lead * swing - decay * offset) * cos - (offset * swing + decay * lead) * sin);
  const atRest = Math.abs(next) < SETTLED && Math.abs(speed) < SETTLED * frequency;
  return atRest ? { value: target, velocity: 0 } : { value: target + next, velocity: speed };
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
