/** What the browser says about the device, as far as search by meaning cares. */
export interface DeviceHints {
  /** `navigator.connection.saveData`: the reader asked for less data. */
  saveData: boolean;
  /** `(pointer: coarse)` with no fine pointer: a phone or tablet. */
  coarsePointer: boolean;
  /** The shorter side of the screen, in CSS pixels. */
  shortSide: number;
}

/** Below this a coarse-pointer screen is a phone, not a tablet. */
const PHONE_MAX_SHORT_SIDE = 600;

/**
 * Pure: whether to download the ~25 MB search-by-meaning model. Skipped on
 * phones and when Save-Data is on; keyword search (with synonyms) still runs.
 */
export function shouldLoadMeaningSearch(device: DeviceHints): boolean {
  if (device.saveData) return false;
  return !(device.coarsePointer && device.shortSide < PHONE_MAX_SHORT_SIDE);
}
