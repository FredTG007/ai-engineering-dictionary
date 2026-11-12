import type { Insets, Size } from "../map/viewport";
import { worldUnitsPerPixel, type CameraPose, type OrbitAngles } from "./cameraFraming";
import type { Vec3 } from "./types";

/** A selected station is read from where this many world units fit across the free part of the screen: the station and a few neighbours. */
const READING_SPAN = 14;
/** On a very wide screen that would be too close for comfort. */
export const MIN_READING_DISTANCE = 16;

/** Pure: how far the camera stands from a selected station, given the screen and what covers it. Narrow screens stand further back. */
export function readingDistance(view: Size, insets: Insets, fovDegrees: number): number {
  const freeWidth = Math.max(1, view.width - insets.left - insets.right);
  const unitsAcrossAtDistanceOne = worldUnitsPerPixel(1, fovDegrees, view.height) * freeWidth;
  return Math.max(MIN_READING_DISTANCE, READING_SPAN / unitsAcrossAtDistanceOne);
}
/** The camera stays this far above the highest thing in the scene, so it never ends up inside it. */
export const CLEARANCE = 1.2;

interface StationPoseLimits {
  /** Height of the highest thing in the scene. */
  ceiling: number;
  /** The steepest the camera may look down (0 is top-down). */
  minPolar: number;
  /** See `readingDistance`. */
  reading: number;
}

/**
 * Pure: the pose for reading a station. The camera keeps its bearing, comes
 * no closer than the reading distance, and tips up only as far as needed to
 * stay clear above everything in the scene.
 */
export function stationPose(station: Vec3, current: OrbitAngles & { distance: number }, { ceiling, minPolar, reading }: StationPoseLimits): CameraPose {
  const headroom = ceiling + CLEARANCE - station.y;
  const distance = Math.max(Math.min(current.distance, reading), headroom / Math.cos(minPolar));
  const steepestClear = Math.acos(Math.min(1, Math.max(0, headroom / distance)));
  return { target: station, distance, azimuth: current.azimuth, polar: Math.max(minPolar, Math.min(current.polar, steepestClear)) };
}
