import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTerms } from "../content/loadDictionary";
import { markdownToPlainText } from "../content/renderMarkdown";
import { createTermSearch, normalizeToken, stem } from "./termSearch";

const search = createTermSearch([
  { slug: "rag", title: "RAG", description: "Retrieval-augmented generation.", definitionText: "Fetch documents, then answer." },
  { slug: "chunking", title: "Chunking", description: "Splitting documents.", definitionText: "Cut long text into pieces." },
]);

test("keyword search ranks a title match first and tolerates prefixes", () => {
  assert.deepEqual(search.keywordSlugs("chunk", 8), ["chunking"]);
});

test("keyword search returns at most `limit` slugs", () => {
  assert.equal(search.keywordSlugs("documents", 1).length, 1);
});

test("hitFor describes any term by slug", () => {
  assert.deepEqual(search.hitFor("rag"), { slug: "rag", title: "RAG", description: "Retrieval-augmented generation." });
  assert.equal(search.hitFor("missing"), undefined);
});

test("the stemmer joins the forms people type with the forms entries use", () => {
  assert.equal(stem("hallucinate"), stem("hallucination"));
  assert.equal(stem("hallucinating"), stem("hallucination"));
  assert.equal(normalizeToken("Tokens"), "token");
  assert.equal(normalizeToken("the"), null);
});

// The real dictionary, as the site indexes it before the full text has loaded (titles, descriptions, aliases).
const terms = loadTerms();
const lean = createTermSearch(terms.map((term) => ({ slug: term.slug, title: term.title, description: term.description, definitionText: "" })));
const full = createTermSearch(terms.map((term) => ({ ...term, definitionText: markdownToPlainText(term.definitionMarkdown) })));

const EXPECTED_TOP: Array<[query: string, slug: string, within: number]> = [
  ["hallucinate", "hallucination", 1],
  ["hallucination", "hallucination", 1],
  ["model makes things up", "hallucination", 3],
  ["how do I stop the model lying", "hallucination", 5],
  ["finetune", "fine-tuning", 3],
  ["fine tuning", "fine-tuning", 3],
  ["429 errors", "rate-limits", 3],
  ["rag", "rag", 1],
  ["kv cache", "kv-cache", 1],
  ["llm as a judge", "llm-as-judge", 1],
  ["prompt caching", "prompt-caching", 1],
  ["json schema", "structured-output", 3],
];

for (const [name, index] of [["titles only", lean], ["with full text", full]] as const) {
  for (const [query, slug, within] of EXPECTED_TOP) {
    test(`${name}: "${query}" finds ${slug} in the top ${within}`, () => {
      const results = index.keywordSlugs(query, 8);
      assert.ok(results.slice(0, within).includes(slug), `got ${results.join(", ")}`);
    });
  }
}
