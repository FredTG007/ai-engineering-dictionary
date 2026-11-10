import { Line } from "@react-three/drei";
import { useMemo, useRef } from "react";
import { BufferGeometry, DoubleSide, Vector3, type MeshBasicMaterial, type PointsMaterial } from "three";
import type { ComponentRef } from "react";
import type { Cluster3d, Constellation3d, Vec3 } from "@/lib/map3d/types";
import { DIM_SECONDS } from "../scene/Tube";
import { useGlide } from "../scene/useGlide";
import type { FormatSceneProps } from "./SubwayScene";

/** A cluster's patch of tinted paper reaches a little past its stations. */
const PATCH_MARGIN = 1.1;
const PATCH_OPACITY = 0.08;
const PATCH_DROP = 0.12;
const EDGE_OPACITY = 0.7;
const DUST_OPACITY = 0.45;
const BRIDGE_OPACITY = 0.6;
/** A dimmed cluster keeps this share of its opacity. */
const DIMMED_SHARE = 0.18;

/** The constellation: each track a cluster of stations joined in order, interchanges bridged by dashed arches. */
export function ConstellationScene({ scene, colours, quality, focusedTrackId }: FormatSceneProps<Constellation3d>) {
  return (
    <>
      {scene.clusters.map((cluster) => (
        <Cluster key={cluster.trackId} cluster={cluster} weight={quality.lineWeight} dimmed={focusedTrackId !== null && cluster.trackId !== focusedTrackId} />
      ))}
      {scene.bridges.map((bridge, index) => (
        <Line key={`${bridge.slug}:${index}`} points={bridge.arch.map(toTuple)} color={colours.pencil} lineWidth={1.2} dashed dashSize={0.35} gapSize={0.25} transparent opacity={BRIDGE_OPACITY} />
      ))}
    </>
  );
}

function Cluster({ cluster, weight, dimmed }: { cluster: Cluster3d; weight: number; dimmed: boolean }) {
  const { centre, radius, colour, path } = cluster;
  const dust = useMemo(() => new BufferGeometry().setFromPoints(cluster.dust.map((speck) => new Vector3(speck.x, speck.y, speck.z))), [cluster.dust]);
  const edges = useMemo(() => path.map(toTuple), [path]);
  const patch = useRef<MeshBasicMaterial>(null);
  const thread = useRef<ComponentRef<typeof Line>>(null);
  const specks = useRef<PointsMaterial>(null);

  useGlide(
    dimmed ? DIMMED_SHARE : 1,
    (share) => {
      if (patch.current) patch.current.opacity = PATCH_OPACITY * share;
      if (thread.current) thread.current.material.opacity = EDGE_OPACITY * share;
      if (specks.current) specks.current.opacity = DUST_OPACITY * share;
    },
    DIM_SECONDS,
  );

  return (
    <>
      <mesh position={[centre.x, centre.y - PATCH_DROP, centre.z]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[radius + PATCH_MARGIN, 48]} />
        <meshBasicMaterial ref={patch} color={colour} transparent depthWrite={false} side={DoubleSide} />
      </mesh>
      <Line ref={thread} points={edges} color={colour} lineWidth={1.8 * weight} transparent />
      <points geometry={dust}>
        <pointsMaterial ref={specks} color={colour} size={2.5} sizeAttenuation={false} transparent depthWrite={false} />
      </points>
    </>
  );
}

function toTuple({ x, y, z }: Vec3): [number, number, number] {
  return [x, y, z];
}
