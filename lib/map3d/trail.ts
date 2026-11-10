/**
 * Pure: the reader's trail along a path of terms. Segment `i` joins
 * `slugs[i]` to `slugs[i + 1]`; it is walked once both its ends have been
 * reached, in any order.
 */
export function walkedSegments(slugs: readonly string[], reached: (slug: string) => boolean): number[] {
  return slugs.slice(0, -1).flatMap((slug, index) => (reached(slug) && reached(slugs[index + 1]) ? [index] : []));
}

/** Pure: a term counts as reached once it has been visited or marked as learned. */
export function reachedTerms(visited: ReadonlySet<string>, learned: ReadonlySet<string>): ReadonlySet<string> {
  return new Set([...visited, ...learned]);
}
