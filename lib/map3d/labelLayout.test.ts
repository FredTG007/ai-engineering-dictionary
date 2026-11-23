import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LABEL_REFERENCE_DISTANCE,
  MAX_LABEL_PIXELS,
  MIN_LABEL_PIXELS,
  MIN_LABELLED_MARKER_PIXELS,
  PINNED_PRIORITY,
  declutterLabels,
  labelFloor,
  labelPriority,
  labelPixelSize,
  placeLabel,
  sidesToTry,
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

/** A station hemmed in on every side by other stations' markers, so a label there has nowhere to go. */
function crowdAround(centre: { x: number; y: number }): LabelRequest[] {
  const steps = [-90, -60, -30, 0, 30, 60, 90];
  return steps.flatMap((dx) => steps.map((dy) => request(`crowd${dx}:${dy}`, { text: "", station: { x: centre.x + dx, y: centre.y + dy }, stationPixels: 16, priority: -1 })))
    .filter((crowd) => crowd.station.x !== centre.x || crowd.station.y !== centre.y);
}

const labelled = (drawn: { id: string }[]) => ids(drawn).filter((id) => !id.startsWith("crowd"));

test("a label whose side is taken moves to the nearest free side instead of vanishing", () => {
  const drawn = declutterLabels([request("plain"), request("selected", { priority: 5, distance: 50 })]);
  assert.deepEqual(ids(drawn), ["selected", "plain"]);
  assert.equal(drawn[0].side, "e");
  assert.equal(drawn[1].side, "s");
  assert.ok(drawn[0].box.bottom <= drawn[1].box.top);
});

test("sides are tried nearest first, the opposite side last, starting from where the label is now", () => {
  assert.deepEqual(sidesToTry({ side: "e" }), ["e", "se", "ne", "s", "n", "sw", "nw", "w"]);
  assert.deepEqual(sidesToTry({ side: "e", shownSide: "n" }), ["n", "e", "se", "ne", "s", "sw", "nw", "w"]);
});

test("a label that is on screen keeps its place while the camera moves", () => {
  const drawn = declutterLabels([request("newcomer", { distance: 5 }), request("settled", { distance: 30, shownSide: "e" })]);
  assert.equal(drawn.find((label) => label.id === "settled")?.side, "e");
  assert.notEqual(drawn.find((label) => label.id === "newcomer")?.side, "e");
});

test("a label keeps off other stations' markers", () => {
  const neighbour = request("neighbour", { text: "", station: { x: 150, y: 100 } });
  const [label] = declutterLabels([request("a", { priority: 1 }), neighbour]).filter((drawn) => drawn.id === "a");
  assert.notEqual(label.side, "e");
  assert.ok(label.box.right < 150 - 5 || label.box.bottom < 100 - 5 || label.box.top > 100 + 5 || label.box.left > 150 + 5);
});

test("with no side free a label is left out, the lower priority one first", () => {
  const crowd = crowdAround({ x: 100, y: 100 });
  assert.deepEqual(labelled(declutterLabels([...crowd, request("plain")])), []);
});

test("a line's name may sit on other stations' markers when no side is clear of them, but never on another label", () => {
  const crowd = crowdAround({ x: 100, y: 100 });
  const lineName = labelPriority({ selected: false, hovered: false, lineName: true, onFocusedLine: false, related: false, start: false, interchange: false, reached: false });
  const drawn = declutterLabels([...crowd, request("name", { priority: lineName }), request("other name", { priority: lineName, distance: 20 })]);
  assert.deepEqual(labelled(drawn), ["name", "other name"]);
  const [first, second] = drawn;
  assert.ok(first.box.right <= second.box.left || second.box.right <= first.box.left || first.box.bottom <= second.box.top || second.box.bottom <= first.box.top);
});

test("from far out, where markers are specks, only labels that matter are drawn", () => {
  const speck = { stationPixels: MIN_LABELLED_MARKER_PIXELS - 1 };
  const drawn = declutterLabels([request("ordinary", speck), request("interchange", { ...speck, station: { x: 100, y: 300 }, priority: 1 })]);
  assert.deepEqual(ids(drawn), ["interchange"]);
});

test("a label that would be cut off by the edge of the visible area takes a side where it fits", () => {
  const visible = { left: 0, top: 0, right: 140, bottom: 400 };
  const [label] = declutterLabels([request("near the edge", { text: "Embeddings" })], visible);
  assert.ok(label.box.right <= 140 && label.box.left >= 0);
  assert.notEqual(label.side, "e");
  assert.equal(declutterLabels([request("roomy")], { ...visible, right: 1000 })[0].side, "e");
});

