/** The three faces of the app: the layered 3D subway, the flat 2D map, and flashcards. */
export type View = "3d" | "map" | "study";
/** A view that draws the subway. */
export type MapView = Exclude<View, "study">;

export const DEFAULT_VIEW: MapView = "3d";
export const VIEW_PARAM = "view";

/** Pure: the view a `?view=` value asks for; anything unknown is the default. */
export function parseView(param: string | null): View {
  return param === "map" || param === "study" ? param : DEFAULT_VIEW;
}

/** Pure: the `?view=` value for a view, or null for the default, which needs none. */
export function viewParam(view: View): string | null {
  return view === DEFAULT_VIEW ? null : view;
}

export function isMapView(view: View): view is MapView {
  return view !== "study";
}
