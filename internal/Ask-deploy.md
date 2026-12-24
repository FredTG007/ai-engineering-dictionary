# Ask the dictionary — deploy notes

Static `output: "export"` stays. The Ask API is a Vercel Node function at `api/ask.js` (bundled from `api/ask.ts` via `npm run ask:bundle`), shipped beside `site-core.tgz` / `audio-*.tgz` in the lean deploy.

- Client: `?view=ask` retrieves with the same MiniLM term embeddings, then POSTs to `/api/ask/`.
- Model: `gemini-3.5-flash-lite`.
- Env (encrypted on project `ai-eng-dictionary-subway`):
  - `ASK_KEY_MATERIAL` — obfuscated credential (`revhex:` + reversed hex). Prefer this; raw API-key-shaped values can be truncated by some upload paths.
  - `ASK_SIGNING_SECRET` — HMAC for the 10/day cookie.
  - Optional legacy: `GEMINI_API_KEY` / `GEMINI_API_KEY_HEX`.
  - `ASK_ENABLED` — must be exactly `true` to turn the API on. Unset (the default) `/api/ask` answers 404.
  - `ASK_DAILY_LIMIT` — optional site-wide cap on questions sent to the model per UTC day. Default 200. `0` refuses every question; a value that is not a whole number falls back to 200.
- Local: `npm run ask:dev` (port 8787) with `GEMINI_API_KEY` in the environment.
- Corpus: `npm run ask:corpus` writes `public/ask/corpus.json` and `api/corpus.json`.

## Guardrails

A POST passes these in order; the first that refuses it answers.

| Guard | Limit | Refusal | Code |
| --- | --- | --- | --- |
| Per IP, sliding window (`lib/ask/slidingWindow.ts`) | 10 POSTs in any 15 minutes (`IP_RATE_LIMIT`, `IP_RATE_WINDOW_MS` in `lib/ask/limits.ts`) | 429 + `Retry-After` | `rate_limited` |
| Request validation | 280-character question, 1–6 hits | 400 | `bad_request` |
| Per browser, signed cookie (`lib/ask/rateLimit.ts`) | 10 questions per UTC day | 429 | `rate_limited` |
| Site-wide daily cap (`lib/ask/dailyCap.ts`) | `ASK_DAILY_LIMIT`, default 200 per UTC day | 429 + `Retry-After` (seconds to UTC midnight) | `daily_cap` |

The IP limit counts every POST, valid or not. The daily cap counts only questions that are about to be sent to the model, and a capped question does not use up the reader's cookie allowance. The client address comes from `x-real-ip` / `x-vercel-forwarded-for`, which Vercel sets itself, then `x-forwarded-for`, then the socket (`lib/ask/clientIp.ts`).

**Know the limit of these limits.** The IP limiter and the daily cap keep their counts in the function instance's memory. Vercel can run several instances at once and recycles idle ones, so each instance counts separately and a cold start begins from zero. In practice the IP limit stops one address hammering a warm instance, and the real ceiling on spend is `ASK_DAILY_LIMIT` times the number of instances that ran that day. That is fine for a low-traffic launch on Gemini's free tier, where the provider's own quota is the backstop (the API answers 503 `quota`). Before pointing a paid key at this, back `SlidingWindowLimiter` and `DailyCap` with a shared store (Upstash Redis or Vercel KV) and set a spend limit on the provider side.
