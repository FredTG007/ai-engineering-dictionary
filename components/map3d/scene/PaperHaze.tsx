import type { SceneExtent } from "@/lib/map3d/types";
import { useOverviewDistance } from "./useOverviewDistance";

/** Haze starts just behind the overview's far edge, so the overview is never hazed and a close-up fades only what is far away. */
const HAZE_STARTS = 0.4;
const HAZE_ENDS = 3.5;

interface PaperHazeProps {
  colour: string;
  extent: SceneExtent;
  termOpen: boolean;
}

/** Fades the far reaches of the scene into the page colour. */
export function PaperHaze({ colour, extent, termOpen }: PaperHazeProps) {
  const overviewDistance = useOverviewDistance(extent, termOpen);
  return <fog attach="fog" args={[colour, overviewDistance + extent.radius * HAZE_STARTS, overviewDistance + extent.radius * HAZE_ENDS]} />;
}
