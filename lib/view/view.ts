/**
 * The faces of the app: the flat 2D map (the default), the layered 3D
 * constellation, and flashcards. Ask is hidden for launch; its code stays in
 * `components/ask/` and `lib/ask/` but no view routes to it.
 */
export type View = "map" | "3d" | "study";
/** A view that draws the subway. */
export type MapView = Exclude<View, "study">;

export const DEFAULT_VIEW: MapView = "map";
export const VIEW_PARAM = "view";

/** Pure: the view a `?view=` value asks for; anything unknown (including the hidden `ask`) is the default. */
export function parseView(param: string | null): View {
  return param === "3d" || param === "study" ? param : DEFAULT_VIEW;
}

/** Pure: the `?view=` value for a view, or null for the default, which needs none. */
export function viewParam(view: View): string | null {
  return view === DEFAULT_VIEW ? null : view;
}

export function isMapView(view: View): view is MapView {
  return view !== "study";
}
