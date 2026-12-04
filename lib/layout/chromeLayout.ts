import type { Box } from "../map/types";
import type { Insets, Size } from "../map/viewport";

/**
 * Where the page's chrome sits for a given screen, as numbers the map can
 * frame itself around. Keep in sync with the layout rules in
 * app/globals.css; scripts/check-chrome-layout.mjs measures the real page
 * against the same promises.
 */

/** How the page is arranged: a roomy desktop, a small landscape screen with the panel at the side, or an upright phone with the panel as a bottom sheet. */
export type LayoutMode = "wide" | "side" | "sheet";

/** How far up the bottom sheet is: a peek that leaves the map usable, or expanded for reading. */
export type SheetState = "peek" | "expanded";

/** What is on screen besides the map. */
export interface Chrome {
  /** A term is open (or a tour is about to open one), so the folded "Lines" tab is showing. */
  termOpen: boolean;
  /** Only matters where the panel is a bottom sheet. */
  sheet: SheetState;
  /**
   * While the first-visit note on how to move is showing: how far its top
   * stands above the foot of the row of buttons along the bottom of the map,
   * as measured on the page (see `hintRise`). It grows as the words wrap, and
   * when the hint wraps onto a row of its own above the buttons. Null once
   * the hint has gone.
   */
  hintRise: number | null;
}

/** Before the hint has been measured: two lines of italic on a row of its own above a row of thumb-sized buttons, which reserves at least as much as it will need. */
export const UNMEASURED_HINT_RISE = 112;
/** Room kept between the hint's top and what the camera frames above it. */
const HINT_CLEARANCE = 6;

const COMPACT_MAX_WIDTH = 860;
const COMPACT_MAX_HEIGHT = 500;

/** Wide: the gap kept at the edges; header text plus the paper wash around it, the panel with its gaps, and the folded "Lines" tab with its gap. */
const WIDE_EDGE_GAP = 18;
const WIDE_HEADER_HEIGHT = 100;
const WIDE_PANEL_WIDTH = 450;
const WIDE_LINES_TAB_HEIGHT = 72;

/** Compact screens: the gap kept at the edges, and the side of a button big enough for a thumb. */
const COMPACT_GAP = 10;
const TAP = 44;

/** Side: a one-row header, a narrower panel, the zoom column beside it and one row of buttons along the bottom. */
const SIDE_HEADER_HEIGHT = COMPACT_GAP + TAP + 8;
const SIDE_PANEL_MAX_WIDTH = 340;
const SIDE_PANEL_SHARE = 0.4;
const SIDE_BOTTOM_ROW_HEIGHT = COMPACT_GAP + TAP + 8;

/** Sheet: a two-row header, then a band holding the "Lines" tab and the zoom buttons. */
const SHEET_HEADER_HEIGHT = COMPACT_GAP + TAP + 6 + TAP;
const SHEET_BAND_HEIGHT = 6 + TAP + 4;
/** The tour and layout buttons take a row just above the sheet. */
const SHEET_DOCK_GAP = 8;
const SHEET_BOTTOM_ROW_HEIGHT = SHEET_DOCK_GAP + TAP + 6;
/** A peek holds a title of up to two lines, a two-line blurb, Read more and Listen. */
export const SHEET_PEEK_HEIGHT = 192;
/** Short phones give the tour row to the reader when the sheet is open. */
function dockHeight(view: Size, sheet: SheetState): number {
  return sheet === "expanded" && view.height < 600 ? 0 : SHEET_BOTTOM_ROW_HEIGHT;
}

/**
 * Below these the 2D map's labels are too small to read. A wide screen fits
 * the whole map down to the lower bound, so no label hides behind the panel;
 * on a phone the map would be unreadable that small, so fitting crops the
 * edges and the reader pans.
 */
const WIDE_MIN_FIT_SCALE = 0.4;
const COMPACT_MIN_FIT_SCALE = 0.6;

/** Pure: the smallest scale the 2D map's default fit may use at this screen size. */
export function minFitScale(view: Size): number {
  return layoutMode(view) === "wide" ? WIDE_MIN_FIT_SCALE : COMPACT_MIN_FIT_SCALE;
}

