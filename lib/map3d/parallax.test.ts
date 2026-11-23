import assert from "node:assert/strict";
import { test } from "node:test";
import { cameraPosition, type CameraPose } from "./cameraFraming";
import { NO_LEAN, leanedCameraPosition, pointerLean, steadiedLean, tiltAccess, tiltLean, type TiltEnvironment } from "./parallax";

const VIEW = { width: 1000, height: 500 };
const POSE: CameraPose = { target: { x: 3, y: 0, z: -2 }, distance: 50, azimuth: 0, polar: 0.72 };
const gap = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

test("the pointer leans from -1 at one edge to 1 at the other, 0 in the middle", () => {
  assert.deepEqual(pointerLean({ x: 500, y: 250 }, VIEW), { x: 0, y: 0 });
  assert.deepEqual(pointerLean({ x: 0, y: 500 }, VIEW), { x: -1, y: 1 });
  assert.deepEqual(pointerLean({ x: 4000, y: -90 }, VIEW), { x: 1, y: -1 });
});

test("tilt is measured from how the device was first held, and tops out", () => {
  const rest = { beta: 40, gamma: -5 };
  assert.deepEqual(tiltLean(rest, rest), { x: 0, y: 0 });
  assert.deepEqual(tiltLean({ beta: 49, gamma: 4 }, rest), { x: 0.5, y: 0.5 });
  assert.deepEqual(tiltLean({ beta: -80, gamma: 90 }, rest), { x: 1, y: -1 });
});

test("a tremor of the hand is ignored; a real tilt is followed", () => {
  const held = { x: 0.3, y: -0.1 };
  assert.equal(steadiedLean(held, { x: 0.31, y: -0.105 }), held);
  assert.deepEqual(steadiedLean(held, { x: 0.4, y: -0.1 }), { x: 0.4, y: -0.1 });
});

test("with no lean the camera is where its pose puts it", () => {
  assert.deepEqual(leanedCameraPosition(POSE, NO_LEAN), cameraPosition(POSE));
});

test("leaning moves the camera a little, across its line of sight, in proportion to its distance", () => {
  const upright = cameraPosition(POSE);
  const leaned = leanedCameraPosition(POSE, { x: 1, y: 0 });
  assert.ok(leaned.x > upright.x, "leaning right moves it right");
  assert.ok(gap(leaned, upright) > 0 && gap(leaned, upright) < POSE.distance * 0.05);
  const sight = { x: POSE.target.x - upright.x, y: POSE.target.y - upright.y, z: POSE.target.z - upright.z };
  const step = { x: leaned.x - upright.x, y: leaned.y - upright.y, z: leaned.z - upright.z };
  assert.ok(Math.abs(sight.x * step.x + sight.y * step.y + sight.z * step.z) < 1e-9);
  const far = leanedCameraPosition({ ...POSE, distance: 100 }, { x: 1, y: 0 });
  assert.ok(Math.abs(gap(far, cameraPosition({ ...POSE, distance: 100 })) - 2 * gap(leaned, upright)) < 1e-9);
});

test("leaning down lowers the camera", () => {
  assert.ok(leanedCameraPosition(POSE, { x: 0, y: 1 }).y < cameraPosition(POSE).y);
});

const PHONE: TiltEnvironment = { supported: true, secureContext: true, coarsePointer: true, needsPermission: false, declined: false, reducedMotion: false };

test("a phone that hands out tilt freely just uses it", () => {
  assert.equal(tiltAccess(PHONE), "on");
});

test("a phone that wants permission is asked once, and never again after a no", () => {
  assert.equal(tiltAccess({ ...PHONE, needsPermission: true }), "ask");
  assert.equal(tiltAccess({ ...PHONE, needsPermission: true, declined: true }), "off");
});

test("no sensor, an insecure page, a desktop or reduced motion all skip tilt", () => {
  for (const without of [{ supported: false }, { secureContext: false }, { coarsePointer: false }, { reducedMotion: true }]) {
    assert.equal(tiltAccess({ ...PHONE, needsPermission: true, ...without }), "off");
  }
});
