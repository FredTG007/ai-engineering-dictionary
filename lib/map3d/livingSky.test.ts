import assert from "node:assert/strict";
import { test } from "node:test";
import { DRIFT_LOOP_SECONDS, TWINKLE_LOOP_SECONDS, driftOffset, motesAt, scatterMotes, starGlow, starProgress, twinkle } from "./livingSky";

const EXTENT = { centre: { x: 4, y: 1, z: -2 }, radius: 20 };
const PHASES = [0, 0.7, 2.1, 3.3, 4.9, 6.2];
const TIMES = Array.from({ length: 200 }, (_, index) => index * 0.37);
const spread = (values: number[]) => Math.max(...values) - Math.min(...values);

test("the sky's dust is the same on every visit", () => {
  assert.deepEqual(scatterMotes(EXTENT, 50), scatterMotes(EXTENT, 50));
  assert.notDeepEqual(scatterMotes(EXTENT, 50, 1), scatterMotes(EXTENT, 50, 2));
});

test("dust is scattered around the scene, at many depths", () => {
  const motes = scatterMotes(EXTENT, 200);
  assert.equal(motes.length, 200);
  motes.forEach(({ home }) => assert.ok(Math.hypot(home.x - EXTENT.centre.x, home.z - EXTENT.centre.z) <= EXTENT.radius * 1.3 + 1e-9));
  assert.ok(spread(motes.map(({ home }) => home.y)) > EXTENT.radius * 0.4);
});

test("a cluster's dust keeps its places", () => {
  const points = [{ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }];
  assert.deepEqual(motesAt(points, 3).map((mote) => mote.home), points);
  assert.deepEqual(motesAt(points, 3), motesAt(points, 3));
});

test("drift is small, never still for long, and loops exactly", () => {
  for (const phase of PHASES) {
    const offsets = TIMES.map((seconds) => driftOffset(phase, seconds));
    offsets.forEach(({ x, y, z }) => assert.ok(Math.hypot(x, y, z) < 1));
    assert.ok(spread(offsets.map((offset) => offset.x)) > 0.1);
    const once = driftOffset(phase, 17);
    const again = driftOffset(phase, 17 + DRIFT_LOOP_SECONDS);
    assert.ok(Math.hypot(again.x - once.x, again.y - once.y, again.z - once.z) < 1e-9);
  }
});

test("twinkling dims a mote but never puts it out, and loops", () => {
  for (const phase of PHASES) {
    const levels = TIMES.map((seconds) => twinkle(phase, seconds));
    assert.ok(Math.min(...levels) > 0.3 && Math.max(...levels) <= 1);
    assert.ok(spread(levels) > 0.3);
    assert.ok(Math.abs(twinkle(phase, 5) - twinkle(phase, 5 + TWINKLE_LOOP_SECONDS)) < 1e-9);
  }
});

test("with reduced motion nothing drifts, twinkles or pulses", () => {
  assert.deepEqual(driftOffset(2.1, null), { x: 0, y: 0, z: 0 });
  assert.equal(twinkle(0.7, null), twinkle(4.9, null));
  assert.deepEqual(starGlow("unvisited", 0.7, null), starGlow("unvisited", 4.9, null));
  assert.deepEqual(starGlow("learned", 0.7, null), starGlow("learned", 4.9, null));
});

test("learned wins over visited", () => {
  assert.equal(starProgress("a", new Set(["a"]), new Set(["a"])), "learned");
  assert.equal(starProgress("a", new Set(["a"]), new Set()), "visited");
  assert.equal(starProgress("a", new Set(), new Set()), "unvisited");
});

test("a learned star always glows more than a visited one, and a visited one more than any unvisited one", () => {
  for (const phase of PHASES) {
    for (const seconds of TIMES) {
      const [unvisited, visited, learned] = (["unvisited", "visited", "learned"] as const).map((progress) => starGlow(progress, phase, seconds));
      assert.ok(learned.strength > visited.strength && visited.strength > unvisited.strength);
      assert.ok(learned.reach > visited.reach && visited.reach > unvisited.reach);
    }
  }
});

test("unvisited stars shimmer; visited and learned glows are steadier", () => {
  const swing = (progress: "unvisited" | "visited" | "learned") => {
    const strengths = TIMES.map((seconds) => starGlow(progress, 2.1, seconds).strength);
    return spread(strengths) / Math.max(...strengths);
  };
  assert.ok(swing("unvisited") > 0.5);
  assert.ok(swing("visited") < 0.1 && swing("learned") < 0.1);
});
