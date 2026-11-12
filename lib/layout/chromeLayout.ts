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
  /** The first-visit note on how to move is showing, and takes a row of its own over the buttons along the foot. */
  hint: boolean;
}

const COMPACT_MAX_WIDTH = 860;
const COMPACT_MAX_HEIGHT = 500;

/** Wide: header text plus the paper wash around it, the panel with its gaps, and the folded "Lines" tab with its gap. */
const WIDE_HEADER_HEIGHT = 100;
const WIDE_PANEL_WIDTH = 450;
const WIDE_LINES_TAB_HEIGHT = 72;
/** The move hint's row, two lines of italic on a compact screen, with its gap. */
const HINT_ROW_HEIGHT = 68;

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
const SHEET_BOTTOM_ROW_HEIGHT = 8 + TAP + 6;
export const SHEET_PEEK_HEIGHT = 176;
/** Sky left showing between the band and the button row while the sheet is expanded. */
const SHEET_EXPANDED_SKY = 56;

/** Pure: which arrangement a screen of this size gets. */
export function layoutMode({ width, height }: Size): LayoutMode {
  if (width > COMPACT_MAX_WIDTH && height > COMPACT_MAX_HEIGHT) return "wide";
  return height >= width ? "sheet" : "side";
}

/** Pure: how tall the bottom sheet stands in each of its states. Expanded, it stops short of the header, the band and the button row, with a strip of sky between. */
export function sheetHeight(view: Size, sheet: SheetState): number {
  if (sheet === "peek") return SHEET_PEEK_HEIGHT;
  const chromeAbove = SHEET_HEADER_HEIGHT + SHEET_BAND_HEIGHT + SHEET_EXPANDED_SKY + SHEET_BOTTOM_ROW_HEIGHT;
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
      return { top: WIDE_HEADER_HEIGHT, right: WIDE_PANEL_WIDTH, bottom: chrome.termOpen || chrome.hint ? WIDE_LINES_TAB_HEIGHT : 0, left: 0 };
    case "side":
      return { top: SIDE_HEADER_HEIGHT, right: sidePanelWidth(view) + 3 * COMPACT_GAP + TAP, bottom: SIDE_BOTTOM_ROW_HEIGHT + (chrome.hint ? HINT_ROW_HEIGHT : 0), left: 0 };
    case "sheet":
      return { top: SHEET_HEADER_HEIGHT + SHEET_BAND_HEIGHT, right: 0, bottom: sheetHeight(view, chrome.sheet) + SHEET_BOTTOM_ROW_HEIGHT + sheetHintRow(chrome), left: 0 };
  }
}

/**
 * Pure: the insets the camera's distance is worked out from. An expanded
 * sheet leaves only a strip of sky, and fitting the whole map into a strip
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

/** Over a sheet the hint stacks above the button row; an expanded sheet leaves no room for it, so it steps aside until the sheet folds. */
function sheetHintRow(chrome: Chrome): number {
  return chrome.hint && chrome.sheet === "peek" ? HINT_ROW_HEIGHT : 0;
}

function sidePanelWidth(view: Size): number {
  return Math.min(SIDE_PANEL_MAX_WIDTH, view.width * SIDE_PANEL_SHARE);
}
