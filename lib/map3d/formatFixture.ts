import type { MapStation, SubwayMap, Track } from "../map/types";

const NO_BOX = { left: 0, top: 0, right: 0, bottom: 0 };

/** Test data: three small tracks; "b" is on red and blue, "e" on blue and green. */
export const FIXTURE_TRACKS: Track[] = [
  { id: "red", name: "Red", colour: "#ff0000", slugs: ["a", "b", "c"] },
  { id: "blue", name: "Blue", colour: "#0000ff", slugs: ["b", "d", "e"] },
  { id: "green", name: "Green", colour: "#00ff00", slugs: ["e", "f"] },
];

export const FIXTURE_CURRICULUM = ["a", "b", "c", "d", "e", "f"];

function station(slug: string): MapStation {
  const trackIds = FIXTURE_TRACKS.filter((track) => track.slugs.includes(slug)).map((track) => track.id);
  return { slug, label: slug.toUpperCase(), position: { x: 0, y: 0 }, labelSide: "n", labelBox: NO_BOX, trackIds };
}

export const FIXTURE_MAP: SubwayMap = { width: 0, height: 0, stations: FIXTURE_CURRICULUM.map(station), lines: [] };
