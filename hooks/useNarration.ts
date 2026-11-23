"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isInterruptedPlay } from "@/lib/audio/playErrors";

export type NarrationStatus = "idle" | "loading" | "playing" | "unavailable";

/**
 * Play/pause for one narration file. The audio element is created and
 * `play()` is called inside the tap itself, which is what iOS Safari needs.
 * A second tap while loading pauses; the first play's promise then rejects
 * with AbortError, which is an interruption, not a broken file.
 */
export function useNarration(src: string) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [status, setStatus] = useState<NarrationStatus>("idle");

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = useCallback(() => {
    const element = audio.current ?? createAudio(src, setStatus);
    audio.current = element;
    if (element.paused) {
      setStatus("loading");
      element.play().catch((error: unknown) => setStatus(isInterruptedPlay(error) ? "idle" : "unavailable"));
    } else {
      element.pause();
      setStatus("idle");
    }
  }, [src]);

  return { status, toggle };
}

function createAudio(src: string, setStatus: (status: NarrationStatus) => void): HTMLAudioElement {
  const element = new Audio(src);
  element.preload = "auto";
  element.addEventListener("playing", () => setStatus("playing"));
  element.addEventListener("pause", () => setStatus("idle"));
  element.addEventListener("ended", () => setStatus("idle"));
  element.addEventListener("error", () => setStatus("unavailable"));
  return element;
}
