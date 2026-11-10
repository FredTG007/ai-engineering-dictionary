"use client";

import { useCallback, useState } from "react";
import { tiltAccess, type TiltAccess } from "@/lib/map3d/parallax";

const STORAGE_KEY = "aied:tilt";
const DECLINED = "declined";

/** iOS adds this to the event's constructor; it must be called from a tap. */
interface TiltPermission {
  requestPermission?: () => Promise<"granted" | "denied">;
}

type Answer = "granted" | "declined" | null;

/**
 * Whether the scene may lean with the device's tilt. Where the browser hands
 * tilt out freely it is simply on; where it wants permission (iOS) the reader
 * is offered one button, and `request` must be called from its tap. A refusal
 * is remembered so the button never comes back; an error just hides it for
 * this visit. Client-only: it reads the window as it mounts.
 */
export function useDeviceTilt(reducedMotion: boolean): { access: TiltAccess; request: () => void } {
  const [answer, setAnswer] = useState<Answer>(() => (window.localStorage.getItem(STORAGE_KEY) === DECLINED ? "declined" : null));
  const permission = tiltPermission();
  const access = tiltAccess({
    supported: permission !== null,
    secureContext: window.isSecureContext,
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    needsPermission: answer !== "granted" && typeof permission?.requestPermission === "function",
    declined: answer === "declined",
    reducedMotion,
  });

  const request = useCallback(() => {
    const ask = tiltPermission()?.requestPermission;
    if (!ask) return;
    ask().then(
      (result) => {
        if (result !== "granted") window.localStorage.setItem(STORAGE_KEY, DECLINED);
        setAnswer(result === "granted" ? "granted" : "declined");
      },
      () => setAnswer("declined"),
    );
  }, []);

  return { access, request };
}

function tiltPermission(): TiltPermission | null {
  return typeof DeviceOrientationEvent === "undefined" ? null : (DeviceOrientationEvent as TiltPermission);
}
