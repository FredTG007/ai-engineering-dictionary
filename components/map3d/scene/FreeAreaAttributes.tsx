import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { overlayInsets, type Chrome } from "@/lib/layout/chromeLayout";

/**
 * Writes the part of the canvas the camera frames the map into (what the
 * chrome leaves free) onto the canvas as data attributes, in CSS pixels. The
 * layout check (scripts/check-chrome-layout.mjs) holds the page's real chrome
 * against it, so the framing and the stylesheet cannot drift apart unseen.
 */
export function FreeAreaAttributes({ chrome }: { chrome: Chrome }) {
  const canvas = useThree((state) => state.gl.domElement);
  const size = useThree((state) => state.size);

  useEffect(() => {
    const insets = overlayInsets(size, chrome);
    canvas.dataset.freeTop = String(insets.top);
    canvas.dataset.freeBottom = String(size.height - insets.bottom);
    canvas.dataset.freeLeft = String(insets.left);
    canvas.dataset.freeRight = String(size.width - insets.right);
  }, [canvas, size, chrome]);

  return null;
}
