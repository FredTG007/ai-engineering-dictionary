import { GRID_SIZE } from "../map/buildSubwayMap";
import type { MapLine, MapStation, Point, SubwayMap, Track } from "../map/types";
import { INTERCHANGE_RADIUS } from "./dimensions";
import { lineNameSide } from "./lineName";
import { extentOf } from "./stations";
import type { DeckBounds, InterchangeStem, Line3d, SceneTitle, Station3d, Subway3d, Vec3 } from "./types";

/** Vertical distance between two neighbouring decks, in world units (one grid unit of the 2D map is one world unit). */
export const DECK_SPACING = 1.5;
/** How far a deck's slab reaches beyond its line. */
export const DECK_MARGIN = 1;

/** Pure: lifts the 2D subway map into stacked decks, one per track, in track order. */
export function buildSubway3d(tracks: Track[], map: SubwayMap): Subway3d {
  const toGround = groundProjection(map);
  const heights = new Map(tracks.map((track, index) => [track.id, index * DECK_SPACING]));
  const heightOf = (trackId: string) => heights.get(trackId) ?? 0;
  const tracksById = new Map(tracks.map((track) => [track.id, track]));

  const lines = map.lines.flatMap((line) => {
    const track = tracksById.get(line.trackId);
    return track ? [createLine(line, track, heightOf(track.id), toGround)] : [];
  });
  const stations = map.stations.map((station) => createStation(station, heightOf, toGround));
  const regions = lines.map((line) => ({ trackId: line.trackId, points: deckCorners(line) }));
  const outline = regions.flatMap((region) => region.points);
  return { lines, stations, stems: stations.flatMap(stemOf), titles: lines.map(lineTitle), regions, outline, extent: extentOf(outline) };
}

type GroundProjection = (point: Point, height: number) => Vec3;

/** Map pixels to world units, with the middle of the map on the origin. */
function groundProjection(map: SubwayMap): GroundProjection {
  return (point, height) => ({
    x: (point.x - map.width / 2) / GRID_SIZE,
    y: height,
    z: (point.y - map.height / 2) / GRID_SIZE,
  });
}

function createLine(line: MapLine, track: Track, height: number, toGround: GroundProjection): Line3d {
  const corners = line.points.map((point) => toGround(point, height));
  return { trackId: track.id, name: track.name, colour: track.colour, height, corners, deck: deckAround(corners) };
}

function deckAround(corners: Vec3[]): DeckBounds {
  const xs = corners.map((corner) => corner.x);
  const zs = corners.map((corner) => corner.z);
  return {
    minX: Math.min(...xs) - DECK_MARGIN,
    maxX: Math.max(...xs) + DECK_MARGIN,
    minZ: Math.min(...zs) - DECK_MARGIN,
    maxZ: Math.max(...zs) + DECK_MARGIN,
  };
}

function createStation(station: MapStation, heightOf: (trackId: string) => number, toGround: GroundProjection): Station3d {
  const nodes = station.trackIds
    .map((trackId) => ({ slug: station.slug, trackId, position: toGround(station.position, heightOf(trackId)) }))
    .sort((a, b) => a.position.y - b.position.y);
  return { slug: station.slug, label: station.label, labelSide: station.labelSide, trackIds: station.trackIds, nodes };
}

function stemOf(station: Station3d): InterchangeStem[] {
  if (station.nodes.length < 2) return [];
  return [{ slug: station.slug, bottom: station.nodes[0].position, top: station.nodes[station.nodes.length - 1].position }];
}

/** A line is named behind its first station. */
function lineTitle(line: Line3d): SceneTitle {
  return { id: `line:${line.trackId}`, text: line.name, colour: line.colour, trackId: line.trackId, position: line.corners[0], side: lineNameSide(line.corners), markerRadius: INTERCHANGE_RADIUS };
}

function deckCorners({ deck, height }: Line3d): Vec3[] {
  return [
    { x: deck.minX, y: height, z: deck.minZ },
    { x: deck.maxX, y: height, z: deck.minZ },
    { x: deck.maxX, y: height, z: deck.maxZ },
    { x: deck.minX, y: height, z: deck.maxZ },
  ];
}
