import { CameraControls, type CameraControlsImpl } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type Ref } from "react";
import { Box3, Vector3, type PerspectiveCamera } from "three";
import { framingInsets, overlayInsets, type Chrome } from "@/lib/layout/chromeLayout";
import { CAMERA_FOV, freeAreaCentre, type CameraPose, type OrbitAngles } from "@/lib/map3d/cameraFraming";
import { fillFreeArea } from "@/lib/map3d/fillFreeArea";
import { flightSeconds, poseAlongFlight } from "@/lib/map3d/flight";
import { frameSeconds } from "@/lib/map3d/motion";
import { readingDistance, stationPose } from "@/lib/map3d/stationPose";
import type { Scene3d, Vec3 } from "@/lib/map3d/types";
import { ReducedMotion } from "./ReducedMotion";
import { applyPose, currentPose } from "./rigPose";
import { useFramingPose } from "./useFramingPose";
import { useGlide } from "./useGlide";
import { useParallax } from "./useParallax";

const MIN_DISTANCE = 4;
/** How far past the overview the reader may zoom out. */
const ZOOM_OUT_ALLOWANCE = 1.5;
/** Never quite top-down, never below the ground. */
const MIN_POLAR = 0.12;
const MAX_POLAR = 1.4;
/** While a finger or the mouse drags, the camera trails it by this much; on release it coasts to rest over the settle time. */
const DRAG_SMOOTHING_SECONDS = 0.14;
const TOUCH_DRAG_SMOOTHING_SECONDS = 0.2;
const SETTLE_SECONDS = 0.32;
const BUTTON_ZOOM_SECONDS = 0.4;
/** The reveal starts further out, turned and lower, and takes its time. */
const REVEAL_SECONDS = 2;
/** Switching format replays the reveal, quicker. */
const ARRIVAL_SECONDS = 1.3;
const REVEAL_DISTANCE = 1.4;
const REVEAL_TURN = -0.6;
const REVEAL_DIP = 0.22;
/** How quickly the picture re-centres when a panel opens or closes. */
const LENS_SHIFT_SECONDS = 0.18;

export interface CameraRigHandle {
  /** Moves the camera closer (factor above 1) or further away. */
  zoomBy: (factor: number) => void;
  showOverview: () => void;
}

/** A tour's hold on the camera: it flies to the focus on every new leg and says when it has landed. */
export interface Journey {
  /** A new number means: set off for the focus again, even if it has not changed. */
  leg: number;
  /** While the tour plays, the camera is its own and dragging is off; paused, the reader has it back and a flight in progress stops where it is. */
  paused: boolean;
  /** Told which leg's flight has landed. */
  onArrive: (leg: number) => void;
}

interface CameraRigProps {
  ref: Ref<CameraRigHandle>;
  scene: Scene3d;
  /** The angles the overview is seen from. */
  angles: OrbitAngles;
  /** The overview pose for the current screen. */
  overview: CameraPose;
  /** Where the selected station is, or null. */
  focus: Vec3 | null;
  /** The track to frame while no station is selected, or null to show everything. */
  focusedTrackId: string | null;
  /** What covers the map: the camera frames what is left, and keeps what it looks at in the middle of it. */
  chrome: Chrome;
  /** Open with a slow reveal of the overview instead of starting on it. A change of format always arrives that way. */
  reveal: boolean;
  /** Fingers drag with a little more smoothing than a mouse. */
  touch: boolean;
  /** The tour in charge of the camera, if one is running. */
  journey: Journey | null;
  /** Lean the camera with the device's tilt as well as with the mouse. */
  tilt: boolean;
}

interface Flight {
  from: CameraPose;
  to: CameraPose;
  seconds: number;
  elapsed: number;
  /** False until its first frame, whose delta measures the idle time before the flight rather than the flight. */
  underway: boolean;
  /** The leg of the tour that landing completes, or null for any other flight. */
  arrival: number | null;
}

/** What the camera was last put on, and so what a change of screen size should put it back on; null once the reader has moved it. */
type Anchor = "destination" | "overview" | null;

/** What the camera was last sent to; a change in any of these is a reason to fly. */
interface Placement {
  scene: Scene3d;
  focus: Vec3 | null;
  focusedTrackId: string | null;
  leg: number | null;
}

