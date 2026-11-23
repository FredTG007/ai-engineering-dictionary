import assert from "node:assert/strict";
import { test } from "node:test";
import { shouldLoadMeaningSearch } from "./meaningSearchPolicy";

test("a desktop loads search by meaning", () => {
  assert.equal(shouldLoadMeaningSearch({ saveData: false, coarsePointer: false, shortSide: 900 }), true);
});

test("a phone skips the model download", () => {
  assert.equal(shouldLoadMeaningSearch({ saveData: false, coarsePointer: true, shortSide: 390 }), false);
  assert.equal(shouldLoadMeaningSearch({ saveData: false, coarsePointer: true, shortSide: 320 }), false);
});

test("a tablet still loads it", () => {
  assert.equal(shouldLoadMeaningSearch({ saveData: false, coarsePointer: true, shortSide: 768 }), true);
});

test("Save-Data turns it off everywhere", () => {
  assert.equal(shouldLoadMeaningSearch({ saveData: true, coarsePointer: false, shortSide: 900 }), false);
});
