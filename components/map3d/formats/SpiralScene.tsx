import { Line } from "@react-three/drei";
import { useMemo } from "react";
import { DoubleSide } from "three";
import { TUBE_RADIUS } from "@/lib/map3d/dimensions";
import type { Spiral3d } from "@/lib/map3d/types";
import { Stems } from "../scene/Stems";
import { Tube } from "../scene/Tube";
import type { FormatSceneProps } from "./SubwayScene";

/** The ground is a disc of paper a little wider than the path's footprint. */
const GROUND_MARGIN = 1.6;
const GROUND_OPACITY = 0.34;
const GROUND_DROP = 0.06;
const FOOTPRINT_OPACITY = 0.4;
/** Ninety posts at full strength would be a fence; faint, they just say how high each station stands. */
const POST_OPACITY = 0.3;

/** The spiral: one path climbing a hill, coloured by track where neighbours share one, each station on a post above the path's shadow. */
export function SpiralScene({ scene, colours, quality, focusedTrackId }: FormatSceneProps<Spiral3d>) {
  const footprint = useMemo(() => scene.footprint.map(({ x, y, z }): [number, number, number] => [x, y, z]), [scene.footprint]);
  const groundRadius = useMemo(() => Math.max(...scene.footprint.map((point) => Math.hypot(point.x, point.z))) + GROUND_MARGIN, [scene.footprint]);
  return (
    <>
      <mesh position-y={-GROUND_DROP} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[groundRadius, 64]} />
        <meshBasicMaterial color={colours.pageRaised} transparent opacity={GROUND_OPACITY} depthWrite={false} side={DoubleSide} />
      </mesh>
      <Line points={footprint} color={colours.pencil} lineWidth={1} dashed dashSize={0.3} gapSize={0.3} transparent opacity={FOOTPRINT_OPACITY} />
      {scene.runs.map((run, index) => (
        <Tube
          key={index}
          points={run.points}
          colour={run.colour ?? colours.pencil}
          radius={TUBE_RADIUS * quality.lineWeight}
          sides={quality.tubeSides}
          dimmed={focusedTrackId !== null && run.trackId !== focusedTrackId}
        />
      ))}
      <Stems stems={scene.stems} colour={colours.pencil} opacity={POST_OPACITY} />
    </>
  );
}