/** Pure: which arrangement a screen of this size gets. */
export function layoutMode({ width, height }: Size): LayoutMode {
  if (width > COMPACT_MAX_WIDTH && height > COMPACT_MAX_HEIGHT) return "wide";
  return height >= width ? "sheet" : "side";
}

/**
 * Pure: how tall the bottom sheet stands in each of its states. Expanded, it
 * stops short of the header, the band and the button row, with no unused
 * strip. Only the 3D map has a button row over the sheet; the 2D map passes
 * `hasDock: false` and its sheet rises to meet the band.
 */
export function sheetHeight(view: Size, sheet: SheetState, hasDock = true): number {
  if (sheet === "peek") return SHEET_PEEK_HEIGHT;
  const chromeAbove = SHEET_HEADER_HEIGHT + SHEET_BAND_HEIGHT + (hasDock ? dockHeight(view, sheet) : 0);
  return Math.max(SHEET_PEEK_HEIGHT, view.height - chromeAbove);
}

/**
 * Pure: the parts of the map hidden behind the header, the panel or sheet
 * (the welcome card and the term panel take the same spot) and the buttons
 * that sit over the map.
 */
export function overlayInsets(view: Size, chrome: Chrome): Insets {
  switch (layoutMode(view)) {
    case "wide":
      return { top: WIDE_HEADER_HEIGHT, right: WIDE_PANEL_WIDTH, bottom: wideFoot(chrome), left: 0 };
    case "side":
      return { top: SIDE_HEADER_HEIGHT, right: sidePanelWidth(view) + 3 * COMPACT_GAP + TAP, bottom: Math.max(SIDE_BOTTOM_ROW_HEIGHT, hintFoot(COMPACT_GAP, chrome.hintRise)), left: 0 };
    case "sheet":
      return { top: SHEET_HEADER_HEIGHT + SHEET_BAND_HEIGHT, right: 0, bottom: sheetHeight(view, chrome.sheet) + sheetFoot(view, chrome), left: 0 };
  }
}

/**
 * Pure: the insets the camera's distance is worked out from. An expanded
 * sheet covers the sky, and fitting the whole map into that space
 * would shrink it to nothing, so the map keeps the size it has over a
 * peeking sheet and only slides up to stay in view.
 */
export function framingInsets(view: Size, chrome: Chrome): Insets {
  return overlayInsets(view, { ...chrome, sheet: "peek" });
}

/**
 * Pure: the part of the screen a label may be drawn in. On a roomy screen
 * the map shows through around the header, so labels may run up there; on a
 * compact one the header and its band span the screen and labels keep below.
 */
export function labelArea(view: Size, chrome: Chrome): Box {
  const insets = overlayInsets(view, chrome);
  const top = layoutMode(view) === "wide" ? 0 : insets.top;
  return { left: insets.left, top, right: view.width - insets.right, bottom: view.height - insets.bottom };
}

/** Pure: how far the hint's top stands above the foot of the row of buttons it shares the dock with, from their boxes on the page. */
export function hintRise(hint: Box, dock: Box): number {
  return dock.bottom - hint.top;
}

/** Wide: the folded "Lines" tab's row while a term is open, or as far up as the hint reaches, which on a narrow desktop is a row of its own above the corner. */
function wideFoot({ termOpen, hintRise: rise }: Chrome): number {
  const linesTab = termOpen || rise !== null ? WIDE_LINES_TAB_HEIGHT : 0;
  return Math.max(linesTab, hintFoot(WIDE_EDGE_GAP, rise));
}

/** Over a sheet the hint stacks above the button row; an expanded sheet leaves no room for it, so it steps aside until the sheet folds. */
function sheetFoot(view: Size, { sheet, hintRise: rise }: Chrome): number {
  return Math.max(dockHeight(view, sheet), sheet === "peek" ? hintFoot(SHEET_DOCK_GAP, rise) : 0);
}

/** The strip along the foot of the map up to just above the hint's top, given the gap under the dock; nothing once the hint has gone. */
function hintFoot(dockGap: number, rise: number | null): number {
  return rise === null ? 0 : dockGap + rise + HINT_CLEARANCE;
}

function sidePanelWidth(view: Size): number {
  return Math.min(SIDE_PANEL_MAX_WIDTH, view.width * SIDE_PANEL_SHARE);
}
