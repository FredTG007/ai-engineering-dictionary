import assert from "node:assert/strict";
import { test } from "node:test";
import { GRID_SIZE } from "../map/buildSubwayMap";
import type { MapStation, SubwayMap, Track } from "../map/types";
import { DECK_SPACING, buildSubway3d } from "./buildSubway3d";
import { focusNode } from "./stations";

const NO_BOX = { left: 0, top: 0, right: 0, bottom: 0 };

function station(slug: string, x: number, y: number, trackIds: string[]): MapStation {
  return { slug, label: slug.toUpperCase(), position: { x, y }, labelSide: "n", labelBox: NO_BOX, trackIds };
}

const tracks: Track[] = [
  { id: "red", name: "Red", colour: "#ff0000", slugs: ["a", "b"] },
  { id: "blue", name: "Blue", colour: "#0000ff", slugs: ["b", "c"] },
];

/** A 4 × 2 grid-unit map: a — b on red, b — c on blue, b is the interchange. */
const map: SubwayMap = {
  width: 4 * GRID_SIZE,
  height: 2 * GRID_SIZE,
  stations: [
    station("a", 0, GRID_SIZE, ["red"]),
    station("b", 2 * GRID_SIZE, GRID_SIZE, ["red", "blue"]),
    station("c", 4 * GRID_SIZE, GRID_SIZE, ["blue"]),
  ],
  lines: [
    { trackId: "red", colour: "#ff0000", points: [{ x: 0, y: GRID_SIZE }, { x: 2 * GRID_SIZE, y: GRID_SIZE }] },
    { trackId: "blue", colour: "#0000ff", points: [{ x: 2 * GRID_SIZE, y: GRID_SIZE }, { x: 4 * GRID_SIZE, y: GRID_SIZE }] },
  ],
};

const subway = buildSubway3d(tracks, map);
const stationBySlug = (slug: string) => subway.stations.find((candidate) => candidate.slug === slug)!;

test("each line sits on its own deck, stacked in track order", () => {
  assert.deepEqual(subway.lines.map((line) => line.height), [0, DECK_SPACING]);
  assert.deepEqual(subway.lines.map((line) => line.name), ["Red", "Blue"]);
});

test("one grid unit is one world unit and the map is centred on the origin", () => {
  assert.deepEqual(subway.lines[0].corners, [{ x: -2, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }]);
  assert.deepEqual(subway.lines[1].corners, [{ x: 0, y: DECK_SPACING, z: 0 }, { x: 2, y: DECK_SPACING, z: 0 }]);
});

test("a station on one line has a single node on that line's deck", () => {
  assert.deepEqual(stationBySlug("c").nodes, [{ slug: "c", trackId: "blue", position: { x: 2, y: DECK_SPACING, z: 0 } }]);
});

test("an interchange has a node on every deck it serves, joined by one stem", () => {
  assert.deepEqual(stationBySlug("b").nodes.map((node) => [node.trackId, node.position.y]), [["red", 0], ["blue", DECK_SPACING]]);
  assert.deepEqual(subway.stems, [{ slug: "b", bottom: { x: 0, y: 0, z: 0 }, top: { x: 0, y: DECK_SPACING, z: 0 } }]);
});

test("each deck covers its line with some margin", () => {
  const { deck } = subway.lines[0];
  assert.ok(deck.minX < -2 && deck.maxX > 0 && deck.minZ < 0 && deck.maxZ > 0);
});

test("the extent encloses every station", () => {
  const { centre, radius } = subway.extent;
  for (const node of subway.stations.flatMap((candidate) => candidate.nodes)) {
    const distance = Math.hypot(node.position.x - centre.x, node.position.y - centre.y, node.position.z - centre.z);
    assert.ok(distance <= radius);
  }
});

test("a station is shown on the focused line when it serves it, else on its first line", () => {
  assert.equal(focusNode(stationBySlug("b"), "blue").trackId, "blue");
  assert.equal(focusNode(stationBySlug("b"), null).trackId, "red");
  assert.equal(focusNode(stationBySlug("a"), "blue").trackId, "red");
});

test("each line is titled at its first station and offers its deck as the region to frame", () => {
  assert.deepEqual(subway.titles.map((title) => [title.text, title.position.x, title.side]), [["Red", -2, "w"], ["Blue", 0, "w"]]);
  assert.deepEqual(subway.regions.map((region) => region.trackId), ["red", "blue"]);
  assert.equal(subway.outline.length, 8);
});
