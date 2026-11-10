import type { Insets, Size } from "../map/viewport";
import type { Vec3 } from "./types";

const DEGREES = Math.PI / 180;

/** A long lens: little perspective distortion, so the decks read like a diagram. */
export const CAMERA_FOV = 35;

/** World units covered by one screen pixel at `distance` from a perspective camera. */
export function worldUnitsPerPixel(distance: number, fovDegrees: number, viewHeight: number): number {
  return (2 * distance * Math.tan((fovDegrees * DEGREES) / 2)) / viewHeight;
}

/**
 * Pure: where the middle of the area the overlays leave free sits, in pixels
 * from the middle of the screen (x right, y down). The camera's lens is
 * shifted by this much so that what it looks at lands there.
 */
export function freeAreaCentre(insets: Insets): { x: number; y: number } {
  return { x: (insets.left - insets.right) / 2, y: (insets.top - insets.bottom) / 2 };
}

/** Where an orbiting camera stands: `azimuth` around the vertical axis (0 looks north), `polar` down from it (0 is top-down). */
export interface OrbitAngles {
  azimuth: number;
  polar: number;
}

/** A full camera placement: orbiting `target` from `distance` away. */
export interface CameraPose extends OrbitAngles {
  target: Vec3;
  distance: number;
}

/** Each pass re-centres the silhouette and fits it again; the last one only fits, so nothing ends up outside. */
/** Pixels kept free inside the edges of the framed area, across and down. */
export interface FramingRoom {
  x: number;
  y: number;
}

const NO_ROOM: FramingRoom = { x: 0, y: 0 };

const FRAMING_PASSES = 5;

/**
 * Pure: the closest pose at the given angles that keeps every point inside
 * the area the overlays leave free, `room` pixels from its edges, with the
 * points' silhouette centred in it. The lens is assumed shifted to the free
 * area's centre (see `freeAreaCentre`).
 */
export function frameToFit(points: Vec3[], angles: OrbitAngles, view: Size, insets: Insets, fovDegrees: number, room: FramingRoom = NO_ROOM): CameraPose {
  const basis = cameraBasis(angles);
  const reach = freeReach(view, insets, fovDegrees, room);
  let target = boxCentre(points);
  let distance = 0;
  for (let pass = 0; pass < FRAMING_PASSES; pass++) {
    const seen = points.map((point) => inCameraSpace(point, target, basis));
    distance = Math.max(...seen.map((point) => point.towards + Math.max(Math.abs(point.right) / reach.x, Math.abs(point.up) / reach.y)));
    if (pass === FRAMING_PASSES - 1) break;
    const across = seen.map((point) => point.right / (distance - point.towards));
    const upwards = seen.map((point) => point.up / (distance - point.towards));
    const shiftRight = ((Math.min(...across) + Math.max(...across)) / 2) * distance;
    const shiftUp = ((Math.min(...upwards) + Math.max(...upwards)) / 2) * distance;
    target = add(target, basis.right, shiftRight, basis.up, shiftUp);
  }
  return { ...angles, target, distance };
}

/** Pure: where the camera of a pose is. */
export function cameraPosition({ target, distance, azimuth, polar }: CameraPose): Vec3 {
  const { back } = cameraBasis({ azimuth, polar });
  return { x: target.x + back.x * distance, y: target.y + back.y * distance, z: target.z + back.z * distance };
}

export interface CameraBasis {
  right: Vec3;
  up: Vec3;
  /** From the target towards the camera. */
  back: Vec3;
}

/** Pure: which way is right, up and back for a camera at the given angles. */
export function cameraBasis({ azimuth, polar }: OrbitAngles): CameraBasis {
  const back = { x: Math.sin(polar) * Math.sin(azimuth), y: Math.cos(polar), z: Math.sin(polar) * Math.cos(azimuth) };
  const right = { x: Math.cos(azimuth), y: 0, z: -Math.sin(azimuth) };
  const up = { x: back.y * right.z - back.z * right.y, y: back.z * right.x - back.x * right.z, z: back.x * right.y - back.y * right.x };
  return { right, up, back };
}

/** Half the free area's width and height, as tangents of the view angle. */
function freeReach(view: Size, insets: Insets, fovDegrees: number, room: FramingRoom): { x: number; y: number } {
  const tangentPerPixel = Math.tan((fovDegrees * DEGREES) / 2) / (view.height / 2);
  return {
    x: Math.max(1, (view.width - insets.left - insets.right) / 2 - room.x) * tangentPerPixel,
    y: Math.max(1, (view.height - insets.top - insets.bottom) / 2 - room.y) * tangentPerPixel,
  };
}

function inCameraSpace(point: Vec3, target: Vec3, { right, up, back }: CameraBasis): { right: number; up: number; towards: number } {
  const offset = { x: point.x - target.x, y: point.y - target.y, z: point.z - target.z };
  return { right: dot(offset, right), up: dot(offset, up), towards: dot(offset, back) };
}

function boxCentre(points: Vec3[]): Vec3 {
  const middle = (axis: keyof Vec3) => (Math.min(...points.map((point) => point[axis])) + Math.max(...points.map((point) => point[axis]))) / 2;
  return { x: middle("x"), y: middle("y"), z: middle("z") };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function add(origin: Vec3, a: Vec3, byA: number, b: Vec3, byB: number): Vec3 {
  return { x: origin.x + a.x * byA + b.x * byB, y: origin.y + a.y * byA + b.y * byB, z: origin.z + a.z * byA + b.z * byB };
}
