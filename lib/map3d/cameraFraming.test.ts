import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_INSETS } from "../map/viewport";
import { distanceToFit, freeAreaCentre, worldUnitsPerPixel } from "./cameraFraming";

const view = { width: 1000, height: 500 };
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test("with a 90° lens the screen is twice as tall as the camera is far", () => {
  close(worldUnitsPerPixel(10, 90, 500), 20 / 500);
});

test("with nothing covering the screen the free area is centred", () => {
  assert.deepEqual(freeAreaCentre(NO_INSETS), { x: 0, y: 0 });
});

test("a panel on the right moves the free area left by half the panel's width", () => {
  assert.deepEqual(freeAreaCentre({ ...NO_INSETS, right: 400 }), { x: -200, y: 0 });
});

test("a sheet at the bottom moves the free area up, a header pushes it back down", () => {
  assert.deepEqual(freeAreaCentre({ ...NO_INSETS, top: 100, bottom: 300 }), { x: 0, y: -100 });
});

test("a sphere fits the short side of the screen", () => {
  close(distanceToFit(5, view, NO_INSETS, 90), 5);
  close(distanceToFit(5, { width: 250, height: 500 }, NO_INSETS, 90), 10);
});

test("overlays push the camera back", () => {
  close(distanceToFit(5, view, { ...NO_INSETS, bottom: 250 }, 90), 10);
});
