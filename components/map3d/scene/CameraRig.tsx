import { CameraControls, type CameraControlsImpl } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
import { Box3, Vector3, type PerspectiveCamera } from "three";
import { overlayInsets } from "@/components/map/overlayInsets";
import { CAMERA_FOV, freeAreaCentre, type CameraPose, type OrbitAngles } from "@/lib/map3d/cameraFraming";
import { flightSeconds, poseAlongFlight } from "@/lib/map3d/flight";
import { frameSeconds } from "@/lib/map3d/motion";
import { readingDistance, stationPose } from "@/lib/map3d/stationPose";
import type { Scene3d, Vec3 } from "@/lib/map3d/types";
import { ReducedMotion } from "./ReducedMotion";
import { useFramingPose } from "./useFramingPose";
import { useGlide } from "./useGlide";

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
  termOpen: boolean;
  /** Open with a slow reveal of the overview instead of starting on it. A change of format always arrives that way. */
  reveal: boolean;
  /** Fingers drag with a little more smoothing than a mouse. */
  touch: boolean;
}

interface Flight {
  from: CameraPose;
  to: CameraPose;
  seconds: number;
  elapsed: number;
}

/**
 * Orbit, zoom and pan with limits, plus the flights: to a station when one is
 * selected, to a track's part of the scene when one is focused, and back out
 * to the overview. Flights follow `poseAlongFlight`, eased and gently arced;
 * touching the controls cancels one.
 */
export function CameraRig({ ref, scene, angles, overview, focus, focusedTrackId, termOpen, reveal, touch }: CameraRigProps) {
  const controls = useRef<CameraControlsImpl>(null);
  const flight = useRef<Flight | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  const instant = useContext(ReducedMotion);
  const region = useMemo(() => scene.regions.find((candidate) => candidate.trackId === focusedTrackId)?.points ?? scene.outline, [scene, focusedTrackId]);
  const regionPose = useFramingPose(region, angles, termOpen);
  const ceiling = useMemo(() => Math.max(...scene.outline.map((point) => point.y)), [scene]);
  const size = useThree((state) => state.size);
  const reading = readingDistance(size, overlayInsets(size, true), CAMERA_FOV);

  useLensCentredOnFreeArea(termOpen);
  usePanLimits(controls, scene);
  useCancelOnControl(controls, flight);

  const flyTo = useCallback(
    (to: CameraPose, seconds?: number) => {
      const rig = controls.current;
      if (!rig) return;
      if (instant || seconds === 0) {
        flight.current = null;
        applyPose(rig, to);
      } else {
        const from = currentPose(rig);
        flight.current = { from, to, seconds: seconds ?? flightSeconds(from, to), elapsed: 0 };
      }
      invalidate();
    },
    [instant, invalidate],
  );

  useFrame((_, delta) => {
    const rig = controls.current;
    const flying = flight.current;
    if (!rig || !flying) return;
    flying.elapsed += frameSeconds(delta);
    const progress = Math.min(1, flying.elapsed / flying.seconds);
    applyPose(rig, poseAlongFlight(flying.from, flying.to, progress));
    if (progress === 1) flight.current = null;
    invalidate();
  }, -1);

  const placed = useRef<Scene3d | null>(null);
  useEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    const destination = focus ? stationPose(focus, flight.current?.to ?? currentPose(rig), { ceiling, minPolar: MIN_POLAR, reading }) : regionPose;
    const switchedFormat = placed.current !== null && placed.current !== scene;
    if (placed.current === scene) {
      flyTo(destination);
    } else if ((reveal || switchedFormat) && !focus && !instant) {
      applyPose(rig, revealPose(overview));
      flyTo(destination, switchedFormat ? ARRIVAL_SECONDS : REVEAL_SECONDS);
    } else {
      flyTo(destination, 0);
    }
    placed.current = scene;
    // Only a new selection, a newly focused track or a new scene should move the camera; a resize should not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, focusedTrackId, scene]);

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => {
        const rig = controls.current;
        if (!rig) return;
        const from = flight.current?.to ?? currentPose(rig);
        const distance = Math.min(rig.maxDistance, Math.max(MIN_DISTANCE, from.distance / factor));
        flyTo({ ...from, distance }, BUTTON_ZOOM_SECONDS);
      },
      showOverview: () => flyTo(overview),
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
      smoothTime={SETTLE_SECONDS}
      draggingSmoothTime={touch ? TOUCH_DRAG_SMOOTHING_SECONDS : DRAG_SMOOTHING_SECONDS}
    />
  );
}

const target = new Vector3();

function currentPose(rig: CameraControlsImpl): CameraPose {
  rig.getTarget(target, false);
  return { target: { x: target.x, y: target.y, z: target.z }, distance: rig.distance, azimuth: rig.azimuthAngle, polar: rig.polarAngle };
}

/** Puts the camera on a pose at once and updates it, so this frame already shows it. */
function applyPose(rig: CameraControlsImpl, pose: CameraPose): void {
  void rig.rotateTo(pose.azimuth, pose.polar, false);
  void rig.moveTo(pose.target.x, pose.target.y, pose.target.z, false);
  void rig.dollyTo(pose.distance, false);
  rig.update(0);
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
 * the area the header and panel leave free, at any zoom. When a panel opens
 * or closes the picture slides over rather than jumping.
 */
function useLensCentredOnFreeArea(termOpen: boolean) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const centre = useMemo(() => freeAreaCentre(overlayInsets(size, termOpen)), [size, termOpen]);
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

/** The reader's own drag, pinch or scroll takes over from a flight in progress. */
function useCancelOnControl(controls: { current: CameraControlsImpl | null }, flight: { current: Flight | null }) {
  useEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    const cancel = () => {
      flight.current = null;
    };
    rig.addEventListener("controlstart", cancel);
    rig.addEventListener("control", cancel);
    return () => {
      rig.removeEventListener("controlstart", cancel);
      rig.removeEventListener("control", cancel);
    };
  }, [controls, flight]);
}