/**
 * Orbit, zoom and pan with limits, plus the flights: to a station when one is
 * selected, to a track's part of the scene when one is focused, and back out
 * to the overview. Flights follow `poseAlongFlight`, eased and gently arced,
 * and last their set time at any frame rate; touching the controls cancels
 * one. When the screen changes size the camera eases to the same view framed
 * for the new size, unless the reader has moved it since.
 */
export function CameraRig({ ref, scene, angles, overview, focus, focusedTrackId, chrome, reveal, touch, journey, tilt }: CameraRigProps) {
  const controls = useRef<CameraControlsImpl>(null);
  const flight = useRef<Flight | null>(null);
  const anchor = useRef<Anchor>("destination");
  const arrive = useRef(journey?.onArrive);
  const touring = journey !== null && !journey.paused;
  const invalidate = useThree((state) => state.invalidate);
  const instant = useContext(ReducedMotion);
  const region = useMemo(() => scene.regions.find((candidate) => candidate.trackId === focusedTrackId)?.points ?? scene.outline, [scene, focusedTrackId]);
  const regionPose = useFramingPose(region, angles, chrome);
  const ceiling = useMemo(() => Math.max(...scene.outline.map((point) => point.y)), [scene]);
  const size = useThree((state) => state.size);
  const readingInsets = framingInsets(size, { ...chrome, termOpen: true });
  const reading = readingDistance(size, readingInsets, CAMERA_FOV);
  const scenePoints = useMemo(() => scene.stations.flatMap((station) => station.nodes.map((node) => node.position)), [scene]);
  /** Reads the station from the pose `from` leads to, slid so the scene around it fills the free area. */
  const readingPose = (station: Vec3, from: OrbitAngles & { distance: number }) =>
    fillFreeArea(stationPose(station, from, { ceiling, minPolar: MIN_POLAR, reading }), scenePoints, size, readingInsets, CAMERA_FOV, ceiling);

  useLensCentredOnFreeArea(chrome);
  usePanLimits(controls, scene);
  useTakeOverOnControl(controls, flight, anchor);
  useParallax(controls, !instant && !touring, tilt);
  useLayoutEffect(() => {
    arrive.current = journey?.onArrive;
  });

  const flyTo = useCallback(
    (to: CameraPose, { seconds, arrival = null }: { seconds?: number; arrival?: number | null } = {}) => {
      const rig = controls.current;
      if (!rig) return;
      if (instant || seconds === 0) {
        flight.current = null;
        applyPose(rig, to);
        if (arrival !== null) arrive.current?.(arrival);
      } else {
        const from = currentPose(rig);
        flight.current = { from, to, seconds: seconds ?? flightSeconds(from, to), elapsed: 0, underway: false, arrival };
      }
      invalidate();
    },
    [instant, invalidate],
  );

  useFrame((_, delta) => {
    const rig = controls.current;
    const flying = flight.current;
    if (!rig || !flying) return;
    flying.elapsed += frameSeconds(delta, flying.underway);
    flying.underway = true;
    const progress = Math.min(1, flying.elapsed / flying.seconds);
    applyPose(rig, poseAlongFlight(flying.from, flying.to, progress));
    invalidate();
    if (progress < 1) return;
    flight.current = null;
    if (flying.arrival !== null) arrive.current?.(flying.arrival);
  }, -1);

  const placed = useRef<Placement | null>(null);
  const leg = journey?.leg ?? null;
  useEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    const last = placed.current;
    const sent = !last || last.scene !== scene || last.focus !== focus || last.focusedTrackId !== focusedTrackId || (leg !== null && leg !== last.leg);
    placed.current = { scene, focus, focusedTrackId, leg };
    // In a scene the camera has not been placed in yet, it starts from the scene's framing rather than from wherever it happens to be.
    const from = last?.scene === scene ? (flight.current?.to ?? currentPose(rig)) : regionPose;
    const arrival = leg;
    if (!sent) {
      // Only the screen changed: frame the same thing for the new size, at the full reading distance.
      if (anchor.current === "overview") flyTo(overview);
      if (anchor.current === "destination") flyTo(focus ? readingPose(focus, { ...from, distance: Number.POSITIVE_INFINITY }) : regionPose, { arrival });
      return;
    }
    anchor.current = "destination";
    const destination = focus ? readingPose(focus, from) : regionPose;
    const switchedFormat = last !== null && last.scene !== scene;
    if (last?.scene === scene) {
      flyTo(destination, { arrival });
    } else if ((reveal || switchedFormat) && !focus && !instant) {
      applyPose(rig, revealPose(overview));
      flyTo(destination, { seconds: switchedFormat ? ARRIVAL_SECONDS : REVEAL_SECONDS, arrival });
    } else {
      flyTo(destination, { seconds: 0, arrival });
    }
    // A new selection, focused track, scene or leg of a tour sends the camera somewhere; a new screen size (which is what changes the poses and the reading distance) re-frames where it already is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, focusedTrackId, scene, leg, overview, regionPose, reading]);

  const paused = journey?.paused ?? false;
  useEffect(() => {
    if (paused && flight.current && flight.current.arrival !== null) flight.current = null;
  }, [paused]);

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => {
        const rig = controls.current;
        if (!rig) return;
        const from = flight.current?.to ?? currentPose(rig);
        const distance = Math.min(rig.maxDistance, Math.max(MIN_DISTANCE, from.distance / factor));
        anchor.current = null;
        flyTo({ ...from, distance }, { seconds: BUTTON_ZOOM_SECONDS, arrival: flight.current?.arrival });
      },
      showOverview: () => {
        anchor.current = "overview";
        flyTo(overview);
      },
    }),
    [flyTo, overview],
  );

  return (
    <CameraControls
      ref={controls}
      minDistance={MIN_DISTANCE}
      maxDistance={overview.distance * ZOOM_OUT_ALLOWANCE}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      enabled={!touring}
      smoothTime={SETTLE_SECONDS}
      draggingSmoothTime={touch ? TOUCH_DRAG_SMOOTHING_SECONDS : DRAG_SMOOTHING_SECONDS}
    />
  );
}

