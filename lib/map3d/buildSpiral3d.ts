import type { MapStation, SubwayMap, Track } from "../map/types";
import { sideTowards } from "./compass";
import { INTERCHANGE_RADIUS } from "./dimensions";
import { spiralSteps, type SpiralStep } from "./spiralSteps";
import { extentOf } from "./stations";
import type { PathRun, SceneTitle, Spiral3d, Station3d, Vec3 } from "./types";

/** Distance between neighbouring stations along the path, and between one turn of the path and the next. */
const STATION_SPACING = 2.1;
const TURN_GAP = 4.2;
/** The path ends this far from the axis, this high up. */
const SUMMIT_RADIUS = 2.4;
const SUMMIT_HEIGHT = 9;
/** Straight pieces the path is drawn with between two stations. */
const PIECES_PER_STEP = 4;
const START_BEARING = Math.PI / 2;

/**
 * Pure: the whole curriculum as one path that spirals up a hill. The first
 * term is at the foot, nearest the reader; each next term is a step further
 * along and a little higher, and the last is at the summit. Every term is
 * drawn once, in the colour of its first track; a stretch of path between two
 * terms that share a track takes that track's colour.
 */
export function buildSpiral3d(tracks: Track[], map: SubwayMap, curriculum: string[]): Spiral3d {
  const bySlug = new Map(map.stations.map((station) => [station.slug, station]));
  const ordered = curriculum.flatMap((slug) => bySlug.get(slug) ?? []);
  const path = hillPath(ordered.length);
  const placeOf = (index: number) => path[index * PIECES_PER_STEP];
  const stations = ordered.map((station, index) => createStation(station, placeOf(index)));
  const regions = tracks.map((track) => ({ trackId: track.id, points: stations.filter((station) => station.trackIds.includes(track.id)).map((station) => station.nodes[0].position) }));
  const footprint = path.map(onTheGround);
  const outline = [...path, ...footprint];
  return {
    stations,
    runs: pathRuns(ordered, path, tracks),
    stems: stations.map(({ slug, nodes: [{ position }] }) => ({ slug, bottom: onTheGround(position), top: position })),
    footprint,
    titles: stations.length > 1 ? [startTitle(path)] : [],
    regions: regions.filter((region) => region.points.length > 0),
    outline,
    extent: extentOf(outline),
  };
}

/** The path from the foot (first point) to the summit, as a cone-shaped spiral with its start facing the reader. */
function hillPath(stationCount: number): Vec3[] {
  const pieces = Math.max(0, stationCount - 1) * PIECES_PER_STEP;
  const steps = spiralSteps(pieces + 1, STATION_SPACING / PIECES_PER_STEP, TURN_GAP, SUMMIT_RADIUS).reverse();
  const foot = steps[0];
  const climb = (step: SpiralStep) => (foot.radius === SUMMIT_RADIUS ? 0 : (foot.radius - step.radius) / (foot.radius - SUMMIT_RADIUS));
  return steps.map((step) => {
    const bearing = step.angle - foot.angle + START_BEARING;
    return { x: step.radius * Math.cos(bearing), y: SUMMIT_HEIGHT * climb(step), z: step.radius * Math.sin(bearing) };
  });
}

function createStation(station: MapStation, position: Vec3): Station3d {
  return {
    slug: station.slug,
    label: station.label,
    labelSide: sideTowards(position.x, position.z),
    trackIds: station.trackIds,
    nodes: [{ slug: station.slug, trackId: station.trackIds[0], position }],
  };
}

/** Joins neighbouring steps of the same colour into runs. */
function pathRuns(ordered: MapStation[], path: Vec3[], tracks: Track[]): PathRun[] {
  const colours = new Map(tracks.map((track) => [track.id, track.colour]));
  const runs: PathRun[] = [];
  for (let step = 0; step + 1 < ordered.length; step++) {
    const trackId = ordered[step].trackIds.find((id) => ordered[step + 1].trackIds.includes(id)) ?? null;
    const points = path.slice(step * PIECES_PER_STEP, (step + 1) * PIECES_PER_STEP + 1);
    const last = runs[runs.length - 1];
    if (last && last.trackId === trackId) last.points.push(...points.slice(1));
    else runs.push({ trackId, colour: trackId ? (colours.get(trackId) ?? null) : null, points });
  }
  return runs;
}

/** A signpost behind the first station, pointing back the way the path came from. */
function startTitle(path: Vec3[]): SceneTitle {
  const [start, next] = path;
  return { id: "title:start", text: "Start here", colour: null, trackId: null, position: start, side: sideTowards(start.x - next.x, start.z - next.z), markerRadius: INTERCHANGE_RADIUS };
}

function onTheGround(point: Vec3): Vec3 {
  return { ...point, y: 0 };
}
