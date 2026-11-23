"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_FORMAT, FORMAT_PARAM, formatParam, parseFormat, type Format } from "@/lib/map3d/format";

function readFormatFromUrl(): Format {
  return parseFormat(new URLSearchParams(window.location.search).get(FORMAT_PARAM));
}

function writeFormatToUrl(format: Format): void {
  const url = new URL(window.location.href);
  const param = formatParam(format);
  if (param) url.searchParams.set(FORMAT_PARAM, param);
  else url.searchParams.delete(FORMAT_PARAM);
  window.history.replaceState(window.history.state, "", url);
}

/** The 3D format, kept in `?format=` so a link opens the same shape. Switching does not add a history entry. */
export function useFormat() {
  const [format, setFormatState] = useState<Format>(DEFAULT_FORMAT);

  useEffect(() => {
    const syncFromUrl = () => setFormatState(readFormatFromUrl());
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const setFormat = useCallback((next: Format) => {
    setFormatState(next);
    writeFormatToUrl(next);
  }, []);

  return { format, setFormat };
}
