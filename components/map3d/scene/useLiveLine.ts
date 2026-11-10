import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import type { BufferGeometry, InterleavedBufferAttribute } from "three";
import type { Vec3 } from "@/lib/map3d/types";
import type { LiveLayout } from "./useSpringLayout";

/** A fat line (drei's `Line`). Its geometry keeps one start and one end point per segment, interleaved, under `instanceStart`. */
interface FatLine {
  geometry: BufferGeometry;
}

const FLOATS_PER_SEGMENT = 6;

/**
 * Keeps a drawn line on nodes that move. `trace` returns the line's points
 * from the nodes' current positions: a polyline, or with `paired` one pair of
 * points per separate segment. The line's buffer is rewritten in place, and
 * only on frames in which a node moved or the line was rebuilt. The number of
 * points must match what the line was built with.
 */
export function useLiveLine(line: RefObject<FatLine | null>, layout: LiveLayout, trace: (positionOf: LiveLayout["positionOf"]) => Vec3[], paired = false): void {
  const written = useRef<{ segments: InterleavedBufferAttribute; layout: LiveLayout; revision: number; trace: unknown } | null>(null);

  useFrame(() => {
    const segments = line.current?.geometry.getAttribute("instanceStart") as InterleavedBufferAttribute | undefined;
    if (!segments) return;
    const last = written.current;
    if (last && last.segments === segments && last.layout === layout && last.revision === layout.revision && last.trace === trace) return;
    written.current = { segments, layout, revision: layout.revision, trace };
    writeSegments(segments.data.array as Float32Array, trace(layout.positionOf), paired);
    segments.data.needsUpdate = true;
  });
}

function writeSegments(buffer: Float32Array, points: Vec3[], paired: boolean): void {
  const stride = paired ? 2 : 1;
  const count = Math.min(buffer.length / FLOATS_PER_SEGMENT, paired ? points.length / 2 : points.length - 1);
  for (let segment = 0; segment < count; segment++) {
    const from = points[segment * stride];
    const to = points[segment * stride + 1];
    buffer.set([from.x, from.y, from.z, to.x, to.y, to.z], segment * FLOATS_PER_SEGMENT);
  }
}
