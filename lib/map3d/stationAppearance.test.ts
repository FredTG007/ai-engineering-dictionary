import assert from "node:assert/strict";
import { test } from "node:test";
import { stationAppearance, type StationState } from "./stationAppearance";

const plain: StationState = { interchange: false, learned: false, dimmed: false, receded: false, hovered: false, selected: false };

test("a plain station is ringed in its line's colour with paper showing through", () => {
  assert.deepEqual(stationAppearance(plain), { rim: "line", centre: "page", fade: 0, lit: false, scale: 1 });
});

test("an interchange is ringed in ink", () => {
  assert.equal(stationAppearance({ ...plain, interchange: true }).rim, "ink");
});

test("a learned station is filled in", () => {
  assert.equal(stationAppearance({ ...plain, learned: true }).centre, "rim");
});

test("a station off the focused line fades", () => {
  assert.equal(stationAppearance({ ...plain, dimmed: true }).fade, 1);
});

test("a station outside the selection's circle recedes, less than one off the focused line", () => {
  const receded = stationAppearance({ ...plain, receded: true });
  const dimmed = stationAppearance({ ...plain, dimmed: true, receded: true });
  assert.ok(receded.fade > 0 && receded.fade < dimmed.fade);
  assert.equal(dimmed.fade, 1);
});

test("hovered and selected stations grow, hover the most", () => {
  const hovered = stationAppearance({ ...plain, hovered: true, selected: true }).scale;
  const selected = stationAppearance({ ...plain, selected: true }).scale;
  assert.ok(hovered > selected && selected > 1);
});

test("only the hovered station lights up", () => {
  assert.equal(stationAppearance({ ...plain, hovered: true }).lit, true);
  assert.equal(stationAppearance({ ...plain, selected: true }).lit, false);
});
