---
title: Caching
description: Storing and reusing results of earlier LLM work, from full responses to retrieved context, to cut cost and latency.
difficulty: beginner
interview: "Your LLM bill doubled, and logs show many near-identical questions. What caching would you add, and what are the risks?"
interviewAnswer: "Strong answers name exact-match response caching, provider prompt caching for shared prefixes, and semantic caching on embedding similarity, and say which fits the logs. Risks include stale or wrong answers for slightly different questions, leaking data across users, and needing TTLs and invalidation when sources or prompts change."
buildThis:
  title: Cache LLM responses with a local SQLite database
  goal: Save model outputs to disk so identical queries return instantly without calling the paid API.
  steps:
    - Set up a local SQLite table with columns for cache key, request JSON, response, and created-at time.
    - Build the cache key by hashing the model name, system prompt, messages and sampling parameters together (for example SHA-256 of a canonical JSON dump), so a change to any of them is a miss.
    - Write a wrapper that looks up the key before calling the LLM and stores new responses right after they arrive.
    - Run the same request twice and confirm the second makes no network call, then change only the system prompt and confirm it misses.
  skills:
    - SQLite
    - Python
    - Cache keys
  time: under an hour
  stretch: "Add a time-to-live per entry and a \"source version\" field, and invalidate every entry built from a document when that document is republished."
---

Caching in LLM systems means saving the result of expensive work so the next identical or similar request can reuse it instead of paying for it again. Model calls are slow and billed per token, so even a modest hit rate can make a noticeable difference to both [latency](./latency.md) and spend. The question is always what to cache, how to decide two requests are "the same", and when a cached result has gone stale.

Several layers can be cached, and they behave differently:

| Layer | What is reused | Match rule | Main risk |
|---|---|---|---|
| Exact response cache | Full model output | Identical prompt and parameters | Low hit rate on free-form input |
| [Semantic cache](./semantic-caching.md) | Full model output | Similar meaning via [embeddings](./embeddings.md) | Returning an answer to a different question |
| [Prompt cache](./prompt-caching.md) | Processed prompt prefix at the provider | Identical leading tokens | Short TTL, minimum prefix length, and a write surcharge on some providers, so a prefix that changes every call costs more than not caching |
| Retrieval cache | Search results or embeddings | Identical query or document | Stale results after data changes |

Stale answers are the classic failure. For example, imagine an internal HR assistant that caches answers to common questions for a day to save money. HR updates the parental-leave policy in the morning, and for the rest of that day employees who ask still get the old entitlement, some of them while planning their leave. Tying cache invalidation to content updates, or keeping time-to-live short for policy-related answers, prevents this.

Caching also interacts with personalization and randomness. A response that includes the user's name, leave balance or account details must never be served to someone else, so cache keys need to include anything that changes the correct answer, or such responses should not be cached at all. If you use non-zero [temperature](./temperature.md), caching freezes one sample, which is usually fine but can surprise teams expecting variety.

Measure before and after. Track hit rate, latency on hits versus misses, cost saved and, for any fuzzy matching, how often cached answers were wrong. A cache that saves money while serving incorrect answers is a net loss.

_Usage:_

- "Hit rate is 38 percent on the FAQ endpoint and basically zero on chat."
- "Bust the cache whenever the policy page is republished."
- "Never cache anything that has an employee ID in the prompt."
