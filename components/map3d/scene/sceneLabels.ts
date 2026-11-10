import type { LabelSide } from "@/lib/map/types";
import { INTERCHANGE_RADIUS, SELECTION_RING_RADIUS, STATION_RADIUS } from "@/lib/map3d/dimensions";
import { labelPriority } from "@/lib/map3d/labelLayout";
import { focusNode, isInterchange, nodeOnTrack } from "@/lib/map3d/stations";
import type { Scene3d, SceneTitle, Station3d, Vec3 } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";

/** A piece of text pinned to a point of the scene: a station's label or a title. */
export interface SceneLabel {
  id: string;
  text: string;
  side: LabelSide;
  position: Vec3;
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
}

const TITLE_SIZE = 1.18;
const NOT_A_STATION = { selected: false, hovered: false, start: false, interchange: false };

export function sceneLabels(scene: Scene3d, context: LabelContext): SceneLabel[] {
  return [...scene.stations.map((station) => stationLabel(station, context)), ...scene.titles.map((title) => titleLabel(title, context))];
}

function stationLabel(station: Station3d, { colours, startSlug, selectedSlug, hoveredSlug, focusedTrackId, learned }: LabelContext): SceneLabel {
  const node = focusNode(station, focusedTrackId);
  const interchange = isInterchange(station);
  const selected = station.slug === selectedSlug;
  const onFocusedLine = focusedTrackId !== null && nodeOnTrack(station, node, focusedTrackId);
  return {
    id: station.slug,
    text: station.label,
    side: station.labelSide,
    position: node.position,
    markerRadius: selected ? SELECTION_RING_RADIUS : interchange ? INTERCHANGE_RADIUS : STATION_RADIUS,
    colour: learned.has(station.slug) && !selected ? colours.inkSoft : colours.ink,
    emphasised: interchange || selected,
    faded: focusedTrackId !== null && !onFocusedLine,
    size: 1,
    priority: labelPriority({ selected, hovered: station.slug === hoveredSlug, lineName: false, onFocusedLine, start: station.slug === startSlug, interchange }),
  };
}

function titleLabel(title: SceneTitle, { colours, focusedTrackId }: LabelContext): SceneLabel {
  const onFocusedLine = title.trackId !== null && title.trackId === focusedTrackId;
  return {
    id: title.id,
    text: title.text,
    side: title.side,
    position: title.position,
    markerRadius: title.markerRadius,
    colour: title.colour ?? colours.ink,
    emphasised: true,
    faded: focusedTrackId !== null && title.trackId !== null && !onFocusedLine,
    size: TITLE_SIZE,
    priority: labelPriority({ ...NOT_A_STATION, lineName: true, onFocusedLine }),
  };
}
