import assert from "node:assert/strict";
import { test } from "node:test";
import type { CameraPose } from "./cameraFraming";
import { flightSeconds, poseAlongFlight, shortestTurn } from "./flight";

const ORIGIN = { x: 0, y: 0, z: 0 };
const overview: CameraPose = { target: ORIGIN, distance: 60, azimuth: -0.4, polar: 0.95 };
const station: CameraPose = { target: { x: 10, y: 3, z: -4 }, distance: 16, azimuth: -0.4, polar: 0.7 };
const neighbour: CameraPose = { ...station, target: { x: 16, y: 3, z: -4 } };

const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test("a flight starts at one pose and ends exactly at the other", () => {
  assert.deepEqual(poseAlongFlight(overview, station, 0), overview);
  const landed = poseAlongFlight(overview, station, 1);
  close(landed.distance, station.distance);
  close(landed.polar, station.polar);
  assert.deepEqual(landed.target, station.target);
});

test("zooming in never dips closer than the destination", () => {
  for (let progress = 0; progress <= 1; progress += 0.02) {
    assert.ok(poseAlongFlight(overview, station, progress).distance >= station.distance - 1e-9);
  }
});

test("a sideways hop lifts the camera in the middle, gently, and settles back", () => {
  const middle = poseAlongFlight(station, neighbour, 0.5);
  assert.ok(middle.distance > station.distance);
  assert.ok(middle.distance <= station.distance * 1.1 + 1e-9);
  close(poseAlongFlight(station, neighbour, 1).distance, station.distance);
});

test("a flight starts and ends slowly", () => {
  const firstStep = poseAlongFlight(station, neighbour, 0.1).target.x - station.target.x;
  const middleStep = poseAlongFlight(station, neighbour, 0.55).target.x - poseAlongFlight(station, neighbour, 0.45).target.x;
  assert.ok(firstStep < middleStep / 4);
});

test("the camera turns the short way round", () => {
  close(shortestTurn(3, -3), 2 * Math.PI - 6);
  close(shortestTurn(-3, 3), 6 - 2 * Math.PI);
  close(shortestTurn(0.2, 0.5), 0.3);
  const halfway = poseAlongFlight({ ...station, azimuth: 3 }, { ...station, azimuth: -3 }, 0.5);
  close(halfway.azimuth, 3 + (2 * Math.PI - 6) / 2);
});

test("long journeys take longer than short hops, within limits", () => {
  const hop = flightSeconds(station, { ...station, target: { x: 11, y: 3, z: -4 } });
  const journey = flightSeconds(overview, station);
  assert.ok(hop >= 0.7 && hop < journey && journey <= 1.15);
});
