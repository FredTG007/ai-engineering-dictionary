"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { SubwayMapView, type SubwayMapViewProps } from "@/components/map/SubwayMapView";
import { useWebglSupport } from "@/hooks/useWebglSupport";
import type { Track } from "@/lib/map/types";
import { SceneErrorBoundary } from "./SceneErrorBoundary";
import { StationList } from "./StationList";

const Subway3dCanvas = dynamic(() => import("./Subway3dCanvas").then((module) => module.Subway3dCanvas), {
  ssr: false,
  loading: SceneLoading,
});

interface Subway3dViewProps extends SubwayMapViewProps {
  tracks: Track[];
  paletteId: string;
  /** Told once the 2D map has taken the scene's place, so the header stops offering it. */
  onFallback: () => void;
}

/**
 * The 3D subway when the device can draw it, otherwise the 2D map with a
 * short notice. The scene itself is loaded on demand.
 */
export function Subway3dView({ tracks, paletteId, onFallback, ...mapProps }: Subway3dViewProps) {
  const webgl = useWebglSupport();
  const [sceneGone, setSceneGone] = useState(false);
  const giveUp = useCallback(() => setSceneGone(true), []);
  const usingFallback = webgl === "unsupported" || sceneGone;
  const fallback = <FlatMapFallback {...mapProps} />;

  useEffect(() => {
    if (usingFallback) onFallback();
  }, [usingFallback, onFallback]);

  if (webgl === "checking") return <SceneLoading />;
  if (usingFallback) return fallback;
  return (
    <SceneErrorBoundary fallback={fallback} onError={giveUp}>
      <Subway3dCanvas
        map={mapProps.map}
        tracks={tracks}
        paletteId={paletteId}
        selectedSlug={mapProps.selectedSlug}
        learned={mapProps.learned}
        focusedTrackId={mapProps.focusedTrackId}
        onSelect={mapProps.onSelect}
        onHover={mapProps.onHover}
        onContextLost={giveUp}
      />
      <StationList stations={mapProps.map.stations} selectedSlug={mapProps.selectedSlug} learned={mapProps.learned} onSelect={mapProps.onSelect} />
    </SceneErrorBoundary>
  );
}

function SceneLoading() {
  return (
    <div className="map scene-loading" role="status">
      Drawing the 3D map…
    </div>
  );
}

function FlatMapFallback(mapProps: SubwayMapViewProps) {
  return (
    <>
      <SubwayMapView {...mapProps} />
      <p className="map-note" role="status">
        <span className="map-note__text">3D isn’t available on this device — showing the 2D map</span>
      </p>
    </>
  );
}
