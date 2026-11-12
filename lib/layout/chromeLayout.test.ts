import assert from "node:assert/strict";
import { test } from "node:test";
import { SHEET_PEEK_HEIGHT, framingInsets, labelArea, layoutMode, overlayInsets, sheetHeight, type Chrome } from "./chromeLayout";

const DESKTOP = { width: 1280, height: 800 };
const IPHONE_15 = { width: 393, height: 852 };
const IPHONE_SE = { width: 375, height: 667 };
const PIXEL_7 = { width: 412, height: 915 };
const IPHONE_15_LANDSCAPE = { width: 852, height: 393 };
const PIXEL_7_LANDSCAPE = { width: 915, height: 412 };
const PHONES = [IPHONE_15, IPHONE_SE, PIXEL_7];

const PEEK: Chrome = { termOpen: true, sheet: "peek", hint: false };
const EXPANDED: Chrome = { termOpen: true, sheet: "expanded", hint: false };
const WELCOME: Chrome = { termOpen: false, sheet: "peek", hint: false };
const HINTED = (chrome: Chrome): Chrome => ({ ...chrome, hint: true });

function freeHeight(view: { width: number; height: number }, chrome: Chrome): number {
  const insets = overlayInsets(view, chrome);
  return view.height - insets.top - insets.bottom;
}

test("desktops are wide, upright phones get a sheet, phones on their side get a side panel", () => {
  assert.equal(layoutMode(DESKTOP), "wide");
  assert.equal(layoutMode({ width: 1024, height: 768 }), "wide");
  for (const phone of PHONES) assert.equal(layoutMode(phone), "sheet");
  assert.equal(layoutMode(IPHONE_15_LANDSCAPE), "side");
  assert.equal(layoutMode(PIXEL_7_LANDSCAPE), "side", "wider than the phone breakpoint, but too short for the desktop layout");
});

test("a wide screen keeps the header and panel clear, and the Lines tab while a term is open", () => {
  assert.deepEqual(overlayInsets(DESKTOP, WELCOME), { top: 100, right: 450, bottom: 0, left: 0 });
  assert.deepEqual(overlayInsets(DESKTOP, PEEK), { top: 100, right: 450, bottom: 72, left: 0 });
});

test("the sheet's state does not matter where there is no sheet", () => {
  assert.deepEqual(overlayInsets(DESKTOP, EXPANDED), overlayInsets(DESKTOP, PEEK));
  assert.deepEqual(overlayInsets(IPHONE_15_LANDSCAPE, EXPANDED), overlayInsets(IPHONE_15_LANDSCAPE, PEEK));
});

test("a peeking sheet leaves the map clearly more than half of every phone", () => {
  for (const phone of PHONES) {
    const headerHeight = 104;
    const mapHeight = phone.height - headerHeight - sheetHeight(phone, "peek");
    assert.ok(mapHeight > phone.height * 0.55, `${phone.width}×${phone.height}: ${mapHeight}px of map`);
  }
});

test("on a phone the map is framed between the band under the header and the button row over the sheet", () => {
  const insets = overlayInsets(IPHONE_SE, PEEK);
  assert.equal(insets.left, 0);
  assert.equal(insets.right, 0);
  assert.equal(insets.top, 158);
  assert.equal(insets.bottom, SHEET_PEEK_HEIGHT + 58);
  assert.ok(freeHeight(IPHONE_SE, PEEK) > 250);
});

test("the welcome sheet and a term's sheet peek at the same height, so opening a term does not re-frame a phone", () => {
  assert.deepEqual(overlayInsets(IPHONE_15, WELCOME), overlayInsets(IPHONE_15, PEEK));
});

test("an expanded sheet is taller than a peek on every phone and still leaves a strip of sky", () => {
  for (const phone of PHONES) {
    assert.ok(sheetHeight(phone, "expanded") > sheetHeight(phone, "peek") + 150);
    assert.ok(freeHeight(phone, EXPANDED) >= 56);
  }
});

test("an expanded sheet never stands lower than a peek, even on a very short screen", () => {
  assert.equal(sheetHeight({ width: 300, height: 380 }, "expanded"), SHEET_PEEK_HEIGHT);
});

test("the camera's distance is worked out for a peeking sheet whatever the sheet is doing", () => {
  assert.deepEqual(framingInsets(IPHONE_15, EXPANDED), overlayInsets(IPHONE_15, PEEK));
  assert.deepEqual(framingInsets(DESKTOP, PEEK), overlayInsets(DESKTOP, PEEK));
});

test("a phone on its side keeps the panel, the zoom column and a row of buttons clear, and still has a usable map", () => {
  for (const phone of [IPHONE_15_LANDSCAPE, PIXEL_7_LANDSCAPE]) {
    const insets = overlayInsets(phone, PEEK);
    assert.equal(insets.right, 340 + 30 + 44);
    assert.ok(phone.width - insets.right > 400);
    assert.ok(freeHeight(phone, PEEK) > 250);
  }
});

test("labels may run up beside the header on a wide screen but keep below the chrome on a compact one", () => {
  assert.deepEqual(labelArea(DESKTOP, PEEK), { left: 0, top: 0, right: 830, bottom: 728 });
  assert.deepEqual(labelArea(IPHONE_SE, PEEK), { left: 0, top: 158, right: 375, bottom: 667 - 176 - 58 });
});

test("the move hint's row is kept clear on every layout, so a first visit frames the map above it", () => {
  assert.equal(overlayInsets(DESKTOP, HINTED(WELCOME)).bottom, 72, "a wide screen's hint shares the Lines tab's row");
  assert.equal(overlayInsets(DESKTOP, HINTED(PEEK)).bottom, overlayInsets(DESKTOP, PEEK).bottom);
  for (const view of [IPHONE_SE, IPHONE_15_LANDSCAPE]) {
    assert.equal(overlayInsets(view, HINTED(PEEK)).bottom, overlayInsets(view, PEEK).bottom + 68, `${view.width}×${view.height}`);
  }
});

test("an expanded sheet hides the hint, so it reserves no row for it", () => {
  assert.deepEqual(overlayInsets(IPHONE_15, HINTED(EXPANDED)), overlayInsets(IPHONE_15, EXPANDED));
});

test("with the hint showing a peek still leaves a phone a usable map", () => {
  for (const phone of PHONES) assert.ok(freeHeight(phone, HINTED(PEEK)) > 200, `${phone.width}×${phone.height}`);
});
