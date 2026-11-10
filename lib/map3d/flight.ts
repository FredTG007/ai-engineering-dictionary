import type { CameraPose } from "./cameraFraming";
import { easeInOutCubic } from "./motion";
import type { Vec3 } from "./types";

/** A short hop takes this long; longer journeys take longer, up to the maximum. */
const MIN_FLIGHT_SECONDS = 0.7;
const MAX_FLIGHT_SECONDS = 1.15;
/** Mid-flight the camera pulls back by this share of the ground it covers… */
const LIFT_PER_UNIT_TRAVELLED = 0.22;
/** …but never by more than this share of its distance, so the lift stays gentle. */
const MAX_LIFT_SHARE = 0.1;
/** Journeys shorter than this (in units of the camera's distance) count as a short hop. */
const LONG_JOURNEY = 2;
const FULL_TURN = 2 * Math.PI;

/** Pure: how long a flight between two poses should take, in seconds. */
export function flightSeconds(from: CameraPose, to: CameraPose): number {
  const scale = Math.max(from.distance, to.distance, 1e-6);
  const travelled = separation(from.target, to.target) / scale;
  const zoomed = Math.abs(Math.log(to.distance / from.distance));
  const turned = Math.abs(shortestTurn(from.azimuth, to.azimuth)) + Math.abs(to.polar - from.polar);
  const effort = Math.min(1, (travelled + zoomed + turned) / LONG_JOURNEY);
  return MIN_FLIGHT_SECONDS + (MAX_FLIGHT_SECONDS - MIN_FLIGHT_SECONDS) * effort;
}

/**
 * Pure: the camera's pose `progress` (0 to 1) of the way through a flight.
 * Everything eases in and out together. The zoom is blended as a ratio, which
 * looks even, and the camera lifts slightly in the middle of a sideways
 * journey before settling, so it arcs over the scene rather than skating
 * across it. It turns the short way round.
 */
export function poseAlongFlight(from: CameraPose, to: CameraPose, progress: number): CameraPose {
  const eased = easeInOutCubic(progress);
  const cruise = from.distance * (to.distance / from.distance) ** eased;
  const lift = Math.min(separation(from.target, to.target) * LIFT_PER_UNIT_TRAVELLED, Math.max(from.distance, to.distance) * MAX_LIFT_SHARE);
  return {
    target: mix(from.target, to.target, eased),
    distance: cruise + lift * Math.sin(Math.PI * eased),
    azimuth: from.azimuth + shortestTurn(from.azimuth, to.azimuth) * eased,
    polar: from.polar + (to.polar - from.polar) * eased,
  };
}

/** Pure: the signed angle from `from` to `to`, going the short way round. */
export function shortestTurn(from: number, to: number): number {
  const turn = (to - from) % FULL_TURN;
  if (turn > Math.PI) return turn - FULL_TURN;
  if (turn < -Math.PI) return turn + FULL_TURN;
  return turn;
}

function separation(a: Vec3, b: Vec3): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}

function mix(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}
