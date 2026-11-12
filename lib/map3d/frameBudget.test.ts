import assert from "node:assert/strict";
import { test } from "node:test";
import { FRAME_SAMPLE, isStruggling, recordGap } from "./frameBudget";

function gapsOf(gapMs: number, count = FRAME_SAMPLE): number[] {
  let gaps: number[] = [];
  for (let frame = 0; frame < count; frame++) gaps = recordGap(gaps, gapMs);
  return gaps;
}

test("smooth motion and the sky's capped rate are not struggling", () => {
  assert.equal(isStruggling(gapsOf(1000 / 60)), false);
  assert.equal(isStruggling(gapsOf(1000 / 24)), false);
  assert.equal(isStruggling(gapsOf(1000 / 20)), false);
});

test("a sustained crawl is struggling", () => {
  assert.equal(isStruggling(gapsOf(1000 / 10)), true);
});

test("idle time between frames drawn on demand is not counted as a slow frame", () => {
  assert.deepEqual(gapsOf(2000, 10), []);
  assert.equal(isStruggling([...gapsOf(16, FRAME_SAMPLE - 1), 5000]), false);
});

test("one hitch in an otherwise smooth run does not count, and a part-filled sample never judges", () => {
  const hitch = recordGap(gapsOf(16, FRAME_SAMPLE - 1), 200);
  assert.equal(isStruggling(hitch), false);
  assert.equal(isStruggling(gapsOf(150, 5)), false);
});

test("only the most recent frames are kept", () => {
  assert.equal(gapsOf(20, FRAME_SAMPLE * 3).length, FRAME_SAMPLE);
});
