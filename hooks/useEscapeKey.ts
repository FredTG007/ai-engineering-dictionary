"use client";

import { useEffect } from "react";

const TYPING_TARGETS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** Calls `onEscape` when Escape is pressed outside a form field (fields keep their own Escape). */
export function useEscapeKey(onEscape: () => void, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && TYPING_TARGETS.has(event.target.tagName);
      if (event.key === "Escape" && !typing) onEscape();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onEscape, enabled]);
}
