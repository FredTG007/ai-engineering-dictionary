import type { RenderQuality } from "@/lib/map3d/renderQuality";
import type { Subway3d } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";
import { Stems } from "../scene/Stems";
import type { LiveLayout } from "../scene/useSpringLayout";
import { DeckSlabs } from "./DeckSlabs";
import { LineTubes } from "./LineTubes";

export interface FormatSceneProps<Scene> {
  scene: Scene;
  colours: SceneColours;
  quality: RenderQuality;
  focusedTrackId: string | null;
  /** Where each node is right now. Only the constellation moves its nodes. */
  layout: LiveLayout;
  /** Terms the reader has opened, and terms marked as learned. */
  visited: ReadonlySet<string>;
  learned: ReadonlySet<string>;
  /** The selected term and the terms related to it, which stay bright while the rest recede; null when nothing is picked out. */
  spotlight: ReadonlySet<string> | null;
}

/** The layered subway: a paper deck and a tube per track, interchanges joined by stems. */
export function SubwayScene({ scene, colours, quality, focusedTrackId }: FormatSceneProps<Subway3d>) {
  return (
    <>
      <DeckSlabs lines={scene.lines} colours={colours} focusedTrackId={focusedTrackId} />
      <LineTubes lines={scene.lines} quality={quality} focusedTrackId={focusedTrackId} />
      <Stems stems={scene.stems} colour={colours.pencil} />
    </>
  );
}
