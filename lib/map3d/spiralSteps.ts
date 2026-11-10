/** A point of a flat spiral, in polar form. */
export interface SpiralStep {
  angle: number;
  radius: number;
}

/** Finer steps taken between two points, so the spacing along the curve comes out even. */
const SUBSTEPS = 8;

/**
 * Pure: `count` points on an Archimedean spiral, from `startRadius` outwards,
 * `spacing` apart along the curve, with `turnGap` between one turn and the next.
 */
export function spiralSteps(count: number, spacing: number, turnGap: number, startRadius: number): SpiralStep[] {
  const growth = turnGap / (2 * Math.PI);
  let angle = startRadius / growth;
  const steps: SpiralStep[] = [];
  for (let index = 0; index < count; index++) {
    steps.push({ angle, radius: growth * angle });
    for (let substep = 0; substep < SUBSTEPS; substep++) angle += spacing / SUBSTEPS / (growth * Math.hypot(1, angle));
  }
  return steps;
}
