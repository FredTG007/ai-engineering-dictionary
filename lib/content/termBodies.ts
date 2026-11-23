import type { PublishedTerm } from "./types";

/**
 * Definition bodies are most of the page weight, so the HTML carries them for
 * at most one term (the one a term page is about); the rest are fetched as
 * small JSON files when a reader opens them. Pure helpers, shared by the build
 * script that writes the files and the hook that reads them.
 */

/** Under `public/`: one `<slug>.json` per term, plus the full text for keyword search. */
export const TERM_DATA_DIR = "data/terms";
export const SEARCH_TEXT_FILE = "data/search-text.json";

export interface TermBody {
  definitionHtml: string;
}

/** slug → the definition as plain text. */
export type SearchText = Record<string, string>;

export function termBodyUrl(slug: string): string {
  return `/${TERM_DATA_DIR}/${slug}.json`;
}

/** Pure: the terms as the browser first receives them, with every body but `keepSlug`'s left out. */
export function withoutBodies(terms: PublishedTerm[], keepSlug: string | null): PublishedTerm[] {
  return terms.map((term) => (term.slug === keepSlug ? term : { ...term, definitionHtml: "", definitionText: "" }));
}

/** Pure: the keyword-search text file's contents. */
export function searchTextOf(terms: PublishedTerm[]): SearchText {
  return Object.fromEntries(terms.map((term) => [term.slug, term.definitionText]));
}
