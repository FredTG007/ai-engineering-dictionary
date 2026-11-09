import type { LabelSide } from "../map/types";

/** A point in the 3D scene: x runs east, y up, z south (the 2D map's y). */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Footprint of a deck on the ground plane. */
export interface DeckBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** One learning track drawn as a tube on its own deck. */
export interface Line3d {
  trackId: string;
  name: string;
  colour: string;
  /** Height of the line's deck. */
  height: number;
  /** The octilinear route with sharp corners; round it before drawing. */
  corners: Vec3[];
  /** The slab under the line. */
  deck: DeckBounds;
}

/** A station's marker on one of its lines. */
export interface StationNode {
  slug: string;
  trackId: string;
  position: Vec3;
}

export interface Station3d {
  slug: string;
  label: string;
  labelSide: LabelSide;
  /** One node per line the station is on, lowest deck first. */
  nodes: StationNode[];
}

/** The vertical "elevator" joining an interchange's nodes. */
export interface InterchangeStem {
  slug: string;
  bottom: Vec3;
  top: Vec3;
}

/** Smallest sphere-ish volume the camera has to frame to show everything. */
export interface SceneExtent {
  centre: Vec3;
  radius: number;
}

/** Everything needed to draw the layered subway, in world units. */
export interface Subway3d {
  lines: Line3d[];
  stations: Station3d[];
  stems: InterchangeStem[];
  extent: SceneExtent;
}
