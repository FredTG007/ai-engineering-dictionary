import assert from "node:assert/strict";
import { test } from "node:test";
import { siteUrl, termImagePath, termPageTitle } from "./siteMeta";

test("SITE_URL wins and may be given without a protocol", () => {
  assert.equal(siteUrl({ SITE_URL: "https://dict.example.com", VERCEL_URL: "x.vercel.app" }).href, "https://dict.example.com/");
  assert.equal(siteUrl({ SITE_URL: "dict.example.com" }).href, "https://dict.example.com/");
});

test("without SITE_URL a Vercel preview uses its own URL", () => {
  assert.equal(siteUrl({ VERCEL_ENV: "preview", VERCEL_URL: "abc.vercel.app" }).href, "https://abc.vercel.app/");
  assert.equal(siteUrl({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "prod.example.com", VERCEL_URL: "abc.vercel.app" }).href, "https://prod.example.com/");
});

test("a production build without any URL set uses the launch address, never localhost", () => {
  assert.equal(siteUrl({ NODE_ENV: "production" }).href, "https://ai-engineering-dictionary.vercel.app/");
  assert.equal(siteUrl({ NODE_ENV: "production", SITE_URL: "https://dict.example.com" }).href, "https://dict.example.com/");
});

test("only the dev server falls back to localhost", () => {
  assert.equal(siteUrl({}).origin, "http://localhost:3000");
  assert.equal(siteUrl({ NODE_ENV: "development" }).origin, "http://localhost:3000");
});

test("term titles and card images are per term", () => {
  assert.equal(termPageTitle("RAG"), "RAG · The AI Engineering Dictionary");
  assert.equal(termImagePath("rag"), "/og/term/rag.png");
});
