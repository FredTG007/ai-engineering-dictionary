import type { Point } from "../map/types";

export interface ScreenNode {
  slug: string;
  /** Where the node is on screen, in pixels. */
  screen: Point;
}

/** Pure: the station whose node is closest to the pointer, if any is within `reach` pixels. */
export function pickStation(nodes: ScreenNode[], pointer: Point, reach: number): string | null {
  let best: { slug: string; distance: number } | null = null;
  for (const node of nodes) {
    const distance = Math.hypot(node.screen.x - pointer.x, node.screen.y - pointer.y);
    if (distance <= reach && (!best || distance < best.distance)) best = { slug: node.slug, distance };
  }
  return best?.slug ?? null;
}
