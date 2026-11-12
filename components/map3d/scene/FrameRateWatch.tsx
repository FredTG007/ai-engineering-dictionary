import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { isStruggling, recordGap } from "@/lib/map3d/frameBudget";

/**
 * Watches the gaps between drawn frames while something moves, and says when
 * the device is falling behind, so the canvas can draw fewer pixels. It
 * starts a fresh sample after each warning, giving the lower resolution a
 * fair chance before it warns again.
 */
export function FrameRateWatch({ onStruggle }: { onStruggle: () => void }) {
  const gaps = useRef<number[]>([]);
  useFrame((_, delta) => {
    gaps.current = recordGap(gaps.current, delta * 1000);
    if (!isStruggling(gaps.current)) return;
    gaps.current = [];
    onStruggle();
  });
  return null;
}
