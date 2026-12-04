import assert from "node:assert/strict";
import { test } from "node:test";
import { SHEET_PEEK_HEIGHT, UNMEASURED_HINT_RISE, framingInsets, hintRise, minFitScale, labelArea, layoutMode, overlayInsets, sheetHeight, type Chrome } from "./chromeLayout";

const DESKTOP = { width: 1280, height: 800 };
const IPHONE_15 = { width: 393, height: 852 };
const IPHONE_SE = { width: 375, height: 667 };
const PIXEL_7 = { width: 412, height: 915 };
const IPHONE_15_LANDSCAPE = { width: 852, height: 393 };
const PIXEL_7_LANDSCAPE = { width: 915, height: 412 };
const PHONES = [IPHONE_15, IPHONE_SE, PIXEL_7];

const PEEK: Chrome = { termOpen: true, sheet: "peek", hintRise: null };
const EXPANDED: Chrome = { termOpen: true, sheet: "expanded", hintRise: null };
const WELCOME: Chrome = { termOpen: false, sheet: "peek", hintRise: null };
/** As measured at 1280×800: the hint shares the bottom row with the corner's buttons. */
const HINT_BESIDE_CORNER = 46;
/** As measured at 1024×768 with a term open: the hint wraps onto a row of its own above the tour picker, "More layouts" and the "Lines" tab. */
const HINT_ABOVE_CORNER = 180;
const HINTED = (chrome: Chrome, rise = UNMEASURED_HINT_RISE): Chrome => ({ ...chrome, hintRise: rise });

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
  assert.equal(SHEET_PEEK_HEIGHT, 192, "keep in step with --sheet-height in app/globals.css and SHEET.peekHeight in scripts/check-chrome-layout.mjs");
  assert.ok(freeHeight(IPHONE_SE, PEEK) > 250);
});

test("the welcome sheet and a term's sheet peek at the same height, so opening a term does not re-frame a phone", () => {
  assert.deepEqual(overlayInsets(IPHONE_15, WELCOME), overlayInsets(IPHONE_15, PEEK));
});

test("an expanded sheet is taller than a peek on every phone and fills the space below the controls", () => {
  for (const phone of PHONES) {
    assert.ok(sheetHeight(phone, "expanded") > sheetHeight(phone, "peek") + 150);
    assert.equal(freeHeight(phone, EXPANDED), 0);
  }
});

test("with no button row over it, as on the 2D map, an expanded sheet meets the band on every phone", () => {
  for (const phone of PHONES) {
    assert.equal(sheetHeight(phone, "expanded", false), phone.height - 158, "keep in step with the 2D --sheet-height in app/globals.css");
  }
});

test("an expanded sheet never stands lower than a peek, even on a very short screen", () => {
  assert.equal(sheetHeight({ width: 300, height: 330 }, "expanded"), SHEET_PEEK_HEIGHT);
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
  assert.deepEqual(labelArea(IPHONE_SE, PEEK), { left: 0, top: 158, right: 375, bottom: 667 - 192 - 58 });
});

test("the move hint's row is kept clear on every layout, so a first visit frames the map above it", () => {
  assert.equal(overlayInsets(DESKTOP, HINTED(WELCOME, HINT_BESIDE_CORNER)).bottom, 72, "a wide screen's hint beside the corner shares the Lines tab's row");
  assert.equal(overlayInsets(DESKTOP, HINTED(PEEK, HINT_BESIDE_CORNER)).bottom, overlayInsets(DESKTOP, PEEK).bottom);
  for (const view of [IPHONE_SE, IPHONE_15_LANDSCAPE]) {
    const dockFoot = view === IPHONE_SE ? view.height - SHEET_PEEK_HEIGHT - 8 : view.height - 10;
    const hintTop = dockFoot - UNMEASURED_HINT_RISE;
    assert.ok(view.height - overlayInsets(view, HINTED(PEEK)).bottom < hintTop, `${view.width}×${view.height}: the framed map stops above the hint`);
    assert.ok(overlayInsets(view, HINTED(PEEK)).bottom >= overlayInsets(view, PEEK).bottom + 60, `${view.width}×${view.height}: a row of its own`);
  }
});

test("on a 1024-wide desktop the hint wraps above the corner, and the framing keeps clear of all of it", () => {
  const view = { width: 1024, height: 768 };
  const insets = overlayInsets(view, HINTED(PEEK, HINT_ABOVE_CORNER));
  assert.ok(insets.bottom >= 18 + HINT_ABOVE_CORNER, `the foot kept clear (${insets.bottom}px) reaches the hint's top`);
  assert.ok(view.height - insets.top - insets.bottom > 300, "and still leaves a usable map");
  assert.deepEqual(labelArea(view, HINTED(PEEK, HINT_ABOVE_CORNER)).bottom, view.height - insets.bottom, "labels keep above the hint too");
});

test("a hint whose words wrap onto more lines keeps more of the foot clear", () => {
  for (const view of [DESKTOP, IPHONE_15, IPHONE_15_LANDSCAPE]) {
    assert.ok(overlayInsets(view, HINTED(PEEK, 200)).bottom > overlayInsets(view, HINTED(PEEK, 120)).bottom, `${view.width}×${view.height}`);
  }
});

test("the hint's rise is how far its top stands above the foot of the dock", () => {
  const dock = { left: 18, top: 570, right: 526, bottom: 750 };
  assert.equal(hintRise({ left: 18, top: 570, right: 526, bottom: 624 }, dock), 180);
  assert.equal(hintRise({ left: 320, top: 704, right: 526, bottom: 750 }, dock), HINT_BESIDE_CORNER);
});

test("an expanded sheet hides the hint, so it reserves no row for it", () => {
  assert.deepEqual(overlayInsets(IPHONE_15, HINTED(EXPANDED)), overlayInsets(IPHONE_15, EXPANDED));
});

test("with the hint showing a peek still leaves a phone a usable map, even the small one with a two-line title's taller peek", () => {
  for (const phone of PHONES) assert.ok(freeHeight(phone, HINTED(PEEK)) > 180, `${phone.width}×${phone.height}`);
});

test("desktop may fit the whole 2D map at a small scale, a phone keeps text readable", () => {
  assert.ok(minFitScale({ width: 1280, height: 720 }) < minFitScale({ width: 390, height: 844 }));
});
