import assert from "node:assert/strict";
import { test } from "node:test";
import { archBetween, buildConstellation3d } from "./buildConstellation3d";
import { FIXTURE_MAP, FIXTURE_TRACKS } from "./formatFixture";
import type { Vec3 } from "./types";

const sky = buildConstellation3d(FIXTURE_TRACKS, FIXTURE_MAP);
const stationBySlug = (slug: string) => sky.stations.find((station) => station.slug === slug)!;
const apart = (a: Vec3, b: Vec3) => Math.hypot(b.x - a.x, b.z - a.z);

test("every track is a cluster; the first is the hub and the others stand clear around it", () => {
  assert.deepEqual(sky.clusters.map((cluster) => cluster.trackId), ["red", "blue", "green"]);
  assert.deepEqual(sky.clusters[0].centre, { x: 0, y: 0, z: 0 });
  for (const a of sky.clusters) {
    for (const b of sky.clusters) if (a !== b) assert.ok(apart(a.centre, b.centre) > a.radius + b.radius);
  }
});

test("a cluster holds its track's stations in order, near its ring", () => {
  const [red] = sky.clusters;
  assert.equal(red.path.length, 3);
  assert.deepEqual(stationBySlug("a").nodes[0].position, red.path[0]);
  red.path.forEach((point) => assert.ok(Math.abs(apart(point, red.centre) - red.radius) < red.radius * 0.1));
});

test("a term on two tracks has a node in each cluster, joined by one bridge that arches upwards", () => {
  const interchange = stationBySlug("b");
  assert.deepEqual(interchange.nodes.map((node) => node.trackId), ["red", "blue"]);
  const [bridge] = sky.bridges.filter((candidate) => candidate.slug === "b");
  assert.deepEqual(bridge.arch[0], interchange.nodes[0].position);
  assert.deepEqual(bridge.arch[bridge.arch.length - 1], interchange.nodes[1].position);
  const top = Math.max(...bridge.arch.map((point) => point.y));
  assert.ok(top > Math.max(interchange.nodes[0].position.y, interchange.nodes[1].position.y));
  assert.equal(sky.bridges.length, 2);
});

test("each cluster is named at its centre and offers a region that holds its stations", () => {
  assert.deepEqual(sky.titles.map((title) => [title.text, title.position]), sky.clusters.map((cluster, index) => [FIXTURE_TRACKS[index].name, cluster.centre]));
  sky.regions.forEach((region, index) => {
    const reach = Math.max(...region.points.map((point) => apart(point, sky.clusters[index].centre)));
    sky.clusters[index].path.forEach((point) => assert.ok(apart(point, sky.clusters[index].centre) < reach));
  });
});

test("the layout is the same every time", () => {
  assert.deepEqual(buildConstellation3d(FIXTURE_TRACKS, FIXTURE_MAP), sky);
});

test("a cluster knows which term each point of its path is, and a bridge which nodes it joins", () => {
  assert.deepEqual(sky.clusters[1].slugs, ["b", "d", "e"]);
  assert.equal(sky.clusters[1].slugs.length, sky.clusters[1].path.length);
  const [bridge] = sky.bridges.filter((candidate) => candidate.slug === "b");
  assert.deepEqual([bridge.from.trackId, bridge.to.trackId], ["red", "blue"]);
  assert.deepEqual(archBetween(bridge.from.position, bridge.to.position), bridge.arch);
});
