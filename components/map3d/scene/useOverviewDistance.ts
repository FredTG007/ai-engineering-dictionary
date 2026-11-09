import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { overlayInsets } from "@/components/map/overlayInsets";
import { CAMERA_FOV, distanceToFit } from "@/lib/map3d/cameraFraming";
import type { SceneExtent } from "@/lib/map3d/types";

/** The extent is a loose sphere around a flat stack; the stack itself needs less room. */
const OVERVIEW_TIGHTNESS = 0.8;
/** A phone is too narrow to show every label at a readable size, so its overview crops the edges; the reader pans. */
const NARROW_VIEW_WIDTH = 600;
const NARROW_OVERVIEW_TIGHTNESS = 0.62;

/** How far the camera stands back to show every deck in the area the overlays leave free. */
export function useOverviewDistance({ radius }: SceneExtent, termOpen: boolean): number {
  const size = useThree((state) => state.size);
  const insets = useMemo(() => overlayInsets(size, termOpen), [size, termOpen]);
  const tightness = size.width < NARROW_VIEW_WIDTH ? NARROW_OVERVIEW_TIGHTNESS : OVERVIEW_TIGHTNESS;
  return distanceToFit(radius * tightness, size, insets, CAMERA_FOV);
}
