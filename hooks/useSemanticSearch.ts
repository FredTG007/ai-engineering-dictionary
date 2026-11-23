"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { shouldLoadMeaningSearch } from "@/lib/search/meaningSearchPolicy";
import type { MeaningMatch } from "@/lib/search/rankByMeaning";
import type { MeaningQuery, SemanticWorkerEvent } from "@/lib/search/semanticWorkerProtocol";

export type SemanticStatus =
  | { kind: "idle" }
  | { kind: "skipped" }
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "unavailable" };

const NO_SLUGS: string[] = [];
const NO_MATCHES: MeaningMatch[] = [];

interface MeaningResults {
  query: string;
  matches: MeaningMatch[];
}

/**
 * Search by meaning in a Web Worker. Nothing is downloaded until `start` is called; after
 * that, every query is sent to the worker once the model is ready. `meaningSlugs` /
 * `meaningMatches` hold the matches for the current query, or nothing while they are still
 * on their way.
 */
export function useSemanticSearch(query: string) {
  const workerRef = useRef<Worker | null>(null);
  const [status, setStatus] = useState<SemanticStatus>({ kind: "idle" });
  const [results, setResults] = useState<MeaningResults>({ query: "", matches: NO_MATCHES });
  const trimmedQuery = query.trim();

  const start = useCallback(() => {
    if (workerRef.current) return;
    if (!shouldLoadMeaningSearch(deviceHints())) {
      setStatus((current) => (current.kind === "idle" ? { kind: "skipped" } : current));
      return;
    }
    try {
      const worker = new Worker("/search-model/worker.js", { type: "module" });
      worker.onmessage = ({ data }: MessageEvent<SemanticWorkerEvent>) => handleEvent(data, setStatus, setResults);
      worker.onerror = () => setStatus({ kind: "unavailable" });
      workerRef.current = worker;
      setStatus({ kind: "loading" });
    } catch {
      setStatus({ kind: "unavailable" });
    }
  }, []);

  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => {
    if (status.kind !== "ready" || !trimmedQuery) return;
    const message: MeaningQuery = { query: trimmedQuery };
    workerRef.current?.postMessage(message);
  }, [status.kind, trimmedQuery]);

  const ready = results.query === trimmedQuery;
  const meaningMatches = ready ? results.matches : NO_MATCHES;
  const meaningSlugs = ready ? results.matches.map((match) => match.slug) : NO_SLUGS;
  return { status, start, meaningSlugs, meaningMatches };
}

function handleEvent(
  event: SemanticWorkerEvent,
  setStatus: (status: SemanticStatus) => void,
  setResults: (results: MeaningResults) => void,
): void {
  if (event.type === "ready") setStatus({ kind: "ready" });
  else if (event.type === "failed") {
    console.warn(`Search by meaning is off: ${event.reason}`);
    setStatus({ kind: "unavailable" });
  } else setResults({ query: event.query, matches: event.matches });
}

function deviceHints() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return {
    saveData: connection?.saveData === true,
    coarsePointer: window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches,
    shortSide: Math.min(window.screen.width, window.screen.height),
  };
}
