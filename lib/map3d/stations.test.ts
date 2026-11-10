import assert from "node:assert/strict";
import { test } from "node:test";
import { sideTowards } from "./compass";
import { seededRandom } from "./seededRandom";
import { extentOf, isInterchange } from "./stations";

test("a term on several tracks is an interchange", () => {
  const station = { slug: "a", label: "A", labelSide: "n" as const, nodes: [] };
  assert.ok(isInterchange({ ...station, trackIds: ["red", "blue"] }));
  assert.ok(!isInterchange({ ...station, trackIds: ["red"] }));
});

test("the extent is centred on the points' box and reaches its corners", () => {
  const extent = extentOf([{ x: -3, y: 0, z: -4 }, { x: 3, y: 0, z: 4 }]);
  assert.deepEqual(extent, { centre: { x: 0, y: 0, z: 0 }, radius: 5 });
});

test("a direction on the ground maps to the nearest of the eight label sides", () => {
  assert.equal(sideTowards(1, 0), "e");
  assert.equal(sideTowards(0, 1), "s");
  assert.equal(sideTowards(-1, 0.1), "w");
  assert.equal(sideTowards(1, -1), "ne");
  assert.equal(sideTowards(-1, -1), "nw");
});

test("the same seed gives the same numbers, all between 0 and 1", () => {
  const first = seededRandom(7);
  const second = seededRandom(7);
  const numbers = Array.from({ length: 50 }, () => first());
  assert.deepEqual(numbers, Array.from({ length: 50 }, () => second()));
  assert.ok(numbers.every((number) => number >= 0 && number < 1));
  assert.ok(new Set(numbers).size > 45);
});
