import type { Vec3 } from "./types";

/**
 * Pure: replaces each sharp corner of a polyline with a short quadratic curve
 * of `segments` pieces. Straight runs keep a single segment, so a tube built
 * on the result spends its triangles only where the line bends.
 */
export function roundCorners(corners: Vec3[], radius: number, segments: number): Vec3[] {
  if (corners.length < 3) return corners;
  const rounded = [corners[0]];
  for (let index = 1; index < corners.length - 1; index++) {
    const corner = corners[index];
    const before = towards(corner, corners[index - 1], radius);
    const after = towards(corner, corners[index + 1], radius);
    for (let step = 0; step <= segments; step++) rounded.push(quadratic(before, corner, after, step / segments));
  }
  rounded.push(corners[corners.length - 1]);
  return rounded;
}

/** A point `radius` away from `from` in the direction of `to`, never past halfway. */
function towards(from: Vec3, to: Vec3, radius: number): Vec3 {
  const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const share = Math.min(radius, length / 2) / length;
  return mix(from, to, share);
}

function quadratic(start: Vec3, control: Vec3, end: Vec3, t: number): Vec3 {
  return mix(mix(start, control, t), mix(control, end, t), t);
}

function mix(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
}
