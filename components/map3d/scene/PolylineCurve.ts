import { Curve, Vector3 } from "three";
import type { Vec3 } from "@/lib/map3d/types";

/**
 * A curve made of straight pieces, each covering an equal share of `t`. A tube
 * with one segment per piece then puts its rings exactly on the points, so
 * straight runs cost one segment however long they are.
 */
export class PolylineCurve extends Curve<Vector3> {
  private readonly points: Vector3[];

  constructor(points: Vec3[]) {
    super();
    this.points = points.map((point) => new Vector3(point.x, point.y, point.z));
  }

  get pieces(): number {
    return this.points.length - 1;
  }

  override getPoint(t: number, target = new Vector3()): Vector3 {
    const along = t * this.pieces;
    const piece = Math.min(Math.floor(along), this.pieces - 1);
    return target.lerpVectors(this.points[piece], this.points[piece + 1], along - piece);
  }

  /** Tubes sample by arc length; here every ring belongs on a point instead. */
  override getPointAt(u: number, target?: Vector3): Vector3 {
    return this.getPoint(u, target);
  }

  override getTangentAt(u: number, target?: Vector3): Vector3 {
    return this.getTangent(u, target);
  }
}
