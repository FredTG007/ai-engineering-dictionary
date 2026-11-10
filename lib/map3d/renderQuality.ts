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

const DESKTOP: RenderQuality = { maxPixelRatio: 2, antialias: true, cornerSegments: 8, tubeSides: 10, stationSides: 28, lineWeight: 1, touch: false, skyMotes: 220, ambientFps: 30 };
const PHONE: RenderQuality = { maxPixelRatio: 1.5, antialias: false, cornerSegments: 4, tubeSides: 6, stationSides: 16, lineWeight: 1.35, touch: true, skyMotes: 110, ambientFps: 24 };

/** Pure: phones and tablets get fewer triangles and pixels than desktops. */
export function renderQualityFor(device: { coarsePointer: boolean }): RenderQuality {
  return device.coarsePointer ? PHONE : DESKTOP;
}
