import { useCallback, useMemo } from "react";
import { Color } from "three";
import { driftOffset, motesAt, scatterMotes, twinkle, type SkyMote } from "@/lib/map3d/livingSky";
import type { Constellation3d } from "@/lib/map3d/types";
import type { SceneColours } from "../sceneColours";
import { SoftPoints, type Ease, type SoftPointBuffers } from "../scene/SoftPoints";
import type { SkyClock } from "../scene/useSkyClock";
import { RECEDED_SHARE } from "./constellationShares";

/** Dust inside a cluster takes its colour and is a little stronger than the loose dust between clusters, which is pencil grey. */
const CLUSTER_DUST_OPACITY = 0.5;
const LOOSE_DUST_OPACITY = 0.3;
/** A speck is never under 3 pixels, so it shows from far out, nor over 14, so it stays a speck up close. */
const MIN_SPECK_PIXELS = 3;
const MAX_SPECK_PIXELS = 14;
const NO_CLUSTER = -1;

interface SkyDustProps {
  scene: Constellation3d;
  colours: SceneColours;
  /** Loose specks between and around the clusters. */
  moteCount: number;
  clock: SkyClock;
  /** How much of its opacity each cluster shows, in the order of the scene's clusters. */
  clusterShares: number[];
  /** A term is selected, so the loose dust steps back too. */
  receded: boolean;
}

interface Speck extends SkyMote {
  /** Index of the cluster it belongs to, or `NO_CLUSTER`. */
  cluster: number;
  colour: Color;
}

/**
 * The dust of the living sky: every cluster's own specks and loose ones
 * through the space around them, at many depths. Each drifts slowly round its
 * place and twinkles to its own rhythm; the paths loop and are seeded, so the
 * sky is the same on every visit. All of it is one draw call.
 */
export function SkyDust({ scene, colours, moteCount, clock, clusterShares, receded }: SkyDustProps) {
  const specks = useMemo<Speck[]>(() => {
    const pencil = new Color(colours.pencil);
    const inClusters = scene.clusters.flatMap((cluster, index) => motesAt(cluster.dust, index + 1).map((mote) => ({ ...mote, cluster: index, colour: new Color(cluster.colour) })));
    const loose = scatterMotes(scene.extent, moteCount).map((mote) => ({ ...mote, cluster: NO_CLUSTER, colour: pencil }));
    return [...inClusters, ...loose];
  }, [scene, colours.pencil, moteCount]);
  const shown = useMemo(() => new Float32Array(specks.length), [specks]);

  const paint = useCallback(
    ({ position, colour, size, alpha }: SoftPointBuffers, ease: Ease) => {
      specks.forEach((speck, index) => {
        const drift = driftOffset(speck.phase, clock.seconds);
        position.set([speck.home.x + drift.x, speck.home.y + drift.y, speck.home.z + drift.z], index * 3);
        speck.colour.toArray(colour, index * 3);
        size[index] = speck.size;
        const share = speck.cluster === NO_CLUSTER ? LOOSE_DUST_OPACITY * (receded ? RECEDED_SHARE : 1) : CLUSTER_DUST_OPACITY * clusterShares[speck.cluster];
        shown[index] = ease(shown[index], share);
        alpha[index] = shown[index] * twinkle(speck.phase, clock.seconds);
      });
    },
    [specks, shown, clock, clusterShares, receded],
  );

  return <SoftPoints count={specks.length} paint={paint} minPixels={MIN_SPECK_PIXELS} maxPixels={MAX_SPECK_PIXELS} />;
}
