import assert from "node:assert/strict";
import { test } from "node:test";
import { silentWavDataUri } from "./silentClip";

test("the unlock clip is a well-formed, silent WAV", () => {
  const uri = silentWavDataUri();
  assert.match(uri, /^data:audio\/wav;base64,/);
  const bytes = Buffer.from(uri.split(",")[1], "base64");
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8);
  assert.ok(bytes.subarray(44).every((sample) => sample === 128));
});
