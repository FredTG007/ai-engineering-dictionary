import { useMemo, useRef } from "react";
import type { MeshLambertMaterial } from "three";
import type { Vec3 } from "@/lib/map3d/types";
import { PolylineCurve } from "./PolylineCurve";
import { useGlide } from "./useGlide";

/** Same fade as a dimmed line on the 2D map. */
const DIMMED_OPACITY = 0.14;
export const DIM_SECONDS = 0.18;

interface TubeProps {
  /** The tube's centre line; one ring of the tube sits on each point. */
  points: Vec3[];
  colour: string;
  radius: number;
  sides: number;
  dimmed: boolean;
}

/** A matte tube through the given points that fades smoothly when dimmed. */
export function Tube({ points, colour, radius, sides, dimmed }: TubeProps) {
  const curve = useMemo(() => new PolylineCurve(points), [points]);
  const material = useRef<MeshLambertMaterial>(null);

  useGlide(dimmed ? DIMMED_OPACITY : 1, (opacity) => setOpacity(material.current, opacity), DIM_SECONDS);

  return (
    <mesh>
      <tubeGeometry args={[curve, curve.pieces, radius, sides, false]} />
      <meshLambertMaterial ref={material} color={colour} />
    </mesh>
  );
}

/** Sets a material's opacity, treating it as see-through only while it is. */
export function setOpacity(material: { opacity: number; transparent: boolean; needsUpdate: boolean } | null, opacity: number): void {
  if (!material) return;
  const transparent = opacity < 1;
  if (material.transparent !== transparent) {
    material.transparent = transparent;
    material.needsUpdate = true;
  }
  material.opacity = opacity;
}
