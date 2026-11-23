import assert from "node:assert/strict";
import { test } from "node:test";
import { TimerClock } from "./timerClock";

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("the first delta starts the clock and is zero", () => {
  const clock = new TimerClock();
  assert.equal(clock.getDelta(), 0);
  assert.equal(clock.running, true);
});

test("deltas add up to the elapsed time, in seconds", async () => {
  const clock = new TimerClock();
  clock.start();
  await pause(30);
  const first = clock.getDelta();
  await pause(30);
  const second = clock.getDelta();
  assert.ok(first >= 0.02 && first < 0.5, `first delta ${first}`);
  assert.ok(Math.abs(clock.elapsedTime - (first + second)) < 1e-9);
});

test("a stopped clock stands still and does not restart on its own", async () => {
  const clock = new TimerClock();
  clock.start();
  clock.stop();
  await pause(10);
  assert.equal(clock.getDelta(), 0);
  assert.equal(clock.running, false);
});

test("restarting counts from zero again", async () => {
  const clock = new TimerClock();
  clock.start();
  await pause(20);
  clock.getDelta();
  clock.start();
  assert.equal(clock.elapsedTime, 0);
  assert.ok(clock.getDelta() < 0.015);
});
