import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh, MeshBasicMaterial } from "three";
import { SELECTION_RING_RADIUS } from "@/lib/map3d/dimensions";
import type { Station3d, StationNode } from "@/lib/map3d/types";
import { PEN_RED } from "../sceneColours";
import { useGlide } from "./useGlide";
import type { LiveLayout } from "./useSpringLayout";

const RING_THICKNESS = 0.04;
/** Drawn after the lines and never hidden by them, like pen on top of print. */
const RING_RENDER_ORDER = 5;
/** A new ring starts this much too big and see-through, then closes in on its station. */
const DRAWN_FROM_SCALE = 1.7;
const DRAW_SECONDS = 0.14;

/** A red pen circle around the selected station, on every node it has, wherever the layout has put it. */
export function SelectionRings({ station, layout }: { station: Station3d | undefined; layout: LiveLayout }) {
  return station?.nodes.map((node) => <SelectionRing key={`${node.slug}:${node.trackId}`} node={node} layout={layout} />);
}

function SelectionRing({ node, layout }: { node: StationNode; layout: LiveLayout }) {
  const ring = useRef<Mesh>(null);
  const pen = useRef<MeshBasicMaterial>(null);

  useFrame(() => {
    const { x, y, z } = layout.positionOf(node);
    ring.current?.position.set(x, y, z);
  });

  useGlide(
    1,
    (drawn) => {
      ring.current?.scale.setScalar(DRAWN_FROM_SCALE + (1 - DRAWN_FROM_SCALE) * drawn);
      if (pen.current) pen.current.opacity = drawn;
    },
    DRAW_SECONDS,
    0,
  );

  return (
    <mesh ref={ring} rotation-x={-Math.PI / 2} renderOrder={RING_RENDER_ORDER}>
      <torusGeometry args={[SELECTION_RING_RADIUS, RING_THICKNESS, 6, 40]} />
      <meshBasicMaterial ref={pen} color={PEN_RED} depthTest={false} transparent />
    </mesh>
  );
}
