import { stepSpring, type SpringTuning } from "./motion";
import type { PulledNode } from "./relatedTerms";
import type { Station3d, StationNode, Vec3 } from "./types";

/** Quick enough to feel pulled, soft enough to drift: about two thirds of a second, with a slight overshoot. */
const NODE_SPRING: SpringTuning = { frequency: 8.5, damping: 0.74 };
const AXES = ["x", "y", "z"] as const;

/** One node on a spring: where it was built, where it is, how fast it moves and where it is headed. */
export interface NodeSpring {
  home: Vec3;
  position: Vec3;
  velocity: Vec3;
  target: Vec3;
}

export type NodeSprings = Map<string, NodeSpring>;

/** A node is one term on one track, which is what tells its markers apart. */
export function nodeKey({ trackId, slug }: Pick<StationNode, "trackId" | "slug">): string {
  return `${trackId}:${slug}`;
}

/** Pure: a spring for every node, at rest where the node was built. */
export function createNodeSprings(stations: readonly Station3d[]): NodeSprings {
  const nodes = stations.flatMap((station) => station.nodes);
  return new Map(nodes.map((node) => [nodeKey(node), { home: node.position, position: { ...node.position }, velocity: { x: 0, y: 0, z: 0 }, target: node.position }]));
}

/** Points the pulled nodes at their targets and every other node back home. Changes `springs`. */
export function aimNodeSprings(springs: NodeSprings, pulled: readonly PulledNode[]): void {
  for (const spring of springs.values()) spring.target = spring.home;
  for (const { node, target } of pulled) {
    const spring = springs.get(nodeKey(node));
    if (spring) spring.target = target;
  }
}

/** Moves every spring `seconds` on; true if any of them moved. Changes `springs`. */
export function stepNodeSprings(springs: NodeSprings, seconds: number): boolean {
  let moved = false;
  for (const spring of springs.values()) {
    if (atRest(spring)) continue;
    moved = true;
    for (const axis of AXES) {
      const next = stepSpring({ value: spring.position[axis], velocity: spring.velocity[axis] }, spring.target[axis], NODE_SPRING, seconds);
      spring.position[axis] = next.value;
      spring.velocity[axis] = next.velocity;
    }
  }
  return moved;
}

/** Puts every spring on its target at once, for readers who asked for less motion; true if any of them moved. Changes `springs`. */
export function settleNodeSprings(springs: NodeSprings): boolean {
  let moved = false;
  for (const spring of springs.values()) {
    if (atRest(spring)) continue;
    moved = true;
    spring.position = { ...spring.target };
    spring.velocity = { x: 0, y: 0, z: 0 };
  }
  return moved;
}

function atRest({ position, velocity, target }: NodeSpring): boolean {
  return AXES.every((axis) => position[axis] === target[axis] && velocity[axis] === 0);
}
