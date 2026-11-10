import assert from "node:assert/strict";
import { test } from "node:test";
import { FIXTURE_CURRICULUM, FIXTURE_TRACKS } from "./formatFixture";
import {
  AFTER_NARRATION_SECONDS,
  CURRICULUM_TOUR_ID,
  MAX_TICK_SECONDS,
  NARRATION_CAP_SECONDS,
  READ_SECONDS,
  currentStop,
  narrationSounding,
  tourOptions,
  tourReducer,
  type TourEvent,
  type TourState,
} from "./tour";

const STOPS = ["a", "b", "c"];
/** A step in a test: an event, or a landing of whichever flight is under way at that point. */
type Step = TourEvent | "landed in silence" | "landed with narration";
const ARRIVED_SILENT = "landed in silence";
const ARRIVED_NARRATED = "landed with narration";

function apply(state: TourState | null, step: Step): TourState | null {
  if (typeof step !== "string") return tourReducer(state, step);
  return tourReducer(state, { type: "arrived", leg: state?.leg ?? 0, narrated: step === ARRIVED_NARRATED });
}

const after = (...steps: Step[]) => steps.reduce<TourState | null>(apply, null);
const started = (...steps: Step[]) => after({ type: "start", tourId: "red", stops: STOPS }, ...steps)!;
/** Enough short ticks to cover `seconds`. */
const ticks = (seconds: number): Step[] => Array.from({ length: Math.ceil(seconds / 0.1) + 1 }, () => ({ type: "tick", seconds: 0.1 }));

test("there is a tour for every track, in its order, and one for the whole curriculum", () => {
  const options = tourOptions(FIXTURE_TRACKS, FIXTURE_CURRICULUM);
  assert.deepEqual(options.map((option) => option.id), ["red", "blue", "green", CURRICULUM_TOUR_ID]);
  assert.deepEqual(options[1].slugs, ["b", "d", "e"]);
  assert.deepEqual(options[3].slugs, FIXTURE_CURRICULUM);
  assert.equal(options[3].colour, null);
});

test("empty tracks and an empty curriculum offer no tour", () => {
  assert.deepEqual(tourOptions([{ id: "x", name: "X", colour: "#000", slugs: [] }], []), []);
});

test("a tour starts playing, flying to its first stop", () => {
  const tour = started();
  assert.equal(currentStop(tour), "a");
  assert.deepEqual([tour.playing, tour.phase, tour.finished], [true, "flying", false]);
});

test("a tour with no stops does not start", () => {
  assert.equal(after({ type: "start", tourId: "x", stops: [] }), null);
});

test("nothing moves on while the camera is still flying", () => {
  const tour = started(...ticks(60));
  assert.deepEqual([tour.index, tour.phase], [0, "flying"]);
});

test("a stop without narration is held for a readable pause, then the tour flies on", () => {
  const held = started(ARRIVED_SILENT, ...ticks(READ_SECONDS - 0.5));
  assert.deepEqual([held.index, held.phase], [0, "arrived"]);
  assert.ok(READ_SECONDS >= 2 && READ_SECONDS <= 3);
  const moved = started(ARRIVED_SILENT, ...ticks(READ_SECONDS));
  assert.deepEqual([currentStop(moved), moved.phase], ["b", "flying"]);
  assert.ok(moved.leg > held.leg, "a new flight is asked for");
});

test("narration sounds on arrival and the tour waits for it to end, however long it runs", () => {
  const narrating = started(ARRIVED_NARRATED, ...ticks(60));
  assert.equal(narrationSounding(narrating), true);
  assert.deepEqual([narrating.index, narrating.phase], [0, "arrived"]);
  const ended = tourReducer(narrating, { type: "narrationEnded" })!;
  assert.equal(narrationSounding(ended), false);
  assert.equal(ended.index, 0, "a short beat first");
  const moved = ticks(AFTER_NARRATION_SECONDS).reduce<TourState | null>(apply, ended)!;
  assert.equal(currentStop(moved), "b");
});

test("narration that stalls is given up on after a long cap", () => {
  const stalled = started(ARRIVED_NARRATED, ...ticks(NARRATION_CAP_SECONDS));
  assert.equal(currentStop(stalled), "b");
  assert.ok(NARRATION_CAP_SECONDS > 60);
});

test("narration that fails falls back to the readable pause", () => {
  const failed = started(ARRIVED_NARRATED, ...ticks(1), { type: "narrationFailed" });
  assert.equal(narrationSounding(failed), false);
  assert.equal(failed.index, 0);
  assert.equal(currentStop(ticks(READ_SECONDS).reduce<TourState | null>(apply, failed)!), "b");
});

