import assert from "node:assert/strict";
import { test } from "node:test";
import { isMapView, parseView, viewParam } from "./view";

test("without a view parameter the 2D map is shown", () => {
  assert.equal(parseView(null), "map");
});

test("?view=3d and ?view=study open the constellation and the flashcards", () => {
  assert.equal(parseView("3d"), "3d");
  assert.equal(parseView("study"), "study");
});

test("old ?view=map links and unknown views fall back to the 2D map", () => {
  assert.equal(parseView("map"), "map");
  assert.equal(parseView("hologram"), "map");
});

test("Ask is hidden for launch, so ?view=ask opens the map", () => {
  assert.equal(parseView("ask"), "map");
});

test("the default view keeps the URL clean, the others name themselves", () => {
  assert.equal(viewParam("map"), null);
  assert.equal(viewParam("3d"), "3d");
  assert.equal(viewParam("study"), "study");
});

test("every view survives a round trip through the URL", () => {
  for (const view of ["3d", "map", "study"] as const) assert.equal(parseView(viewParam(view)), view);
});

test("both subway views count as maps, flashcards do not", () => {
  assert.deepEqual([isMapView("3d"), isMapView("map"), isMapView("study")], [true, true, false]);
});
