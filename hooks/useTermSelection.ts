"use client";

import { useCallback, useEffect, useState } from "react";
import { termHref, termSlugFromLocation } from "@/lib/routing/termUrl";

function readSlugFromUrl(): string | null {
  return termSlugFromLocation(window.location.pathname, window.location.search);
}

function writeTermToUrl(slug: string | null): void {
  const href = termHref(slug, window.location.search);
  const current = `${window.location.pathname}${window.location.search}`;
  if (href !== current) window.history.pushState(null, "", href + window.location.hash);
}

/**
 * The selected term, kept in sync with the address (`/term/<slug>/`, or the
 * old `?term=<slug>`) and browser history. `initialSlug` is the term a static
 * term page was built for, so its panel is in the HTML before any script runs.
 * `missingSlug` is set when the address names a term that doesn't exist.
 */
export function useTermSelection(isKnownSlug: (slug: string) => boolean, initialSlug: string | null = null) {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug);
  const [missingSlug, setMissingSlug] = useState<string | null>(null);

  useEffect(() => {
    const syncFromUrl = () => {
      const slug = readSlugFromUrl();
      const known = slug !== null && isKnownSlug(slug);
      setSelectedSlug(known ? slug : null);
      setMissingSlug(slug !== null && !known ? slug : null);
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, [isKnownSlug]);

  const selectTerm = useCallback((slug: string | null) => {
    setSelectedSlug(slug);
    setMissingSlug(null);
    writeTermToUrl(slug);
  }, []);

  const dismissMissing = useCallback(() => setMissingSlug(null), []);

  return { selectedSlug, missingSlug, selectTerm, dismissMissing };
}
