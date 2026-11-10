import { useFrame, useThree } from "@react-three/fiber";
import { useContext, useLayoutEffect, useMemo, useRef } from "react";
import { Color, type InstancedMesh } from "three";
import { INTERCHANGE_RADIUS, STATION_RADIUS, STATION_THICKNESS } from "@/lib/map3d/dimensions";
import { frameSeconds, glide } from "@/lib/map3d/motion";
import { stationAppearance, type StationAppearance } from "@/lib/map3d/stationAppearance";
import { isInterchange, nodeOnTrack } from "@/lib/map3d/stations";
import type { Station3d, StationNode } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";
import { commitInstances, placeInstance } from "./instancing";
import { ReducedMotion } from "./ReducedMotion";
import type { LiveLayout } from "./useSpringLayout";

/** The centre disc is narrower than the rim and stands a little proud of it. */
const CENTRE_SHARE = 0.62;
const CENTRE_RISE = 1.3;
/** How far a dimmed marker fades into the paper, and how far a hovered one brightens. */
const FADE = 0.8;
const LIGHT = 0.3;
/** How quickly a marker grows, lights up and fades, in seconds. */
const RESPONSE_SECONDS = 0.09;

interface StationMarkersProps {
  stations: Station3d[];
  /** Where each node is right now. */
  layout: LiveLayout;
  /** Colour of each track, by id. */
  trackColours: ReadonlyMap<string, string>;
  colours: SceneColours;
  sides: number;
  selectedSlug: string | null;
  hoveredSlug: string | null;
  focusedTrackId: string | null;
  learned: ReadonlySet<string>;
  /** The selected term and the terms related to it, which stay bright while the rest recede; null when nothing is picked out. */
  spotlight: ReadonlySet<string> | null;
}

interface Marker {
  node: StationNode;
  station: Station3d;
}

/** What a marker is easing between frames: its size, how faded and how lit it is (each 0 to 1). */
interface MarkerMotion {
  scale: number[];
  fade: number[];
  light: number[];
}

const rim = new Color();
const paper = new Color();
const white = new Color("#ffffff");

/**
 * Every station node as a paper-cut disc: a coloured rim with a centre that
 * is paper until the term is learned. All rims and centres are instances of
 * one cylinder, so the whole network is a single draw call. Markers ease to
 * a new size or shade rather than snapping, and follow their nodes when the
 * layout moves them.
 */
export function StationMarkers({ stations, layout, trackColours, colours, sides, selectedSlug, hoveredSlug, focusedTrackId, learned, spotlight }: StationMarkersProps) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const instant = useContext(ReducedMotion);
  const markers = useMemo<Marker[]>(() => stations.flatMap((station) => station.nodes.map((node) => ({ node, station }))), [stations]);
  const looks = useMemo(
    () =>
      markers.map(({ node, station }) =>
        stationAppearance({
          interchange: isInterchange(station),
          learned: learned.has(node.slug),
          dimmed: focusedTrackId !== null && !nodeOnTrack(station, node, focusedTrackId),
          receded: spotlight !== null && !spotlight.has(node.slug),
          hovered: node.slug === hoveredSlug,
          selected: node.slug === selectedSlug,
        }),
      ),
    [markers, selectedSlug, hoveredSlug, focusedTrackId, learned, spotlight],
  );
  const motion = useMemo<MarkerMotion>(
    () => ({ scale: markers.map(() => 1), fade: markers.map(() => 0), light: markers.map(() => 0) }),
    [markers],
  );
  const stale = useRef(true);
  const underway = useRef(false);
  const placedAt = useRef(-1);

  useLayoutEffect(() => {
    stale.current = true;
    invalidate();
  }, [looks, trackColours, colours, invalidate]);

  useFrame((_, delta) => {
    const instances = mesh.current;
    if (!instances) return;
    const moving = easeTowards(motion, looks, instant ? 0 : RESPONSE_SECONDS, frameSeconds(delta, underway.current));
    underway.current = moving;
    if (!moving && !stale.current && placedAt.current === layout.revision) return;
    stale.current = false;
    placedAt.current = layout.revision;
    markers.forEach(({ node, station }, index) => {
      const position = layout.positionOf(node);
      const look = looks[index];
      const radius = (isInterchange(station) ? INTERCHANGE_RADIUS : STATION_RADIUS) * motion.scale[index];
      rim.set(look.rim === "ink" ? colours.ink : (trackColours.get(node.trackId) ?? colours.ink));
      rim.lerp(white, LIGHT * motion.light[index]).lerp(paper.set(colours.page), FADE * motion.fade[index]);
      placeInstance(instances, index, position, radius, STATION_THICKNESS, rim);
      const centre = look.centre === "rim" ? rim : colours.pageRaised;
      placeInstance(instances, markers.length + index, position, radius * CENTRE_SHARE, STATION_THICKNESS * CENTRE_RISE, centre);
    });
    commitInstances(instances);
    if (moving) invalidate();
  });

  return (
    <instancedMesh key={markers.length} ref={mesh} args={[undefined, undefined, markers.length * 2]} frustumCulled={false}>
      <cylinderGeometry args={[1, 1, 1, sides]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

/** Steps every marker towards its look; true while any of them is still on its way. */
function easeTowards(motion: MarkerMotion, looks: StationAppearance[], smoothTime: number, seconds: number): boolean {
  let moving = false;
  const step = (values: number[], index: number, target: number) => {
    if (values[index] === target) return;
    values[index] = glide(values[index], target, smoothTime, seconds);
    moving ||= values[index] !== target;
  };
  looks.forEach((look, index) => {
    step(motion.scale, index, look.scale);
    step(motion.fade, index, look.fade);
    step(motion.light, index, look.lit ? 1 : 0);
  });
  return moving;
}
