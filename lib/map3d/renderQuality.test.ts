import assert from "node:assert/strict";
import { test } from "node:test";
import { PIXEL_RATIO_FLOOR, lowerPixelRatio, renderQualityFor, type DeviceSignals } from "./renderQuality";

const DESKTOP: DeviceSignals = { coarsePointer: false, shortSide: 900, memoryGb: 8, cores: 8 };
const IPHONE_15: DeviceSignals = { coarsePointer: true, shortSide: 393, cores: 6 };
const IPHONE_SE: DeviceSignals = { coarsePointer: true, shortSide: 375, cores: 6 };
const PIXEL_7: DeviceSignals = { coarsePointer: true, shortSide: 412, memoryGb: 8, cores: 8 };
const OLD_ANDROID: DeviceSignals = { coarsePointer: true, shortSide: 360, memoryGb: 2, cores: 4 };

test("a regular desktop keeps full quality", () => {
  const quality = renderQualityFor(DESKTOP);
  assert.equal(quality.maxPixelRatio, 2);
  assert.equal(quality.antialias, true);
  assert.equal(quality.skyMotes, 220);
  assert.equal(quality.ambientFps, 30);
  assert.deepEqual(renderQualityFor({ coarsePointer: false, shortSide: 1080 }), quality, "browsers that say nothing about the device get the same");
});

test("phones never render above 1.5 pixels per CSS pixel, and keep a living sky", () => {
  for (const phone of [IPHONE_15, IPHONE_SE, PIXEL_7, OLD_ANDROID]) {
    const quality = renderQualityFor(phone);
    assert.ok(quality.maxPixelRatio <= 1.5);
    assert.ok(quality.skyMotes >= 60, "sparser, but never an empty sky");
    assert.ok(quality.ambientFps >= 20);
    assert.equal(quality.touch, true);
  }
  assert.equal(renderQualityFor(IPHONE_15).skyMotes, 110, "a normal phone keeps the sky it had");
});

test("a small phone draws fewer pixels than a regular one", () => {
  assert.ok(renderQualityFor(IPHONE_SE).maxPixelRatio < renderQualityFor(IPHONE_15).maxPixelRatio);
});

test("a phone short of memory or cores, or saving data, drops to one pixel per CSS pixel and a sparser, slower sky", () => {
  const regular = renderQualityFor(PIXEL_7);
  for (const lowEnd of [OLD_ANDROID, { ...PIXEL_7, cores: 2 }, { ...PIXEL_7, saveData: true }]) {
    const quality = renderQualityFor(lowEnd);
    assert.equal(quality.maxPixelRatio, 1);
    assert.ok(quality.skyMotes < regular.skyMotes);
    assert.ok(quality.ambientFps < regular.ambientFps);
  }
});

test("a modest desktop keeps its shapes and antialiasing but draws fewer pixels", () => {
  const quality = renderQualityFor({ ...DESKTOP, memoryGb: 2 });
  const full = renderQualityFor(DESKTOP);
  assert.ok(quality.maxPixelRatio < full.maxPixelRatio);
  assert.equal(quality.antialias, true);
  assert.equal(quality.stationSides, full.stationSides);
  assert.equal(renderQualityFor({ ...DESKTOP, saveData: true }).maxPixelRatio, quality.maxPixelRatio);
});

test("struggling frames step the pixel ratio down a quarter at a time, never below the floor", () => {
  assert.equal(lowerPixelRatio(2), 1.75);
  assert.equal(lowerPixelRatio(1.25), PIXEL_RATIO_FLOOR);
  assert.equal(lowerPixelRatio(PIXEL_RATIO_FLOOR), PIXEL_RATIO_FLOOR);
});
