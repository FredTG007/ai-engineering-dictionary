import type { Insets, Size } from "../map/viewport";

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

/** Pure: the distance from which a sphere of `radius` just fits inside the area the overlays leave free. */
export function distanceToFit(radius: number, view: Size, insets: Insets, fovDegrees: number): number {
  const halfHeight = Math.tan((fovDegrees * DEGREES) / 2);
  const halfWidth = halfHeight * (view.width / view.height);
  const freeWidth = Math.max(1, view.width - insets.left - insets.right) / view.width;
  const freeHeight = Math.max(1, view.height - insets.top - insets.bottom) / view.height;
  return radius / Math.min(halfWidth * freeWidth, halfHeight * freeHeight);
}
