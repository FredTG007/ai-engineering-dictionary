import type { CameraPose } from "@/lib/map3d/cameraFraming";
import type { SceneExtent } from "@/lib/map3d/types";

/** Haze starts behind the overview's far edge, so the overview is clear and only what is further off fades: the scene during its reveal, the far side in a low close-up. */
const HAZE_STARTS = 1;
/** With depth, haze starts at the scene's middle instead, so the far clusters and dust are a shade paler than the near ones: distance you can see without moving. Labels ignore the haze and stay sharp. */
const DEEP_HAZE_STARTS = 0;
const HAZE_ENDS = 4;

interface PaperHazeProps {
  colour: string;
  extent: SceneExtent;
  overview: CameraPose;
  /** Let the haze reach into the scene, for a format that is a volume rather than a diagram. */
  deep: boolean;
}

/** Fades the far reaches of the scene into the page colour. */
export function PaperHaze({ colour, extent, overview, deep }: PaperHazeProps) {
  const starts = overview.distance + extent.radius * (deep ? DEEP_HAZE_STARTS : HAZE_STARTS);
  return <fog attach="fog" args={[colour, starts, overview.distance + extent.radius * HAZE_ENDS]} />;
}
