import { useRef } from "react";
import type { Mesh, MeshBasicMaterial } from "three";
import { SELECTION_RING_RADIUS } from "@/lib/map3d/dimensions";
import type { Station3d, Vec3 } from "@/lib/map3d/types";
import { PEN_RED } from "../sceneColours";
import { useGlide } from "./useGlide";

const RING_THICKNESS = 0.04;
/** Drawn after the lines and never hidden by them, like pen on top of print. */
const RING_RENDER_ORDER = 5;
/** A new ring starts this much too big and see-through, then closes in on its station. */
const DRAWN_FROM_SCALE = 1.7;
const DRAW_SECONDS = 0.14;

/** A red pen circle around the selected station, on every node it has. */
export function SelectionRings({ station }: { station: Station3d | undefined }) {
  return station?.nodes.map(({ slug, trackId, position }) => <SelectionRing key={`${slug}:${trackId}`} position={position} />);
}

function SelectionRing({ position }: { position: Vec3 }) {
  const ring = useRef<Mesh>(null);
  const pen = useRef<MeshBasicMaterial>(null);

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
    <mesh ref={ring} position={[position.x, position.y, position.z]} rotation-x={-Math.PI / 2} renderOrder={RING_RENDER_ORDER}>
      <torusGeometry args={[SELECTION_RING_RADIUS, RING_THICKNESS, 6, 40]} />
      <meshBasicMaterial ref={pen} color={PEN_RED} depthTest={false} transparent />
    </mesh>
  );
}
