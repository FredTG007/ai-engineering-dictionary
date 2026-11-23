import assert from "node:assert/strict";
import { test } from "node:test";
import { cameraPosition } from "./cameraFraming";
import { NO_INSETS } from "../map/viewport";
import { MIN_READING_DISTANCE, readingDistance, stationPose } from "./stationPose";

const limits = { ceiling: 10.5, minPolar: 0.12, reading: 20 };
const farOff = { azimuth: -0.4, polar: 0.95, distance: 60 };

test("from far away the camera flies in to the reading distance, keeping its bearing", () => {
  const pose = stationPose({ x: 3, y: 10.5, z: 2 }, farOff, limits);
  assert.equal(pose.distance, limits.reading);
  assert.equal(pose.azimuth, farOff.azimuth);
  assert.deepEqual(pose.target, { x: 3, y: 10.5, z: 2 });
});

test("a camera that is already closer stays where it is", () => {
  assert.equal(stationPose({ x: 0, y: 10.5, z: 0 }, { ...farOff, distance: 9 }, limits).distance, 9);
});

test("on the top deck the camera keeps its angle", () => {
  assert.equal(stationPose({ x: 0, y: 10.5, z: 0 }, farOff, limits).polar, farOff.polar);
});

test("for a station on the bottom deck the camera tips up until it clears the top deck", () => {
  const pose = stationPose({ x: 0, y: 0, z: 0 }, farOff, limits);
  assert.ok(pose.polar < farOff.polar);
  assert.ok(cameraPosition(pose).y > limits.ceiling + 1);
});

test("a camera too close to clear the scene backs off rather than going top-down past its limit", () => {
  const pose = stationPose({ x: 0, y: 0, z: 0 }, { ...farOff, distance: 5 }, limits);
  assert.ok(pose.polar >= limits.minPolar);
  assert.ok(cameraPosition(pose).y > limits.ceiling + 1);
});

test("a phone reads a station from further back than a desktop, so as many neighbours fit across", () => {
  const desktop = readingDistance({ width: 1440, height: 900 }, { ...NO_INSETS, right: 450 }, 35);
  const phone = readingDistance({ width: 390, height: 844 }, NO_INSETS, 35);
  assert.ok(phone > desktop * 1.5);
  assert.ok(Math.abs((desktop * 990) / 900 - (phone * 390) / 844) < 1e-9, "the same world width spans the free width on both");
});

test("a very wide screen does not bring the camera closer than the minimum", () => {
  assert.equal(readingDistance({ width: 4000, height: 800 }, NO_INSETS, 35), MIN_READING_DISTANCE);
});
