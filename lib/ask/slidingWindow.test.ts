import assert from "node:assert/strict";
import { test } from "node:test";
import { SlidingWindowLimiter } from "./slidingWindow";

const MINUTE = 60_000;
const tenPerQuarterHour = () => new SlidingWindowLimiter({ limit: 10, windowMs: 15 * MINUTE });

test("allows the limit, then refuses with the wait until the oldest request ages out", () => {
  const limiter = tenPerQuarterHour();
  for (let i = 0; i < 10; i++) {
    assert.deepEqual(limiter.consume("1.2.3.4", i * 1000), { allowed: true, remaining: 9 - i, retryAfterSeconds: 0 });
  }
  assert.deepEqual(limiter.consume("1.2.3.4", 10_000), { allowed: false, remaining: 0, retryAfterSeconds: 15 * 60 - 10 });
});

test("each address has its own allowance", () => {
  const limiter = new SlidingWindowLimiter({ limit: 1, windowMs: MINUTE });
  assert.equal(limiter.consume("a", 0).allowed, true);
  assert.equal(limiter.consume("a", 1).allowed, false);
  assert.equal(limiter.consume("b", 1).allowed, true);
});

test("the window slides: a slot frees exactly when its request turns one window old", () => {
  const limiter = new SlidingWindowLimiter({ limit: 2, windowMs: MINUTE });
  limiter.consume("a", 0);
  limiter.consume("a", 30_000);
  assert.equal(limiter.consume("a", 59_999).allowed, false);
  assert.equal(limiter.consume("a", 60_000).allowed, true);
  // Requests at 30s and 60s are still inside the window, so nothing frees until 90s.
  assert.deepEqual(limiter.consume("a", 60_001), { allowed: false, remaining: 0, retryAfterSeconds: 30 });
  assert.equal(limiter.consume("a", 90_000).allowed, true);
});

test("no burst at a window edge: a full window just before and after still obeys the limit", () => {
  const limiter = new SlidingWindowLimiter({ limit: 3, windowMs: MINUTE });
  for (const time of [57_000, 58_000, 59_000]) assert.equal(limiter.consume("a", time).allowed, true);
  for (const time of [60_000, 61_000, 116_999]) assert.equal(limiter.consume("a", time).allowed, false);
  assert.equal(limiter.consume("a", 117_000).allowed, true);
});

test("refused requests are not counted, so hammering does not extend the wait", () => {
  const limiter = new SlidingWindowLimiter({ limit: 1, windowMs: MINUTE });
  limiter.consume("a", 0);
  for (let time = 1000; time < 60_000; time += 1000) assert.equal(limiter.consume("a", time).allowed, false);
  assert.equal(limiter.consume("a", 60_000).allowed, true);
});

test("Retry-After is at least one second and rounds up", () => {
  const limiter = new SlidingWindowLimiter({ limit: 1, windowMs: MINUTE });
  limiter.consume("a", 0);
  assert.equal(limiter.consume("a", 59_999).retryAfterSeconds, 1);
  assert.equal(limiter.consume("a", 58_500).retryAfterSeconds, 2);
});

test("memory is bounded: idle addresses go first, then the least recently seen", () => {
  const limiter = new SlidingWindowLimiter({ limit: 1, windowMs: MINUTE, maxKeys: 3 });
  limiter.consume("old", 0);
  limiter.consume("b", 70_000);
  limiter.consume("c", 70_001);
  limiter.consume("d", 70_002);
  assert.equal(limiter.size, 3);
  assert.equal(limiter.consume("b", 70_003).allowed, false, "a live address keeps its count");
  limiter.consume("e", 70_004);
  assert.equal(limiter.size, 3);
  assert.equal(limiter.consume("b", 70_005).allowed, false, "b was seen more recently than c, so c was dropped");
  assert.equal(limiter.consume("c", 70_006).allowed, true);
});
