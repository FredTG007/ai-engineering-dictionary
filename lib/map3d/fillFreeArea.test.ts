import assert from "node:assert/strict";
import { test } from "node:test";
import { cameraBasis, cameraPosition, type CameraPose } from "./cameraFraming";
import { fillFreeArea, slideToFill } from "./fillFreeArea";
import { CLEARANCE } from "./stationPose";
import type { Vec3 } from "./types";

const FOV = 35;
const PHONE = { width: 393, height: 852 };
/** An iPhone 15 upright over a peeking sheet: header and band above, button row and sheet below. */
const PHONE_INSETS = { top: 158, right: 0, bottom: 250, left: 0 };
const STATION: Vec3 = { x: 0, y: 0, z: 0 };
const READING: CameraPose = { target: STATION, distance: 30, azimuth: 0, polar: 0.72 };
const CEILING = 1;
/** Half the free area's height, as a tangent of the view angle. */
const REACH_UP = ((PHONE.height - PHONE_INSETS.top - PHONE_INSETS.bottom) / 2) * (Math.tan((FOV * Math.PI) / 360) / (PHONE.height / 2));

/** A patch of stations every two units over the ground, from `fromZ` to `toZ` (south is +z, towards a camera looking north). */
function patch(fromZ: number, toZ: number, halfWidth = 12): Vec3[] {
  const points: Vec3[] = [];
  for (let z = fromZ; z <= toZ; z += 2) for (let x = -halfWidth; x <= halfWidth; x += 2) points.push({ x, y: 0, z });
  return points;
}

/** How far up the middle of the free area a point is drawn, as a share of the way to its edge. */
function heightOnScreen(point: Vec3, pose: CameraPose): number {
  const { up, back } = cameraBasis(pose);
  const offset = { x: point.x - pose.target.x, y: point.y - pose.target.y, z: point.z - pose.target.z };
  const along = (axis: Vec3) => offset.x * axis.x + offset.y * axis.y + offset.z * axis.z;
  return along(up) / (pose.distance - along(back)) / REACH_UP;
}

test("a station on the far edge of the scene is lifted up the screen so the scene below fills the empty sky above it", () => {
  const scene = patch(0, 40);
  assert.ok(heightOnScreen(STATION, READING) === 0, "read from the middle, everything above the station is empty sky");
  const filled = fillFreeArea(READING, scene, PHONE, PHONE_INSETS, FOV, CEILING);
  const lifted = heightOnScreen(STATION, filled);
  assert.ok(lifted > 0.3, `the station now sits ${lifted.toFixed(2)} of the way up`);
  assert.ok(lifted <= 0.45 + 1e-9, "but stays well inside the free area");
});

test("only the target moves: the camera keeps its distance and angles", () => {
  const filled = fillFreeArea(READING, patch(0, 40), PHONE, PHONE_INSETS, FOV, CEILING);
  assert.equal(filled.distance, READING.distance);
  assert.equal(filled.azimuth, READING.azimuth);
  assert.equal(filled.polar, READING.polar);
});

test("a station in the thick of the scene stays in the middle", () => {
  const filled = fillFreeArea(READING, patch(-40, 40), PHONE, PHONE_INSETS, FOV, CEILING);
  assert.deepEqual(filled.target, READING.target);
});

test("a station on the near edge is moved down the screen, filling the empty strip below it", () => {
  const filled = fillFreeArea(READING, patch(-40, 0), PHONE, PHONE_INSETS, FOV, CEILING);
  assert.ok(heightOnScreen(STATION, filled) < -0.3);
});

test("a small scene that fits is centred in the free area", () => {
  const scene = patch(0, 4, 2);
  const filled = fillFreeArea(READING, scene, PHONE, PHONE_INSETS, FOV, CEILING);
  const heights = scene.map((point) => heightOnScreen(point, filled));
  const middle = (Math.max(...heights) + Math.min(...heights)) / 2;
  assert.ok(Math.abs(middle) < 0.02, `the scene's middle is ${middle.toFixed(3)} off`);
});

test("the camera never comes down into the scene to fill the screen", () => {
  const lowCamera: CameraPose = { ...READING, distance: 6, polar: 1.3 };
  const highCeiling = cameraPosition(lowCamera).y - CLEARANCE - 0.05;
  const filled = fillFreeArea(lowCamera, patch(0, 40), PHONE, PHONE_INSETS, FOV, highCeiling);
  assert.ok(cameraPosition(filled).y >= highCeiling + CLEARANCE - 1e-9);
});

test("sliding to fill: centre what fits, pull in what spills over one side, leave what spills over both", () => {
  const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
  near(slideToFill({ low: -0.2, high: 0.4 }, 1), -0.1);
  assert.equal(slideToFill({ low: -3, high: 0 }, 1), 0.45, "capped, so the station stays in view");
  near(slideToFill({ low: -1.2, high: 0.9 }, 1), 0.1);
  assert.equal(slideToFill({ low: 0, high: 2 }, 1), -0.45);
  assert.equal(slideToFill({ low: -2, high: 2 }, 1), 0);
});
