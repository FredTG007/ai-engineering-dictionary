/** Names and URLs shared by the page metadata, the share buttons, the sitemap and the card images. */

export const SITE_NAME = "The AI Engineering Dictionary";
export const SITE_AUTHOR = "Fred Osei-Adu";
export const SITE_DESCRIPTION =
  "A plain-language subway map of AI engineering terms: RAG, evals, agents, guardrails, serving and more, with learning tracks and interview questions.";
export const PRODUCTION_URL = "https://ai-engineering-dictionary.vercel.app";
export const X_HANDLE = "@fredoseiadu";
export const SHARE_IMAGE = { path: "/og/home.png", width: 1200, height: 630 } as const;

/** Pure: the term card image for a slug. */
export function termImagePath(slug: string): string {
  return `/og/term/${slug}.png`;
}

/** Pure: a term page's <title>. */
export function termPageTitle(title: string): string {
  return `${title} · ${SITE_NAME}`;
}

/**
 * Pure: the site's absolute origin for metadataBase, canonical links and the
 * sitemap. SITE_URL wins when set; a Vercel deploy without it uses Vercel's
 * own URLs; any other production build uses the launch address, so a static
 * export never ships localhost links. Only the dev server falls back to localhost.
 */
export function siteUrl(env: Record<string, string | undefined>): URL {
  const explicit = env.SITE_URL ?? env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(withProtocol(explicit));
  const vercel = env.VERCEL_ENV === "production" ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_URL;
  if (vercel) return new URL(withProtocol(vercel));
  if (env.NODE_ENV === "production") return new URL(PRODUCTION_URL);
  return new URL("http://localhost:3000");
}

function withProtocol(host: string): string {
  return /^https?:\/\//.test(host) ? host : `https://${host}`;
}
