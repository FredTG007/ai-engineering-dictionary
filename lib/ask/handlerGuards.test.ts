import assert from "node:assert/strict";
import { test } from "node:test";
import ask from "../../api/ask";
import { DailyCap } from "./dailyCap";
import { createAskGuards, type AskGuards } from "./guards";
import { handleAskRequest, type AskHttpRequest } from "./handler";
import { IP_RATE_LIMIT, IP_RATE_WINDOW_MS } from "./limits";
import { SlidingWindowLimiter } from "./slidingWindow";

const corpus = { generatedAt: "test", terms: [{ slug: "rag", title: "RAG", passage: "Retrieval-augmented generation." }] };
const START = new Date("2026-12-24T12:00:00Z");
const later = (ms: number) => new Date(START.getTime() + ms);

function question(ip: string, body: unknown = { question: "What is RAG?", hits: [{ slug: "rag", score: 0.9 }] }): AskHttpRequest {
  return { method: "POST", headers: { "x-real-ip": ip }, body };
}

/** A stand-in for Gemini that counts how often it is called. */
function fakeModel() {
  const state = { calls: 0 };
  const fetchImpl = (async () => {
    state.calls += 1;
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "RAG retrieves passages first." }] } }] }), { status: 200 });
  }) as typeof fetch;
  return { state, fetchImpl };
}

function setup(guards: AskGuards = createAskGuards({})) {
  const model = fakeModel();
  const send = (req: AskHttpRequest, now: Date = START) =>
    handleAskRequest(req, { apiKey: "test-key", signingSecret: "test-secret", corpus, fetchImpl: model.fetchImpl, guards, now });
  return { model, send };
}

test("the eleventh question from one address inside 15 minutes gets 429 with Retry-After", async () => {
  const { model, send } = setup();
  for (let i = 0; i < IP_RATE_LIMIT; i++) {
    assert.equal((await send(question("203.0.113.7"), later(i * 1000))).status, 200);
  }
  const refused = await send(question("203.0.113.7"), later(60_000));
  assert.equal(refused.status, 429);
  assert.deepEqual(refused.body, { ok: false, error: "Too many questions from this address. Try again in a few minutes.", code: "rate_limited" });
  assert.equal(refused.headers?.["Retry-After"], String(14 * 60));
  assert.equal(refused.headers?.["Set-Cookie"], undefined);
  assert.equal(model.state.calls, IP_RATE_LIMIT, "a refused question never reaches the model");

  assert.equal((await send(question("203.0.113.8"), later(60_000))).status, 200, "another address is unaffected");
  assert.equal((await send(question("203.0.113.7"), later(IP_RATE_WINDOW_MS))).status, 200, "the window slides open again");
});

test("malformed requests count against the address too", async () => {
  const { model, send } = setup();
  for (let i = 0; i < IP_RATE_LIMIT; i++) assert.equal((await send(question("203.0.113.7", { question: "" }))).status, 400);
  assert.equal((await send(question("203.0.113.7"))).status, 429);
  assert.equal(model.state.calls, 0);
});

test("GET and OPTIONS are not rate limited", async () => {
  const { send } = setup({ ipLimiter: new SlidingWindowLimiter({ limit: 1, windowMs: IP_RATE_WINDOW_MS }), dailyCap: new DailyCap(0) });
  for (let i = 0; i < 3; i++) {
    assert.equal((await send({ method: "GET", headers: { "x-real-ip": "203.0.113.7" }, body: undefined })).status, 200);
    assert.equal((await send({ method: "OPTIONS", headers: { "x-real-ip": "203.0.113.7" }, body: undefined })).status, 204);
  }
});

test("once the site-wide daily cap is spent, every address gets a clean 429 until the next UTC day", async () => {
  const { model, send } = setup(createAskGuards({ ASK_DAILY_LIMIT: "2" }));
  assert.equal((await send(question("203.0.113.1"))).status, 200);
  assert.equal((await send(question("203.0.113.2"))).status, 200);
  const refused = await send(question("203.0.113.3"));
  assert.equal(refused.status, 429);
  assert.deepEqual(refused.body, { ok: false, error: "Ask has answered its limit of questions for today. Try again tomorrow.", code: "daily_cap" });
  assert.equal(refused.headers?.["Retry-After"], String(12 * 60 * 60));
  assert.equal(refused.headers?.["Set-Cookie"], undefined, "a capped question does not use up the reader's own daily allowance");
  assert.equal(model.state.calls, 2);

  assert.equal((await send(question("203.0.113.3"), new Date("2026-12-25T00:00:01Z"))).status, 200);
});

test("only questions that would reach the model count against the daily cap", async () => {
  const { model, send } = setup(createAskGuards({ ASK_DAILY_LIMIT: "1" }));
  assert.equal((await send(question("203.0.113.1", { question: "" }))).status, 400);
  assert.equal((await send(question("203.0.113.1", { question: "What?", hits: [{ slug: "not-a-term", score: 1 }] }))).status, 400);
  assert.equal((await send(question("203.0.113.1"))).status, 200);
  assert.equal(model.state.calls, 1);
});

test("the API entry still answers 404 unless ASK_ENABLED is exactly true", async () => {
  const saved = process.env.ASK_ENABLED;
  try {
    for (const value of [undefined, "", "1", "TRUE", "false"]) {
      if (value === undefined) delete process.env.ASK_ENABLED;
      else process.env.ASK_ENABLED = value;
      const sent = { status: 0, body: undefined as unknown };
      const res = { status: (code: number) => ((sent.status = code), res), json: (body: unknown) => void (sent.body = body), setHeader: () => undefined };
      await ask({ method: "POST", headers: {}, body: {} } as never, res as never);
      assert.equal(sent.status, 404, `ASK_ENABLED=${JSON.stringify(value)}`);
      assert.deepEqual(sent.body, { ok: false, error: "Ask is not available.", code: "disabled" });
    }
  } finally {
    if (saved === undefined) delete process.env.ASK_ENABLED;
    else process.env.ASK_ENABLED = saved;
  }
});
