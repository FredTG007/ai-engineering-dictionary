import assert from "node:assert/strict";
import { test } from "node:test";
import { spiralSteps } from "./spiralSteps";

const steps = spiralSteps(60, 2, 4, 3);
const place = ({ angle, radius }: { angle: number; radius: number }) => ({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });

test("the spiral starts at the start radius and winds outwards", () => {
  assert.ok(Math.abs(steps[0].radius - 3) < 1e-9);
  assert.ok(steps.every((step, index) => index === 0 || step.radius > steps[index - 1].radius));
});

test("neighbouring points are the spacing apart, give or take the curve", () => {
  for (let index = 1; index < steps.length; index++) {
    const a = place(steps[index - 1]);
    const b = place(steps[index]);
    const gap = Math.hypot(b.x - a.x, b.y - a.y);
    assert.ok(gap > 1.8 && gap < 2.05, `gap ${gap} at ${index}`);
  }
});

test("one turn later the spiral is one turn gap further out", () => {
  const first = steps[0];
  const oneTurnOn = steps.find((step) => step.angle >= first.angle + 2 * Math.PI)!;
  const overshoot = oneTurnOn.angle - first.angle - 2 * Math.PI;
  assert.ok(Math.abs(oneTurnOn.radius - first.radius - 4) < 4 * (overshoot / (2 * Math.PI)) + 1e-9);
});
