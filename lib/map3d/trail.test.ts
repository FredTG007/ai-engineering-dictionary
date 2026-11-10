import assert from "node:assert/strict";
import { test } from "node:test";
import { reachedTerms, walkedSegments } from "./trail";

const PATH = ["a", "b", "c", "d", "e"];
const walked = (...reached: string[]) => walkedSegments(PATH, (slug) => reached.includes(slug));

test("a segment is walked once both its ends are reached", () => {
  assert.deepEqual(walked("a", "b"), [0]);
  assert.deepEqual(walked("b", "c", "d"), [1, 2]);
});

test("reached terms that are not neighbours leave no trail", () => {
  assert.deepEqual(walked("a", "c", "e"), []);
  assert.deepEqual(walked(), []);
});

test("a whole path walked lights every segment", () => {
  assert.deepEqual(walked(...PATH), [0, 1, 2, 3]);
});

test("a path of one term has no segments", () => {
  assert.deepEqual(walkedSegments(["a"], () => true), []);
});

test("visited and learned terms both count as reached", () => {
  const reached = reachedTerms(new Set(["a", "b"]), new Set(["b", "c"]));
  assert.deepEqual([...reached].sort(), ["a", "b", "c"]);
});
