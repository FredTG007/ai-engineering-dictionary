import type { Point } from "../map/types";
import type { Size } from "../map/viewport";
import { cameraBasis, cameraPosition, type CameraPose } from "./cameraFraming";
import type { Vec3 } from "./types";

/** At full lean the camera stands this share of its distance to one side: a degree or two of turn. */
const PARALLAX_SHARE = 0.03;
/** Tilting the device this many degrees from how it was first held is a full lean. */
const TILT_RANGE_DEGREES = 18;

/** A hand never holds a phone quite still; a change of lean smaller than this is tremor, not a tilt. */
const TREMOR = 0.02;

export const NO_LEAN: Point = { x: 0, y: 0 };

/** Pure: how far the pointer is from the middle of the view, from -1 to 1 each way (x right, y down). */
export function pointerLean(pointer: Point, view: Size): Point {
  return { x: clampUnit((2 * pointer.x) / Math.max(1, view.width) - 1), y: clampUnit((2 * pointer.y) / Math.max(1, view.height) - 1) };
}

/** How a device is held, in degrees: `beta` front to back, `gamma` left to right. */
export interface DeviceTilt {
  beta: number;
  gamma: number;
}

/** Pure: how far the device is tilted from `rest` (how it was held when tilting began), from -1 to 1 each way. */
export function tiltLean(tilt: DeviceTilt, rest: DeviceTilt): Point {
  return { x: clampUnit((tilt.gamma - rest.gamma) / TILT_RANGE_DEGREES), y: clampUnit((tilt.beta - rest.beta) / TILT_RANGE_DEGREES) };
}

/** Pure: the lean to act on, given the one in use and a new reading: the new one if it differs enough to be meant, otherwise the old. */
export function steadiedLean(current: Point, reading: Point): Point {
  return Math.abs(reading.x - current.x) < TREMOR && Math.abs(reading.y - current.y) < TREMOR ? current : reading;
}

/**
 * Pure: where the camera of `pose` stands when the reader leans by `lean`.
 * It steps sideways and up across its own line of sight, in proportion to
 * its distance, and keeps looking at the pose's target, so near things shift
 * against far ones. Leaning right moves the camera right; leaning down
 * (y positive) moves it down.
 */
export function leanedCameraPosition(pose: CameraPose, lean: Point): Vec3 {
  const { right, up } = cameraBasis(pose);
  const from = cameraPosition(pose);
  const across = lean.x * pose.distance * PARALLAX_SHARE;
  const upwards = -lean.y * pose.distance * PARALLAX_SHARE;
  return { x: from.x + right.x * across + up.x * upwards, y: from.y + right.y * across + up.y * upwards, z: from.z + right.z * across + up.z * upwards };
}

/** What the page knows about a device's tilt sensor. */
export interface TiltEnvironment {
  /** The browser has orientation events at all. */
  supported: boolean;
  /** The page is served securely; sensors are withheld otherwise. */
  secureContext: boolean;
  /** A phone or tablet; a desktop uses the mouse instead. */
  coarsePointer: boolean;
  /** The browser hands out tilt only after asking the reader (iOS). */
  needsPermission: boolean;
  /** The reader already said no on an earlier visit. */
  declined: boolean;
  reducedMotion: boolean;
}

/** Tilt is read straight away, offered behind one button, or left alone. */
export type TiltAccess = "on" | "ask" | "off";

/** Pure: whether to use the tilt sensor, ask for it once, or skip it. */
export function tiltAccess({ supported, secureContext, coarsePointer, needsPermission, declined, reducedMotion }: TiltEnvironment): TiltAccess {
  if (!supported || !secureContext || !coarsePointer || reducedMotion) return "off";
  if (!needsPermission) return "on";
  return declined ? "off" : "ask";
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(-1, value));
}
