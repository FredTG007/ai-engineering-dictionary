import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_FRAME_SECONDS, easeInOutCubic, easeOutCubic, frameSeconds, glide } from "./motion";

test("a frame after a long pause advances animations by one short step only", () => {
  assert.equal(frameSeconds(4), MAX_FRAME_SECONDS);
  assert.equal(frameSeconds(0.016), 0.016);
  assert.equal(frameSeconds(-1), 0);
});

test("a gliding value approaches its target without passing it", () => {
  let value = 0;
  const seen: number[] = [];
  for (let frame = 0; frame < 200 && value !== 1; frame++) seen.push((value = glide(value, 1, 0.15, 1 / 60)));
  assert.equal(value, 1);
  assert.ok(seen.every((step, index) => step <= 1 && (index === 0 || step >= seen[index - 1])));
  assert.ok(seen.length > 10, "it takes its time");
});

test("gliding covers the same ground at 30 and 60 frames a second", () => {
  const at60 = glide(glide(0, 1, 0.2, 1 / 60), 1, 0.2, 1 / 60);
  const at30 = glide(0, 1, 0.2, 1 / 30);
  assert.ok(Math.abs(at60 - at30) < 1e-9);
});

test("with no smoothing time the value jumps", () => {
  assert.equal(glide(0, 5, 0, 0.016), 5);
});

test("easing starts at 0, ends at 1 and never runs backwards", () => {
  for (const ease of [easeInOutCubic, easeOutCubic]) {
    assert.equal(ease(0), 0);
    assert.equal(ease(1), 1);
    assert.equal(ease(2), 1);
    for (let t = 0; t < 1; t += 0.05) assert.ok(ease(t + 0.05) >= ease(t));
  }
  assert.equal(easeInOutCubic(0.5), 0.5);
});
