import assert from "node:assert/strict";
import { test } from "node:test";
import { isMapView, parseView, viewParam } from "./view";

test("without a view parameter the 3D subway is shown", () => {
  assert.equal(parseView(null), "3d");
});

test("?view=map and ?view=study open the 2D map and the flashcards", () => {
  assert.equal(parseView("map"), "map");
  assert.equal(parseView("study"), "study");
});

test("an unknown view falls back to the 3D subway", () => {
  assert.equal(parseView("hologram"), "3d");
});

test("the default view keeps the URL clean, the others name themselves", () => {
  assert.equal(viewParam("3d"), null);
  assert.equal(viewParam("map"), "map");
  assert.equal(viewParam("study"), "study");
});

test("every view survives a round trip through the URL", () => {
  for (const view of ["3d", "map", "study"] as const) assert.equal(parseView(viewParam(view)), view);
});

test("both subway views count as maps, flashcards do not", () => {
  assert.deepEqual([isMapView("3d"), isMapView("map"), isMapView("study")], [true, true, false]);
});
