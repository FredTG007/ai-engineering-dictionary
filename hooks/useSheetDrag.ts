"use client";

import { useRef, type PointerEvent } from "react";
import { sheetHeight, type SheetState } from "@/lib/layout/chromeLayout";
import { draggedSheetHeight, isDrag, sheetAfterDrag, toggledSheet } from "@/lib/layout/sheetDrag";

/** The page reads the sheet's height from this property, so the buttons above the sheet follow a drag too. */
const HEIGHT_PROPERTY = "--sheet-height";
const DRAGGING_ATTRIBUTE = "data-sheet-dragging";

interface Drag {
  frame: HTMLElement;
  startY: number;
  startHeight: number;
  moved: boolean;
}

/**
 * Lets a handle drag the bottom sheet between its peek and expanded heights,
 * or switch between them with a tap or the keyboard. While the finger is
 * down the height is written straight to the page; on release the sheet
 * settles in a state and the stylesheet takes over again.
 */
export function useSheetDrag(sheet: SheetState, onChange: (sheet: SheetState) => void) {
  const drag = useRef<Drag | null>(null);
  const draggedSinceDown = useRef(false);

  const upwardPixels = (event: PointerEvent) => (drag.current ? drag.current.startY - event.clientY : 0);

  const release = () => {
    const current = drag.current;
    if (!current) return;
    current.frame.style.removeProperty(HEIGHT_PROPERTY);
    current.frame.removeAttribute(DRAGGING_ATTRIBUTE);
    drag.current = null;
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const frame = event.currentTarget.closest<HTMLElement>(".app");
    const panel = event.currentTarget.closest<HTMLElement>(".panel");
    if (!frame || !panel) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    draggedSinceDown.current = false;
    drag.current = { frame, startY: event.clientY, startHeight: panel.getBoundingClientRect().height, moved: false };
  };

  const onPointerMove = (event: PointerEvent) => {
    const current = drag.current;
    if (!current) return;
    const upward = upwardPixels(event);
    if (!current.moved && !isDrag(upward)) return;
    current.moved = true;
    const view = { width: window.innerWidth, height: window.innerHeight };
    /** Only the 3D map keeps a row of buttons over the sheet. */
    const hasDock = current.frame.dataset.view === "3d";
    const height = draggedSheetHeight(current.startHeight, upward, sheetHeight(view, "peek"), sheetHeight(view, "expanded", hasDock));
    current.frame.setAttribute(DRAGGING_ATTRIBUTE, "true");
    current.frame.style.setProperty(HEIGHT_PROPERTY, `${height}px`);
  };

  const onPointerUp = (event: PointerEvent) => {
    const current = drag.current;
    if (!current) return;
    const upward = upwardPixels(event);
    draggedSinceDown.current = current.moved;
    release();
    if (current.moved) onChange(sheetAfterDrag(sheet, upward));
  };

  /** A tap, or Enter and Space from the keyboard; the click that ends a drag is not one. */
  const onClick = () => {
    if (!draggedSinceDown.current) onChange(toggledSheet(sheet));
    draggedSinceDown.current = false;
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: release, onClick };
}
