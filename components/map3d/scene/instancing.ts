import { Color, Object3D, type InstancedMesh } from "three";
import type { Vec3 } from "@/lib/map3d/types";

const pose = new Object3D();
const tint = new Color();

/** Puts instance `index` of a unit-sized mesh at `position`, stretched to `width` × `height` × `width`. */
export function placeInstance(mesh: InstancedMesh, index: number, position: Vec3, width: number, height: number, colour: Color | string): void {
  pose.position.set(position.x, position.y, position.z);
  pose.scale.set(width, height, width);
  pose.updateMatrix();
  mesh.setMatrixAt(index, pose.matrix);
  mesh.setColorAt(index, tint.set(colour));
}

/** Tells the GPU the instances changed. */
export function commitInstances(mesh: InstancedMesh): void {
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
