"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { ZoomControls } from "@/components/map/ZoomControls";
import { useDeviceTilt } from "@/hooks/useDeviceTilt";
import { useHintRise } from "@/hooks/useHintRise";
import { useMoveHint } from "@/hooks/useMoveHint";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useTour } from "@/hooks/useTour";
import type { Chrome, SheetState } from "@/lib/layout/chromeLayout";
import type { SubwayMap, Track } from "@/lib/map/types";
import { OVERVIEW_ANGLES, buildFormat, type FormatScene } from "@/lib/map3d/buildFormat";
import { CAMERA_FOV } from "@/lib/map3d/cameraFraming";
import { FORMAT_NAMES, type Format } from "@/lib/map3d/format";
import { NARROW_VIEW_WIDTH } from "@/lib/map3d/labelLayout";
import { relatedOrbit, relatedSlugs, type PulledNode, type RelationSources, type TermLinks } from "@/lib/map3d/relatedTerms";
import { PIXEL_RATIO_FLOOR, lowerPixelRatio, renderQualityFor, type RenderQuality } from "@/lib/map3d/renderQuality";
import { focusNode } from "@/lib/map3d/stations";
import { CURRICULUM_TOUR_ID, currentStop, tourOptions } from "@/lib/map3d/tour";
import { reachedTerms } from "@/lib/map3d/trail";
import { readDeviceSignals } from "./deviceSignals";
import { takeFirstVisit } from "./firstVisit";
import { FormatSwitch } from "./FormatSwitch";
import { FormatGeometry } from "./formats/FormatGeometry";
import { MoveHint } from "./MoveHint";
import { CameraRig, type CameraRigHandle, type Journey } from "./scene/CameraRig";
import { CanvasDescription } from "./scene/CanvasDescription";
import { FrameRateWatch } from "./scene/FrameRateWatch";
import { FreeAreaAttributes } from "./scene/FreeAreaAttributes";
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
import { useSpringLayout } from "./scene/useSpringLayout";
import type { SceneColours } from "./sceneColours";
import { TiltOffer } from "./TiltOffer";
import { TourBar } from "./TourBar";
import { useSceneColours } from "./useSceneColours";

const BUTTON_ZOOM_STEP = 1.3;
const NOTHING_PULLED: PulledNode[] = [];

export interface Map3dCanvasProps {
  map: SubwayMap;
  tracks: Track[];
  /** Every slug in learning order. */
  curriculum: string[];
  /** Which terms link to which, by slug: all the scene needs to know about the entries themselves. */
  links: ReadonlyMap<string, TermLinks>;
  /** Terms with recorded narration, which a tour plays on arrival. */
  narratedSlugs: ReadonlySet<string>;
  format: Format;
  onFormatChange: (format: Format) => void;
  paletteId: string;
  selectedSlug: string | null;
  /** Terms the reader has opened. */
  visited: ReadonlySet<string>;
  learned: ReadonlySet<string>;
  focusedTrackId: string | null;
  /** How far up the bottom sheet is, where the panel is one. */
  sheet: SheetState;
  /** The folded "Lines" legend, seated under the tour and layout buttons; null while no term is open. */
  linesCard: ReactNode;
  /** The site's sound setting; tour narration follows it. */
  muted: boolean;
  onToggleMuted: () => void;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
  /** A tour has landed on a term, which should now be opened. */
  onTourStop: (slug: string) => void;
  /** The GPU went away and did not come back. */
  onContextLost: () => void;
}

/**
 * The 3D map in the chosen format. Everything that needs three.js is reached
 * from here, so loading this module lazily keeps three.js out of the first
 * page load.
 */
