import { useMemo } from "react";
import { CORNER_RADIUS, TUBE_RADIUS } from "@/lib/map3d/dimensions";
import type { RenderQuality } from "@/lib/map3d/renderQuality";
import { roundCorners } from "@/lib/map3d/roundCorners";
import type { Line3d } from "@/lib/map3d/types";
import { PolylineCurve } from "./PolylineCurve";

/** Same fade as a dimmed line on the 2D map. */
const DIMMED_OPACITY = 0.14;

interface LineTubesProps {
  lines: Line3d[];
  quality: RenderQuality;
  focusedTrackId: string | null;
}

export function LineTubes({ lines, quality, focusedTrackId }: LineTubesProps) {
  return lines.map((line) => (
    <LineTube key={line.trackId} line={line} quality={quality} dimmed={focusedTrackId !== null && line.trackId !== focusedTrackId} />
  ));
}

/** One track as a matte tube that follows the 2D map's route with rounded corners. */
function LineTube({ line, quality, dimmed }: { line: Line3d; quality: RenderQuality; dimmed: boolean }) {
  const curve = useMemo(
    () => new PolylineCurve(roundCorners(line.corners, CORNER_RADIUS, quality.cornerSegments)),
    [line.corners, quality.cornerSegments],
  );
  return (
    <mesh>
      <tubeGeometry args={[curve, curve.pieces, TUBE_RADIUS * quality.lineWeight, quality.tubeSides, false]} />
      <meshLambertMaterial color={line.colour} transparent={dimmed} opacity={dimmed ? DIMMED_OPACITY : 1} />
    </mesh>
  );
}
