import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, type InstancedMesh } from "three";
import { INTERCHANGE_RADIUS, STATION_RADIUS, STATION_THICKNESS } from "@/lib/map3d/dimensions";
import { stationAppearance } from "@/lib/map3d/stationAppearance";
import type { Line3d, Station3d, StationNode } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";
import { commitInstances, placeInstance } from "./instancing";

/** The centre disc is narrower than the rim and stands a little proud of it. */
const CENTRE_SHARE = 0.62;
const CENTRE_RISE = 1.3;
/** How far a dimmed marker fades into the paper. */
const FADE = 0.8;

interface StationMarkersProps {
  stations: Station3d[];
  lines: Line3d[];
  colours: SceneColours;
  sides: number;
  selectedSlug: string | null;
  hoveredSlug: string | null;
  focusedTrackId: string | null;
  learned: ReadonlySet<string>;
}

interface Marker {
  node: StationNode;
  interchange: boolean;
}

/**
 * Every station node as a paper-cut disc: a coloured rim with a centre that
 * is paper until the term is learned. All rims and centres are instances of
 * one cylinder, so the whole network is a single draw call.
 */
export function StationMarkers({ stations, lines, colours, sides, selectedSlug, hoveredSlug, focusedTrackId, learned }: StationMarkersProps) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const markers = useMemo<Marker[]>(
    () => stations.flatMap((station) => station.nodes.map((node) => ({ node, interchange: station.nodes.length > 1 }))),
    [stations],
  );
  const lineColours = useMemo(() => new Map(lines.map((line) => [line.trackId, line.colour])), [lines]);

  useLayoutEffect(() => {
    const instances = mesh.current;
    if (!instances) return;
    markers.forEach(({ node, interchange }, index) => {
      const look = stationAppearance({
        interchange,
        learned: learned.has(node.slug),
        dimmed: focusedTrackId !== null && node.trackId !== focusedTrackId,
        hovered: node.slug === hoveredSlug,
        selected: node.slug === selectedSlug,
      });
      const radius = (interchange ? INTERCHANGE_RADIUS : STATION_RADIUS) * look.scale;
      const rim = new Color(look.rim === "ink" ? colours.ink : lineColours.get(node.trackId));
      if (look.faded) rim.lerp(new Color(colours.page), FADE);
      placeInstance(instances, index, node.position, radius, STATION_THICKNESS, rim);
      const centre = look.centre === "rim" ? rim : colours.pageRaised;
      placeInstance(instances, markers.length + index, node.position, radius * CENTRE_SHARE, STATION_THICKNESS * CENTRE_RISE, centre);
    });
    commitInstances(instances);
    invalidate();
  }, [markers, lineColours, colours, selectedSlug, hoveredSlug, focusedTrackId, learned, invalidate]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, markers.length * 2]} frustumCulled={false}>
      <cylinderGeometry args={[1, 1, 1, sides]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}
