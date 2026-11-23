import type { MetadataRoute } from "next";
import { termPath } from "@/lib/routing/termUrl";
import { siteUrl } from "@/lib/seo/siteMeta";
import { loadSiteData } from "@/lib/siteData";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl(process.env);
  const terms = loadSiteData().terms.map((term) => ({ url: new URL(termPath(term.slug), base).href, changeFrequency: "monthly" as const, priority: 0.7 }));
  return [{ url: base.href, changeFrequency: "weekly", priority: 1 }, ...terms];
}
