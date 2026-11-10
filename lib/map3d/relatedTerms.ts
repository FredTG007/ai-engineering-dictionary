import type { Track } from "../map/types";
import type { Station3d, StationNode, Vec3 } from "./types";

/** The links between one term and the rest of the dictionary, by slug. */
export interface TermLinks {
  /** Terms this one links to. */
  outgoing: readonly string[];
  /** Terms that link to this one. */
  incoming: readonly string[];
}

/** Everything relatedness is read from. */
export interface RelationSources {
  links: ReadonlyMap<string, TermLinks>;
  tracks: readonly Track[];
  /** Every slug in learning order. */
  curriculum: readonly string[];
}

/** More than this around one star and the orbit stops being readable. */
export const MAX_RELATED = 8;

/**
 * Pure: the terms most related to `slug`, closest first, without duplicates
 * and without the term itself. Terms that link to each other come first, then
 * terms it links to, terms that link to it, its neighbours on each track it
 * is on, and last its neighbours in the curriculum.
 */
export function relatedSlugs(slug: string, { links, tracks, curriculum }: RelationSources, cap = MAX_RELATED): string[] {
  const { outgoing, incoming } = links.get(slug) ?? { outgoing: [], incoming: [] };
  const mutual = outgoing.filter((other) => incoming.includes(other));
  const onTracks = tracks.flatMap((track) => neighbours(track.slugs, slug));
  const ranked = [...mutual, ...outgoing, ...incoming, ...onTracks, ...neighbours(curriculum, slug)];
  return [...new Set(ranked)].filter((other) => other !== slug).slice(0, cap);
}

/** The slugs just before and just after `slug` in a list, where there are any. */
function neighbours(slugs: readonly string[], slug: string): string[] {
  const index = slugs.indexOf(slug);
  if (index === -1) return [];
  return [slugs[index - 1], slugs[index + 1]].filter((other): other is string => other !== undefined);
}

/** Related stars gather on two rings round the selected one, alternately nearer and further… */
const INNER_ORBIT = 2.4;
const OUTER_ORBIT = 3.1;
/** …but a handful fits on one. */
const SINGLE_RING_UP_TO = 4;
/** They also alternate above and below it, so the orbit has depth and no two share a point. */
const ORBIT_RISE = 0.45;
const ORBIT_DIP = -0.3;

/**
 * Pure: a place in orbit round `centre` for each of `homes`, in the same
 * order. The places are spread evenly round the centre, on alternating rings
 * and heights, and handed out by bearing: a star arrives on the side it came
 * from, so paths cross as little as possible.
 */
export function orbitPositions(centre: Vec3, homes: readonly Vec3[]): Vec3[] {
  const bearings = homes.map((home) => Math.atan2(home.z - centre.z, home.x - centre.x));
  const byBearing = homes.map((_, index) => index).sort((a, b) => bearings[a] - bearings[b]);
  const places: Vec3[] = new Array(homes.length);
  byBearing.forEach((homeIndex, slot) => {
    const bearing = bearings[byBearing[0]] + (slot / homes.length) * 2 * Math.PI;
    const outer = homes.length > SINGLE_RING_UP_TO && slot % 2 === 1;
    const reach = outer ? OUTER_ORBIT : INNER_ORBIT;
    places[homeIndex] = {
      x: centre.x + reach * Math.cos(bearing),
      y: centre.y + (slot % 2 === 0 ? ORBIT_RISE : ORBIT_DIP),
      z: centre.z + reach * Math.sin(bearing),
    };
  });
  return places;
}

/** A node pulled out of its place, and where to. */
export interface PulledNode {
  node: StationNode;
  target: Vec3;
}

/**
 * Pure: which nodes drift in when `centre` is selected, and where to. A
 * related term drawn in several places sends the node nearest the centre;
 * terms with no station are skipped.
 */
export function relatedOrbit(stations: readonly Station3d[], centre: StationNode, related: readonly string[]): PulledNode[] {
  const bySlug = new Map(stations.map((station) => [station.slug, station]));
  const nodes = related.flatMap((slug) => {
    const station = bySlug.get(slug);
    return station && station.nodes.length > 0 ? [nearestNode(station.nodes, centre.position)] : [];
  });
  const places = orbitPositions(centre.position, nodes.map((node) => node.position));
  return nodes.map((node, index) => ({ node, target: places[index] }));
}

function nearestNode(nodes: readonly StationNode[], to: Vec3): StationNode {
  const apart = ({ position }: StationNode) => Math.hypot(position.x - to.x, position.y - to.y, position.z - to.z);
  return nodes.reduce((nearest, node) => (apart(node) < apart(nearest) ? node : nearest));
}
