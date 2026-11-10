import assert from "node:assert/strict";
import { test } from "node:test";
import { FIXTURE_CURRICULUM, FIXTURE_TRACKS } from "./formatFixture";
import { MAX_RELATED, orbitPositions, relatedOrbit, relatedSlugs, type RelationSources, type TermLinks } from "./relatedTerms";
import type { Station3d, Vec3 } from "./types";

const NO_LINKS = new Map<string, TermLinks>();
const sources = (links: Record<string, TermLinks> = {}): RelationSources => ({ links: new Map(Object.entries(links)), tracks: FIXTURE_TRACKS, curriculum: FIXTURE_CURRICULUM });
const apart = (a: Vec3, b: Vec3) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

test("linked terms come first: both ways, then links out, then links in", () => {
  const related = relatedSlugs("a", sources({ a: { outgoing: ["f", "e"], incoming: ["d", "e"] } }));
  assert.deepEqual(related.slice(0, 3), ["e", "f", "d"]);
});

test("track neighbours follow the links, on every track the term is on", () => {
  const related = relatedSlugs("b", sources({ b: { outgoing: ["f"], incoming: [] } }));
  assert.deepEqual(related, ["f", "a", "c", "d"]);
});

test("curriculum neighbours come last", () => {
  assert.deepEqual(relatedSlugs("d", sources()), ["b", "e", "c"]);
});

test("a term is never related to itself and nothing is listed twice", () => {
  const related = relatedSlugs("b", sources({ b: { outgoing: ["b", "a", "a"], incoming: ["a", "c"] } }));
  assert.deepEqual(related, ["a", "c", "d"]);
});

test("the list is capped so the orbit stays readable", () => {
  const many = Array.from({ length: 30 }, (_, index) => `t${index}`);
  const related = relatedSlugs("a", sources({ a: { outgoing: many, incoming: [] } }));
  assert.equal(related.length, MAX_RELATED);
  assert.deepEqual(relatedSlugs("a", sources({ a: { outgoing: many, incoming: [] } }), 3), ["t0", "t1", "t2"]);
  assert.ok(MAX_RELATED >= 6 && MAX_RELATED <= 10);
});

test("a term nothing is known about has no relations", () => {
  assert.deepEqual(relatedSlugs("zzz", { links: NO_LINKS, tracks: [], curriculum: [] }), []);
});

const CENTRE: Vec3 = { x: 10, y: 1, z: -4 };
const scattered = (count: number): Vec3[] => Array.from({ length: count }, (_, index) => ({ x: CENTRE.x + 9 * Math.cos(index * 2.4), y: 0, z: CENTRE.z + 9 * Math.sin(index * 2.4) }));

test("every related star gets its own place near the centre, never the same point", () => {
  for (let count = 1; count <= MAX_RELATED; count++) {
    const places = orbitPositions(CENTRE, scattered(count));
    assert.equal(places.length, count);
    places.forEach((place, index) => {
      assert.ok(apart(place, CENTRE) > 2 && apart(place, CENTRE) < 3.5);
      places.slice(index + 1).forEach((other) => assert.ok(apart(place, other) > 1.5, `${count} stars keep apart`));
    });
  }
});

test("the orbit has depth: stars sit above and below the centre", () => {
  const heights = orbitPositions(CENTRE, scattered(6)).map((place) => place.y - CENTRE.y);
  assert.ok(Math.max(...heights) > 0 && Math.min(...heights) < 0);
});

test("a star arrives on the side it came from", () => {
  const east = { x: CENTRE.x + 20, y: 0, z: CENTRE.z };
  const west = { x: CENTRE.x - 20, y: 0, z: CENTRE.z };
  const [fromEast, fromWest] = orbitPositions(CENTRE, [east, west]);
  assert.ok(fromEast.x > CENTRE.x && fromWest.x < CENTRE.x);
});

test("no homes, no orbit", () => {
  assert.deepEqual(orbitPositions(CENTRE, []), []);
});

function station(slug: string, positions: Vec3[]): Station3d {
  return { slug, label: slug, labelSide: "n", trackIds: positions.map((_, index) => `t${index}`), nodes: positions.map((position, index) => ({ slug, trackId: `t${index}`, position })) };
}

test("a related term drawn twice sends its nearer node; unknown terms are skipped", () => {
  const centre = station("centre", [CENTRE]);
  const twice = station("twice", [{ x: 90, y: 0, z: 0 }, { x: 14, y: 0, z: -4 }]);
  const once = station("once", [{ x: 0, y: 0, z: 0 }]);
  const pulled = relatedOrbit([centre, twice, once], centre.nodes[0], ["twice", "missing", "once"]);
  assert.deepEqual(pulled.map(({ node }) => [node.slug, node.trackId]), [["twice", "t1"], ["once", "t0"]]);
  pulled.forEach(({ target }) => assert.ok(apart(target, CENTRE) < 3.5));
});
