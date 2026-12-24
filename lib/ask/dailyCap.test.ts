import assert from "node:assert/strict";
import { test } from "node:test";
import { DailyCap, dailyCapFromEnv } from "./dailyCap";
import { DEFAULT_DAILY_REQUEST_CAP } from "./limits";

const at = (iso: string) => Date.parse(iso);

test("the cap defaults to 200 a day", () => {
  assert.equal(DEFAULT_DAILY_REQUEST_CAP, 200);
  assert.equal(dailyCapFromEnv({}), 200);
});

test("ASK_DAILY_LIMIT sets the cap; zero switches answers off", () => {
  assert.equal(dailyCapFromEnv({ ASK_DAILY_LIMIT: "50" }), 50);
  assert.equal(dailyCapFromEnv({ ASK_DAILY_LIMIT: " 1000 " }), 1000);
  assert.equal(dailyCapFromEnv({ ASK_DAILY_LIMIT: "0" }), 0);
});

test("a value that is not a whole number falls back to the default rather than lifting the cap", () => {
  for (const value of ["", "  ", "abc", "-5", "12.5", "1e9", "Infinity", "10 000"]) {
    assert.equal(dailyCapFromEnv({ ASK_DAILY_LIMIT: value }), DEFAULT_DAILY_REQUEST_CAP, `value ${JSON.stringify(value)}`);
  }
});

test("allows the day's limit, then refuses until the next UTC day", () => {
  const cap = new DailyCap(3);
  const noon = at("2026-12-24T12:00:00Z");
  assert.deepEqual(cap.consume(noon), { allowed: true, remaining: 2, retryAfterSeconds: 0 });
  assert.deepEqual(cap.consume(noon + 1), { allowed: true, remaining: 1, retryAfterSeconds: 0 });
  assert.deepEqual(cap.consume(noon + 2), { allowed: true, remaining: 0, retryAfterSeconds: 0 });
  assert.deepEqual(cap.consume(noon + 3), { allowed: false, remaining: 0, retryAfterSeconds: 12 * 60 * 60 });
  assert.equal(cap.consume(at("2026-12-24T23:59:59.500Z")).retryAfterSeconds, 1);
});

test("the count resets at UTC midnight", () => {
  const cap = new DailyCap(1);
  assert.equal(cap.consume(at("2026-12-24T23:59:59Z")).allowed, true);
  assert.equal(cap.consume(at("2026-12-24T23:59:59.900Z")).allowed, false);
  assert.equal(cap.consume(at("2026-12-25T00:00:00Z")).allowed, true);
  assert.equal(cap.consume(at("2026-12-25T00:00:01Z")).allowed, false);
});

test("a cap of zero refuses everything", () => {
  assert.equal(new DailyCap(0).consume(at("2026-12-24T12:00:00Z")).allowed, false);
});
