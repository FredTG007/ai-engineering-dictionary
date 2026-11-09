import { Vector3, type Camera } from "three";
import type { Point } from "@/lib/map/types";
import type { Size } from "@/lib/map/viewport";
import type { Vec3 } from "@/lib/map3d/types";

export interface ScreenSpot {
  /** Pixels from the canvas's top-left corner. */
  screen: Point;
  /** Distance in front of the camera, along its line of sight. */
  depth: number;
}

const scratch = new Vector3();

/** Where a world point lands on the canvas, or null when it is behind the camera. */
export function projectToScreen(position: Vec3, camera: Camera, size: Size): ScreenSpot | null {
  const depth = -scratch.set(position.x, position.y, position.z).applyMatrix4(camera.matrixWorldInverse).z;
  if (depth <= 0) return null;
  scratch.set(position.x, position.y, position.z).project(camera);
  return { screen: { x: ((scratch.x + 1) / 2) * size.width, y: ((1 - scratch.y) / 2) * size.height }, depth };
}
