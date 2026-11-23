"use client";

import { useEffect } from "react";
import { visibleViewportBox, type ViewportBox } from "@/lib/layout/visibleViewport";

const PROPERTIES: (keyof ViewportBox)[] = ["--viewport-top", "--viewport-height"];

/**
 * Keeps the app shell on the part of the page that is actually visible.
 * Safari's address and tool bars come and go, and the on-screen keyboard
 * slides the page; window.visualViewport reports each change, and the shell
 * (see `.app` in app/globals.css) is sized from what it reports, so the map
 * re-frames instead of chrome slipping behind a bar.
 */
export function useVisibleViewport(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement.style;
    const update = () => {
      const box = visibleViewportBox({ height: viewport.height, offsetTop: viewport.offsetTop, scale: viewport.scale });
      for (const property of PROPERTIES) {
        if (box) root.setProperty(property, box[property]);
        else root.removeProperty(property);
      }
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      for (const property of PROPERTIES) root.removeProperty(property);
    };
  }, []);
}
