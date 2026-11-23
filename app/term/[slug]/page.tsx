import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DictionaryApp } from "@/components/DictionaryApp";
import { withoutBodies } from "@/lib/content/termBodies";
import { termPath } from "@/lib/routing/termUrl";
import { SITE_NAME, X_HANDLE, termImagePath, termPageTitle } from "@/lib/seo/siteMeta";
import { loadSiteData } from "@/lib/siteData";

interface TermPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

/** One static page per term, so a shared link carries that term's title, description and card. */
export function generateStaticParams(): Array<{ slug: string }> {
  return loadSiteData().terms.map((term) => ({ slug: term.slug }));
}

export async function generateMetadata({ params }: TermPageProps): Promise<Metadata> {
  const { slug } = await params;
  const term = loadSiteData().terms.find((candidate) => candidate.slug === slug);
  if (!term) return {};
  const title = termPageTitle(term.title);
  const image = { url: termImagePath(term.slug), width: 1200, height: 630, alt: `${term.title}: ${term.description}` };
  return {
    title: { absolute: title },
    description: term.description,
    alternates: { canonical: termPath(term.slug) },
    openGraph: { type: "article", siteName: SITE_NAME, title, description: term.description, url: termPath(term.slug), images: [image] },
    twitter: { card: "summary_large_image", creator: X_HANDLE, title, description: term.description, images: [image] },
  };
}

export default async function TermPage({ params }: TermPageProps) {
  const { slug } = await params;
  const data = loadSiteData();
  if (!data.terms.some((term) => term.slug === slug)) notFound();
  return <DictionaryApp {...data} terms={withoutBodies(data.terms, slug)} initialSlug={slug} />;
}
