import assert from "node:assert/strict";
import { test } from "node:test";
import { DRAG_COMMIT_PIXELS, DRAG_SLOP_PIXELS, draggedSheetHeight, isDrag, sheetAfterDrag, toggledSheet } from "./sheetDrag";

test("a wobble is a tap, anything further is a drag in either direction", () => {
  assert.equal(isDrag(DRAG_SLOP_PIXELS - 1), false);
  assert.equal(isDrag(DRAG_SLOP_PIXELS), true);
  assert.equal(isDrag(-DRAG_SLOP_PIXELS), true);
});

test("dragging far enough up expands the sheet and far enough down folds it to a peek", () => {
  assert.equal(sheetAfterDrag("peek", DRAG_COMMIT_PIXELS), "expanded");
  assert.equal(sheetAfterDrag("expanded", -DRAG_COMMIT_PIXELS), "peek");
});

test("a short drag springs back to where the sheet was", () => {
  assert.equal(sheetAfterDrag("peek", DRAG_COMMIT_PIXELS - 1), "peek");
  assert.equal(sheetAfterDrag("expanded", -(DRAG_COMMIT_PIXELS - 1)), "expanded");
});

test("dragging further the way the sheet already is leaves it there", () => {
  assert.equal(sheetAfterDrag("expanded", 200), "expanded");
  assert.equal(sheetAfterDrag("peek", -200), "peek");
});

test("a tap switches between the two states", () => {
  assert.equal(toggledSheet("peek"), "expanded");
  assert.equal(toggledSheet("expanded"), "peek");
});

test("mid-drag the sheet follows the finger but stays between its resting heights", () => {
  assert.equal(draggedSheetHeight(176, 100, 176, 580), 276);
  assert.equal(draggedSheetHeight(176, 900, 176, 580), 580);
  assert.equal(draggedSheetHeight(580, -900, 176, 580), 176);
});
