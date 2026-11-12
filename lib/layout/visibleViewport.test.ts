import assert from "node:assert/strict";
import { test } from "node:test";
import { visibleViewportBox } from "./visibleViewport";

test("the app is as tall as what is visible, and moves down with it", () => {
  assert.deepEqual(visibleViewportBox({ height: 739.4, offsetTop: 0, scale: 1 }), { "--viewport-top": "0px", "--viewport-height": "739px" });
  assert.deepEqual(visibleViewportBox({ height: 420, offsetTop: 312.6, scale: 1 }), { "--viewport-top": "313px", "--viewport-height": "420px" });
});

test("when Safari's bars hide, the app grows with the visible viewport", () => {
  const withBars = visibleViewportBox({ height: 659, offsetTop: 0, scale: 1 });
  const withoutBars = visibleViewportBox({ height: 750, offsetTop: 0, scale: 1 });
  assert.ok(parseInt(withoutBars!["--viewport-height"]) > parseInt(withBars!["--viewport-height"]));
});

test("pinched in, or with no visual viewport, the stylesheet's dynamic viewport height takes over", () => {
  assert.equal(visibleViewportBox({ height: 300, offsetTop: 120, scale: 2.5 }), null);
  assert.equal(visibleViewportBox(null), null);
  assert.equal(visibleViewportBox({ height: 0, offsetTop: 0, scale: 1 }), null);
});

test("an overscroll bounce above the top never pushes the app up off the screen", () => {
  assert.equal(visibleViewportBox({ height: 700, offsetTop: -24, scale: 1 })!["--viewport-top"], "0px");
});
