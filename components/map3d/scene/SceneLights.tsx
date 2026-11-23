import type { SceneColours } from "../sceneColours";

/** Soft, shadowless light: paper bounces up from below, a lamp sits over the reader's shoulder. */
export function SceneLights({ colours }: { colours: SceneColours }) {
  return (
    <>
      <hemisphereLight args={["#ffffff", colours.page, 2.4]} />
      <directionalLight position={[6, 14, 10]} intensity={1.1} />
    </>
  );
}
