"use client";

import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { audioUrl } from "@/lib/audio/audioManifest";
import { silentWavDataUri } from "@/lib/audio/silentClip";
import { currentStop, tourReducer, type TourOption, type TourState } from "@/lib/map3d/tour";

const MILLISECONDS = 1000;
/** How often a resting tour checks whether it is time to move on. */
const TICK_MILLISECONDS = 250;

interface TourSettings {
  /** Terms with recorded narration. */
  narrated: ReadonlySet<string>;
  /** The site's sound setting. Narration follows it: with sounds off a tour is silent and every stop gets the reading pause. */
  muted: boolean;
  /** Told the term of each stop as the camera lands on it. */
  onArrive: (slug: string) => void;
}

export interface TourControls {
  tour: TourState | null;
  start: (option: TourOption) => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  exit: () => void;
  /** For the camera to call when the flight of leg `leg` lands. */
  land: (leg: number) => void;
}

/**
 * Runs a fly-through tour: the state machine in `lib/map3d/tour.ts`, a timer
 * that moves a resting tour on, and the narration of the current stop. The
 * camera is driven elsewhere, from the tour's current stop and leg.
 */
export function useTour(settings: TourSettings): TourControls {
  const [tour, dispatch] = useReducer(tourReducer, null);
  const latest = useRef({ tour, ...settings });
  const player = useRef<HTMLAudioElement | null>(null);

  useLayoutEffect(() => {
    latest.current = { tour, ...settings };
  });

  const resting = tour !== null && tour.playing && tour.phase === "arrived";
  useEffect(() => {
    if (!resting) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      dispatch({ type: "tick", seconds: (now - last) / MILLISECONDS });
      last = now;
    }, TICK_MILLISECONDS);
    return () => window.clearInterval(timer);
  }, [resting]);

  const narratedStop = tour !== null && tour.phase === "arrived" && tour.narration === "playing" ? currentStop(tour) : null;
  const leg = tour?.leg;
  const playing = tour?.playing ?? false;
  useEffect(() => {
    if (!narratedStop) return;
    const audio = (player.current ??= new Audio());
    const ended = () => dispatch({ type: "narrationEnded" });
    const failed = () => dispatch({ type: "narrationFailed" });
    audio.addEventListener("ended", ended);
    audio.addEventListener("error", failed);
    audio.src = audioUrl(narratedStop);
    return () => {
      audio.removeEventListener("ended", ended);
      audio.removeEventListener("error", failed);
      audio.pause();
    };
  }, [narratedStop, leg]);

  useEffect(() => {
    const audio = player.current;
    if (!narratedStop || !audio) return;
    if (!playing) return audio.pause();
    // Pausing while a play request is still pending rejects it with an AbortError, which is not a failure.
    audio.play().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === "AbortError")) dispatch({ type: "narrationFailed" });
    });
  }, [narratedStop, leg, playing]);

  const { muted } = settings;
  useEffect(() => {
    if (muted && narratedStop) dispatch({ type: "narrationFailed" });
  }, [muted, narratedStop]);

  const land = useCallback((landedLeg: number) => {
    const { tour: current, narrated, muted: silent, onArrive } = latest.current;
    if (!current || current.phase !== "flying" || current.leg !== landedLeg) return;
    const slug = currentStop(current);
    dispatch({ type: "arrived", leg: landedLeg, narrated: narrated.has(slug) && !silent });
    onArrive(slug);
  }, []);

  /**
   * Browsers that only let sound start from a tap (iOS Safari) let an element
   * play later once it has played inside one. So the first tap plays a tiny
   * silent clip on the element the tour will use; `load()` alone isn't enough.
   */
  const unlockNarration = useCallback(() => {
    if (player.current) return;
    const audio = new Audio();
    player.current = audio;
    audio.src = silentWavDataUri();
    audio.play().then(
      () => audio.src.startsWith("data:") && audio.pause(),
      () => undefined,
    );
  }, []);

  const start = useCallback(
    (option: TourOption) => {
      unlockNarration();
      dispatch({ type: "start", tourId: option.id, stops: option.slugs });
    },
    [unlockNarration],
  );
  const play = useCallback(() => {
    unlockNarration();
    dispatch({ type: "play" });
  }, [unlockNarration]);
  const pause = useCallback(() => dispatch({ type: "pause" }), []);
  const next = useCallback(() => dispatch({ type: "next" }), []);
  const prev = useCallback(() => dispatch({ type: "prev" }), []);
  const exit = useCallback(() => dispatch({ type: "exit" }), []);

  return { tour, start, play, pause, next, prev, exit, land };
}
