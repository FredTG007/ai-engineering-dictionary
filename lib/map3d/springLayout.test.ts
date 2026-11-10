import assert from "node:assert/strict";
import { test } from "node:test";
import { aimNodeSprings, createNodeSprings, nodeKey, settleNodeSprings, stepNodeSprings } from "./springLayout";
import type { Station3d, Vec3 } from "./types";

const HOME_A: Vec3 = { x: 0, y: 0, z: 0 };
const HOME_B: Vec3 = { x: 5, y: 0, z: 5 };
const TARGET: Vec3 = { x: 2, y: 1, z: -1 };

function station(slug: string, position: Vec3): Station3d {
  return { slug, label: slug, labelSide: "n", trackIds: ["red"], nodes: [{ slug, trackId: "red", position }] };
}

const stations = [station("a", HOME_A), station("b", HOME_B)];
const nodeA = stations[0].nodes[0];

function run(springs: ReturnType<typeof createNodeSprings>, frame: number, limit = 2000): number {
  let frames = 0;
  while (frames < limit && stepNodeSprings(springs, frame)) frames++;
  return frames;
}

test("every node starts at rest where it was built, and resting springs do not move", () => {
  const springs = createNodeSprings(stations);
  assert.deepEqual(springs.get(nodeKey(nodeA))!.position, HOME_A);
  assert.equal(stepNodeSprings(springs, 0.016), false);
});

test("the same term on two tracks has two springs", () => {
  assert.notEqual(nodeKey({ slug: "a", trackId: "red" }), nodeKey({ slug: "a", trackId: "blue" }));
});

test("a pulled node travels to its target and stops there; the others stay put", () => {
  const springs = createNodeSprings(stations);
  aimNodeSprings(springs, [{ node: nodeA, target: TARGET }]);
  const frames = run(springs, 1 / 60);
  assert.ok(frames > 10 && frames < 150, `took ${frames} frames`);
  assert.deepEqual(springs.get("red:a")!.position, TARGET);
  assert.deepEqual(springs.get("red:b")!.position, HOME_B);
});

test("travel takes about the same time at 15 frames a second as at 60", () => {
  const fast = createNodeSprings(stations);
  const slow = createNodeSprings(stations);
  aimNodeSprings(fast, [{ node: nodeA, target: TARGET }]);
  aimNodeSprings(slow, [{ node: nodeA, target: TARGET }]);
  const fastSeconds = run(fast, 1 / 60) / 60;
  const slowSeconds = run(slow, 1 / 15) / 15;
  assert.ok(Math.abs(fastSeconds - slowSeconds) < 0.1, `${fastSeconds}s against ${slowSeconds}s`);
});

test("released, a node springs back to exactly where it was built", () => {
  const springs = createNodeSprings(stations);
  aimNodeSprings(springs, [{ node: nodeA, target: TARGET }]);
  for (let frame = 0; frame < 12; frame++) stepNodeSprings(springs, 1 / 60);
  aimNodeSprings(springs, []);
  run(springs, 1 / 60);
  assert.deepEqual(springs.get("red:a")!.position, HOME_A);
  assert.deepEqual(HOME_A, { x: 0, y: 0, z: 0 }, "the built position itself is never changed");
});

test("settling jumps every spring to its target", () => {
  const springs = createNodeSprings(stations);
  aimNodeSprings(springs, [{ node: nodeA, target: TARGET }]);
  assert.equal(settleNodeSprings(springs), true);
  assert.deepEqual(springs.get("red:a")!.position, TARGET);
  assert.equal(settleNodeSprings(springs), false);
});
