import type { CameraControlsImpl } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { frameSeconds, glide } from "@/lib/map3d/motion";
import { NO_LEAN, leanedCameraPosition, pointerLean, steadiedLean, tiltLean, type DeviceTilt } from "@/lib/map3d/parallax";
import { currentPose } from "./rigPose";

/** After the controls and flights have placed the camera, before anything reads it. */
const PARALLAX_FRAME_PRIORITY = -0.5;
/** The camera trails the pointer or the tilt by this much, so it sways rather than twitches. */
const LEAN_SECONDS = 0.45;

/**
 * Parallax: the camera leans a little towards the mouse, or with the tilt of
 * a phone, so near stars slide against far ones. The lean is added on top of
 * wherever the controls put the camera and never changes what they hold, so
 * flights, framing and orbiting are unaffected. It eases back to nothing
 * while it is switched off or the reader is dragging.
 */
export function useParallax(controls: RefObject<CameraControlsImpl | null>, enabled: boolean, tilt: boolean): void {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const wanted = useRef(NO_LEAN);
  const shown = useRef({ x: 0, y: 0 });
  const leaning = useRef(false);
  const dragging = useRef(false);
  const underway = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    const lean = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = canvas.getBoundingClientRect();
      wanted.current = pointerLean({ x: event.clientX - bounds.left, y: event.clientY - bounds.top }, bounds);
      invalidate();
    };
    window.addEventListener("pointermove", lean);
    return () => {
      window.removeEventListener("pointermove", lean);
      wanted.current = NO_LEAN;
      invalidate();
    };
  }, [enabled, canvas, invalidate]);

  useEffect(() => {
    if (!enabled || !tilt) return;
    let rest: DeviceTilt | null = null;
    const lean = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta === null || gamma === null) return;
      rest ??= { beta, gamma };
      const steadied = steadiedLean(wanted.current, tiltLean({ beta, gamma }, rest));
      if (steadied === wanted.current) return;
      wanted.current = steadied;
      invalidate();
    };
    window.addEventListener("deviceorientation", lean);
    return () => window.removeEventListener("deviceorientation", lean);
  }, [enabled, tilt, invalidate]);

  useEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    const start = () => (dragging.current = true);
    const end = () => (dragging.current = false);
    rig.addEventListener("controlstart", start);
    rig.addEventListener("controlend", end);
    return () => {
      rig.removeEventListener("controlstart", start);
      rig.removeEventListener("controlend", end);
    };
  }, [controls]);

  useFrame((_, delta) => {
    const rig = controls.current;
    if (!rig) return;
    const goal = enabled && !dragging.current ? wanted.current : NO_LEAN;
    const settled = shown.current.x === goal.x && shown.current.y === goal.y;
    if (settled && !leaning.current) return;
    if (!settled) {
      const seconds = frameSeconds(delta, underway.current);
      shown.current.x = glide(shown.current.x, goal.x, LEAN_SECONDS, seconds);
      shown.current.y = glide(shown.current.y, goal.y, LEAN_SECONDS, seconds);
      invalidate();
    }
    underway.current = !settled;
    leaning.current = shown.current.x !== 0 || shown.current.y !== 0;
    const pose = currentPose(rig);
    const { x, y, z } = leanedCameraPosition(pose, shown.current);
    camera.position.set(x, y, z);
    camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
    camera.updateMatrixWorld();
  }, PARALLAX_FRAME_PRIORITY);
}
