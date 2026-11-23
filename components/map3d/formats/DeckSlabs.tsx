import { useMemo, useRef } from "react";
import { BufferGeometry, DoubleSide, Vector3, type LineBasicMaterial, type MeshBasicMaterial } from "three";
import { TUBE_RADIUS } from "@/lib/map3d/dimensions";
import type { DeckBounds, Line3d } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";
import { DIM_SECONDS } from "../scene/Tube";
import { useGlide } from "../scene/useGlide";

const SLAB_OPACITY = 0.34;
const EDGE_OPACITY = 0.55;
/** A dimmed deck keeps this share of its opacity. */
const DIMMED_SHARE = 0.2;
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
  const sheet = useRef<MeshBasicMaterial>(null);
  const border = useRef<LineBasicMaterial>(null);

  useGlide(
    dimmed ? DIMMED_SHARE : 1,
    (share) => {
      if (sheet.current) sheet.current.opacity = SLAB_OPACITY * share;
      if (border.current) border.current.opacity = EDGE_OPACITY * share;
    },
    DIM_SECONDS,
  );

  return (
    <group position-y={line.height - SLAB_DROP}>
      <mesh position={[(minX + maxX) / 2, 0, (minZ + maxZ) / 2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[maxX - minX, maxZ - minZ]} />
        <meshBasicMaterial ref={sheet} color={paper} transparent depthWrite={false} side={DoubleSide} />
      </mesh>
      <lineLoop geometry={edge}>
        <lineBasicMaterial ref={border} color={line.colour} transparent />
      </lineLoop>
    </group>
  );
}

function deckOutline({ minX, maxX, minZ, maxZ }: DeckBounds): Vector3[] {
  return [new Vector3(minX, 0, minZ), new Vector3(maxX, 0, minZ), new Vector3(maxX, 0, maxZ), new Vector3(minX, 0, maxZ)];
}
