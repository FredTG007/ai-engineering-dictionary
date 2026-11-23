import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

/** Tells assistive technology what the canvas shows; the stations themselves are reachable through the station list. */
export function CanvasDescription({ text }: { text: string }) {
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", text);
  }, [canvas, text]);

  return null;
}
