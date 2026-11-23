import type { Insets, Size } from "../map/viewport";
import { cameraBasis, cameraPosition, type CameraBasis, type CameraPose } from "./cameraFraming";
import { CLEARANCE } from "./stationPose";
import type { Vec3 } from "./types";

const DEGREES = Math.PI / 180;
/** The station being read may slide this share of the way from the free area's middle to its edge, no further, so it stays clearly in view. */
const MAX_SLIDE_SHARE = 0.45;

/** Where the scene's points land across the free area, as tangents of the view angle from its middle: the lowest and highest, across and up. */
export interface Spread {
  low: number;
  high: number;
}

/**
 * Pure: slides a pose for reading a station across the screen, keeping its
 * angles and distance, so the scene around the station fills the area the
 * chrome leaves free. A station at the edge of the scene, read from the
 * middle of a phone, leaves half the screen empty sky on its outer side;
 * this pans that half back over the scene, moving the station off-centre by
 * at most `MAX_SLIDE_SHARE` of the way to the edge. Where the scene already
 * spills over both sides the pose is left alone. The camera never drops
 * below the clearance over the scene's highest point.
 */
export function fillFreeArea(pose: CameraPose, points: Vec3[], view: Size, insets: Insets, fovDegrees: number, ceiling: number): CameraPose {
  const basis = cameraBasis(pose);
  const reach = freeReach(view, insets, fovDegrees);
  const seen = points.map((point) => onScreen(point, pose, basis)).filter((point) => point !== null);
  const across = spreadOf(seen.filter((point) => Math.abs(point.up) <= reach.y).map((point) => point.right));
  const upwards = spreadOf(seen.filter((point) => Math.abs(point.right) <= reach.x).map((point) => point.up));
  const right = slideToFill(across, reach.x);
  const up = Math.min(slideToFill(upwards, reach.y), headroomSlide(pose, basis, ceiling));
  return { ...pose, target: shifted(pose.target, basis, right * pose.distance, up * pose.distance) };
}

/**
 * Pure: how far to move the picture (in view-angle tangents, positive is up
 * or right) to fill a free area reaching `reach` either side of its middle.
 * Content that fits is centred; content that spills over one side only is
 * pulled in until either the empty side fills or the spill is gone.
 */
export function slideToFill({ low, high }: Spread, reach: number): number {
  const spaceAbove = reach - high;
  const spaceBelow = reach + low;
  const limit = MAX_SLIDE_SHARE * reach;
  let slide = 0;
  if (spaceAbove >= 0 && spaceBelow >= 0) slide = (spaceAbove - spaceBelow) / 2;
  else if (spaceAbove > 0) slide = Math.min(spaceAbove, -spaceBelow);
  else if (spaceBelow > 0) slide = -Math.min(spaceBelow, -spaceAbove);
  return Math.max(-limit, Math.min(limit, slide));
}

/** Moving the picture up lowers the camera; this is the most it may move before the camera would come down into the scene. Moving it down is never limited. */
function headroomSlide(pose: CameraPose, basis: CameraBasis, ceiling: number): number {
  if (basis.up.y <= 0) return Number.POSITIVE_INFINITY;
  const spareHeight = cameraPosition(pose).y - (ceiling + CLEARANCE);
  return Math.max(0, spareHeight / (basis.up.y * pose.distance));
}

function freeReach(view: Size, insets: Insets, fovDegrees: number): { x: number; y: number } {
  const tangentPerPixel = Math.tan((fovDegrees * DEGREES) / 2) / (view.height / 2);
  return {
    x: (Math.max(1, view.width - insets.left - insets.right) / 2) * tangentPerPixel,
    y: (Math.max(1, view.height - insets.top - insets.bottom) / 2) * tangentPerPixel,
  };
}

/** Where a point lands, as view-angle tangents from the middle of the picture; null behind the camera. */
function onScreen(point: Vec3, { target, distance }: CameraPose, { right, up, back }: CameraBasis): { right: number; up: number } | null {
  const offset = { x: point.x - target.x, y: point.y - target.y, z: point.z - target.z };
  const depth = distance - dot(offset, back);
  if (depth <= 0) return null;
  return { right: dot(offset, right) / depth, up: dot(offset, up) / depth };
}

/** The station itself sits in the middle, so the spread always includes it. */
function spreadOf(values: number[]): Spread {
  return { low: Math.min(0, ...values), high: Math.max(0, ...values) };
}

/** The target moves the opposite way to the picture. */
function shifted(target: Vec3, { right, up }: CameraBasis, byRight: number, byUp: number): Vec3 {
  return {
    x: target.x - right.x * byRight - up.x * byUp,
    y: target.y - right.y * byRight - up.y * byUp,
    z: target.z - right.z * byRight - up.z * byUp,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
