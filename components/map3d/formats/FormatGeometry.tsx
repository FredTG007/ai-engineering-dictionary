import type { FormatScene } from "@/lib/map3d/buildFormat";
import { ConstellationScene } from "./ConstellationScene";
import { SpiralScene } from "./SpiralScene";
import { SubwayScene, type FormatSceneProps } from "./SubwayScene";

type FormatGeometryProps = Omit<FormatSceneProps<unknown>, "scene"> & { built: FormatScene };

/** Draws what is particular to a format; stations, labels and the camera are shared and drawn elsewhere. */
export function FormatGeometry({ built, ...shared }: FormatGeometryProps) {
  switch (built.format) {
    case "subway":
      return <SubwayScene scene={built.scene} {...shared} />;
    case "constellation":
      return <ConstellationScene scene={built.scene} {...shared} />;
    case "spiral":
      return <SpiralScene scene={built.scene} {...shared} />;
  }
}
