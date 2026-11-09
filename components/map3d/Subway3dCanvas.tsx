"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { ZoomControls } from "@/components/map/ZoomControls";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { SubwayMap, Track } from "@/lib/map/types";
import { buildSubway3d, focusNode } from "@/lib/map3d/buildSubway3d";
import { CAMERA_FOV } from "@/lib/map3d/cameraFraming";
import { renderQualityFor } from "@/lib/map3d/renderQuality";
import { MoveHint } from "./MoveHint";
import { CameraRig, type CameraRigHandle } from "./scene/CameraRig";
import { ContextLossWatch } from "./scene/ContextLossWatch";
import { DeckSlabs } from "./scene/DeckSlabs";
import { InterchangeStems } from "./scene/InterchangeStems";
import { LineTubes } from "./scene/LineTubes";
import { SceneLabels } from "./scene/SceneLabels";
import { sceneLabels } from "./scene/sceneLabels";
import { SceneLights } from "./scene/SceneLights";
import { SelectionRings } from "./scene/SelectionRings";
import { StationMarkers } from "./scene/StationMarkers";
import { StationPointer } from "./scene/StationPointer";
import { useSceneColours } from "./useSceneColours";

const BUTTON_ZOOM_STEP = 1.3;
/** Paper haze: the scene fades into the page between these multiples of its radius. */
const FOG_STARTS = 2.2;
const FOG_ENDS = 7;

export interface Subway3dCanvasProps {
  map: SubwayMap;
  tracks: Track[];
  paletteId: string;
  selectedSlug: string | null;
  learned: ReadonlySet<string>;
  focusedTrackId: string | null;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
  /** The GPU went away and did not come back. */
  onContextLost: () => void;
}

/**
 * The layered 3D subway. Everything that needs three.js is reached from here,
 * so loading this module lazily keeps three.js out of the first page load.
 */
export function Subway3dCanvas(props: Subway3dCanvasProps) {
  const { map, tracks, paletteId, selectedSlug, learned, focusedTrackId, onSelect, onHover, onContextLost } = props;
  const subway = useMemo(() => buildSubway3d(tracks, map), [tracks, map]);
  const quality = useMemo(() => renderQualityFor({ coarsePointer: window.matchMedia("(pointer: coarse)").matches }), []);
  const colours = useSceneColours(paletteId);
  const reducedMotion = usePrefersReducedMotion();
  const rig = useRef<CameraRigHandle>(null);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const hover = useCallback(
    (slug: string | null) => {
      setHoveredSlug(slug);
      onHover(slug);
    },
    [onHover],
  );

  const selectedStation = useMemo(() => subway.stations.find((station) => station.slug === selectedSlug), [subway, selectedSlug]);
  const focus = useMemo(() => (selectedStation ? focusNode(selectedStation, focusedTrackId).position : null), [selectedStation, focusedTrackId]);
  const labels = useMemo(
    () => sceneLabels(subway, { colours, selectedSlug, hoveredSlug, focusedTrackId, learned }),
    [subway, colours, selectedSlug, hoveredSlug, focusedTrackId, learned],
  );

  return (
    <div className="map map3d">
      <Canvas
        className="map3d__canvas"
        frameloop="demand"
        flat
        dpr={[1, quality.maxPixelRatio]}
        gl={{ antialias: quality.antialias, alpha: true, powerPreference: "high-performance" }}
        camera={{ fov: CAMERA_FOV, near: 0.5, far: 400 }}
        onCreated={({ gl }) => describeCanvas(gl.domElement)}
      >
        <fog attach="fog" args={[colours.page, subway.extent.radius * FOG_STARTS, subway.extent.radius * FOG_ENDS]} />
        <SceneLights colours={colours} />
        <DeckSlabs lines={subway.lines} colours={colours} focusedTrackId={focusedTrackId} />
        <LineTubes lines={subway.lines} quality={quality} focusedTrackId={focusedTrackId} />
        <InterchangeStems stems={subway.stems} colour={colours.pencil} />
        <StationMarkers
          stations={subway.stations}
          lines={subway.lines}
          colours={colours}
          sides={quality.stationSides}
          selectedSlug={selectedSlug}
          hoveredSlug={hoveredSlug}
          focusedTrackId={focusedTrackId}
          learned={learned}
        />
        <SelectionRings station={selectedStation} />
        <Suspense fallback={null}>
          <SceneLabels labels={labels} halo={colours.page} />
        </Suspense>
        <StationPointer stations={subway.stations} onHover={hover} onSelect={onSelect} />
        <CameraRig ref={rig} extent={subway.extent} focus={focus} termOpen={selectedSlug !== null} instant={reducedMotion} />
        <ContextLossWatch onLost={onContextLost} />
      </Canvas>
      <ZoomControls
        onZoomIn={() => rig.current?.zoomBy(BUTTON_ZOOM_STEP)}
        onZoomOut={() => rig.current?.zoomBy(1 / BUTTON_ZOOM_STEP)}
        onFit={() => rig.current?.showOverview()}
        fitLabel="Reset view"
      />
      <MoveHint />
    </div>
  );
}

function describeCanvas(canvas: HTMLCanvasElement): void {
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", "3D subway map of AI engineering terms. Use the station list or search to open a term.");
}
