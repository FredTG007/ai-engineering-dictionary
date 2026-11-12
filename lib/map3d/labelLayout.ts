import { boxAround, boxesOverlap } from "../map/geometry";
import { STATION_RADIUS } from "../map/buildSubwayMap";
import { LABEL_FONT_SIZE, estimateTextWidth, labelAnchor, type LabelAnchor } from "../map/labelGeometry";
import type { Box, LabelSide, Point } from "../map/types";

/** Distance at which a label is drawn at the 2D map's font size. */
export const LABEL_REFERENCE_DISTANCE = 16;
/** Labels shrink with distance but never below a readable size, and never balloon up close. */
export const MIN_LABEL_PIXELS = 10.5;
export const MAX_LABEL_PIXELS = 17;
/** On a phone's overview every label is at its smallest, so the ones that matter most are kept a size up. */
export const NARROW_VIEW_MIN_LABEL_PIXELS = 12;
/** Views narrower than this are phones held upright. */
export const NARROW_VIEW_WIDTH = 600;
/** Breathing room kept between two labels, in pixels. */
const LABEL_SPACING = 1;
/** Height a line of label text claims, at the 2D map's font size; tighter than the 2D map's line height so rows can pack. */
const LABEL_ROW_HEIGHT = 15;
/** Share of a marker's radius that labels of other stations must stay off. */
const MARKER_KEEP_CLEAR = 0.85;

/** Pure: on-screen font size for a label `distance` world units from the camera, never below `floor`. */
export function labelPixelSize(distance: number, floor = MIN_LABEL_PIXELS): number {
  const perspective = (LABEL_FONT_SIZE * LABEL_REFERENCE_DISTANCE) / distance;
  return Math.min(MAX_LABEL_PIXELS, Math.max(floor, perspective));
}

/** Pure: the smallest a label is drawn. On a narrow view, labels with any standing (names, the start, interchanges, terms the reader has reached) stay a size larger than the rest. */
export function labelFloor(priority: number, viewWidth: number): number {
  return viewWidth < NARROW_VIEW_WIDTH && priority > 0 ? NARROW_VIEW_MIN_LABEL_PIXELS : MIN_LABEL_PIXELS;
}

/** What makes a label worth keeping when two want the same spot. */
export interface LabelStanding {
  selected: boolean;
  hovered: boolean;
  /** Names a line rather than a station. */
  lineName: boolean;
  onFocusedLine: boolean;
  /** Pulled in around the selected term. */
  related: boolean;
  /** The first term of the curriculum. */
  start: boolean;
  interchange: boolean;
  /** Visited or learned by the reader. */
  reached: boolean;
}

/** Labels at or above this priority are drawn even when nothing is free: the reader asked for them. */
export const PINNED_PRIORITY = 5;

/** Titles and anything above them may sit on another station's marker when nowhere else is free: a line's name matters more than a clear marker. */
const TITLE_PRIORITY = 4;
/** Above an ordinary station, so a reached term is named even from far out, but below everything else. */
const REACHED_PRIORITY = 0.5;
/** An ordinary station gets a label only once its marker is at least this many pixels in radius; from further out there are too many for the space. */
export const MIN_LABELLED_MARKER_PIXELS = 3;

/** Pure: the selected station always keeps its label, then the hovered one, line names, the focused line and the terms related to the selection, the curriculum's start, interchanges, terms the reader has reached. */
export function labelPriority({ selected, hovered, lineName, onFocusedLine, related, start, interchange, reached }: LabelStanding): number {
  if (selected) return PINNED_PRIORITY + 1;
  if (hovered) return PINNED_PRIORITY;
  if (lineName) return TITLE_PRIORITY;
  if (onFocusedLine || related) return 3;
  if (start) return 2;
  if (interchange) return 1;
  return reached ? REACHED_PRIORITY : 0;
}

export interface LabelRequest {
  id: string;
  text: string;
  /** The side the label would like to be on. */
  side: LabelSide;
  /** Where the station is on screen, in pixels. */
  station: Point;
  fontPixels: number;
  /** Radius of the station's marker on screen; labels keep clear of it. */
  stationPixels: number;
  /** Higher wins a fight over the same spot. */
  priority: number;
  /** Distance from the camera; nearer wins among equals. */
  distance: number;
  /** The text's measured width in ems, once known; until then it is estimated, generously. */
  widthEms?: number;
  /** The side the label is on screen right now, if it is. It keeps its place when it can, so labels don't flicker as the camera moves. */
  shownSide?: LabelSide | null;
}

export interface PlacedLabel {
  id: string;
  side: LabelSide;
  /** Offset of the text anchor from the station, in pixels (y down). */
  anchor: LabelAnchor;
  box: Box;
  fontPixels: number;
}

