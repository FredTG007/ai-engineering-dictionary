"use client";

import { useEffect, useState } from "react";

export type WebglSupport = "checking" | "supported" | "unsupported";

/** Asks the browser for a throwaway WebGL context, and hands it straight back. */
function canCreateWebglContext(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}

/** Whether this device can draw the 3D map; "checking" until the page has mounted. */
export function useWebglSupport(): WebglSupport {
  const [support, setSupport] = useState<WebglSupport>("checking");
  useEffect(() => setSupport(canCreateWebglContext() ? "supported" : "unsupported"), []);
  return support;
}
