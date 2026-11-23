import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_FORMAT, FORMATS, formatParam, parseFormat } from "./format";

test("without a format parameter, or with an unknown one, the default format is drawn", () => {
  assert.equal(parseFormat(null), DEFAULT_FORMAT);
  assert.equal(parseFormat("hologram"), DEFAULT_FORMAT);
});

test("every format survives a round trip through the URL, the default with a clean URL", () => {
  for (const format of FORMATS) assert.equal(parseFormat(formatParam(format)), format);
  assert.equal(formatParam(DEFAULT_FORMAT), null);
});
