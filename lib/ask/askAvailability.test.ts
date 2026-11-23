import assert from "node:assert/strict";
import { test } from "node:test";
import { askEnabled } from "./askAvailability";

test("Ask is off unless explicitly enabled", () => {
  assert.equal(askEnabled({}), false);
  assert.equal(askEnabled({ ASK_ENABLED: "1" }), false);
  assert.equal(askEnabled({ ASK_ENABLED: "true" }), true);
});
