import assert from "node:assert/strict";
import { test } from "node:test";
import { lineNameSide } from "./lineName";

const from = (x: number, z: number) => [{ x: 0, y: 0, z: 0 }, { x, y: 0, z }];

test("a line heading east is named on the west of its first station", () => {
  assert.equal(lineNameSide(from(3, 0)), "w");
});

test("a line heading west is named on the east", () => {
  assert.equal(lineNameSide(from(-3, 1)), "e");
});

test("a line heading south is named above its first station, one heading north below", () => {
  assert.equal(lineNameSide(from(0, 4)), "n");
  assert.equal(lineNameSide(from(1, -4)), "s");
});
