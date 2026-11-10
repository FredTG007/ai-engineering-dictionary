import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSpiral3d } from "./buildSpiral3d";
import { FIXTURE_CURRICULUM, FIXTURE_MAP, FIXTURE_TRACKS } from "./formatFixture";
import { nodeOnTrack } from "./stations";

const hill = buildSpiral3d(FIXTURE_TRACKS, FIXTURE_MAP, FIXTURE_CURRICULUM);
const places = hill.stations.map((station) => station.nodes[0].position);
const fromAxis = (point: { x: number; z: number }) => Math.hypot(point.x, point.z);

test("stations follow the curriculum, each drawn once", () => {
  assert.deepEqual(hill.stations.map((station) => station.slug), FIXTURE_CURRICULUM);
  assert.ok(hill.stations.every((station) => station.nodes.length === 1));
});

test("the path climbs and closes in on the axis with every step, from the ground to the summit", () => {
  assert.equal(places[0].y, 0);
  for (let index = 1; index < places.length; index++) {
    assert.ok(places[index].y > places[index - 1].y);
    assert.ok(fromAxis(places[index]) < fromAxis(places[index - 1]));
  }
});

test("the first term is nearest the reader and labels point away from the hill", () => {
  assert.ok(Math.abs(places[0].x) < 1e-9 && places[0].z > 0);
  assert.equal(hill.stations[0].labelSide, "s");
});

test("a term on two tracks takes its first track's colour but counts as on both", () => {
  const interchange = hill.stations[1];
  assert.equal(interchange.nodes[0].trackId, "red");
  assert.ok(nodeOnTrack(interchange, interchange.nodes[0], "blue"));
  assert.ok(!nodeOnTrack(interchange, interchange.nodes[0], "green"));
});

test("stretches between terms that share a track take its colour, the rest are left to pencil", () => {
  assert.deepEqual(hill.runs.map((run) => run.trackId), ["red", null, "blue", "green"]);
  assert.deepEqual(hill.runs[0].points[0], places[0]);
  assert.deepEqual(hill.runs[0].points[hill.runs[0].points.length - 1], places[2]);
  assert.deepEqual(hill.runs[3].points[hill.runs[3].points.length - 1], places[5]);
});

test("every station stands on a post and the start is signposted", () => {
  assert.deepEqual(hill.stems[3], { slug: "d", bottom: { ...places[3], y: 0 }, top: places[3] });
  assert.deepEqual(hill.titles.map((title) => [title.text, title.position]), [["Start here", places[0]]]);
});
