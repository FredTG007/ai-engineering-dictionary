import type { SceneExtent, Station3d, StationNode, Vec3 } from "./types";

/** A term that belongs to more than one track. */
export function isInterchange(station: Station3d): boolean {
  return station.trackIds.length > 1;
}

/** Pure: whether a node stands for its station on `trackId`. A station drawn only once stands for all its tracks. */
export function nodeOnTrack(station: Station3d, node: StationNode, trackId: string): boolean {
  return node.trackId === trackId || (station.nodes.length === 1 && station.trackIds.includes(trackId));
}

/** The node that stands for a station: on the focused track if it serves it, otherwise its first. */
export function focusNode(station: Station3d, focusedTrackId: string | null): StationNode {
  return station.nodes.find((node) => node.trackId === focusedTrackId) ?? station.nodes[0];
}

/** Pure: a sphere around the box that holds every point. */
export function extentOf(points: Vec3[]): SceneExtent {
  const along = (axis: keyof Vec3) => points.map((point) => point[axis]);
  const min = { x: Math.min(...along("x")), y: Math.min(...along("y")), z: Math.min(...along("z")) };
  const max = { x: Math.max(...along("x")), y: Math.max(...along("y")), z: Math.max(...along("z")) };
  return {
    centre: { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 },
    radius: Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2,
  };
}
