import type { LabelSide } from "../map/types";

const SIDES: LabelSide[] = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];

/** Pure: the label side that points along (`east`, `south`) on the ground, to the nearest of the eight. */
export function sideTowards(east: number, south: number): LabelSide {
  const eighth = Math.round(Math.atan2(south, east) / (Math.PI / 4));
  return SIDES[(eighth + SIDES.length) % SIDES.length];
}
