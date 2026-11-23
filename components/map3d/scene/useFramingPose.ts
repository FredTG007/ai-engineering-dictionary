import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { framingInsets, type Chrome } from "@/lib/layout/chromeLayout";
import { CAMERA_FOV, frameToFit, type CameraPose, type OrbitAngles } from "@/lib/map3d/cameraFraming";
import type { Vec3 } from "@/lib/map3d/types";

/** Room left around the framed scene for the labels that stick out of it: more across, where they run, than up and down. Phones have less to spare. */
const LABEL_ROOM = { x: 76, y: 40 };
const NARROW_VIEW_WIDTH = 600;
const NARROW_LABEL_ROOM = { x: 40, y: 22 };

/** The pose from which all of `points` fit the area the overlays leave free, seen from the given angles. The sheet's state is left out: the distance is always worked out over a peek. */
export function useFramingPose(points: Vec3[], angles: OrbitAngles, { termOpen, hintRise }: Chrome): CameraPose {
  const size = useThree((state) => state.size);
  return useMemo(() => {
    const room = size.width < NARROW_VIEW_WIDTH ? NARROW_LABEL_ROOM : LABEL_ROOM;
    return frameToFit(points, angles, size, framingInsets(size, { termOpen, hintRise, sheet: "peek" }), CAMERA_FOV, room);
  }, [points, angles, size, termOpen, hintRise]);
}