test("a line's name that would be cut off on every side is left out rather than drawn under the chrome", () => {
  const lineName = labelPriority({ selected: false, hovered: false, lineName: true, onFocusedLine: false, related: false, start: false, interchange: false, reached: false });
  const tight = { left: 90, top: 90, right: 110, bottom: 110 };
  assert.deepEqual(declutterLabels([request("name", { priority: lineName })], tight), []);
  assert.deepEqual(ids(declutterLabels([request("pinned", { priority: PINNED_PRIORITY })], tight)), ["pinned"]);
});

test("a selected or hovered label is drawn even with no side free", () => {
  const crowd = crowdAround({ x: 100, y: 100 });
  assert.deepEqual(labelled(declutterLabels([...crowd, request("hovered", { priority: PINNED_PRIORITY })])), ["hovered"]);
});

test("among equals the label nearer the camera gets its preferred side", () => {
  const drawn = declutterLabels([request("far", { distance: 30 }), request("near", { distance: 5 })]);
  assert.deepEqual(ids(drawn), ["near", "far"]);
  assert.equal(drawn[0].side, "e");
});

test("a measured width replaces the generous estimate, so labels pack tighter", () => {
  const estimated = placeLabel(request("a"));
  const measured = placeLabel(request("a", { widthEms: 3 }));
  assert.equal(measured.box.right - measured.box.left, 3 * 14 + 8);
  assert.ok(measured.box.right < estimated.box.right);
});

test("selected beats hovered beats line names beats the focused line beats the curriculum's start beats interchanges beats reached terms beats the rest", () => {
  const none = { selected: false, hovered: false, lineName: false, onFocusedLine: false, related: false, start: false, interchange: false, reached: false };
  const ranked = [
    labelPriority({ ...none, selected: true, hovered: true }),
    labelPriority({ ...none, hovered: true, lineName: true }),
    labelPriority({ ...none, lineName: true, onFocusedLine: true }),
    labelPriority({ ...none, onFocusedLine: true, start: true }),
    labelPriority({ ...none, start: true, interchange: true }),
    labelPriority({ ...none, interchange: true, reached: true }),
    labelPriority({ ...none, reached: true }),
    labelPriority(none),
  ];
  assert.deepEqual(ranked, [...ranked].sort((a, b) => b - a));
  assert.equal(new Set(ranked).size, ranked.length);
  assert.ok(ranked[1] >= PINNED_PRIORITY && ranked[2] < PINNED_PRIORITY);
});

test("a term related to the selection ranks with the focused line, above the start", () => {
  const none = { selected: false, hovered: false, lineName: false, onFocusedLine: false, related: false, start: false, interchange: false, reached: false };
  assert.equal(labelPriority({ ...none, related: true }), labelPriority({ ...none, onFocusedLine: true }));
  assert.ok(labelPriority({ ...none, related: true }) > labelPriority({ ...none, start: true }));
});

test("a reached term is labelled from far out, where an ordinary one is not", () => {
  const none = { selected: false, hovered: false, lineName: false, onFocusedLine: false, related: false, start: false, interchange: false, reached: false };
  const speck = { stationPixels: MIN_LABELLED_MARKER_PIXELS - 1 };
  const drawn = declutterLabels([
    request("reached", { ...speck, priority: labelPriority({ ...none, reached: true }) }),
    request("ordinary", { ...speck, station: { x: 100, y: 300 }, priority: labelPriority(none) }),
  ]);
  assert.deepEqual(ids(drawn), ["reached"]);
});

test("on a phone, labels with standing are kept a size larger; on a desktop nothing changes", () => {
  assert.ok(labelFloor(1, 390) > MIN_LABEL_PIXELS);
  assert.equal(labelFloor(0, 390), MIN_LABEL_PIXELS);
  assert.equal(labelFloor(4, 1440), MIN_LABEL_PIXELS);
  assert.equal(labelPixelSize(1000, labelFloor(4, 390)), labelFloor(4, 390));
  assert.equal(labelPixelSize(1, labelFloor(4, 390)), MAX_LABEL_PIXELS);
});

test("a marker drawn bigger than on the 2D map pushes its label further out", () => {
  const usual = placeLabel(request("usual"));
  const big = placeLabel(request("big", { stationPixels: 27 }));
  assert.equal(big.anchor.x, usual.anchor.x + 20);
  assert.equal(big.box.left, usual.box.left + 20);
  assert.equal(big.box.top, usual.box.top);
});
