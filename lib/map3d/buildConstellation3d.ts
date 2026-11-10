import type { MapStation, SubwayMap, Track } from "../map/types";
import { sideTowards } from "./compass";
import { packOnRing } from "./ringPacking";
import { seededRandom } from "./seededRandom";
import { extentOf } from "./stations";
import type { Bridge3d, Cluster3d, Constellation3d, SceneTitle, Station3d, StationNode, Vec3 } from "./types";

/** Distance between neighbouring stations of a cluster, along its ring. */
const STATION_SPACING = 1.75;
/** A cluster's ring is left open, so the track's order has a visible start and end. */
const ARC_SHARE = 0.84;
const MIN_CLUSTER_RADIUS = 1.9;
/** Room between neighbouring clusters, where their labels go. */
const CLUSTER_GAP = 4.5;
/** Clusters around the hub alternate above and below its plane, so the constellation has depth when orbited. */
const LEVEL = 0.9;
/** Stations stray this share of the radius from a perfect ring, and this far up or down, so a cluster reads as stars rather than a wheel. */
const WOBBLE = 0.1;
const DRIFT = 0.3;
const DUST_PER_STATION = 3;
const DUST_REACH = 1.25;
const DUST_DEPTH = 1.4;
/** A bridge rises by this share of its length, in this many pieces. */
const ARCH_RISE = 0.16;
const ARCH_PIECES = 20;
/** Points around a cluster the camera keeps in view, a little beyond its stations for their labels. */
const REGION_MARGIN = 1.8;
const REGION_POINTS = 12;

/**
 * Pure: the dictionary as a constellation. The first track is the hub; the
 * others ring it. Each track is a cluster whose stations run clockwise round
 * an open ring from the top, and a term on several tracks has a node in each
 * of its clusters, joined by an arching bridge.
 */
export function buildConstellation3d(tracks: Track[], map: SubwayMap): Constellation3d {
  const radii = tracks.map((track) => clusterRadius(track.slugs.length));
  const centres = clusterCentres(radii);
  const clusters = tracks.map((track, index) => createCluster(track, centres[index], radii[index], index));
  const placeOf = nodeLookup(tracks, clusters);
  const stations = map.stations.map((station) => createStation(station, clusters, placeOf));
  const regions = clusters.map((cluster) => ({ trackId: cluster.trackId, points: around(cluster.centre, cluster.radius + REGION_MARGIN) }));
  const outline = regions.flatMap((region) => region.points);
  return {
    clusters,
    stations,
    bridges: stations.flatMap(bridgesOf),
    titles: tracks.map((track, index) => clusterTitle(track, clusters[index])),
    regions,
    outline,
    extent: extentOf(outline),
  };
}

function clusterRadius(stationCount: number): number {
  return Math.max(MIN_CLUSTER_RADIUS, (stationCount * STATION_SPACING) / (ARC_SHARE * 2 * Math.PI));
}

/** The hub at the origin, the others packed on a ring around it at alternating heights. */
function clusterCentres([hub, ...others]: number[]): Vec3[] {
  if (others.length === 0) return [{ x: 0, y: 0, z: 0 }];
  const { ringRadius, angles } = packOnRing(others, CLUSTER_GAP, hub + Math.max(...others) + CLUSTER_GAP);
  const ring = angles.map((angle, index) => ({
    x: ringRadius * Math.sin(angle),
    y: index % 2 === 0 ? LEVEL : -LEVEL,
    z: -ringRadius * Math.cos(angle),
  }));
  return [{ x: 0, y: 0, z: 0 }, ...ring];
}

function createCluster(track: Track, centre: Vec3, radius: number, index: number): Cluster3d {
  const random = seededRandom(index + 1);
  const arc = ARC_SHARE * 2 * Math.PI;
  const opening = (2 * Math.PI - arc) / 2;
  const path = track.slugs.map((_, place) => {
    const bearing = opening + (arc * place) / Math.max(1, track.slugs.length - 1);
    const reach = radius * (1 + WOBBLE * (random() - 0.5));
    return { x: centre.x + reach * Math.sin(bearing), y: centre.y + DRIFT * (random() - 0.5), z: centre.z - reach * Math.cos(bearing) };
  });
  const dust = Array.from({ length: track.slugs.length * DUST_PER_STATION }, () => {
    const bearing = random() * 2 * Math.PI;
    const reach = radius * DUST_REACH * Math.sqrt(random());
    return { x: centre.x + reach * Math.cos(bearing), y: centre.y + DUST_DEPTH * (random() - 0.5), z: centre.z + reach * Math.sin(bearing) };
  });
  return { trackId: track.id, colour: track.colour, centre, radius, slugs: track.slugs, path, dust };
}

type NodeLookup = (trackId: string, slug: string) => Vec3 | undefined;

function nodeLookup(tracks: Track[], clusters: Cluster3d[]): NodeLookup {
  const places = new Map(tracks.map((track, index) => [track.id, new Map(track.slugs.map((slug, place) => [slug, clusters[index].path[place]]))]));
  return (trackId, slug) => places.get(trackId)?.get(slug);
}

function createStation(station: MapStation, clusters: Cluster3d[], placeOf: NodeLookup): Station3d {
  const nodes: StationNode[] = clusters.flatMap(({ trackId }) => {
    const position = station.trackIds.includes(trackId) ? placeOf(trackId, station.slug) : undefined;
    return position ? [{ slug: station.slug, trackId, position }] : [];
  });
  const home = clusters.find((cluster) => cluster.trackId === nodes[0].trackId)!.centre;
  const outwards = sideTowards(nodes[0].position.x - home.x, nodes[0].position.z - home.z);
  return { slug: station.slug, label: station.label, labelSide: outwards, trackIds: station.trackIds, nodes };
}

/** One arch between each pair of neighbouring nodes of an interchange. */
function bridgesOf(station: Station3d): Bridge3d[] {
  return station.nodes.slice(1).map((to, index) => {
    const from = station.nodes[index];
    return { slug: station.slug, from, to, arch: archBetween(from.position, to.position) };
  });
}

/** Pure: points along an arch from one point to another, highest in the middle. */
export function archBetween(from: Vec3, to: Vec3): Vec3[] {
  const rise = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) * ARCH_RISE;
  return Array.from({ length: ARCH_PIECES + 1 }, (_, piece) => {
    const along = piece / ARCH_PIECES;
    return {
      x: from.x + (to.x - from.x) * along,
      y: from.y + (to.y - from.y) * along + rise * 4 * along * (1 - along),
      z: from.z + (to.z - from.z) * along,
    };
  });
}

/** A cluster is named in the middle of its ring. */
function clusterTitle(track: Track, cluster: Cluster3d): SceneTitle {
  return { id: `line:${track.id}`, text: track.name, colour: track.colour, trackId: track.id, position: cluster.centre, side: "n", markerRadius: 0 };
}

function around(centre: Vec3, radius: number): Vec3[] {
  return Array.from({ length: REGION_POINTS }, (_, index) => {
    const bearing = (index / REGION_POINTS) * 2 * Math.PI;
    return { x: centre.x + radius * Math.cos(bearing), y: centre.y, z: centre.z + radius * Math.sin(bearing) };
  });
}
