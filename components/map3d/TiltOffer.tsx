/**
 * Where the tilt offer sits: in the row over the sheet on an upright phone,
 * where there is room for its words and it is under the thumb; beside the
 * zoom buttons elsewhere. Both are rendered and the stylesheet shows the one
 * for the current layout.
 */
type TiltOfferPlace = "row" | "controls";

/**
 * The offer to lean the map with the phone. Only made where the browser asks
 * permission first (iOS), which it grants only from a tap, so this is a plain
 * button and nothing is asked until it is pressed. Its owner removes it once
 * the reader has answered.
 */
export function TiltOffer({ place, onRequest }: { place: TiltOfferPlace; onRequest: () => void }) {
  return (
    <button type="button" className={`ink-button map3d__tilt map3d__tilt--${place}`} onClick={onRequest}>
      <TiltGlyph />
      Enable tilt
    </button>
  );
}

/** A phone leaning, drawn in the same ink as the buttons. */
function TiltGlyph() {
  return (
    <svg className="map3d__tilt-glyph" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5" y="2.5" width="6.5" height="11" rx="1.4" transform="rotate(-14 8 8)" />
      <path d="M1.8 6.2a6.5 6.5 0 0 0 0.6 5.2M14.2 9.8a6.5 6.5 0 0 0-0.6-5.2" />
    </svg>
  );
}
