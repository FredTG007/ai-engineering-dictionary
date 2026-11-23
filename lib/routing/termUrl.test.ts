import assert from "node:assert/strict";
import { test } from "node:test";
import { shareOnXUrl, shareUrl, termHref, termPath, termSlugFromLocation } from "./termUrl";

test("a term page path names its term, with or without the trailing slash", () => {
  assert.equal(termSlugFromLocation("/term/rag/", ""), "rag");
  assert.equal(termSlugFromLocation("/term/rag", ""), "rag");
});

test("old ?term= links still open the term", () => {
  assert.equal(termSlugFromLocation("/", "?term=kv-cache"), "kv-cache");
  assert.equal(termSlugFromLocation("/", "?view=3d&term=kv-cache"), "kv-cache");
});

test("the path wins over a stale ?term=", () => {
  assert.equal(termSlugFromLocation("/term/rag/", "?term=evals"), "rag");
});

test("the home page and unrelated paths select nothing", () => {
  assert.equal(termSlugFromLocation("/", ""), null);
  assert.equal(termSlugFromLocation("/", "?term="), null);
  assert.equal(termSlugFromLocation("/terms/rag/", ""), null);
  assert.equal(termSlugFromLocation("/term/rag/extra/", ""), null);
});

test("unknown slugs are returned as asked, so the app can say there is no such term", () => {
  assert.equal(termSlugFromLocation("/term/not-a-term/", ""), "not-a-term");
});

test("a term's canonical path has a trailing slash, matching the static export", () => {
  assert.equal(termPath("llm-as-judge"), "/term/llm-as-judge/");
  assert.equal(termPath(null), "/");
});

test("selecting a term keeps the view but drops the old ?term=", () => {
  assert.equal(termHref("rag", "?view=3d&term=evals"), "/term/rag/?view=3d");
  assert.equal(termHref(null, "?view=study"), "/?view=study");
  assert.equal(termHref("rag", ""), "/term/rag/");
});

test("share links are absolute and point at the term page", () => {
  assert.equal(shareUrl("https://example.com/", "rag"), "https://example.com/term/rag/");
  const x = new URL(shareOnXUrl("RAG", "https://example.com/term/rag/"));
  assert.equal(x.hostname, "x.com");
  assert.equal(x.searchParams.get("url"), "https://example.com/term/rag/");
  assert.match(x.searchParams.get("text") ?? "", /RAG/);
});