test("no narration sounds before arrival", () => {
  assert.equal(narrationSounding(started()), false);
});

test("pausing holds the stop and silences narration; playing picks both up again", () => {
  const paused = started(ARRIVED_NARRATED, { type: "pause" }, ...ticks(NARRATION_CAP_SECONDS + READ_SECONDS));
  assert.deepEqual([paused.index, paused.playing, narrationSounding(paused)], [0, false, false]);
  const resumed = tourReducer(paused, { type: "play" })!;
  assert.equal(narrationSounding(resumed), true);
  assert.equal(resumed.leg, paused.leg, "already there: no new flight");
});

test("pausing mid-flight stops the camera; playing launches a fresh flight to the same stop", () => {
  const paused = started({ type: "pause" });
  const resumed = tourReducer(paused, { type: "play" })!;
  assert.deepEqual([resumed.index, resumed.phase, resumed.playing], [0, "flying", true]);
  assert.equal(resumed.leg, paused.leg + 1);
});

test("next and previous skip at once with a new flight, and keep playing or paused as they were", () => {
  const next = started(ARRIVED_NARRATED, { type: "next" });
  assert.deepEqual([currentStop(next), next.phase, next.playing, next.narration], ["b", "flying", true, "none"]);
  const back = tourReducer(next, { type: "prev" })!;
  assert.deepEqual([currentStop(back), back.phase], ["a", "flying"]);
  assert.ok(back.leg > next.leg && next.leg > started().leg);
  const steppedWhilePaused = started(ARRIVED_SILENT, { type: "pause" }, { type: "next" });
  assert.deepEqual([currentStop(steppedWhilePaused), steppedWhilePaused.playing, steppedWhilePaused.phase], ["b", false, "flying"]);
});

test("skipping stops at the ends of the tour", () => {
  const first = started(ARRIVED_SILENT);
  assert.equal(tourReducer(first, { type: "prev" }), first);
  const last = started({ type: "next" }, { type: "next" }, ARRIVED_SILENT);
  assert.equal(tourReducer(last, { type: "next" }), last);
});

test("a stale arrival does not restart a stop that is already being read", () => {
  const reading = started(ARRIVED_NARRATED, { type: "narrationEnded" });
  assert.equal(apply(reading, ARRIVED_NARRATED), reading);
});

test("a landing from a flight that was replaced by a skip is ignored", () => {
  const first = started();
  const skipped = tourReducer(first, { type: "next" })!;
  const stale = tourReducer(skipped, { type: "arrived", leg: first.leg, narrated: false })!;
  assert.deepEqual([currentStop(stale), stale.phase], ["b", "flying"]);
});

test("after the last stop the tour finishes and stops; playing again starts over", () => {
  const finished = started({ type: "next" }, { type: "next" }, ARRIVED_SILENT, ...ticks(READ_SECONDS));
  assert.deepEqual([currentStop(finished), finished.playing, finished.finished], ["c", false, true]);
  const again = tourReducer(finished, { type: "play" })!;
  assert.deepEqual([currentStop(again), again.playing, again.phase, again.finished], ["a", true, "flying", false]);
});

test("a whole silent tour visits every stop in order", () => {
  let tour: TourState | null = started();
  const visited: string[] = [];
  for (let step = 0; step < 1000 && tour && !tour.finished; step++) {
    if (tour.phase === "flying") {
      visited.push(currentStop(tour));
      tour = apply(tour, ARRIVED_SILENT);
    } else {
      tour = tourReducer(tour, { type: "tick", seconds: 0.1 });
    }
  }
  assert.deepEqual(visited, STOPS);
});

test("a stalled tick counts as a short one, so a backgrounded tab does not skip stops", () => {
  const tour = started(ARRIVED_SILENT, { type: "tick", seconds: 3600 });
  assert.equal(tour.index, 0);
  assert.equal(tour.restedSeconds, MAX_TICK_SECONDS);
});

test("exit ends the tour, and events with no tour do nothing", () => {
  assert.equal(started(ARRIVED_SILENT, { type: "exit" }), null);
  assert.equal(after({ type: "next" }, { type: "tick", seconds: 1 }, { type: "play" }), null);
});

test("starting another tour replaces the one in progress", () => {
  const swapped = started(ARRIVED_SILENT, { type: "start", tourId: "blue", stops: ["x", "y"] });
  assert.deepEqual([swapped.tourId, currentStop(swapped), swapped.phase, swapped.playing], ["blue", "x", "flying", true]);
});
