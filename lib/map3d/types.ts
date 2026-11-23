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
  /** Every track the term belongs to. */
  trackIds: string[];
  /** Where the station is drawn: once per track in the subway and the constellation, once in all in the spiral. */
  nodes: StationNode[];
}

/** A thin vertical post: the "elevator" joining an interchange's nodes, or the support under a spiral station. */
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

/** A name written into the scene: a track's, or a signpost such as the start of the curriculum. */
export interface SceneTitle {
  id: string;
  text: string;
  /** Null for ink. */
  colour: string | null;
  /** The track the title names, if any; it fades with that track. */
  trackId: string | null;
  position: Vec3;
  side: LabelSide;
  /** World radius of whatever is drawn at the title's position, which it must keep clear of; 0 for nothing. */
  markerRadius: number;
}

/** The part of the scene one track occupies; the camera frames it when the track is focused. */
export interface TrackRegion {
  trackId: string;
  points: Vec3[];
}

/** What every 3D format provides, so stations, labels, picking and the camera can be shared. */
export interface Scene3d {
  stations: Station3d[];
  titles: SceneTitle[];
  regions: TrackRegion[];
  /** Points the overview has to keep on screen. */
  outline: Vec3[];
  extent: SceneExtent;
}

/** The layered subway: one deck per track, in world units. */
export interface Subway3d extends Scene3d {
  lines: Line3d[];
  stems: InterchangeStem[];
}

/** One track as a small spiral galaxy of stations. */
export interface Cluster3d {
  trackId: string;
  colour: string;
  centre: Vec3;
  radius: number;
  /** The track's terms in learning order. */
  slugs: string[];
  /** Where each of those terms is drawn, in the same order, clockwise round the ring. */
  path: Vec3[];
  /** Specks scattered around the cluster, for atmosphere only. */
  dust: Vec3[];
}

/** An arch joining an interchange's nodes in two clusters. */
export interface Bridge3d {
  slug: string;
  /** The two nodes of the term that the arch joins. */
  from: StationNode;
  to: StationNode;
  /** Points along the arch, from one cluster to the other. */
  arch: Vec3[];
}

/** The constellation: each track a cluster, interchanges bridging them. */
export interface Constellation3d extends Scene3d {
  clusters: Cluster3d[];
  bridges: Bridge3d[];
}

/** A stretch of the spiral path drawn in one colour. */
export interface PathRun {
  /** Null where neighbouring terms share no track; drawn in pencil. */
  colour: string | null;
  trackId: string | null;
  points: Vec3[];
}

/** The spiral: the whole curriculum as one path climbing from the first term to the last. */
export interface Spiral3d extends Scene3d {
  runs: PathRun[];
  /** A post under every station, down to the ground. */
  stems: InterchangeStem[];
  /** The path's shadow on the ground. */
  footprint: Vec3[];
}
