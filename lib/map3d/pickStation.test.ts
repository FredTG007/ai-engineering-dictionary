import assert from "node:assert/strict";
import { test } from "node:test";
import { pickStation } from "./pickStation";

const nodes = [
  { slug: "rag", screen: { x: 100, y: 100 } },
  { slug: "evals", screen: { x: 130, y: 100 } },
];

test("the pointer picks the nearest station within reach", () => {
  assert.equal(pickStation(nodes, { x: 118, y: 100 }, 20), "evals");
  assert.equal(pickStation(nodes, { x: 104, y: 97 }, 20), "rag");
});

test("nothing is picked when every station is out of reach", () => {
  assert.equal(pickStation(nodes, { x: 300, y: 300 }, 20), null);
});

test("nothing is picked from an empty scene", () => {
  assert.equal(pickStation([], { x: 0, y: 0 }, 20), null);
});
