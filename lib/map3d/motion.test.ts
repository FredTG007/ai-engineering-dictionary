import assert from "node:assert/strict";
import { test } from "node:test";
import { FIRST_FRAME_SECONDS, MAX_FRAME_SECONDS, easeInOutCubic, easeOutCubic, frameSeconds, glide, stepSpring, type SpringState } from "./motion";

test("an animation under way advances by the time that really passed, even on a slow frame", () => {
  assert.equal(frameSeconds(0.016), 0.016);
  assert.equal(frameSeconds(1 / 15), 1 / 15);
  assert.equal(frameSeconds(1 / 8), 1 / 8);
  assert.equal(frameSeconds(-1), 0);
});

test("a 0.7 second animation lasts 0.7 seconds at 15 frames a second", () => {
  let elapsed = 0;
  let frames = 0;
  while (elapsed < 0.7) {
    elapsed += frameSeconds(1 / 15);
    frames++;
  }
  assert.equal(frames, Math.ceil(0.7 * 15));
});

test("only a stall is cut short, so nothing jumps to its end after a backgrounded tab", () => {
  assert.equal(frameSeconds(4), MAX_FRAME_SECONDS);
  assert.ok(MAX_FRAME_SECONDS >= 0.1 && MAX_FRAME_SECONDS <= 0.25);
});

test("the first frame of an animation that starts from rest ignores the idle time before it", () => {
  assert.equal(frameSeconds(4, false), FIRST_FRAME_SECONDS);
  assert.equal(frameSeconds(0.004, false), 0.004);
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

const SPRING = { frequency: 9, damping: 0.72 };

function settle(seconds: number, frames: number): { state: SpringState; steps: number; furthest: number } {
  let state: SpringState = { value: 0, velocity: 0 };
  let steps = 0;
  let furthest = 0;
  while (steps < frames && !(state.value === 1 && state.velocity === 0)) {
    state = stepSpring(state, 1, SPRING, seconds);
    furthest = Math.max(furthest, state.value);
    steps++;
  }
  return { state, steps, furthest };
}

test("a spring comes to rest exactly on its target, after a small overshoot", () => {
  const { state, furthest } = settle(1 / 60, 600);
  assert.deepEqual(state, { value: 1, velocity: 0 });
  assert.ok(furthest > 1 && furthest < 1.1);
});

test("a spring is in the same place after the same time, however the time is cut into frames", () => {
  const whole = stepSpring({ value: 0, velocity: 0 }, 1, SPRING, 0.2);
  let pieces: SpringState = { value: 0, velocity: 0 };
  for (let frame = 0; frame < 12; frame++) pieces = stepSpring(pieces, 1, SPRING, 0.2 / 12);
  assert.ok(Math.abs(whole.value - pieces.value) < 1e-9);
  assert.ok(Math.abs(whole.velocity - pieces.velocity) < 1e-9);
});

test("a spring stays stable on very long frames", () => {
  const { state, steps } = settle(0.2, 100);
  assert.deepEqual(state, { value: 1, velocity: 0 });
  assert.ok(steps < 20);
});

test("a spring at rest on its target stays there", () => {
  assert.deepEqual(stepSpring({ value: 3, velocity: 0 }, 3, SPRING, 0.016), { value: 3, velocity: 0 });
});
