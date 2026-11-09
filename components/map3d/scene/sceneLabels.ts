import type { LabelSide } from "@/lib/map/types";
import { focusNode } from "@/lib/map3d/buildSubway3d";
import { INTERCHANGE_RADIUS, STATION_RADIUS } from "@/lib/map3d/dimensions";
import { labelPriority } from "@/lib/map3d/labelLayout";
import { lineNameSide } from "@/lib/map3d/lineName";
import type { Line3d, Station3d, Subway3d, Vec3 } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";

/** A piece of text pinned to a point of the scene: a station's label or a line's name. */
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
  selectedSlug: string | null;
  hoveredSlug: string | null;
  focusedTrackId: string | null;
  learned: ReadonlySet<string>;
}

const LINE_NAME_SIZE = 1.15;

export function sceneLabels(subway: Subway3d, context: LabelContext): SceneLabel[] {
  return [
    ...subway.stations.map((station) => stationLabel(station, context)),
    ...subway.lines.map((line) => lineNameLabel(line, context.focusedTrackId)),
  ];
}

function stationLabel(station: Station3d, { colours, selectedSlug, hoveredSlug, focusedTrackId, learned }: LabelContext): SceneLabel {
  const node = focusNode(station, focusedTrackId);
  const interchange = station.nodes.length > 1;
  const selected = station.slug === selectedSlug;
  const onFocusedLine = node.trackId === focusedTrackId;
  return {
    id: station.slug,
    text: station.label,
    side: station.labelSide,
    position: node.position,
    markerRadius: interchange ? INTERCHANGE_RADIUS : STATION_RADIUS,
    colour: learned.has(station.slug) && !selected ? colours.inkSoft : colours.ink,
    emphasised: interchange || selected,
    faded: focusedTrackId !== null && !onFocusedLine,
    size: 1,
    priority: labelPriority({ selected, hovered: station.slug === hoveredSlug, lineName: false, onFocusedLine, interchange }),
  };
}

function lineNameLabel(line: Line3d, focusedTrackId: string | null): SceneLabel {
  const onFocusedLine = line.trackId === focusedTrackId;
  return {
    id: `line:${line.trackId}`,
    text: line.name,
    side: lineNameSide(line.corners),
    position: line.corners[0],
    markerRadius: INTERCHANGE_RADIUS,
    colour: line.colour,
    emphasised: true,
    faded: focusedTrackId !== null && !onFocusedLine,
    size: LINE_NAME_SIZE,
    priority: labelPriority({ selected: false, hovered: false, lineName: true, onFocusedLine, interchange: false }),
  };
}
