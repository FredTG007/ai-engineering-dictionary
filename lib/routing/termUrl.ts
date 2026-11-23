/**
 * Where a term lives in the address bar. Every term has its own static page at
 * `/term/<slug>/` (so a shared link gets that term's title and card); the old
 * `?term=<slug>` links still open the term. Pure: no window access.
 */

export const TERM_PARAM = "term";
const TERM_PATH = /^\/term\/([^/]+)\/?$/;

/** What the address asks for: a term slug, or null for the home page. */
export function termSlugFromLocation(pathname: string, search: string): string | null {
  const fromPath = TERM_PATH.exec(pathname)?.[1];
  if (fromPath) return safeDecode(fromPath);
  const fromQuery = new URLSearchParams(search).get(TERM_PARAM);
  return fromQuery ? fromQuery : null;
}

/** The canonical path for a term, or the home page for none. */
export function termPath(slug: string | null): string {
  return slug ? `/term/${encodeURIComponent(slug)}/` : "/";
}

/**
 * The address to show after selecting `slug`: the term's own path, keeping
 * every query parameter except the old `?term=`.
 */
export function termHref(slug: string | null, search: string): string {
  const params = new URLSearchParams(search);
  params.delete(TERM_PARAM);
  const query = params.toString();
  return `${termPath(slug)}${query ? `?${query}` : ""}`;
}

/** The absolute link to share for a term. */
export function shareUrl(origin: string, slug: string): string {
  return `${origin.replace(/\/$/, "")}${termPath(slug)}`;
}

/** An X (Twitter) compose link carrying the term's title and link. */
export function shareOnXUrl(title: string, url: string): string {
  const params = new URLSearchParams({ text: `${title}, in plain English:`, url });
  return `https://x.com/intent/post?${params.toString()}`;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
