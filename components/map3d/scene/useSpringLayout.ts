import { useFrame, useThree } from "@react-three/fiber";
import { useContext, useLayoutEffect, useMemo, useRef } from "react";
import { frameSeconds } from "@/lib/map3d/motion";
import type { PulledNode } from "@/lib/map3d/relatedTerms";
import { aimNodeSprings, createNodeSprings, nodeKey, settleNodeSprings, stepNodeSprings } from "@/lib/map3d/springLayout";
import type { Station3d, StationNode, Vec3 } from "@/lib/map3d/types";
import { ReducedMotion } from "./ReducedMotion";

/** Springs step before the camera and everything that draws from the nodes' positions. */
const SPRING_FRAME_PRIORITY = -2;

/** Where the scene's nodes are right now, which is not always where they were built. */
export interface LiveLayout {
  positionOf: (node: StationNode) => Vec3;
  /** Goes up on every frame in which a node moved, so whatever draws from the positions knows to redraw. */
  revision: number;
}

/**
 * Puts every node on a spring. The `pulled` nodes travel to their targets and
 * the rest return to where they were built; frames are asked for until every
 * spring is at rest, then no more. With reduced motion they jump.
 */
export function useSpringLayout(stations: Station3d[], pulled: readonly PulledNode[]): LiveLayout {
  const invalidate = useThree((state) => state.invalidate);
  const instant = useContext(ReducedMotion);
  const springs = useMemo(() => createNodeSprings(stations), [stations]);
  const layout = useMemo<LiveLayout>(() => ({ revision: 0, positionOf: (node) => springs.get(nodeKey(node))?.position ?? node.position }), [springs]);
  const underway = useRef(false);

  useLayoutEffect(() => {
    aimNodeSprings(springs, pulled);
    if (instant && settleNodeSprings(springs)) layout.revision++;
    invalidate();
  }, [springs, layout, pulled, instant, invalidate]);

  useFrame((_, delta) => {
    const moved = stepNodeSprings(springs, frameSeconds(delta, underway.current));
    underway.current = moved;
    if (!moved) return;
    layout.revision++;
    invalidate();
  }, SPRING_FRAME_PRIORITY);

  return layout;
}
