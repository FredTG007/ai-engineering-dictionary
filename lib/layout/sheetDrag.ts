import type { SheetState } from "./chromeLayout";

/** A drag shorter than this is a tap that wobbled, and changes nothing by itself. */
export const DRAG_SLOP_PIXELS = 6;
/** Dragging at least this far towards the other state commits to it; less springs back. */
export const DRAG_COMMIT_PIXELS = 40;

/** Pure: whether the finger travelled far enough to count as a drag rather than a tap. */
export function isDrag(upwardPixels: number): boolean {
  return Math.abs(upwardPixels) >= DRAG_SLOP_PIXELS;
}

/** Pure: the state a sheet settles in once a drag of `upwardPixels` (negative for downwards) lets go. */
export function sheetAfterDrag(state: SheetState, upwardPixels: number): SheetState {
  if (upwardPixels >= DRAG_COMMIT_PIXELS) return "expanded";
  if (upwardPixels <= -DRAG_COMMIT_PIXELS) return "peek";
  return state;
}

/** Pure: the other state, which a tap on the handle switches to. */
export function toggledSheet(state: SheetState): SheetState {
  return state === "peek" ? "expanded" : "peek";
}

/** Pure: how tall the sheet stands mid-drag, held between its two resting heights. */
export function draggedSheetHeight(startHeight: number, upwardPixels: number, peekHeight: number, expandedHeight: number): number {
  return Math.min(expandedHeight, Math.max(peekHeight, startHeight + upwardPixels));
}
