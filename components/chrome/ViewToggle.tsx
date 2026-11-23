import type { MapView, View } from "@/lib/view/view";

interface ViewToggleProps {
  view: View;
  /** The subway view to return to from the flashcards. */
  mapView: MapView;
  /** False while the 3D view is already showing the 2D map as its fallback, so there is nothing to switch between. */
  canSwitchMap: boolean;
  onChange: (view: View) => void;
}

const MAP_NAMES: Record<MapView, string> = { "3d": "3D map", map: "2D map" };

/** Switches between the 3D subway, the 2D map and the flashcard study view. */
export function ViewToggle({ view, mapView, canSwitchMap, onChange }: ViewToggleProps) {
  const studying = view === "study";
  const otherMap: MapView = mapView === "3d" ? "map" : "3d";
  return (
    <div className="view-toggles" role="group" aria-label="View">
      {!studying && canSwitchMap && (
        <button type="button" className="view-toggle" aria-label={`Switch to ${MAP_NAMES[otherMap]}`} onClick={() => onChange(otherMap)}>
          <span className="view-toggle__verb">Switch to </span>
          {MAP_NAMES[otherMap]}
        </button>
      )}
      <button
        type="button"
        className="view-toggle"
        aria-pressed={studying}
        title={studying ? "Back to the map" : "Study with flashcards"}
        onClick={() => onChange(studying ? mapView : "study")}
      >
        {studying ? "← Map" : "Study"}
      </button>
    </div>
  );
}
