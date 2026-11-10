export interface StationState {
  /** On more than one line. */
  interchange: boolean;
  learned: boolean;
  /** Another line is focused and this node is not on it. */
  dimmed: boolean;
  hovered: boolean;
  selected: boolean;
}

export interface StationAppearance {
  /** Interchanges are ringed in ink, other stations in their line's colour. */
  rim: "ink" | "line";
  /** Learned stations are filled with the rim colour, the rest show the paper through. */
  centre: "rim" | "page";
  /** Dimmed stations fade towards the paper. */
  faded: boolean;
  /** The station under the pointer is drawn a shade brighter. */
  lit: boolean;
  scale: number;
}

const HOVER_SCALE = 1.3;
const SELECTED_SCALE = 1.2;

/** Pure: how a station's marker looks, with the same meaning as on the 2D map. */
export function stationAppearance({ interchange, learned, dimmed, hovered, selected }: StationState): StationAppearance {
  return {
    rim: interchange ? "ink" : "line",
    centre: learned ? "rim" : "page",
    faded: dimmed,
    lit: hovered,
    scale: hovered ? HOVER_SCALE : selected ? SELECTED_SCALE : 1,
  };
}
