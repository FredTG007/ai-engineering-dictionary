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
}

const DESKTOP: RenderQuality = { maxPixelRatio: 2, antialias: true, cornerSegments: 8, tubeSides: 10, stationSides: 28 };
const PHONE: RenderQuality = { maxPixelRatio: 1.5, antialias: false, cornerSegments: 4, tubeSides: 6, stationSides: 16 };

/** Pure: phones and tablets get fewer triangles and pixels than desktops. */
export function renderQualityFor(device: { coarsePointer: boolean }): RenderQuality {
  return device.coarsePointer ? PHONE : DESKTOP;
}
