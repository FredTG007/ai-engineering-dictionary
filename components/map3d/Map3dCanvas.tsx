"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useMemo, useRef, useState, type Ref } from "react";
import { ZoomControls } from "@/components/map/ZoomControls";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { SubwayMap, Track } from "@/lib/map/types";
import { OVERVIEW_ANGLES, buildFormat, type FormatScene } from "@/lib/map3d/buildFormat";
import { CAMERA_FOV } from "@/lib/map3d/cameraFraming";
import { FORMAT_NAMES, type Format } from "@/lib/map3d/format";
import { renderQualityFor, type RenderQuality } from "@/lib/map3d/renderQuality";
import { focusNode } from "@/lib/map3d/stations";
import { takeFirstVisit } from "./firstVisit";
import { FormatSwitch } from "./FormatSwitch";
import { FormatGeometry } from "./formats/FormatGeometry";
import { MoveHint } from "./MoveHint";
import { CameraRig, type CameraRigHandle } from "./scene/CameraRig";
import { CanvasDescription } from "./scene/CanvasDescription";
import { ContextLossWatch } from "./scene/ContextLossWatch";
import { PaperHaze } from "./scene/PaperHaze";
import { ReducedMotion } from "./scene/ReducedMotion";
import { SceneLabels } from "./scene/SceneLabels";
import { sceneLabels } from "./scene/sceneLabels";
import { SceneLights } from "./scene/SceneLights";
import { SelectionRings } from "./scene/SelectionRings";
import { StationMarkers } from "./scene/StationMarkers";
import { StationPointer } from "./scene/StationPointer";
import { useFramingPose } from "./scene/useFramingPose";
import type { SceneColours } from "./sceneColours";
import { useSceneColours } from "./useSceneColours";

const BUTTON_ZOOM_STEP = 1.3;

export interface Map3dCanvasProps {
  map: SubwayMap;
  tracks: Track[];
  /** Every slug in learning order. */
  curriculum: string[];
  format: Format;
  onFormatChange: (format: Format) => void;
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
 * The 3D map in the chosen format. Everything that needs three.js is reached
 * from here, so loading this module lazily keeps three.js out of the first
 * page load.
 */
export function Map3dCanvas(props: Map3dCanvasProps) {
  const { map, tracks, curriculum, format, onFormatChange, paletteId, onContextLost, ...state } = props;
  const built = useMemo(() => buildFormat(format, tracks, map, curriculum), [format, tracks, map, curriculum]);
  const quality = useMemo(() => renderQualityFor({ coarsePointer: window.matchMedia("(pointer: coarse)").matches }), []);
  const colours = useSceneColours(paletteId);
  const reducedMotion = usePrefersReducedMotion();
  const [firstVisit] = useState(takeFirstVisit);
  const rig = useRef<CameraRigHandle>(null);

  return (
    <div className="map map3d">
      <Canvas
        className="map3d__canvas"
        data-format={format}
        frameloop="demand"
        flat
        dpr={[1, quality.maxPixelRatio]}
        gl={{ antialias: quality.antialias, alpha: true, powerPreference: "high-performance" }}
        camera={{ fov: CAMERA_FOV, near: 0.5, far: 600 }}
      >
        <ReducedMotion.Provider value={reducedMotion}>
          <Scene built={built} tracks={tracks} startSlug={curriculum[0]} colours={colours} quality={quality} rig={rig} reveal={firstVisit} {...state} />
        </ReducedMotion.Provider>
        <ContextLossWatch onLost={onContextLost} />
        <CanvasDescription text={`3D map of AI engineering terms, drawn as a ${FORMAT_NAMES[format].toLowerCase()}. Use the station list or search to open a term.`} />
      </Canvas>
      <FormatSwitch format={format} onChange={onFormatChange} />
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

interface SceneProps {
  built: FormatScene;
  tracks: Track[];
  startSlug: string;
  colours: SceneColours;
  quality: RenderQuality;
  rig: Ref<CameraRigHandle>;
  reveal: boolean;
  selectedSlug: string | null;
  learned: ReadonlySet<string>;
  focusedTrackId: string | null;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
}

/** What every format shares: light, haze, stations, labels, picking and the camera, around the format's own geometry. */
function Scene({ built, tracks, startSlug, colours, quality, rig, reveal, selectedSlug, learned, focusedTrackId, onSelect, onHover }: SceneProps) {
  const { scene, format } = built;
  const angles = OVERVIEW_ANGLES[format];
  const termOpen = selectedSlug !== null;
  const overview = useFramingPose(scene.outline, angles, termOpen);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const trackColours = useMemo(() => new Map(tracks.map((track) => [track.id, track.colour])), [tracks]);

  const hover = useCallback(
    (slug: string | null) => {
      setHoveredSlug(slug);
      onHover(slug);
    },
    [onHover],
  );

  const selectedStation = useMemo(() => scene.stations.find((station) => station.slug === selectedSlug), [scene, selectedSlug]);
  const focus = useMemo(() => (selectedStation ? focusNode(selectedStation, focusedTrackId).position : null), [selectedStation, focusedTrackId]);
  const labels = useMemo(
    () => sceneLabels(scene, { colours, startSlug, selectedSlug, hoveredSlug, focusedTrackId, learned }),
    [scene, colours, startSlug, selectedSlug, hoveredSlug, focusedTrackId, learned],
  );

  return (
    <>
      <PaperHaze colour={colours.page} extent={scene.extent} overview={overview} />
      <SceneLights colours={colours} />
      <FormatGeometry built={built} colours={colours} quality={quality} focusedTrackId={focusedTrackId} />
      <StationMarkers
        stations={scene.stations}
        trackColours={trackColours}
        colours={colours}
        sides={quality.stationSides}
        selectedSlug={selectedSlug}
        hoveredSlug={hoveredSlug}
        focusedTrackId={focusedTrackId}
        learned={learned}
      />
      <SelectionRings station={selectedStation} />
      <Suspense fallback={null}>
        <SceneLabels labels={labels} halo={colours.page} termOpen={termOpen} />
      </Suspense>
      <StationPointer stations={scene.stations} onHover={hover} onSelect={onSelect} />
      <CameraRig
        ref={rig}
        scene={scene}
        angles={angles}
        overview={overview}
        focus={focus}
        focusedTrackId={focusedTrackId}
        termOpen={termOpen}
        reveal={reveal}
        touch={quality.touch}
      />
    </>
  );
}
