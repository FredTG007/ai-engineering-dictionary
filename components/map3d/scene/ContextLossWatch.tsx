import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

/** How long the browser gets to hand the GPU back before the 2D map takes over. */
const RESTORE_GRACE_MS = 4000;

/**
 * Browsers take the WebGL context away under memory pressure. Asking to keep
 * it lets three.js rebuild the scene when it returns; if it doesn't return
 * soon, `onLost` lets the app fall back to the 2D map.
 */
export function ContextLossWatch({ onLost }: { onLost: () => void }) {
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    let giveUp: number | undefined;
    const handleLost = (event: Event) => {
      event.preventDefault();
      giveUp = window.setTimeout(onLost, RESTORE_GRACE_MS);
    };
    const handleRestored = () => {
      window.clearTimeout(giveUp);
      invalidate();
    };
    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", handleRestored);
    return () => {
      window.clearTimeout(giveUp);
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
    };
  }, [canvas, invalidate, onLost]);

  return null;
}
