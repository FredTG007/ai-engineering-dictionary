import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { InstancedMesh } from "three";
import { STEM_RADIUS } from "@/lib/map3d/dimensions";
import type { InterchangeStem } from "@/lib/map3d/types";
import { commitInstances, placeInstance } from "./instancing";

const STEM_SIDES = 6;

/** Thin vertical posts (the "elevators" between an interchange's decks, the supports under spiral stations); one draw call. */
export function Stems({ stems, colour, opacity = 1 }: { stems: InterchangeStem[]; colour: string; opacity?: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const instances = mesh.current;
    if (!instances) return;
    stems.forEach(({ bottom, top }, index) => {
      const middle = { x: bottom.x, y: (bottom.y + top.y) / 2, z: bottom.z };
      placeInstance(instances, index, middle, STEM_RADIUS, top.y - bottom.y, colour);
    });
    commitInstances(instances);
    invalidate();
  }, [stems, colour, invalidate]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, stems.length]} frustumCulled={false}>
      <cylinderGeometry args={[1, 1, 1, STEM_SIDES]} />
      <meshBasicMaterial transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
    </instancedMesh>
  );
}
