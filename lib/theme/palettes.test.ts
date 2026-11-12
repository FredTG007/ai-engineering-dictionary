import assert from "node:assert/strict";
import { test } from "node:test";
import { PALETTES, nextPalette } from "./palettes";

test("stepping through the palettes visits each one and comes back round", () => {
  const visited = [PALETTES[0].id];
  for (let step = 1; step < PALETTES.length; step++) visited.push(nextPalette(visited[step - 1]).id);
  assert.deepEqual(visited, PALETTES.map((palette) => palette.id));
  assert.equal(nextPalette(visited[visited.length - 1]).id, PALETTES[0].id);
});

test("an unknown palette steps to the first one", () => {
  assert.equal(nextPalette("no-such-paper").id, PALETTES[0].id);
});
