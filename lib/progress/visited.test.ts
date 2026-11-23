import assert from "node:assert/strict";
import { test } from "node:test";
import { VISITED_STORAGE_KEY, parseVisitedSlugs, storedWithVisit } from "./visited";

const known = (slug: string) => ["rag", "evals", "agent"].includes(slug);

test("visits are kept apart from learned terms", () => {
  assert.equal(VISITED_STORAGE_KEY, "aied:visited");
});

test("stored visits are read back, without unknown terms or repeats", () => {
  assert.deepEqual(parseVisitedSlugs('["rag","gone","rag","evals",7]', known), ["rag", "evals"]);
});

test("nothing stored, or something unreadable, means nothing visited", () => {
  assert.deepEqual(parseVisitedSlugs(null, known), []);
  assert.deepEqual(parseVisitedSlugs("{not json", known), []);
  assert.deepEqual(parseVisitedSlugs('{"rag":true}', known), []);
});

test("a first visit is added to what is stored", () => {
  assert.equal(storedWithVisit(null, "rag", known), '["rag"]');
  assert.equal(storedWithVisit('["rag"]', "evals", known), '["rag","evals"]');
});

test("a repeat visit or an unknown term writes nothing", () => {
  assert.equal(storedWithVisit('["rag"]', "rag", known), null);
  assert.equal(storedWithVisit('["rag"]', "gone", known), null);
});
