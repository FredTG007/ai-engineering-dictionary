"use client";

import { useCallback, useEffect, useState } from "react";
import { VISITED_STORAGE_KEY, parseVisitedSlugs, storedWithVisit } from "@/lib/progress/visited";

/**
 * The set of terms the reader has opened, persisted in localStorage under
 * `aied:visited`. Visiting is not learning: it never touches `aied:learned`.
 */
export function useVisitedTerms(isKnownSlug: (slug: string) => boolean) {
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    setVisited(new Set(parseVisitedSlugs(window.localStorage.getItem(VISITED_STORAGE_KEY), isKnownSlug)));
  }, [isKnownSlug]);

  const markVisited = useCallback(
    (slug: string) => {
      const stored = storedWithVisit(window.localStorage.getItem(VISITED_STORAGE_KEY), slug, isKnownSlug);
      if (stored === null) return;
      window.localStorage.setItem(VISITED_STORAGE_KEY, stored);
      setVisited(new Set(parseVisitedSlugs(stored, isKnownSlug)));
    },
    [isKnownSlug],
  );

  return { visited, markVisited };
}
