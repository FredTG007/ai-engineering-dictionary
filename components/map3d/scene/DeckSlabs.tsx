import { useMemo } from "react";
import { BufferGeometry, DoubleSide, Vector3 } from "three";
import { TUBE_RADIUS } from "@/lib/map3d/dimensions";
import type { DeckBounds, Line3d } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";

const SLAB_OPACITY = 0.34;
const DIMMED_SLAB_OPACITY = 0.08;
const EDGE_OPACITY = 0.55;
/** The slab lies just under its tube so the two never fight for the same pixels. */
const SLAB_DROP = TUBE_RADIUS + 0.03;

interface DeckSlabsProps {
  lines: Line3d[];
  colours: SceneColours;
  focusedTrackId: string | null;
}

export function DeckSlabs({ lines, colours, focusedTrackId }: DeckSlabsProps) {
  return lines.map((line) => (
    <DeckSlab key={line.trackId} line={line} paper={colours.pageRaised} dimmed={focusedTrackId !== null && line.trackId !== focusedTrackId} />
  ));
}

/** A translucent sheet of paper under one line, edged in the line's colour. */
function DeckSlab({ line, paper, dimmed }: { line: Line3d; paper: string; dimmed: boolean }) {
  const { minX, maxX, minZ, maxZ } = line.deck;
  const edge = useMemo(() => new BufferGeometry().setFromPoints(deckOutline(line.deck)), [line.deck]);
  return (
    <group position-y={line.height - SLAB_DROP}>
      <mesh position={[(minX + maxX) / 2, 0, (minZ + maxZ) / 2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[maxX - minX, maxZ - minZ]} />
        <meshBasicMaterial color={paper} transparent opacity={dimmed ? DIMMED_SLAB_OPACITY : SLAB_OPACITY} depthWrite={false} side={DoubleSide} />
      </mesh>
      <lineLoop geometry={edge}>
        <lineBasicMaterial color={line.colour} transparent opacity={dimmed ? DIMMED_SLAB_OPACITY : EDGE_OPACITY} />
      </lineLoop>
    </group>
  );
}

function deckOutline({ minX, maxX, minZ, maxZ }: DeckBounds): Vector3[] {
  return [new Vector3(minX, 0, minZ), new Vector3(maxX, 0, minZ), new Vector3(maxX, 0, maxZ), new Vector3(minX, 0, maxZ)];
}
