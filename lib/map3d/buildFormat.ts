import type { SubwayMap, Track } from "../map/types";
import { buildConstellation3d } from "./buildConstellation3d";
import { buildSpiral3d } from "./buildSpiral3d";
import { buildSubway3d } from "./buildSubway3d";
import type { OrbitAngles } from "./cameraFraming";
import type { Format } from "./format";
import type { Constellation3d, Spiral3d, Subway3d } from "./types";

/** A format's scene, tagged with the format so the right geometry is drawn for it. */
export type FormatScene =
  | { format: "subway"; scene: Subway3d }
  | { format: "constellation"; scene: Constellation3d }
  | { format: "spiral"; scene: Spiral3d };

/**
 * Where each format's overview is seen from. The subway is looked at from the
 * south-west, high enough to see every deck's plan; the constellation from
 * due south, so its clusters keep their left and right; the spiral from a
 * little east of south, with its first station up front.
 */
export const OVERVIEW_ANGLES: Record<Format, OrbitAngles> = {
  subway: { azimuth: -0.4, polar: 0.95 },
  constellation: { azimuth: 0, polar: 0.72 },
  spiral: { azimuth: 0.3, polar: 0.82 },
};

/** Pure: lays the dictionary out in the given format. `curriculum` is every slug in learning order. */
export function buildFormat(format: Format, tracks: Track[], map: SubwayMap, curriculum: string[]): FormatScene {
  switch (format) {
    case "subway":
      return { format, scene: buildSubway3d(tracks, map) };
    case "constellation":
      return { format, scene: buildConstellation3d(tracks, map) };
    case "spiral":
      return { format, scene: buildSpiral3d(tracks, map, curriculum) };
  }
}
