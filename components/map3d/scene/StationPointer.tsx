import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { Point } from "@/lib/map/types";
import { pickStation, type ScreenNode } from "@/lib/map3d/pickStation";
import type { Station3d } from "@/lib/map3d/types";
import { projectToScreen } from "./projection";
import type { LiveLayout } from "./useSpringLayout";

/** How close, in pixels, a pointer must be to a station to hit it; fingers get more room. */
const MOUSE_REACH = 18;
const TOUCH_REACH = 30;
/** A press that travels further than this is a drag of the camera, not a click. */
const CLICK_SLOP = 6;

interface StationPointerProps {
  stations: Station3d[];
  /** Where each node is right now, which is where it can be hit. */
  layout: LiveLayout;
  onHover: (slug: string | null) => void;
  onSelect: (slug: string) => void;
}

/**
 * Turns pointer events on the canvas into hovered and selected stations by
 * comparing the pointer with each node's place on screen. It needs no
 * raycast, and gives small or far-away stations a generous hit area.
 */
export function StationPointer({ stations, layout, onHover, onSelect }: StationPointerProps) {
  const canvas = useThree((state) => state.gl.domElement);
  const get = useThree((state) => state.get);

  useEffect(() => {
    let pressedAt: Point | null = null;
    const pointerOf = (event: PointerEvent): Point => {
      const bounds = canvas.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };
    const stationAt = (event: PointerEvent) => {
      const { camera, size } = get();
      const nodes: ScreenNode[] = stations.flatMap((station) =>
        station.nodes.flatMap((node) => {
          const spot = projectToScreen(layout.positionOf(node), camera, size);
          return spot ? [{ slug: node.slug, screen: spot.screen }] : [];
        }),
      );
      return pickStation(nodes, pointerOf(event), event.pointerType === "mouse" ? MOUSE_REACH : TOUCH_REACH);
    };
    const hover = (slug: string | null) => {
      canvas.style.cursor = slug ? "pointer" : "";
      onHover(slug);
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.buttons === 0) hover(stationAt(event));
    };
    const handleDown = (event: PointerEvent) => {
      pressedAt = event.isPrimary ? pointerOf(event) : null;
    };
    const handleUp = (event: PointerEvent) => {
      const released = pointerOf(event);
      const wasClick = pressedAt !== null && Math.hypot(released.x - pressedAt.x, released.y - pressedAt.y) <= CLICK_SLOP;
      pressedAt = null;
      const slug = wasClick ? stationAt(event) : null;
      if (slug) onSelect(slug);
    };
    const handleLeave = () => hover(null);

    canvas.addEventListener("pointermove", handleMove);
    canvas.addEventListener("pointerdown", handleDown);
    canvas.addEventListener("pointerup", handleUp);
    canvas.addEventListener("pointerleave", handleLeave);
    return () => {
      canvas.removeEventListener("pointermove", handleMove);
      canvas.removeEventListener("pointerdown", handleDown);
      canvas.removeEventListener("pointerup", handleUp);
      canvas.removeEventListener("pointerleave", handleLeave);
    };
  }, [canvas, get, stations, layout, onHover, onSelect]);

  return null;
}
