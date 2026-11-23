import assert from "node:assert/strict";
import { test } from "node:test";
import { searchTextOf, termBodyUrl, withoutBodies } from "./termBodies";
import type { PublishedTerm } from "./types";

const term = (slug: string): PublishedTerm => ({
  slug,
  title: slug,
  description: "d",
  difficulty: "beginner",
  interview: "q?",
  interviewAnswer: "a",
  trackIds: [],
  definitionHtml: `<p>${slug}</p>`,
  definitionText: slug,
  quotes: [],
  outgoingSlugs: [],
  incomingSlugs: [],
  buildThis: null,
});

test("only the page's own term keeps its body in the HTML", () => {
  const [rag, evals] = withoutBodies([term("rag"), term("evals")], "evals");
  assert.equal(rag.definitionHtml, "");
  assert.equal(rag.definitionText, "");
  assert.equal(evals.definitionHtml, "<p>evals</p>");
});

test("the home page keeps no bodies", () => {
  assert.ok(withoutBodies([term("rag")], null).every((t) => t.definitionHtml === ""));
});

test("bodies are fetched from a per-term JSON file", () => {
  assert.equal(termBodyUrl("kv-cache"), "/data/terms/kv-cache.json");
});

test("search text maps every slug to its plain text", () => {
  assert.deepEqual(searchTextOf([term("rag"), term("evals")]), { rag: "rag", evals: "evals" });
});
