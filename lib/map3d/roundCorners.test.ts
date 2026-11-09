import assert from "node:assert/strict";
import { test } from "node:test";
import { roundCorners } from "./roundCorners";

const at = (x: number, z: number) => ({ x, y: 0, z });
const rightAngle = [at(0, 0), at(4, 0), at(4, 4)];

test("a straight run is left alone", () => {
  const run = [at(0, 0), at(4, 0)];
  assert.deepEqual(roundCorners(run, 1, 4), run);
});

test("the ends stay where they are", () => {
  const rounded = roundCorners(rightAngle, 1, 4);
  assert.deepEqual(rounded[0], at(0, 0));
  assert.deepEqual(rounded.at(-1), at(4, 4));
});

test("a corner becomes a curve that starts and ends one radius away from it", () => {
  const rounded = roundCorners(rightAngle, 1, 4);
  assert.equal(rounded.length, 2 + 5);
  assert.deepEqual(rounded[1], at(3, 0));
  assert.deepEqual(rounded[5], at(4, 1));
});

test("the curve cuts inside the corner without touching it", () => {
  const middle = roundCorners(rightAngle, 1, 4)[3];
  assert.deepEqual(middle, at(3.75, 0.25));
});

test("on a short leg the curve stops at the halfway point", () => {
  const rounded = roundCorners([at(0, 0), at(1, 0), at(1, 4)], 2, 2);
  assert.deepEqual(rounded[1], at(0.5, 0));
});
