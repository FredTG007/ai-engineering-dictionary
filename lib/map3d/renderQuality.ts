/** Knobs that trade looks for frame time. */
export interface RenderQuality {
  /** Upper bound for the device pixel ratio the canvas renders at. */
  maxPixelRatio: number;
  antialias: boolean;
  /** Pieces per rounded corner of a line. */
  cornerSegments: number;
  /** Sides of a line's tube. */
  tubeSides: number;
  /** Sides of a station's disc. */
  stationSides: number;
  /** Multiplies a line's thickness, so lines stay visible when the whole map is a few hundred pixels wide. */
  lineWeight: number;
  /** Driven by fingers rather than a mouse. */
  touch: boolean;
  /** Loose specks of dust drifting through the constellation's sky. */
  skyMotes: number;
  /** Frames a second the sky's slow motion asks for while nothing else moves. */
  ambientFps: number;
}

/** What the browser lets on about the device. The optional ones are missing in some browsers (Safari reports neither memory nor data saving). */
export interface DeviceSignals {
  coarsePointer: boolean;
  /** The screen's shorter side, in CSS pixels. */
  shortSide: number;
  /** navigator.deviceMemory, in gigabytes (rounded down by the browser, at most 8). */
  memoryGb?: number;
  /** navigator.hardwareConcurrency. */
  cores?: number;
  /** The reader asked the browser to save data. */
  saveData?: boolean;
}

/** At or under these the device is treated as low-end. */
const LOW_MEMORY_GB = 2;
const LOW_CORES = 2;
/** Phones this narrow (an iPhone SE, small Androids) have fewer pixels to fill and are often older. */
const SMALL_PHONE_SIDE = 380;

const DESKTOP: RenderQuality = { maxPixelRatio: 2, antialias: true, cornerSegments: 8, tubeSides: 10, stationSides: 28, lineWeight: 1, touch: false, skyMotes: 220, ambientFps: 30 };
/** A desktop or laptop that says it is short of memory or cores, or asked to save data: the same shapes, fewer pixels and a calmer sky. */
const MODEST_DESKTOP: RenderQuality = { ...DESKTOP, maxPixelRatio: 1.5, skyMotes: 150, ambientFps: 24 };
const PHONE: RenderQuality = { maxPixelRatio: 1.5, antialias: false, cornerSegments: 4, tubeSides: 6, stationSides: 16, lineWeight: 1.35, touch: true, skyMotes: 110, ambientFps: 24 };
const SMALL_PHONE: RenderQuality = { ...PHONE, maxPixelRatio: 1.25 };
/** Still a living sky, just sparser and slower. */
const LOW_END_PHONE: RenderQuality = { ...PHONE, maxPixelRatio: 1, skyMotes: 70, ambientFps: 20 };

/** The lowest pixel ratio the canvas is ever stepped down to while running. */
export const PIXEL_RATIO_FLOOR = 1;
const PIXEL_RATIO_STEP = 0.25;

/**
 * Pure: how hard to work for this device. A regular desktop keeps full
 * quality; phones and tablets get fewer triangles and pixels; small phones
 * and devices that say they are low on memory or cores, or that asked to
 * save data, fewer still.
 */
export function renderQualityFor(device: DeviceSignals): RenderQuality {
  const lowEnd = isLowEnd(device);
  if (!device.coarsePointer) return lowEnd ? MODEST_DESKTOP : DESKTOP;
  if (lowEnd) return LOW_END_PHONE;
  return device.shortSide < SMALL_PHONE_SIDE ? SMALL_PHONE : PHONE;
}

function isLowEnd({ memoryGb, cores, saveData }: DeviceSignals): boolean {
  return saveData === true || (memoryGb !== undefined && memoryGb <= LOW_MEMORY_GB) || (cores !== undefined && cores <= LOW_CORES);
}

/** Pure: the next pixel ratio down when frames are struggling, or the same once at the floor. */
export function lowerPixelRatio(current: number): number {
  return Math.max(PIXEL_RATIO_FLOOR, current - PIXEL_RATIO_STEP);
}
