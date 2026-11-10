import { Line } from "@react-three/drei";
import { useCallback, useMemo, useRef, type ComponentRef } from "react";
import { DoubleSide, type MeshBasicMaterial } from "three";
import { archBetween } from "@/lib/map3d/buildConstellation3d";
import { reachedTerms, walkedSegments } from "@/lib/map3d/trail";
import type { Bridge3d, Cluster3d, Constellation3d, StationNode, Vec3 } from "@/lib/map3d/types";
import { DIM_SECONDS } from "../scene/Tube";
import { useGlide } from "../scene/useGlide";
import { useLiveLine } from "../scene/useLiveLine";
import { useSkyClock } from "../scene/useSkyClock";
import type { LiveLayout } from "../scene/useSpringLayout";
import { DIMMED_SHARE, RECEDED_SHARE } from "./constellationShares";
import { SkyDust } from "./SkyDust";
import { StarGlows } from "./StarGlows";
import type { FormatSceneProps } from "./SubwayScene";

/** A cluster's patch of tinted paper reaches a little past its stations. */
const PATCH_MARGIN = 1.1;
const PATCH_OPACITY = 0.08;
const PATCH_DROP = 0.12;
const EDGE_OPACITY = 0.7;
const EDGE_WIDTH = 1.8;
/** The reader's trail is the same thread drawn heavier and solid, over a wide faint wash of its colour that reads as a glow. */
const TRAIL_WIDTH = 4.6;
const TRAIL_GLOW_WIDTH = 14;
const TRAIL_GLOW_OPACITY = 0.3;
const BRIDGE_OPACITY = 0.6;
const BRIDGE_WIDTH = 1.2;
const WALKED_BRIDGE_WIDTH = 1.8;
const WALKED_BRIDGE_OPACITY = 0.9;

type PositionOf = LiveLayout["positionOf"];

/**
 * The constellation: each track a cluster of stations joined in order,
 * interchanges bridged by dashed arches, in a sky of slowly drifting dust.
 * Stars glow once visited and more once learned, and the edges between
 * reached neighbours brighten into the reader's trail.
 */
export function ConstellationScene({ scene, colours, quality, focusedTrackId, layout, visited, learned, spotlight }: FormatSceneProps<Constellation3d>) {
  const clock = useSkyClock(quality.ambientFps);
  const reached = useMemo(() => reachedTerms(visited, learned), [visited, learned]);
  const receded = spotlight !== null;
  const shares = useMemo(
    () => scene.clusters.map((cluster) => (focusedTrackId !== null && cluster.trackId !== focusedTrackId ? DIMMED_SHARE : 1) * (receded ? RECEDED_SHARE : 1)),
    [scene.clusters, focusedTrackId, receded],
  );

  return (
    <>
      <SkyDust scene={scene} colours={colours} moteCount={quality.skyMotes} clock={clock} clusterShares={shares} receded={receded} />
      {scene.clusters.map((cluster, index) => (
        <Cluster key={cluster.trackId} cluster={cluster} weight={quality.lineWeight} share={shares[index]} layout={layout} reached={reached} />
      ))}
      {scene.bridges.map((bridge, index) => (
        <Bridge
          key={`${bridge.slug}:${index}`}
          bridge={bridge}
          colour={reached.has(bridge.slug) ? colours.inkSoft : colours.pencil}
          walked={reached.has(bridge.slug)}
          receded={spotlight !== null && !spotlight.has(bridge.slug)}
          layout={layout}
        />
      ))}
      <StarGlows scene={scene} layout={layout} clock={clock} visited={visited} learned={learned} focusedTrackId={focusedTrackId} spotlight={spotlight} />
    </>
  );
}

interface ClusterProps {
  cluster: Cluster3d;
  weight: number;
  /** How much of its full opacity the cluster shows, from 0 to 1. */
  share: number;
  layout: LiveLayout;
  reached: ReadonlySet<string>;
}

