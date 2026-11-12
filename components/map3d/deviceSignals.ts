import type { DeviceSignals } from "@/lib/map3d/renderQuality";

/** Non-standard parts of navigator that some browsers expose. */
interface NavigatorHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

/** What this browser lets on about the device, for choosing render quality. Client-only. */
export function readDeviceSignals(): DeviceSignals {
  const hints = navigator as Navigator & NavigatorHints;
  return {
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
    shortSide: Math.min(window.screen.width, window.screen.height),
    memoryGb: hints.deviceMemory,
    cores: navigator.hardwareConcurrency || undefined,
    saveData: hints.connection?.saveData,
  };
}
