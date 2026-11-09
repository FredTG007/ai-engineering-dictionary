import { boxesOverlap } from "../map/geometry";
import { STATION_RADIUS } from "../map/buildSubwayMap";
import { LABEL_FONT_SIZE, labelAnchor, labelBox, type LabelAnchor } from "../map/labelGeometry";
import type { Box, LabelSide, Point } from "../map/types";

/** Distance at which a label is drawn at the 2D map's font size. */
export const LABEL_REFERENCE_DISTANCE = 16;
/** Labels shrink with distance but never below a readable size, and never balloon up close. */
export const MIN_LABEL_PIXELS = 11.5;
export const MAX_LABEL_PIXELS = 17;
/** Breathing room kept between two labels, in pixels. */
const LABEL_SPACING = 2;

/** Pure: on-screen font size for a label `distance` world units from the camera. */
export function labelPixelSize(distance: number): number {
  const perspective = (LABEL_FONT_SIZE * LABEL_REFERENCE_DISTANCE) / distance;
  return Math.min(MAX_LABEL_PIXELS, Math.max(MIN_LABEL_PIXELS, perspective));
}

/** What makes a label worth keeping when two want the same spot. */
export interface LabelStanding {
  selected: boolean;
  hovered: boolean;
  /** Names a line rather than a station. */
  lineName: boolean;
  onFocusedLine: boolean;
  interchange: boolean;
}

/** Pure: the selected station always keeps its label, then the hovered one, line names, the focused line, interchanges. */
export function labelPriority({ selected, hovered, lineName, onFocusedLine, interchange }: LabelStanding): number {
  if (selected) return 5;
  if (hovered) return 4;
  if (lineName) return 3;
  if (onFocusedLine) return 2;
  return interchange ? 1 : 0;
}

export interface LabelRequest {
  id: string;
  text: string;
  side: LabelSide;
  /** Where the station is on screen, in pixels. */
  station: Point;
  fontPixels: number;
  /** Radius of the station's marker on screen; the label keeps clear of it. */
  stationPixels: number;
  /** Higher wins a fight over the same spot. */
  priority: number;
  /** Distance from the camera; nearer wins among equals. */
  distance: number;
}

export interface PlacedLabel {
  id: string;
  /** Offset of the text anchor from the station, in pixels (y down). */
  anchor: LabelAnchor;
  box: Box;
  fontPixels: number;
}

/**
 * Pure: puts a label on its side of the station, the same way the 2D map
 * does, scaled to its font size and pushed out when the marker is drawn
 * bigger than the 2D map's.
 */
export function placeLabel({ id, text, side, station, fontPixels, stationPixels }: LabelRequest): PlacedLabel {
  const scale = fontPixels / LABEL_FONT_SIZE;
  const origin = { x: 0, y: 0 };
  const anchor = labelAnchor(origin, side);
  const box = labelBox(origin, side, text);
  const push = Math.max(0, stationPixels - STATION_RADIUS * scale);
  const shift = { x: anchor.x * scale + Math.sign(anchor.x) * push, y: anchor.y * scale + Math.sign(anchor.y) * push };
  const corner = { x: station.x + shift.x - anchor.x * scale, y: station.y + shift.y - anchor.y * scale };
  return {
    id,
    fontPixels,
    anchor: { ...anchor, ...shift },
    box: {
      left: corner.x + box.left * scale - LABEL_SPACING,
      right: corner.x + box.right * scale + LABEL_SPACING,
      top: corner.y + box.top * scale - LABEL_SPACING,
      bottom: corner.y + box.bottom * scale + LABEL_SPACING,
    },
  };
}

/**
 * Pure: decides which labels to draw so that none overlaps another. Labels
 * claim their spot in order of priority, then nearness to the camera; a label
 * whose spot is taken is left out until the view changes.
 */
export function declutterLabels(requests: LabelRequest[]): PlacedLabel[] {
  const ranked = [...requests].sort((a, b) => b.priority - a.priority || a.distance - b.distance);
  const drawn: PlacedLabel[] = [];
  for (const request of ranked) {
    const label = placeLabel(request);
    if (!drawn.some((other) => boxesOverlap(label.box, other.box))) drawn.push(label);
  }
  return drawn;
}