export function Map3dCanvas(props: Map3dCanvasProps) {
  const { map, tracks, curriculum, links, narratedSlugs, format, onFormatChange, paletteId, linesCard, muted, onToggleMuted, onTourStop, onContextLost, ...state } = props;
  const built = useMemo(() => buildFormat(format, tracks, map, curriculum), [format, tracks, map, curriculum]);
  const quality = useMemo(() => renderQualityFor(readDeviceSignals()), []);
  const [pixelRatioCap, setPixelRatioCap] = useState(quality.maxPixelRatio);
  const drawFewerPixels = useCallback(() => setPixelRatioCap(lowerPixelRatio), []);
  const relations = useMemo<RelationSources>(() => ({ links, tracks, curriculum }), [links, tracks, curriculum]);
  const tours = useMemo(() => tourOptions(tracks, curriculum), [tracks, curriculum]);
  const titles = useMemo(() => new Map(map.stations.map((station) => [station.slug, station.label])), [map]);
  const colours = useSceneColours(paletteId);
  const reducedMotion = usePrefersReducedMotion();
  const tilt = useDeviceTilt(reducedMotion);
  const [firstVisit] = useState(takeFirstVisit);
  const rig = useRef<CameraRigHandle>(null);
  const { tour, start, play, pause, next, prev, exit, land } = useTour({ narrated: narratedSlugs, muted, onArrive: onTourStop });
  const { showing, dismiss } = useMoveHint();
  useEffect(() => {
    if (state.selectedSlug && showing) dismiss();
  }, [state.selectedSlug, showing, dismiss]);
  /** A running tour has the map to itself, so the hint waits for it to end. */
  const hintShowing = showing && !state.selectedSlug && tour === null;
  const dock = useRef<HTMLDivElement>(null);
  const hintRise = useHintRise(dock, hintShowing);

  const tourStop = tour ? currentStop(tour) : null;
  const tourFlying = tour?.phase === "flying";
  const tourTrackId = tour && tour.tourId !== CURRICULUM_TOUR_ID ? tour.tourId : null;
  const tourLeg = tour?.leg;
  const tourPaused = tour ? !tour.playing : false;
  const guide = useMemo<TourGuide | null>(
    () => (tourStop === null || tourLeg === undefined ? null : { slug: tourStop, trackId: tourTrackId, flying: tourFlying, journey: { leg: tourLeg, paused: tourPaused, onArrive: land } }),
    [tourStop, tourTrackId, tourFlying, tourLeg, tourPaused, land],
  );

  const showOverview = () => {
    pause();
    rig.current?.showOverview();
  };

  return (
    <div className="map map3d" data-touring={tour !== null}>
      <Canvas
        className="map3d__canvas"
        data-format={format}
        frameloop="demand"
        flat
        dpr={[PIXEL_RATIO_FLOOR, pixelRatioCap]}
        gl={{ antialias: quality.antialias, alpha: true, powerPreference: "default" }}
        camera={{ fov: CAMERA_FOV, near: 0.5, far: 600 }}
      >
        <ReducedMotion.Provider value={reducedMotion}>
          <Scene built={built} tracks={tracks} relations={relations} startSlug={curriculum[0]} colours={colours} quality={quality} rig={rig} reveal={firstVisit} guide={guide} tilt={tilt.access === "on"} hintRise={hintRise} {...state} />
        </ReducedMotion.Provider>
        <ContextLossWatch onLost={onContextLost} />
        {pixelRatioCap > PIXEL_RATIO_FLOOR && <FrameRateWatch onStruggle={drawFewerPixels} />}
        <CanvasDescription text={`3D map of AI engineering terms, drawn as a ${FORMAT_NAMES[format].toLowerCase()}. Use the station list or search to open a term.`} />
      </Canvas>
      <div className="map3d__dock" ref={dock}>
        <div className="map3d__corner">
          <div className="map3d__tours">
            <TourBar
              options={tours}
              tour={tour}
              titleOf={(slug) => titles.get(slug) ?? slug}
              muted={muted}
              onToggleMuted={onToggleMuted}
              onStart={start}
              onPlay={play}
              onPause={pause}
              onNext={next}
              onPrev={prev}
              onExit={exit}
            />
            <FormatSwitch format={format} onChange={onFormatChange} />
            {tilt.access === "ask" && <TiltOffer place="row" onRequest={tilt.request} />}
          </div>
          {linesCard}
        </div>
        {hintShowing && <MoveHint onDismiss={dismiss} />}
      </div>
      <div className="map3d__view-controls">
        {tilt.access === "ask" && <TiltOffer place="controls" onRequest={tilt.request} />}
        <ZoomControls
          onZoomIn={() => rig.current?.zoomBy(BUTTON_ZOOM_STEP)}
          onZoomOut={() => rig.current?.zoomBy(1 / BUTTON_ZOOM_STEP)}
          onFit={showOverview}
          fitLabel="Reset view"
        />
      </div>
    </div>
  );
}

/** What a running tour asks of the scene. */
interface TourGuide {
  /** The term the tour is flying to or resting on. */
  slug: string;
  /** The track being toured, whose cluster a term on several tracks is visited in; null for the whole curriculum. */
  trackId: string | null;
  /** The camera is still on its way: it follows the tour, not the selection. */
  flying: boolean;
  journey: Journey;
}

interface SceneProps {
  built: FormatScene;
  tracks: Track[];
  relations: RelationSources;
  startSlug: string;
  colours: SceneColours;
  quality: RenderQuality;
  rig: Ref<CameraRigHandle>;
  reveal: boolean;
  guide: TourGuide | null;
  /** Lean the camera with the device's tilt. */
  tilt: boolean;
  /** While the move hint shows, how far it reaches up from the foot of the dock: it covers that strip of the map. */
  hintRise: number | null;
  selectedSlug: string | null;
  visited: ReadonlySet<string>;
  learned: ReadonlySet<string>;
  focusedTrackId: string | null;
  sheet: SheetState;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
}

