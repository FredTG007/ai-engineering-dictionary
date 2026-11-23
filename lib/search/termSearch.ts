import MiniSearch from "minisearch";
import { SEARCH_HINTS } from "./searchHints";
import { SEARCH_SYNONYMS } from "./searchSynonyms";

export interface SearchableTerm {
  slug: string;
  title: string;
  description: string;
  /** The full definition as plain text, or "" until it has loaded. */
  definitionText: string;
}

export interface SearchHit {
  slug: string;
  title: string;
  description: string;
}

export interface TermSearch {
  /** Slugs from fuzzy, prefix-aware keyword search, best first. */
  keywordSlugs: (query: string, limit: number) => string[];
  /** What a result shows for a slug, whichever ranking found it. */
  hitFor: (slug: string) => SearchHit | undefined;
}

interface IndexedTerm extends SearchableTerm {
  /** Synonyms and everyday phrasings, so "hallucinate" or "makes things up" find Hallucination. */
  aliases: string;
}

/** Words that carry no meaning in a search query; matching on them only adds noise. */
const STOP_WORDS = new Set(
  "a an and are as at be but by can do does for from how i in is it its me my of on or our so that the their them this to was we what when why with you your model models ai".split(" "),
);

/** Endings stripped so "hallucinate", "hallucinating" and "hallucination" meet at "hallucin". */
const SUFFIXES = ["ations", "ation", "ating", "ated", "ates", "ions", "ion", "ings", "ing", "ate", "ers", "er", "ed", "es", "s"];
const MIN_STEM = 4;

/** Pure: a light stemmer, enough to join the forms people type with the forms the entries use. */
export function stem(word: string): string {
  for (const suffix of SUFFIXES) {
    if (word.endsWith(suffix) && word.length - suffix.length >= MIN_STEM) return word.slice(0, -suffix.length);
  }
  return word;
}

/** Pure: lower-case, drop stop words, stem. */
export function normalizeToken(token: string): string | null {
  const word = token.toLowerCase();
  if (!word || STOP_WORDS.has(word)) return null;
  return stem(word);
}

export function createTermSearch(terms: SearchableTerm[]): TermSearch {
  const index = new MiniSearch<IndexedTerm>({
    idField: "slug",
    fields: ["title", "aliases", "description", "definitionText"],
    tokenize,
    processTerm: normalizeToken,
    searchOptions: {
      boost: { title: 3, aliases: 3, description: 1.5 },
      prefix: (term) => term.length >= 3,
      fuzzy: (term) => (term.length >= 6 ? 0.2 : false),
      combineWith: "OR",
    },
  });
  index.addAll(terms.map((term) => ({ ...term, aliases: aliasesFor(term.slug) })));
  const titleKeys = new Map(terms.map((term) => [term.slug, namesOf(term)]));
  const hits = new Map(terms.map(({ slug, title, description }) => [slug, { slug, title, description }]));
  return {
    keywordSlugs: (query, limit) => exactTitleFirst(index.search(query).map((result) => String(result.id)), query, titleKeys).slice(0, limit),
    hitFor: (slug) => hits.get(slug),
  };
}

function aliasesFor(slug: string): string {
  return [SEARCH_SYNONYMS[slug], SEARCH_HINTS[slug]].filter(Boolean).join(" ");
}

function tokenize(text: string): string[] {
  return text.split(/[\s.,;:!?()"“”'‘’/\-]+/).filter(Boolean);
}

/** Pure: a title or query reduced to its meaningful words, for spotting an exact title match. */
function titleKey(text: string): string {
  return tokenize(text)
    .map(normalizeToken)
    .filter((word): word is string => word !== null)
    .join(" ");
}

/** Every name a term goes by: "RAG (Retrieval-Augmented Generation)" is also "RAG", "Retrieval-Augmented Generation" and its slug. */
function namesOf({ slug, title }: SearchableTerm): Set<string> {
  const [, short, long] = /^(.*?)\s*\((.*)\)\s*$/.exec(title) ?? [];
  return new Set([title, short, long, slug].filter(Boolean).map(titleKey));
}

/** Someone who types a term's exact title wants that term first, ahead of longer titles that contain it. */
function exactTitleFirst(slugs: string[], query: string, titleKeys: Map<string, Set<string>>): string[] {
  const key = titleKey(query);
  const exact = slugs.filter((slug) => titleKeys.get(slug)?.has(key));
  return exact.length ? [...exact, ...slugs.filter((slug) => !exact.includes(slug))] : slugs;
}