function Cluster({ cluster, weight, share, layout, reached }: ClusterProps) {
  const { centre, radius, colour, path } = cluster;
  const nodes = useMemo<StationNode[]>(() => cluster.slugs.map((slug, place) => ({ slug, trackId: cluster.trackId, position: cluster.path[place] })), [cluster]);
  const walked = useMemo(() => walkedSegments(cluster.slugs, (slug) => reached.has(slug)), [cluster, reached]);
  const edges = useMemo(() => path.map(toTuple), [path]);
  const trailEnds = useMemo(() => walked.flatMap((segment) => [toTuple(path[segment]), toTuple(path[segment + 1])]), [walked, path]);
  const traceThread = useCallback((positionOf: PositionOf) => nodes.map(positionOf), [nodes]);
  const traceTrail = useCallback((positionOf: PositionOf) => walked.flatMap((segment) => [positionOf(nodes[segment]), positionOf(nodes[segment + 1])]), [walked, nodes]);
  const patch = useRef<MeshBasicMaterial>(null);
  const thread = useRef<ComponentRef<typeof Line>>(null);
  const trail = useRef<ComponentRef<typeof Line>>(null);
  const trailGlow = useRef<ComponentRef<typeof Line>>(null);

  useLiveLine(thread, layout, traceThread);
  useLiveLine(trail, layout, traceTrail, true);
  useLiveLine(trailGlow, layout, traceTrail, true);
  useGlide(
    share,
    (shown) => {
      if (patch.current) patch.current.opacity = PATCH_OPACITY * shown;
      if (thread.current) thread.current.material.opacity = EDGE_OPACITY * shown;
      if (trail.current) trail.current.material.opacity = shown;
      if (trailGlow.current) trailGlow.current.material.opacity = TRAIL_GLOW_OPACITY * shown;
    },
    DIM_SECONDS,
  );

  return (
    <>
      <mesh position={[centre.x, centre.y - PATCH_DROP, centre.z]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[radius + PATCH_MARGIN, 48]} />
        <meshBasicMaterial ref={patch} color={colour} transparent depthWrite={false} side={DoubleSide} />
      </mesh>
      <Line ref={thread} points={edges} color={colour} lineWidth={EDGE_WIDTH * weight} transparent frustumCulled={false} />
      {trailEnds.length > 0 && (
        <>
          <Line ref={trailGlow} points={trailEnds} segments color={colour} lineWidth={TRAIL_GLOW_WIDTH * weight} transparent depthWrite={false} frustumCulled={false} />
          <Line ref={trail} points={trailEnds} segments color={colour} lineWidth={TRAIL_WIDTH * weight} transparent frustumCulled={false} />
        </>
      )}
    </>
  );
}

interface BridgeProps {
  bridge: Bridge3d;
  colour: string;
  /** The reader has reached the term the bridge belongs to. */
  walked: boolean;
  receded: boolean;
  layout: LiveLayout;
}

function Bridge({ bridge, colour, walked, receded, layout }: BridgeProps) {
  const arch = useMemo(() => bridge.arch.map(toTuple), [bridge.arch]);
  const trace = useCallback((positionOf: PositionOf) => archBetween(positionOf(bridge.from), positionOf(bridge.to)), [bridge]);
  const line = useRef<ComponentRef<typeof Line>>(null);

  useLiveLine(line, layout, trace);
  useGlide(
    (walked ? WALKED_BRIDGE_OPACITY : BRIDGE_OPACITY) * (receded ? RECEDED_SHARE : 1),
    (opacity) => {
      if (line.current) line.current.material.opacity = opacity;
    },
    DIM_SECONDS,
  );

  return <Line ref={line} points={arch} color={colour} lineWidth={walked ? WALKED_BRIDGE_WIDTH : BRIDGE_WIDTH} dashed dashSize={0.35} gapSize={0.25} transparent frustumCulled={false} />;
}

function toTuple({ x, y, z }: Vec3): [number, number, number] {
  return [x, y, z];
}
