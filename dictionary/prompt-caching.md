---
title: Prompt Caching
description: Reusing the model's processed state for a repeated prompt prefix so later calls are cheaper and start answering sooner.
difficulty: intermediate
interview: "You enabled prompt caching on a long system prompt but input costs barely moved. What would you check?"
interviewAnswer: "Look for caching needing an exact prefix match, volatile content such as timestamps or user data placed early and invalidating the cache, ordering stable material first, cache expiry on low-traffic endpoints, the minimum cacheable prefix length, and tracking hit rate from the usage fields instead of assuming savings."
buildThis:
  title: Benchmark prompt caching costs
  goal: Measure how prompt caching changes latency and input cost for a long, repeated prompt prefix.
  steps:
    - Build a prompt with a stable prefix of at least 5,000 tokens, such as a long document, followed by a short changing question.
    - Check whether your provider caches automatically (OpenAI, Gemini implicit caching) or needs a cache marker in the request body (Anthropic cache_control).
    - "Send ten questions in a row with the same prefix and log time to first token plus the cached and uncached input token counts from each response's usage object."
    - "Compute the cost of each call from those counts and the provider's price sheet, then repeat with a timestamp at the top of the prompt to watch the hits disappear."
  skills:
    - API usage fields
    - cost optimization
    - benchmarking
    - latency
  time: under an hour
  stretch: "Using the provider's cache-write and cache-read prices, work out how many reads within the cache lifetime are needed before caching saves money."
---

Prompt caching lets a provider skip reprocessing the part of a prompt it has already seen. When many requests share a long, identical prefix, such as a large [system prompt](./system-prompt.md), a block of tool definitions, or a reference document, the provider stores the computed state for that prefix and reuses it on the next call. You still pay for the new tokens at the end, but the cached portion is billed at a steep discount and processed far faster. Some providers charge a premium on the first, cache-writing call (Anthropic bills writes at 1.25 times the normal input price for a five-minute cache and reads at a tenth of it) and ignore prefixes shorter than a minimum of roughly a thousand tokens, so a cache that is written but rarely read costs more than no cache.

The symptom that usually leads teams here is a bill that grows with conversation length rather than with users. For example, imagine an internal HR assistant that resends a 9,000-token policy handbook on every turn. Each follow-up question costs almost as much as the first, and [time to first token](./time-to-first-token.md) stays high even for one-word replies. Caching the handbook cuts input cost on follow-ups to a fraction of the first call and shortens first-token latency noticeably.

Caching only works on an exact prefix match, so prompt layout matters. Put the stable material first and the volatile material last: instructions, tool schemas, and documents at the top; the user's message and any timestamps at the bottom. A single changed character early in the prompt, such as a "current time" line injected into the system prompt, invalidates everything after it. This is the most common reason teams enable caching and see no savings.

| Prompt section | Changes how often | Place it |
|---|---|---|
| System instructions, tool schemas | Per deploy | First |
| Reference documents | Per session | Middle |
| Conversation history | Per turn | Near the end |
| Latest user message, timestamps | Every call | Last |

Prompt caching is different from response [caching](./caching.md) and [semantic caching](./semantic-caching.md). Those return a stored answer and skip the model entirely; prompt caching still runs the model and produces a fresh answer, but avoids redoing work on the shared prefix. Under the hood it relies on the same idea as the [KV cache](./kv-cache.md), persisted across requests. Caches also expire after a period of inactivity, from about five minutes to an hour depending on provider and settings, so low-traffic endpoints may rarely get hits. Track the cache hit rate in your [cost tracking](./cost-tracking.md) dashboard rather than assuming it works.

_Usage:_

- "Cache hits dropped to zero after someone added the date to the system prompt."
- "Move the tool definitions above the history so they stay in the cached prefix."
- "With prompt caching on, the long-document follow-ups cost a fraction of the first call."
