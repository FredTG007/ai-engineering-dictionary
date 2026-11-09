import { CameraControls, type CameraControlsImpl } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
import { Box3, Vector3, type PerspectiveCamera } from "three";
import { overlayInsets } from "@/components/map/overlayInsets";
import type { Insets, Size } from "@/lib/map/viewport";
import { CAMERA_FOV, distanceToFit, freeAreaCentre } from "@/lib/map3d/cameraFraming";
import type { SceneExtent, Vec3 } from "@/lib/map3d/types";

/** The overview looks from the south-west, high enough to see every deck's plan. */
const OVERVIEW_AZIMUTH = -0.4;
const OVERVIEW_POLAR = 0.95;
/** The extent is a loose sphere around a flat stack; the stack itself needs less room. */
const OVERVIEW_TIGHTNESS = 0.7;
/** How close the camera flies to a selected station: near enough to read its neighbours. */
const STATION_DISTANCE = 13;
const MIN_DISTANCE = 4;
/** How far past the overview the reader may zoom out. */
const ZOOM_OUT_ALLOWANCE = 1.3;
/** Never quite top-down, never below the decks. */
const MIN_POLAR = 0.12;
const MAX_POLAR = 1.4;
const FLIGHT_SECONDS = 0.45;
const DRAG_SMOOTHING_SECONDS = 0.12;

export interface CameraRigHandle {
  /** Moves the camera closer (factor above 1) or further away. */
  zoomBy: (factor: number) => void;
  showOverview: () => void;
}

interface CameraRigProps {
  ref: Ref<CameraRigHandle>;
  extent: SceneExtent;
  /** Where the selected station is, or null to show everything. */
  focus: Vec3 | null;
  termOpen: boolean;
  /** Jump instead of flying, for readers who prefer reduced motion. */
  instant: boolean;
}

/**
 * Orbit, zoom and pan with limits, plus the flights: to a station when one is
 * selected and back out to the overview when the selection is cleared.
 */
export function CameraRig({ ref, extent, focus, termOpen, instant }: CameraRigProps) {
  const controls = useRef<CameraControlsImpl>(null);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const insets = useMemo(() => overlayInsets(size, termOpen), [size, termOpen]);
  const overviewDistance = distanceToFit(extent.radius * OVERVIEW_TIGHTNESS, size, insets, CAMERA_FOV);

  useLensCentredOnFreeArea(camera, size, insets, invalidate);
  usePanLimits(controls, extent);

  const showOverview = useCallback(
    (animate: boolean) => {
      const rig = controls.current;
      if (!rig) return;
      rig.normalizeRotations();
      void rig.rotateTo(OVERVIEW_AZIMUTH, OVERVIEW_POLAR, animate);
      void rig.moveTo(extent.centre.x, extent.centre.y, extent.centre.z, animate);
      void rig.dollyTo(overviewDistance, animate);
      invalidate();
    },
    [extent, overviewDistance, invalidate],
  );

  const showStation = useCallback(
    (station: Vec3, animate: boolean) => {
      const rig = controls.current;
      if (!rig) return;
      void rig.moveTo(station.x, station.y, station.z, animate);
      void rig.dollyTo(Math.min(rig.distance, STATION_DISTANCE), animate);
      invalidate();
    },
    [invalidate],
  );

  const placed = useRef(false);
  useEffect(() => {
    const animate = placed.current && !instant;
    if (!placed.current) showOverview(false);
    if (focus) showStation(focus, animate);
    else if (placed.current) showOverview(animate);
    placed.current = true;
    // Only a new selection (or the first render) should move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => {
        const rig = controls.current;
        if (rig) void rig.dollyTo(rig.distance / factor, !instant);
        invalidate();
      },
      showOverview: () => showOverview(!instant),
    }),
    [showOverview, instant, invalidate],
  );

  return (
    <CameraControls
      ref={controls}
      minDistance={MIN_DISTANCE}
      maxDistance={overviewDistance * ZOOM_OUT_ALLOWANCE}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      smoothTime={FLIGHT_SECONDS}
      draggingSmoothTime={DRAG_SMOOTHING_SECONDS}
    />
  );
}

/**
 * Shifts the lens so the point the camera looks at is drawn in the middle of
 * the area the header and panel leave free, at any zoom.
 */
function useLensCentredOnFreeArea(camera: PerspectiveCamera, size: Size, insets: Insets, invalidate: () => void) {
  useEffect(() => {
    const centre = freeAreaCentre(insets);
    camera.setViewOffset(size.width, size.height, -centre.x, -centre.y, size.width, size.height);
    invalidate();
    return () => camera.clearViewOffset();
  }, [camera, size, insets, invalidate]);
}

/** Keeps the point the camera looks at inside the subway, so panning can't lose it. */
function usePanLimits(controls: { current: CameraControlsImpl | null }, { centre, radius }: SceneExtent) {
  useEffect(() => {
    const reach = new Vector3(radius, radius, radius);
    const middle = new Vector3(centre.x, centre.y, centre.z);
    controls.current?.setBoundary(new Box3(middle.clone().sub(reach), middle.clone().add(reach)));
  }, [controls, centre, radius]);
}
