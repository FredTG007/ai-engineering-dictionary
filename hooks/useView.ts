"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_VIEW, VIEW_PARAM, isMapView, parseView, viewParam, type MapView, type View } from "@/lib/view/view";

function readViewFromUrl(): View {
  return parseView(new URLSearchParams(window.location.search).get(VIEW_PARAM));
}

function writeViewToUrl(view: View): void {
  const url = new URL(window.location.href);
  const param = viewParam(view);
  if (param) url.searchParams.set(VIEW_PARAM, param);
  else url.searchParams.delete(VIEW_PARAM);
  if (url.href !== window.location.href) window.history.pushState(null, "", url);
}

/**
 * The current view, kept in sync with `?view=` and browser history, plus the
 * subway view (3D or 2D) the reader used last, so "back to the map" from the
 * flashcards returns to it.
 */
export function useView() {
  const [view, setViewState] = useState<View>(DEFAULT_VIEW);
  const [mapView, setMapView] = useState<MapView>(DEFAULT_VIEW);

  const show = useCallback((next: View) => {
    setViewState(next);
    if (isMapView(next)) setMapView(next);
  }, []);

  useEffect(() => {
    const syncFromUrl = () => show(readViewFromUrl());
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [show]);

  const setView = useCallback(
    (next: View) => {
      show(next);
      writeViewToUrl(next);
    },
    [show],
  );

  return { view, mapView, setView };
}
