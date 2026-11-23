/**
 * Writes the per-term definition files and the keyword-search text under
 * public/data/ (see lib/content/termBodies.ts). Run before `next build`.
 */
import fs from "node:fs";
import path from "node:path";
import { SEARCH_TEXT_FILE, TERM_DATA_DIR, searchTextOf, type TermBody } from "../lib/content/termBodies";
import { loadSiteData } from "../lib/siteData";

const PUBLIC_DIR = path.join(process.cwd(), "public");

function main(): void {
  const { terms } = loadSiteData();
  const dir = path.join(PUBLIC_DIR, TERM_DATA_DIR);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const term of terms) {
    const body: TermBody = { definitionHtml: term.definitionHtml };
    fs.writeFileSync(path.join(dir, `${term.slug}.json`), JSON.stringify(body));
  }
  fs.writeFileSync(path.join(PUBLIC_DIR, SEARCH_TEXT_FILE), JSON.stringify(searchTextOf(terms)));
  console.log(`✓ wrote ${terms.length} term files and the search text to public/data/`);
}

main();
