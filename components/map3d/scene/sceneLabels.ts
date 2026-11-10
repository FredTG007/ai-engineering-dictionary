import type { LabelSide } from "@/lib/map/types";
import { INTERCHANGE_RADIUS, SELECTION_RING_RADIUS, STATION_RADIUS } from "@/lib/map3d/dimensions";
import { labelPriority } from "@/lib/map3d/labelLayout";
import { focusNode, isInterchange, nodeOnTrack } from "@/lib/map3d/stations";
import type { Scene3d, SceneTitle, Station3d, StationNode, Vec3 } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";

/** A piece of text pinned to a point of the scene: a station's label or a title. */
export interface SceneLabel {
  id: string;
  text: string;
  side: LabelSide;
  position: Vec3;
  /** The node the label belongs to and follows when the layout moves it; null for a title, which stays at `position`. */
  node: StationNode | null;
  /** World radius of the marker the label must keep clear of. */
  markerRadius: number;
  colour: string;
  emphasised: boolean;
  faded: boolean;
  /** Font size relative to an ordinary station label. */
  size: number;
  priority: number;
}

export interface LabelContext {
  colours: SceneColours;
  /** The first term of the curriculum, whose label is kept when space is short. */
  startSlug: string;
  selectedSlug: string | null;
  hoveredSlug: string | null;
  focusedTrackId: string | null;
  learned: ReadonlySet<string>;
  /** Terms the reader has visited or learned. */
  reached: ReadonlySet<string>;
  /** The selected term and the terms related to it; null when nothing is picked out. */
  spotlight: ReadonlySet<string> | null;
  /** A phone-sized view, where thin type at the smallest size is hard to read. */
  narrowView: boolean;
}

const TITLE_SIZE = 1.18;
const NOT_A_STATION = { selected: false, hovered: false, related: false, start: false, interchange: false, reached: false };

export function sceneLabels(scene: Scene3d, context: LabelContext): SceneLabel[] {
  return [...scene.stations.map((station) => stationLabel(station, context)), ...scene.titles.map((title) => titleLabel(title, context))];
}

function stationLabel(station: Station3d, context: LabelContext): SceneLabel {
  const { colours, startSlug, selectedSlug, hoveredSlug, focusedTrackId, learned, reached, spotlight, narrowView } = context;
  const node = focusNode(station, focusedTrackId);
  const interchange = isInterchange(station);
  const selected = station.slug === selectedSlug;
  const onFocusedLine = focusedTrackId !== null && nodeOnTrack(station, node, focusedTrackId);
  const related = !selected && spotlight !== null && spotlight.has(station.slug);
  const start = station.slug === startSlug;
  const priority = labelPriority({ selected, hovered: station.slug === hoveredSlug, lineName: false, onFocusedLine, related, start, interchange, reached: reached.has(station.slug) });
  return {
    id: station.slug,
    text: station.label,
    side: station.labelSide,
    position: node.position,
    node,
    markerRadius: selected ? SELECTION_RING_RADIUS : interchange ? INTERCHANGE_RADIUS : STATION_RADIUS,
    colour: learned.has(station.slug) && !selected ? colours.inkSoft : colours.ink,
    emphasised: interchange || selected || (narrowView && priority > 0),
    faded: (focusedTrackId !== null && !onFocusedLine) || (spotlight !== null && !spotlight.has(station.slug)),
    size: 1,
    priority,
  };
}

function titleLabel(title: SceneTitle, { colours, focusedTrackId }: LabelContext): SceneLabel {
  const onFocusedLine = title.trackId !== null && title.trackId === focusedTrackId;
  return {
    id: title.id,
    text: title.text,
    side: title.side,
    position: title.position,
    node: null,
    markerRadius: title.markerRadius,
    colour: title.colour ?? colours.ink,
    emphasised: true,
    faded: focusedTrackId !== null && title.trackId !== null && !onFocusedLine,
    size: TITLE_SIZE,
    priority: labelPriority({ ...NOT_A_STATION, lineName: true, onFocusedLine }),
  };
}
