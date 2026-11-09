import type { LabelSide } from "../map/types";
import type { Vec3 } from "./types";

/**
 * Pure: the side of its first station a line's name goes on — behind the
 * start, pointing away from where the line heads, so the name never sits on
 * its own tube.
 */
export function lineNameSide(corners: Vec3[]): LabelSide {
  const [start, next] = corners;
  const east = next.x - start.x;
  const south = next.z - start.z;
  if (Math.abs(east) >= Math.abs(south)) return east > 0 ? "w" : "e";
  return south > 0 ? "n" : "s";
}
