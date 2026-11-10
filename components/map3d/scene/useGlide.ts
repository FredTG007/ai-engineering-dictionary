import { useFrame, useThree } from "@react-three/fiber";
import { useContext, useLayoutEffect, useRef } from "react";
import { frameSeconds, glide } from "@/lib/map3d/motion";
import { ReducedMotion } from "./ReducedMotion";

/**
 * Eases a number towards `target` a little every frame and hands each value
 * to `apply` (to set an opacity, a scale…). The scene draws on demand, so
 * frames are asked for only while the number is still moving. `from` is where
 * it starts on mount; readers who prefer reduced motion get the target at once.
 */
export function useGlide(target: number, apply: (value: number) => void, smoothTime: number, from = target): void {
  const instant = useContext(ReducedMotion);
  const invalidate = useThree((state) => state.invalidate);
  const value = useRef(from);
  const underway = useRef(false);
  const latestApply = useRef(apply);

  useLayoutEffect(() => {
    latestApply.current = apply;
    apply(value.current);
    invalidate();
  });

  useFrame((_, delta) => {
    if (value.current === target) {
      underway.current = false;
      return;
    }
    value.current = instant ? target : glide(value.current, target, smoothTime, frameSeconds(delta, underway.current));
    underway.current = true;
    latestApply.current(value.current);
    invalidate();
  });
}
