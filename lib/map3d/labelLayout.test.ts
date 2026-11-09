import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LABEL_REFERENCE_DISTANCE,
  MAX_LABEL_PIXELS,
  MIN_LABEL_PIXELS,
  declutterLabels,
  labelPriority,
  labelPixelSize,
  placeLabel,
  type LabelRequest,
} from "./labelLayout";

function request(id: string, overrides: Partial<LabelRequest> = {}): LabelRequest {
  return { id, text: "Embeddings", side: "e", station: { x: 100, y: 100 }, fontPixels: 14, stationPixels: 7, priority: 0, distance: 10, ...overrides };
}

const ids = (labels: { id: string }[]) => labels.map((label) => label.id);

test("at the reference distance a label has the 2D map's font size", () => {
  assert.equal(labelPixelSize(LABEL_REFERENCE_DISTANCE), 14);
});

test("far labels stay readable and near labels stay modest", () => {
  assert.equal(labelPixelSize(1000), MIN_LABEL_PIXELS);
  assert.equal(labelPixelSize(1), MAX_LABEL_PIXELS);
});

test("an east label starts to the right of its station, a west label ends to the left", () => {
  const east = placeLabel(request("east", { side: "e" }));
  const west = placeLabel(request("west", { side: "w" }));
  assert.ok(east.box.left > 100 && east.anchor.textAnchor === "start");
  assert.ok(west.box.right < 100 && west.anchor.textAnchor === "end");
});

test("a north label sits above its station, centred", () => {
  const north = placeLabel(request("north", { side: "n" }));
  assert.ok(north.box.bottom < 100);
  assert.equal(north.anchor.textAnchor, "middle");
  assert.equal((north.box.left + north.box.right) / 2, 100);
});

test("a bigger font moves the label further out and makes it wider", () => {
  const small = placeLabel(request("small", { fontPixels: 14 }));
  const large = placeLabel(request("large", { fontPixels: 28 }));
  assert.equal(large.anchor.x, 2 * small.anchor.x);
  assert.ok(large.box.right - large.box.left > small.box.right - small.box.left);
});

test("labels that do not touch are all drawn", () => {
  const drawn = declutterLabels([request("a"), request("b", { station: { x: 100, y: 300 } })]);
  assert.deepEqual(ids(drawn).sort(), ["a", "b"]);
});

test("of two labels on the same spot, the higher priority one is drawn", () => {
  const drawn = declutterLabels([request("plain"), request("selected", { priority: 5, distance: 50 })]);
  assert.deepEqual(ids(drawn), ["selected"]);
});

test("among equals the label nearer the camera is drawn", () => {
  const drawn = declutterLabels([request("far", { distance: 30 }), request("near", { distance: 5 })]);
  assert.deepEqual(ids(drawn), ["near"]);
});

test("selected beats hovered beats line names beats the focused line beats interchanges beats the rest", () => {
  const none = { selected: false, hovered: false, lineName: false, onFocusedLine: false, interchange: false };
  const ranked = [
    labelPriority({ ...none, selected: true, hovered: true }),
    labelPriority({ ...none, hovered: true, lineName: true }),
    labelPriority({ ...none, lineName: true, onFocusedLine: true }),
    labelPriority({ ...none, onFocusedLine: true, interchange: true }),
    labelPriority({ ...none, interchange: true }),
    labelPriority(none),
  ];
  assert.deepEqual(ranked, [...ranked].sort((a, b) => b - a));
  assert.equal(new Set(ranked).size, ranked.length);
});

test("a marker drawn bigger than on the 2D map pushes its label further out", () => {
  const usual = placeLabel(request("usual"));
  const big = placeLabel(request("big", { stationPixels: 27 }));
  assert.equal(big.anchor.x, usual.anchor.x + 20);
  assert.equal(big.box.left, usual.box.left + 20);
  assert.equal(big.box.top, usual.box.top);
});