/**
 * Pure: puts a label on one side of its station (its preferred side unless
 * told otherwise), the same way the 2D map does, scaled to its font size and
 * pushed out when the marker is drawn bigger than the 2D map's.
 */
export function placeLabel(request: LabelRequest, side: LabelSide = request.side): PlacedLabel {
  const { id, text, station, fontPixels, stationPixels, widthEms } = request;
  const scale = fontPixels / LABEL_FONT_SIZE;
  const anchor = labelAnchor({ x: 0, y: 0 }, side);
  const push = Math.max(0, stationPixels - STATION_RADIUS * scale);
  const shift = { x: anchor.x * scale + Math.sign(anchor.x) * push, y: anchor.y * scale + Math.sign(anchor.y) * push };
  const width = widthEms === undefined ? estimateTextWidth(text, fontPixels) : widthEms * fontPixels;
  const left = station.x + shift.x - ALIGNMENT[anchor.textAnchor] * width;
  const halfHeight = (LABEL_ROW_HEIGHT * scale) / 2;
  return {
    id,
    side,
    fontPixels,
    anchor: { ...anchor, ...shift },
    box: {
      left: left - LABEL_SPACING,
      right: left + width + LABEL_SPACING,
      top: station.y + shift.y - halfHeight - LABEL_SPACING,
      bottom: station.y + shift.y + halfHeight + LABEL_SPACING,
    },
  };
}

/** Share of a label's width that lies left of its anchor. */
const ALIGNMENT = { start: 0, middle: 0.5, end: 1 } as const;

const COMPASS: LabelSide[] = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];
/** Steps round the compass to try when a side is taken: the nearest sides first, the opposite side last. */
const SIDE_STEPS = [0, 1, -1, 2, -2, 3, -3, 4];

/** Pure: the sides a label may take, in order of preference: where it is now, where it would like to be, then round the compass. */
export function sidesToTry({ side, shownSide }: Pick<LabelRequest, "side" | "shownSide">): LabelSide[] {
  const preferred = COMPASS.indexOf(side);
  const roundTheCompass = SIDE_STEPS.map((step) => COMPASS[(preferred + step + COMPASS.length) % COMPASS.length]);
  return shownSide ? [shownSide, ...roundTheCompass.filter((candidate) => candidate !== shownSide)] : roundTheCompass;
}

/**
 * Pure: decides which labels to draw, and on which side of their station, so
 * that none overlaps another label or another station's marker. Labels claim
 * a spot in order of priority, then those already on screen, then nearness to
 * the camera. A label takes the first free side; with none free it is left
 * out until the view changes, unless it is pinned. From far out, where
 * markers are specks, ordinary stations get no label at all. With `visible`
 * given (the part of the screen nothing covers), a label also avoids sides
 * where it would be cut off, and only a pinned one is ever drawn cut off.
 */
export function declutterLabels(requests: LabelRequest[], visible?: Box): PlacedLabel[] {
  const ranked = [...requests].sort((a, b) => b.priority - a.priority || Number(Boolean(b.shownSide)) - Number(Boolean(a.shownSide)) || a.distance - b.distance);
  const markers = requests.map((request) => ({ id: request.id, box: boxAround(request.station, request.stationPixels * MARKER_KEEP_CLEAR) }));
  const drawn: PlacedLabel[] = [];
  for (const request of ranked) {
    if (request.priority <= 0 && request.stationPixels < MIN_LABELLED_MARKER_PIXELS) continue;
    const offLabels = ({ box }: PlacedLabel) => !drawn.some((other) => boxesOverlap(box, other.box));
    const offMarkers = ({ box }: PlacedLabel) => !markers.some((marker) => marker.id !== request.id && boxesOverlap(box, marker.box));
    const inView = ({ box }: PlacedLabel) => !visible || contains(visible, box);
    const label =
      firstFree(request, (candidate) => offLabels(candidate) && offMarkers(candidate) && inView(candidate)) ??
      (request.priority >= TITLE_PRIORITY ? firstFree(request, (candidate) => offLabels(candidate) && inView(candidate)) : null) ??
      (request.priority >= PINNED_PRIORITY ? placeLabel(request) : null);
    if (label) drawn.push(label);
  }
  return drawn;
}

function firstFree(request: LabelRequest, isFree: (label: PlacedLabel) => boolean): PlacedLabel | null {
  for (const side of sidesToTry(request)) {
    const label = placeLabel(request, side);
    if (isFree(label)) return label;
  }
  return null;
}

function contains(outer: Box, inner: Box): boolean {
  return inner.left >= outer.left && inner.right <= outer.right && inner.top >= outer.top && inner.bottom <= outer.bottom;
}
