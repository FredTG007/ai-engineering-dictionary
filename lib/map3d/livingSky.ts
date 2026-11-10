import { seededRandom } from "./seededRandom";
import type { SceneExtent, Vec3 } from "./types";

const FULL_TURN = 2 * Math.PI;
/** The sky's dust is the same on every visit. */
const SKY_SEED = 0x51a7;
/** Loose dust reaches this far past the constellation, and this far above and below its plane (shares of its radius). */
const SKY_REACH = 1.3;
const SKY_DEPTH = 0.3;
const MIN_MOTE_SIZE = 0.1;
const MAX_MOTE_SIZE = 0.26;
/** Dust wanders this far from its place, and is back where it started after one loop. */
const DRIFT_REACH = 0.5;
export const DRIFT_LOOP_SECONDS = 240;
const MIN_DRIFT_CYCLES = 3;
const DRIFT_CYCLE_CHOICES = 3;
/** Twinkling takes off up to this share of a mote's brightness, a few seconds a cycle. */
const TWINKLE_DEPTH = 0.55;
export const TWINKLE_LOOP_SECONDS = 24;
const MIN_TWINKLE_CYCLES = 4;
const TWINKLE_CYCLE_CHOICES = 6;

/** A speck of dust: where it rests, its size in world units, and a phase that sets it apart from its neighbours. */
export interface SkyMote {
  home: Vec3;
  size: number;
  /** An angle from 0 to a full turn. */
  phase: number;
}

/** Pure: `count` motes scattered through a flat disc of sky around the scene; the same every time. */
export function scatterMotes(extent: SceneExtent, count: number, seed = SKY_SEED): SkyMote[] {
  const random = seededRandom(seed);
  return Array.from({ length: count }, () => {
    const bearing = random() * FULL_TURN;
    const reach = extent.radius * SKY_REACH * Math.sqrt(random());
    const home = {
      x: extent.centre.x + reach * Math.cos(bearing),
      y: extent.centre.y + extent.radius * SKY_DEPTH * (2 * random() - 1),
      z: extent.centre.z + reach * Math.sin(bearing),
    };
    return { home, size: MIN_MOTE_SIZE + (MAX_MOTE_SIZE - MIN_MOTE_SIZE) * random(), phase: random() * FULL_TURN };
  });
}

/** Pure: gives points that already have a place (a cluster's dust) a size and a phase; the same every time. */
export function motesAt(points: readonly Vec3[], seed: number): SkyMote[] {
  const random = seededRandom(seed);
  return points.map((home) => ({ home, size: MIN_MOTE_SIZE + (MAX_MOTE_SIZE - MIN_MOTE_SIZE) * random(), phase: random() * FULL_TURN }));
}

/**
 * Pure: how far a mote has wandered from its place `seconds` in. Each axis
 * swings a whole number of times per loop, so the drift repeats exactly.
 * With no time (`null`, for readers who asked for less motion) it stays put.
 */
export function driftOffset(phase: number, seconds: number | null): Vec3 {
  if (seconds === null) return { x: 0, y: 0, z: 0 };
  const turn = (seconds / DRIFT_LOOP_SECONDS) * FULL_TURN;
  const cycles = MIN_DRIFT_CYCLES + choice(phase, DRIFT_CYCLE_CHOICES);
  return {
    x: DRIFT_REACH * Math.sin(cycles * turn + phase),
    y: DRIFT_REACH * 0.5 * Math.sin((cycles + 1) * turn + 1.7 * phase),
    z: DRIFT_REACH * Math.cos((cycles + 2) * turn + 2.3 * phase),
  };
}

/** Pure: the share of its brightness a mote shows `seconds` in, from 1 down to a dimmer low; steady at the middle with no time. */
export function twinkle(phase: number, seconds: number | null): number {
  return 1 - TWINKLE_DEPTH * wave(phase, seconds, TWINKLE_LOOP_SECONDS, MIN_TWINKLE_CYCLES + choice(phase, TWINKLE_CYCLE_CHOICES));
}

/** How far the reader has got with a term. */
export type StarProgress = "unvisited" | "visited" | "learned";

/** Pure: learned wins over visited. */
export function starProgress(slug: string, visited: ReadonlySet<string>, learned: ReadonlySet<string>): StarProgress {
  if (learned.has(slug)) return "learned";
  return visited.has(slug) ? "visited" : "unvisited";
}

/** The soft halo behind a star. */
export interface StarGlow {
  /** Radius of the halo, in marker radii. */
  reach: number;
  /** Opacity at its centre. */
  strength: number;
}

/** A star not yet opened only shimmers: a faint halo that comes and goes every few seconds. */
const SHIMMER = { reach: 2.4, low: 0.05, high: 0.2 };
const SHIMMER_LOOP_SECONDS = 42;
const MIN_SHIMMER_CYCLES = 5;
const SHIMMER_CYCLE_CHOICES = 4;
/** Visited and learned stars keep a steady glow that only breathes a little, the learned one larger and stronger. */
const STEADY: Record<Exclude<StarProgress, "unvisited">, { reach: number; strength: number }> = {
  visited: { reach: 3.2, strength: 0.42 },
  learned: { reach: 4.2, strength: 0.62 },
};
const BREATH_DEPTH = 0.08;
const BREATH_LOOP_SECONDS = 36;
const BREATH_CYCLES = 3;

/** Pure: the halo of a star `seconds` in. With no time it holds still at its middle value. */
export function starGlow(progress: StarProgress, phase: number, seconds: number | null): StarGlow {
  if (progress === "unvisited") {
    const pulse = wave(phase, seconds, SHIMMER_LOOP_SECONDS, MIN_SHIMMER_CYCLES + choice(phase, SHIMMER_CYCLE_CHOICES));
    return { reach: SHIMMER.reach, strength: SHIMMER.low + (SHIMMER.high - SHIMMER.low) * pulse };
  }
  const { reach, strength } = STEADY[progress];
  return { reach, strength: strength * (1 - BREATH_DEPTH * wave(phase, seconds, BREATH_LOOP_SECONDS, BREATH_CYCLES)) };
}

/** A smooth wave from 0 to 1 that fits `cycles` whole swings into each loop; one half with no time. */
function wave(phase: number, seconds: number | null, loopSeconds: number, cycles: number): number {
  if (seconds === null) return 0.5;
  return 0.5 + 0.5 * Math.sin(cycles * (seconds / loopSeconds) * FULL_TURN + phase);
}

/** Turns a phase into one of `choices` whole numbers, so neighbours keep different rhythms. */
function choice(phase: number, choices: number): number {
  return Math.min(choices - 1, Math.floor((phase / FULL_TURN) * choices));
}
