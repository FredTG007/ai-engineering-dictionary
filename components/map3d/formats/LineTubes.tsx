import { useMemo } from "react";
import { CORNER_RADIUS, TUBE_RADIUS } from "@/lib/map3d/dimensions";
import type { RenderQuality } from "@/lib/map3d/renderQuality";
import { roundCorners } from "@/lib/map3d/roundCorners";
import type { Line3d } from "@/lib/map3d/types";
import { Tube } from "../scene/Tube";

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
  const route = useMemo(() => roundCorners(line.corners, CORNER_RADIUS, quality.cornerSegments), [line.corners, quality.cornerSegments]);
  return <Tube points={route} colour={line.colour} radius={TUBE_RADIUS * quality.lineWeight} sides={quality.tubeSides} dimmed={dimmed} />;
}
