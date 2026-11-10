import type { CameraPose } from "@/lib/map3d/cameraFraming";
import type { SceneExtent } from "@/lib/map3d/types";

/** Haze starts behind the overview's far edge, so the overview is clear and only what is further off fades: the scene during its reveal, the far side in a low close-up. */
const HAZE_STARTS = 1;
const HAZE_ENDS = 4;

interface PaperHazeProps {
  colour: string;
  extent: SceneExtent;
  overview: CameraPose;
}

/** Fades the far reaches of the scene into the page colour. */
export function PaperHaze({ colour, extent, overview }: PaperHazeProps) {
  return <fog attach="fog" args={[colour, overview.distance + extent.radius * HAZE_STARTS, overview.distance + extent.radius * HAZE_ENDS]} />;
}
