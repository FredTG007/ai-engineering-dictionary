import { useCallback, useMemo } from "react";
import { Color } from "three";
import { INTERCHANGE_RADIUS, STATION_RADIUS } from "@/lib/map3d/dimensions";
import { starGlow, starProgress } from "@/lib/map3d/livingSky";
import { seededRandom } from "@/lib/map3d/seededRandom";
import { isInterchange, nodeOnTrack } from "@/lib/map3d/stations";
import type { Constellation3d, StationNode } from "@/lib/map3d/types";
import { SoftPoints, type Ease, type SoftPointBuffers } from "../scene/SoftPoints";
import type { SkyClock } from "../scene/useSkyClock";
import type { LiveLayout } from "../scene/useSpringLayout";
import { DIMMED_SHARE, RECEDED_SHARE } from "./constellationShares";

const GLOW_SEED = 0x91f;
const FULL_TURN = 2 * Math.PI;
/** A halo keeps at least this many pixels across from far out, so progress shows on a phone's overview, and is capped up close. */
const MIN_GLOW_PIXELS = 7;
const MAX_GLOW_PIXELS = 120;
/** Halos are drawn behind the markers they surround. */
const GLOW_RENDER_ORDER = -1;

interface StarGlowsProps {
  scene: Constellation3d;
  layout: LiveLayout;
  clock: SkyClock;
  visited: ReadonlySet<string>;
  learned: ReadonlySet<string>;
  focusedTrackId: string | null;
  spotlight: ReadonlySet<string> | null;
}

interface Star {
  node: StationNode;
  colour: Color;
  radius: number;
  phase: number;
  /** Stands for its term on the focused track when there is one. */
  onTrack: (trackId: string) => boolean;
}

/**
 * A soft halo in the track's colour behind every star: a faint shimmer that
 * comes and goes on terms not yet opened, a steady glow on visited ones and a
 * larger, stronger one on learned ones. The halos follow their stars when the
 * layout moves them and step back with them when they are dimmed.
 */
export function StarGlows({ scene, layout, clock, visited, learned, focusedTrackId, spotlight }: StarGlowsProps) {
  const stars = useMemo<Star[]>(() => {
    const random = seededRandom(GLOW_SEED);
    const colourOf = new Map(scene.clusters.map((cluster) => [cluster.trackId, new Color(cluster.colour)]));
    return scene.stations.flatMap((station) =>
      station.nodes.map((node) => ({
        node,
        colour: colourOf.get(node.trackId) ?? new Color(),
        radius: isInterchange(station) ? INTERCHANGE_RADIUS : STATION_RADIUS,
        phase: random() * FULL_TURN,
        onTrack: (trackId: string) => nodeOnTrack(station, node, trackId),
      })),
    );
  }, [scene]);
  const shown = useMemo(() => ({ strength: new Float32Array(stars.length), reach: new Float32Array(stars.length) }), [stars]);

  const paint = useCallback(
    ({ position, colour, size, alpha }: SoftPointBuffers, ease: Ease) => {
      stars.forEach((star, index) => {
        const { x, y, z } = layout.positionOf(star.node);
        const glow = starGlow(starProgress(star.node.slug, visited, learned), star.phase, clock.seconds);
        const dimmed = focusedTrackId !== null && !star.onTrack(focusedTrackId);
        const receded = spotlight !== null && !spotlight.has(star.node.slug);
        shown.strength[index] = ease(shown.strength[index], glow.strength * (dimmed ? DIMMED_SHARE : 1) * (receded ? RECEDED_SHARE : 1));
        shown.reach[index] = ease(shown.reach[index], glow.reach);
        position.set([x, y, z], index * 3);
        star.colour.toArray(colour, index * 3);
        size[index] = 2 * star.radius * shown.reach[index];
        alpha[index] = shown.strength[index];
      });
    },
    [stars, shown, layout, clock, visited, learned, focusedTrackId, spotlight],
  );

  return <SoftPoints count={stars.length} paint={paint} minPixels={MIN_GLOW_PIXELS} maxPixels={MAX_GLOW_PIXELS} renderOrder={GLOW_RENDER_ORDER} />;
}
