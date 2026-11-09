import { INTERCHANGE_RADIUS } from "@/lib/map3d/dimensions";
import type { Station3d } from "@/lib/map3d/types";
import { PEN_RED } from "../sceneColours";

const RING_RADIUS = INTERCHANGE_RADIUS * 1.9;
const RING_THICKNESS = 0.04;
/** Drawn after the lines and never hidden by them, like pen on top of print. */
const RING_RENDER_ORDER = 5;

/** A red pen circle around the selected station, on every deck it serves. */
export function SelectionRings({ station }: { station: Station3d | undefined }) {
  return station?.nodes.map(({ trackId, position }) => (
    <mesh key={trackId} position={[position.x, position.y, position.z]} rotation-x={-Math.PI / 2} renderOrder={RING_RENDER_ORDER}>
      <torusGeometry args={[RING_RADIUS, RING_THICKNESS, 6, 40]} />
      <meshBasicMaterial color={PEN_RED} depthTest={false} />
    </mesh>
  ));
}