/** What every format shares: light, haze, stations, labels, picking and the camera, around the format's own geometry. */
const Scene = memo(function Scene({ built, tracks, relations, startSlug, colours, quality, rig, reveal, guide, tilt, hintRise, selectedSlug, visited, learned, focusedTrackId, sheet, onSelect, onHover }: SceneProps) {
  const { scene, format } = built;
  const angles = OVERVIEW_ANGLES[format];
  const termOpen = selectedSlug !== null;
  /** A tour opens a term at every stop, so the camera frames for an open panel from the start rather than re-framing on the first arrival. */
  const framedForPanel = termOpen || guide !== null;
  const chrome = useMemo<Chrome>(() => ({ termOpen: framedForPanel, sheet, hintRise }), [framedForPanel, sheet, hintRise]);
  const overview = useFramingPose(scene.outline, angles, chrome);
  const narrowView = useThree((state) => state.size.width < NARROW_VIEW_WIDTH);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const trackColours = useMemo(() => new Map(tracks.map((track) => [track.id, track.colour])), [tracks]);

  const hover = useCallback(
    (slug: string | null) => {
      setHoveredSlug(slug);
      onHover(slug);
    },
    [onHover],
  );

  const stationOf = useMemo(() => new Map(scene.stations.map((station) => [station.slug, station])), [scene]);
  const selectedStation = selectedSlug ? stationOf.get(selectedSlug) : undefined;
  const focusSlug = guide?.flying ? guide.slug : selectedSlug;
  const focusStation = focusSlug ? stationOf.get(focusSlug) : undefined;
  const focusTrackId = guide && guide.slug === focusSlug ? (guide.trackId ?? focusedTrackId) : focusedTrackId;
  const centre = useMemo(() => (focusStation ? focusNode(focusStation, focusTrackId) : null), [focusStation, focusTrackId]);

  /** In the constellation, the terms related to the selected one drift in around it, except while a tour's camera is leaving for the next stop. */
  const gathering = format === "constellation" && centre !== null && centre.slug === selectedSlug;
  const related = useMemo(() => (gathering && selectedSlug ? relatedSlugs(selectedSlug, relations) : []), [gathering, selectedSlug, relations]);
  const pulled = useMemo(() => (gathering && centre ? relatedOrbit(scene.stations, centre, related) : NOTHING_PULLED), [gathering, centre, scene, related]);
  const spotlight = useMemo(() => (gathering && selectedSlug ? new Set([selectedSlug, ...related]) : null), [gathering, selectedSlug, related]);
  const layout = useSpringLayout(scene.stations, pulled);

  const reached = useMemo(() => reachedTerms(visited, learned), [visited, learned]);
  const labels = useMemo(
    () => sceneLabels(scene, { colours, startSlug, selectedSlug, hoveredSlug, focusedTrackId, learned, reached, spotlight, narrowView }),
    [scene, colours, startSlug, selectedSlug, hoveredSlug, focusedTrackId, learned, reached, spotlight, narrowView],
  );

  return (
    <>
      <PaperHaze colour={colours.page} extent={scene.extent} overview={overview} deep={format === "constellation"} />
      <SceneLights colours={colours} />
      <FormatGeometry built={built} colours={colours} quality={quality} focusedTrackId={focusedTrackId} layout={layout} visited={visited} learned={learned} spotlight={spotlight} />
      <StationMarkers
        stations={scene.stations}
        layout={layout}
        trackColours={trackColours}
        colours={colours}
        sides={quality.stationSides}
        selectedSlug={selectedSlug}
        hoveredSlug={hoveredSlug}
        focusedTrackId={focusedTrackId}
        learned={learned}
        spotlight={spotlight}
      />
      <SelectionRings station={selectedStation} layout={layout} />
      <FreeAreaAttributes chrome={chrome} />
      <Suspense fallback={null}>
        <SceneLabels labels={labels} layout={layout} halo={colours.page} chrome={chrome} />
      </Suspense>
      <StationPointer stations={scene.stations} layout={layout} onHover={hover} onSelect={onSelect} />
      <CameraRig
        ref={rig}
        scene={scene}
        angles={angles}
        overview={overview}
        focus={centre?.position ?? null}
        focusedTrackId={focusedTrackId}
        chrome={chrome}
        reveal={reveal}
        touch={quality.touch}
        journey={guide?.journey ?? null}
        tilt={tilt}
      />
    </>
  );
});
