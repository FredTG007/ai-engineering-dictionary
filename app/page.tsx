import { DictionaryApp } from "@/components/DictionaryApp";
import { withoutBodies } from "@/lib/content/termBodies";
import { loadSiteData } from "@/lib/siteData";

export default function HomePage() {
  const data = loadSiteData();
  return <DictionaryApp {...data} terms={withoutBodies(data.terms, null)} />;
}
