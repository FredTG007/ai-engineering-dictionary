const FULL_TURN = 2 * Math.PI;
const SEARCH_PASSES = 40;

export interface RingPacking {
  ringRadius: number;
  /** Where each circle's centre sits on the ring, in radians, in the order given. */
  angles: number[];
}

/**
 * Pure: arranges circles of the given radii around a ring so neighbours stay
 * `gap` apart, on the smallest ring that holds them (never smaller than
 * `minRingRadius`). Big circles get a bigger share of the ring; any slack is
 * shared out evenly.
 */
export function packOnRing(radii: number[], gap: number, minRingRadius: number): RingPacking {
  const halfAngles = (ringRadius: number) => radii.map((radius) => Math.asin(Math.min(1, (radius + gap / 2) / ringRadius)));
  const fits = (ringRadius: number) => 2 * sum(halfAngles(ringRadius)) <= FULL_TURN;

  let tooSmall = minRingRadius;
  let ringRadius = minRingRadius;
  while (!fits(ringRadius)) ringRadius *= 2;
  for (let pass = 0; pass < SEARCH_PASSES && ringRadius > tooSmall; pass++) {
    const middle = (tooSmall + ringRadius) / 2;
    if (fits(middle)) ringRadius = middle;
    else tooSmall = middle;
  }

  const halves = halfAngles(ringRadius);
  const slack = (FULL_TURN - 2 * sum(halves)) / Math.max(1, radii.length);
  let turned = 0;
  const angles = halves.map((half) => {
    const angle = turned + half;
    turned += 2 * half + slack;
    return angle;
  });
  return { ringRadius, angles };
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
