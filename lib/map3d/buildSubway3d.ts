import { GRID_SIZE } from "../map/buildSubwayMap";
import type { MapLine, MapStation, Point, SubwayMap, Track } from "../map/types";
import type { DeckBounds, InterchangeStem, Line3d, SceneExtent, Station3d, StationNode, Subway3d, Vec3 } from "./types";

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
  return { lines, stations, stems: stations.flatMap(stemOf), extent: extentOf(lines) };
}

/** The node that stands for a station: on the focused line if it serves it, otherwise on its first line. */
export function focusNode(station: Station3d, focusedTrackId: string | null): StationNode {
  return station.nodes.find((node) => node.trackId === focusedTrackId) ?? station.nodes[0];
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
  return { slug: station.slug, label: station.label, labelSide: station.labelSide, nodes };
}

function stemOf(station: Station3d): InterchangeStem[] {
  if (station.nodes.length < 2) return [];
  return [{ slug: station.slug, bottom: station.nodes[0].position, top: station.nodes[station.nodes.length - 1].position }];
}

/** Sphere around the box that holds every deck. */
function extentOf(lines: Line3d[]): SceneExtent {
  const decks = lines.map((line) => line.deck);
  const min = { x: Math.min(...decks.map((deck) => deck.minX)), y: Math.min(...lines.map((line) => line.height)), z: Math.min(...decks.map((deck) => deck.minZ)) };
  const max = { x: Math.max(...decks.map((deck) => deck.maxX)), y: Math.max(...lines.map((line) => line.height)), z: Math.max(...decks.map((deck) => deck.maxZ)) };
  return {
    centre: { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 },
    radius: Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2,
  };
}