function revealPose(overview: CameraPose): CameraPose {
  return {
    target: overview.target,
    distance: overview.distance * REVEAL_DISTANCE,
    azimuth: overview.azimuth + REVEAL_TURN,
    polar: Math.min(MAX_POLAR, overview.polar + REVEAL_DIP),
  };
}

/**
 * Shifts the lens so the point the camera looks at is drawn in the middle of
 * the area the chrome leaves free, at any zoom. When a panel opens or closes,
 * or a bottom sheet is expanded or folded, the picture slides over rather
 * than jumping.
 */
function useLensCentredOnFreeArea(chrome: Chrome) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const centre = useMemo(() => freeAreaCentre(overlayInsets(size, chrome)), [size, chrome]);
  const shift = useRef({ x: centre.x, y: centre.y });
  const apply = () => camera.setViewOffset(size.width, size.height, -shift.current.x, -shift.current.y, size.width, size.height);

  useGlide(centre.x, (x) => ((shift.current.x = x), apply()), LENS_SHIFT_SECONDS);
  useGlide(centre.y, (y) => ((shift.current.y = y), apply()), LENS_SHIFT_SECONDS);
  useEffect(() => () => camera.clearViewOffset(), [camera]);
}

/** Keeps the point the camera looks at inside the scene, so panning can't lose it. */
function usePanLimits(controls: { current: CameraControlsImpl | null }, { extent: { centre, radius } }: Scene3d) {
  useEffect(() => {
    const reach = new Vector3(radius, radius, radius);
    const middle = new Vector3(centre.x, centre.y, centre.z);
    controls.current?.setBoundary(new Box3(middle.clone().sub(reach), middle.clone().add(reach)));
  }, [controls, centre, radius]);
}

/** The reader's own drag, pinch or scroll takes over from a flight in progress, and from then on a change of screen size leaves the camera where they put it. */
function useTakeOverOnControl(controls: { current: CameraControlsImpl | null }, flight: { current: Flight | null }, anchor: { current: Anchor }) {
  useEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    const cancel = () => {
      flight.current = null;
      anchor.current = null;
    };
    rig.addEventListener("controlstart", cancel);
    rig.addEventListener("control", cancel);
    return () => {
      rig.removeEventListener("controlstart", cancel);
      rig.removeEventListener("control", cancel);
    };
  }, [controls, flight, anchor]);
}
