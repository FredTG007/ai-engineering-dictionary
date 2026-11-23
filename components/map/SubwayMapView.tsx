"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useElementSize } from "@/hooks/useElementSize";
import { usePanZoom } from "@/hooks/usePanZoom";
import { layoutMode, minFitScale, overlayInsets, type SheetState } from "@/lib/layout/chromeLayout";
import type { MapStation, SubwayMap } from "@/lib/map/types";
import { centreOn, fitContent, type Size, type Viewport } from "@/lib/map/viewport";
import { PaperGrid } from "./PaperGrid";
import { StartHereNote } from "./StartHereNote";
import { Station } from "./Station";
import { TrackLine } from "./TrackLine";
import { ZoomControls } from "./ZoomControls";

const FOCUS_SCALE = 1.15;
const BUTTON_ZOOM_STEP = 1.3;

export interface SubwayMapViewProps {
  map: SubwayMap;
  /** Station that gets the "start here" note. */
  startSlug: string;
  colourOf: (trackId: string) => string;
  selectedSlug: string | null;
  learned: ReadonlySet<string>;
  focusedTrackId: string | null;
  /** How far up the bottom sheet is, where the panel is one. */
  sheet: SheetState;
  /** Bumped by the parent to refit the whole map after a Reset view. */
  resetEpoch: number;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
  onResetView: () => void;
}

export function SubwayMapView({
  map,
  startSlug,
  colourOf,
  selectedSlug,
  learned,
  focusedTrackId,
  sheet,
  resetEpoch,
  onSelect,
  onHover,
  onResetView,
}: SubwayMapViewProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const size = useElementSize(svgRef);
  const { viewport, setViewport, flyTo, zoomBy, wasDragged, handlers } = usePanZoom(svgRef, { x: 0, y: 0, scale: 1 });
  const stationsBySlug = useMemo(() => new Map(map.stations.map((station) => [station.slug, station])), [map.stations]);
  const selectedStation = selectedSlug ? stationsBySlug.get(selectedSlug) : undefined;

  const termOpen = selectedSlug !== null;
  const fitView = useCallback(
    (view: Size) => {
      const insets = overlayInsets(view, { termOpen, sheet, hintRise: null });
      const fit = fitContent(map, view, insets, minFitScale(view));
      const start = stationsBySlug.get(startSlug);
      if (layoutMode(view) === "sheet" && start) {
        // The left end of the first line sits far below the map's global top edge.
        fit.y = insets.top + 30 - start.position.y * fit.scale;
      }
      return fit;
    },
    [map, termOpen, sheet, stationsBySlug, startSlug],
  );

  useViewportFollowsSelection(size, selectedStation, viewport.scale, sheet, fitView, setViewport, flyTo);
  useResetViewport(resetEpoch, size, fitView, flyTo);

  const activate = useCallback((slug: string) => !wasDragged() && onSelect(slug), [wasDragged, onSelect]);
  const isDimmed = (trackIds: string[]) => focusedTrackId !== null && !trackIds.includes(focusedTrackId);
  const startStation = stationsBySlug.get(startSlug);

  return (
    <div className="map">
      <svg ref={svgRef} className="map__surface" role="group" aria-label="Subway map of AI engineering terms" {...handlers}>
        <g transform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.scale})`}>
          <PaperGrid width={map.width} height={map.height} />
          {startStation && <StartHereNote station={startStation.position} />}
          {map.lines.map((line) => (
            <TrackLine key={line.trackId} line={line} dimmed={isDimmed([line.trackId])} />
          ))}
          {map.stations.map((station) => (
            <Station
              key={station.slug}
              station={station}
              hitRadius={22 / viewport.scale}
              colour={colourOf(station.trackIds[0])}
              selected={station.slug === selectedSlug}
              learned={learned.has(station.slug)}
              dimmed={isDimmed(station.trackIds)}
              onActivate={activate}
              onHover={onHover}
            />
          ))}
        </g>
      </svg>
      <ZoomControls
        onZoomIn={() => zoomBy(BUTTON_ZOOM_STEP)}
        onZoomOut={() => zoomBy(1 / BUTTON_ZOOM_STEP)}
        onFit={() => size && flyTo(fitView(size))}
        onResetView={onResetView}
      />
    </div>
  );
}

/**
 * First measurement: show the whole map, or jump straight to a deep-linked
 * station. Afterwards: fly to each newly selected station.
 */
function useViewportFollowsSelection(
  size: Size | null,
  station: MapStation | undefined,
  currentScale: number,
  sheet: SheetState,
  fitView: (view: Size) => Viewport,
  setViewport: (viewport: Viewport) => void,
  flyTo: (viewport: Viewport) => void,
) {
  const placed = useRef(false);
  const scale = useRef(currentScale);
  scale.current = currentScale;

  useEffect(() => {
    if (!size) return;
    const target = station
      ? centreOn(station.position, Math.max(scale.current, FOCUS_SCALE), size, overlayInsets(size, { termOpen: true, sheet, hintRise: null }))
      : null;
    if (!placed.current) {
      placed.current = true;
      setViewport(target ?? fitView(size));
    } else if (target) {
      flyTo(target);
    }
    // Only a new selection, the sheet moving over the station, or the first measurement should move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station, sheet, size === null]);
}

/** When the parent bumps resetEpoch, fly back to a full-map fit. */
function useResetViewport(
  resetEpoch: number,
  size: Size | null,
  fitView: (view: Size) => Viewport,
  flyTo: (viewport: Viewport) => void,
) {
  const previous = useRef(resetEpoch);
  useEffect(() => {
    if (!size || resetEpoch === previous.current) return;
    previous.current = resetEpoch;
    flyTo(fitView(size));
  }, [resetEpoch, size, fitView, flyTo]);
}
