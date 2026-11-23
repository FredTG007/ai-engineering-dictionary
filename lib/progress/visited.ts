import { parseLearnedSlugs } from "./trackProgress";

/** Where the terms the reader has opened are kept in localStorage, as a JSON list of slugs. Separate from `aied:learned`. */
export const VISITED_STORAGE_KEY = "aied:visited";

/** Pure: the visited slugs in a stored value, keeping only terms that still exist. */
export function parseVisitedSlugs(stored: string | null, isKnownSlug: (slug: string) => boolean): string[] {
  return [...new Set(parseLearnedSlugs(stored, isKnownSlug))];
}

/**
 * Pure: the value to store once `slug` has been visited, or null when the
 * stored value already has it (or the slug is unknown) and nothing needs
 * writing. It works from what is stored rather than from memory, so a visit
 * recorded before the stored list was read, or in another tab, is not lost.
 */
export function storedWithVisit(stored: string | null, slug: string, isKnownSlug: (slug: string) => boolean): string | null {
  const visited = parseVisitedSlugs(stored, isKnownSlug);
  if (!isKnownSlug(slug) || visited.includes(slug)) return null;
  return JSON.stringify([...visited, slug]);
}
