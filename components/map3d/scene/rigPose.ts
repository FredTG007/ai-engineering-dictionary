import type { CameraControlsImpl } from "@react-three/drei";
import { Vector3 } from "three";
import type { CameraPose } from "@/lib/map3d/cameraFraming";

const target = new Vector3();

/** The pose the controls hold right now. */
export function currentPose(rig: CameraControlsImpl): CameraPose {
  rig.getTarget(target, false);
  return { target: { x: target.x, y: target.y, z: target.z }, distance: rig.distance, azimuth: rig.azimuthAngle, polar: rig.polarAngle };
}

/** Puts the camera on a pose at once and updates it, so this frame already shows it. */
export function applyPose(rig: CameraControlsImpl, pose: CameraPose): void {
  void rig.rotateTo(pose.azimuth, pose.polar, false);
  void rig.moveTo(pose.target.x, pose.target.y, pose.target.z, false);
  void rig.dollyTo(pose.distance, false);
  rig.update(0);
}
