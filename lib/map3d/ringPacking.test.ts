import assert from "node:assert/strict";
import { test } from "node:test";
import { packOnRing } from "./ringPacking";

const radii = [5, 4, 3, 5, 2, 4, 3];
const GAP = 2;
const { ringRadius, angles } = packOnRing(radii, GAP, 1);
const centre = (index: number) => ({ x: ringRadius * Math.cos(angles[index]), y: ringRadius * Math.sin(angles[index]) });

test("neighbouring circles on the ring keep the gap, including the last and the first", () => {
  radii.forEach((radius, index) => {
    const next = (index + 1) % radii.length;
    const a = centre(index);
    const b = centre(next);
    assert.ok(Math.hypot(b.x - a.x, b.y - a.y) >= radius + radii[next] + GAP - 1e-6);
  });
});

test("the ring is as small as it can be: the circles and their gaps fill the whole turn", () => {
  const filled = radii.reduce((total, radius) => total + 2 * Math.asin((radius + GAP / 2) / ringRadius), 0);
  assert.ok(Math.abs(filled - 2 * Math.PI) < 1e-6);
});

test("a ring that must be bigger than the circles need shares out the slack evenly", () => {
  const roomy = packOnRing([1, 1, 1, 1], 0, 100);
  assert.equal(roomy.ringRadius, 100);
  const steps = roomy.angles.slice(1).map((angle, index) => angle - roomy.angles[index]);
  steps.forEach((step) => assert.ok(Math.abs(step - Math.PI / 2) < 1e-9));
});
