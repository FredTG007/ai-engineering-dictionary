import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { NO_INSETS } from "../map/viewport";
import { cameraPosition, frameToFit, freeAreaCentre, worldUnitsPerPixel } from "./cameraFraming";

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

const TOP_DOWN = { azimuth: 0, polar: 0 };
const square = [
  { x: -5, y: 0, z: -5 },
  { x: 5, y: 0, z: -5 },
  { x: 5, y: 0, z: 5 },
  { x: -5, y: 0, z: 5 },
];

test("from straight above, a square fits the short side of the screen and is centred", () => {
  const pose = frameToFit(square, TOP_DOWN, view, NO_INSETS, 90);
  close(pose.distance, 5);
  close(pose.target.x, 0);
  close(pose.target.z, 0);
});

test("padding and overlays push the framing camera back", () => {
  const bare = frameToFit(square, TOP_DOWN, view, NO_INSETS, 90);
  const padded = frameToFit(square, TOP_DOWN, view, NO_INSETS, 90, { x: 0, y: 50 });
  const covered = frameToFit(square, TOP_DOWN, view, { ...NO_INSETS, right: 800 }, 90);
  assert.ok(padded.distance > bare.distance);
  assert.equal(frameToFit(square, TOP_DOWN, view, NO_INSETS, 90, { x: 50, y: 0 }).distance, bare.distance, "room across costs nothing while the height is what limits");
  assert.ok(covered.distance > padded.distance);
});

test("seen at a slant, every point lands inside the screen, the outermost on its edge, the silhouette centred", () => {
  const tower = [...square, ...square.map((point) => ({ ...point, y: 10 }))];
  const pose = frameToFit(tower, { azimuth: -0.4, polar: 0.95 }, view, NO_INSETS, 35);
  const eye = cameraPosition(pose);
  const camera = new PerspectiveCamera(35, view.width / view.height, 0.1, 1000);
  camera.position.set(eye.x, eye.y, eye.z);
  camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
  camera.updateMatrixWorld();
  const onScreen = tower.map((point) => new Vector3(point.x, point.y, point.z).project(camera));
  const xs = onScreen.map((point) => point.x);
  const ys = onScreen.map((point) => point.y);
  const furthest = Math.max(...xs.map(Math.abs), ...ys.map(Math.abs));
  assert.ok(furthest <= 1 + 1e-9 && furthest > 0.995, `outermost point at ${furthest}`);
  assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs)) < 0.02 && Math.abs(Math.min(...ys) + Math.max(...ys)) < 0.02);
});

test("the camera of a top-down pose hangs straight above its target", () => {
  const eye = cameraPosition({ target: { x: 1, y: 2, z: 3 }, distance: 10, azimuth: 0, polar: 0 });
  close(eye.x, 1);
  close(eye.y, 12);
  close(eye.z, 3);
});
