"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { SEARCH_TEXT_FILE, type SearchText } from "@/lib/content/termBodies";
import type { PublishedTerm } from "@/lib/content/types";
import { createTermSearch } from "@/lib/search/termSearch";

/**
 * Keyword search over titles, descriptions and synonyms from the first paint;
 * `loadFullText` (called when the search box is first focused) fetches the
 * definitions' plain text and rebuilds the index over it too.
 */
export function useFullTextSearch(terms: PublishedTerm[]) {
  const [text, setText] = useState<SearchText | null>(null);
  const requested = useRef(false);
  const search = useMemo(
    () => createTermSearch(terms.map((term) => ({ ...term, definitionText: text?.[term.slug] ?? term.definitionText }))),
    [terms, text],
  );

  const loadFullText = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    fetch(`/${SEARCH_TEXT_FILE}`)
      .then((response) => {
        if (!response.ok) throw new Error(`Search text: HTTP ${response.status}`);
        return response.json() as Promise<SearchText>;
      })
      .then(setText)
      .catch(() => {
        requested.current = false;
      });
  }, []);

  return { search, loadFullText };
}
