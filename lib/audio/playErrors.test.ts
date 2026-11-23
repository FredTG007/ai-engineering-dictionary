import assert from "node:assert/strict";
import { test } from "node:test";
import { isInterruptedPlay } from "./playErrors";

test("a pause during loading (AbortError) is an interruption, not a failure", () => {
  assert.equal(isInterruptedPlay(new DOMException("The play() request was interrupted by a call to pause().", "AbortError")), true);
});

test("a missing or unsupported file is a real failure", () => {
  assert.equal(isInterruptedPlay(new DOMException("no supported sources", "NotSupportedError")), false);
  assert.equal(isInterruptedPlay(new DOMException("needs a gesture", "NotAllowedError")), false);
  assert.equal(isInterruptedPlay(undefined), false);
});
