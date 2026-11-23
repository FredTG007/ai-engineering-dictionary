import { useFrame, useThree } from "@react-three/fiber";
import { useContext, useEffect, useMemo } from "react";
import { frameSeconds } from "@/lib/map3d/motion";
import { ReducedMotion } from "./ReducedMotion";

const MILLISECONDS = 1000;
/** Display frames do not land exactly on the clock; a frame this early still counts as due. */
const IDLE_MS = 30_000;
const EARLY_MILLISECONDS = 2;
/** The sky's time moves on before anything reads it. */
const CLOCK_FRAME_PRIORITY = -3;

/** The time the living sky's drift, twinkle and shimmer are read from. Null for readers who asked for less motion: nothing moves. */
export interface SkyClock {
  seconds: number | null;
}

/**
 * Runs the sky's clock and keeps the scene drawing for it: `fps` frames a
 * second while the page is visible, none while it is hidden. Time advances by
 * what really passed between frames, so the sky moves at the same speed at
 * any frame rate. With reduced motion there is no clock and no extra frames.
 */
export function useSkyClock(fps: number): SkyClock {
  const invalidate = useThree((state) => state.invalidate);
  const still = useContext(ReducedMotion);
  const clock = useMemo<SkyClock>(() => ({ seconds: still ? null : 0 }), [still]);

  useEffect(() => {
    if (still) return;
    let request = 0;
    let lastAsked = 0;
    let activeUntil = 0;
    const tick = (now: number) => {
      request = 0;
      if (document.hidden || now >= activeUntil) return;
      if (now - lastAsked >= MILLISECONDS / fps - EARLY_MILLISECONDS) {
        lastAsked = now;
        invalidate();
      }
      request = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (document.hidden) {
        cancelAnimationFrame(request);
        request = 0;
        return;
      }
      activeUntil = performance.now() + IDLE_MS;
      if (!request) request = requestAnimationFrame(tick);
    };
    const events = ["pointerdown", "pointermove", "wheel", "keydown", "visibilitychange"];
    for (const event of events) document.addEventListener(event, wake, { passive: true });
    wake();
    return () => {
      cancelAnimationFrame(request);
      for (const event of events) document.removeEventListener(event, wake);
    };
  }, [still, fps, invalidate]);

  useFrame((_, delta) => {
    if (clock.seconds !== null) clock.seconds += frameSeconds(delta);
  }, CLOCK_FRAME_PRIORITY);

  return clock;
}
