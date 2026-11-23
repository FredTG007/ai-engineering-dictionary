import type { MouseEvent } from "react";
import { VIEW_PARAM, viewParam, type MapView } from "@/lib/view/view";

const X_PROFILE_URL = "https://x.com/fredoseiadu";
const OTHER_MAP: Record<MapView, { view: MapView; name: string }> = {
  "3d": { view: "map", name: "2D map" },
  map: { view: "3d", name: "3D map" },
};

interface FooterProps {
  /** The subway view on screen; the footer links to the other one. */
  mapView: MapView;
  /** False when 3D can't be drawn and the 2D map is all there is. */
  canSwitchMap: boolean;
  onChangeView: (view: MapView) => void;
}

export function Footer({ mapView, canSwitchMap, onChangeView }: FooterProps) {
  const other = OTHER_MAP[mapView];
  const param = viewParam(other.view);
  const switchInPlace = (event: MouseEvent) => {
    event.preventDefault();
    onChangeView(other.view);
  };

  return (
    <footer className="footer">
      <p className="footer__credit">
        Written by Fred Osei-Adu
        {canSwitchMap && (
          <>
            {" · "}
            <a href={param ? `?${VIEW_PARAM}=${param}` : "./"} onClick={switchInPlace}>
              {other.name}
            </a>
          </>
        )}
      </p>
      <p className="footer__follow">
        New terms are announced on X.{" "}
        <a href={X_PROFILE_URL} target="_blank" rel="noopener noreferrer">
          Follow @fredoseiadu
        </a>{" "}
        for updates.
      </p>
    </footer>
  );
}
