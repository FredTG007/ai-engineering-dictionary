import type { Track } from "../map/types";

/** A term without narration is held this long, enough to read its name and first line. */
export const READ_SECONDS = 2.6;
/** After narration ends there is a short beat before moving on. */
export const AFTER_NARRATION_SECONDS = 0.8;
/** Narration that never reports its end (a stalled download) is given up on after this long. */
export const NARRATION_CAP_SECONDS = 150;
/** A tick longer than this is a stall (a backgrounded tab); the tour does not skip ahead over it. */
export const MAX_TICK_SECONDS = 0.5;

export const CURRICULUM_TOUR_ID = "curriculum";

/** A tour the reader can pick: a track's terms in order, or the whole curriculum. */
export interface TourOption {
  id: string;
  name: string;
  /** Null for the curriculum, which belongs to no track. */
  colour: string | null;
  slugs: readonly string[];
}

/** Pure: one tour per track that has terms, then the full curriculum. */
export function tourOptions(tracks: readonly Track[], curriculum: readonly string[]): TourOption[] {
  const perTrack = tracks.filter((track) => track.slugs.length > 0).map(({ id, name, colour, slugs }) => ({ id, name, colour, slugs }));
  const whole = curriculum.length > 0 ? [{ id: CURRICULUM_TOUR_ID, name: "Full curriculum", colour: null, slugs: curriculum }] : [];
  return [...perTrack, ...whole];
}

/**
 * A tour in progress. The camera is either flying to the current stop or has
 * arrived at it; once there, the stop's narration plays if it has one, and
 * the tour moves on by itself while it is playing.
 */
export interface TourState {
  tourId: string;
  stops: readonly string[];
  index: number;
  /** False while paused: no flight, no narration, no moving on. */
  playing: boolean;
  phase: "flying" | "arrived";
  /** The current stop's narration: it has none (or it failed), it is due or under way, or it has finished. */
  narration: "none" | "playing" | "ended";
  /** Seconds of narration so far at this stop, counted only while playing. */
  narratedSeconds: number;
  /** Seconds spent reading at this stop since it fell silent, counted only while playing. */
  restedSeconds: number;
  /** Goes up whenever the camera should set off for the current stop, so a repeated stop still starts a flight. */
  leg: number;
  /** The last stop has been read; playing again starts over. */
  finished: boolean;
}

export type TourEvent =
  | { type: "start"; tourId: string; stops: readonly string[] }
  /** The camera landed at the end of flight `leg`; a landing from an earlier leg is stale and ignored. `narrated` is whether narration will be played for the stop. */
  | { type: "arrived"; leg: number; narrated: boolean }
  | { type: "tick"; seconds: number }
  | { type: "narrationEnded" }
  /** The narration could not be played; the stop is read in silence instead. */
  | { type: "narrationFailed" }
  | { type: "play" }
  | { type: "pause" }
  | { type: "next" }
  | { type: "prev" }
  | { type: "exit" };

/** Pure: the tour after an event; null when there is none. */
export function tourReducer(state: TourState | null, event: TourEvent): TourState | null {
  if (event.type === "start") return event.stops.length > 0 ? setOff({ ...IDLE, tourId: event.tourId, stops: event.stops, playing: true }, 0) : state;
  if (!state || event.type === "exit") return null;
  switch (event.type) {
    case "arrived":
      return state.phase === "flying" && event.leg === state.leg ? { ...state, phase: "arrived", narration: event.narrated ? "playing" : "none" } : state;
    case "tick":
      return tick(state, Math.min(Math.max(event.seconds, 0), MAX_TICK_SECONDS));
    case "narrationEnded":
      return state.narration === "playing" ? { ...state, narration: "ended", restedSeconds: 0 } : state;
    case "narrationFailed":
      return state.narration === "playing" ? { ...state, narration: "none", restedSeconds: 0 } : state;
    case "play":
      return resume(state);
    case "pause":
      return { ...state, playing: false };
    case "next":
      return state.index < state.stops.length - 1 ? setOff(state, state.index + 1) : state;
    case "prev":
      return state.index > 0 ? setOff(state, state.index - 1) : state;
  }
}

/** Pure: the term the tour is flying to or resting on. */
export function currentStop(state: TourState): string {
  return state.stops[state.index];
}

/** Pure: whether the current stop's narration should be sounding right now. */
export function narrationSounding(state: TourState): boolean {
  return state.playing && state.phase === "arrived" && state.narration === "playing";
}

const IDLE: TourState = { tourId: "", stops: [], index: 0, playing: false, phase: "flying", narration: "none", narratedSeconds: 0, restedSeconds: 0, leg: 0, finished: false };

/** Heads for stop `index` with a fresh flight. */
function setOff(state: TourState, index: number): TourState {
  return { ...state, index, phase: "flying", narration: "none", narratedSeconds: 0, restedSeconds: 0, leg: state.leg + 1, finished: false };
}

/** Playing again restarts a finished tour and relaunches a flight that pausing cut short. */
function resume(state: TourState): TourState {
  if (state.finished) return setOff({ ...state, playing: true }, 0);
  return state.phase === "flying" ? { ...state, playing: true, leg: state.leg + 1 } : { ...state, playing: true };
}

function tick(state: TourState, seconds: number): TourState {
  if (!state.playing || state.phase !== "arrived") return state;
  const narrating = state.narration === "playing";
  const waited = {
    ...state,
    narratedSeconds: state.narratedSeconds + (narrating ? seconds : 0),
    restedSeconds: state.restedSeconds + (narrating ? 0 : seconds),
  };
  return readyToMoveOn(waited) ? moveOn(waited) : waited;
}

function readyToMoveOn({ narration, narratedSeconds, restedSeconds }: TourState): boolean {
  if (narration === "playing") return narratedSeconds >= NARRATION_CAP_SECONDS;
  return restedSeconds >= (narration === "ended" ? AFTER_NARRATION_SECONDS : READ_SECONDS);
}

function moveOn(state: TourState): TourState {
  return state.index < state.stops.length - 1 ? setOff(state, state.index + 1) : { ...state, playing: false, finished: true };
}
