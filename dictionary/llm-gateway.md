---
title: LLM Gateway
description: A proxy between your services and model providers that centralizes keys, routing, limits, logging, caching and cost tracking.
difficulty: intermediate
interview: "Five teams call three model providers directly with their own keys, and finance cannot explain a doubled bill. How would you introduce an LLM gateway, and what would you be careful not to break?"
interviewAnswer: "Strong answers describe a single proxy that holds provider keys, tags each request by team and feature for cost tracking, enforces quotas and rate limits, handles retries and fallbacks, and logs requests with PII controls. They also watch the added latency, streaming pass-through, and the risk of a new single point of failure."
buildThis:
  title: Build a small LLM gateway with logging and fallback
  goal: Route model requests from your apps through one local proxy that holds the provider keys, logs every call and falls back on errors.
  steps:
    - Write a FastAPI server with one chat endpoint that accepts an OpenAI-style request plus a caller ID header.
    - "Translate the request to each provider's format (or use LiteLLM for the translation) and keep the provider keys only in the gateway's environment."
    - Log caller, model, input and output tokens, latency and status for every request to a local SQLite table.
    - On a 429 or 5xx from the primary provider, retry once and then send the request to the backup provider, logging which one served it.
  skills:
    - FastAPI
    - Python
    - API design
    - Reliability
  time: a day
  stretch: Add a per-caller token bucket so one client cannot exhaust the shared provider quota.
---

An LLM gateway is a service that sits between your applications and the model providers they call. Instead of every team holding its own API keys and calling providers directly, all traffic goes through one proxy that handles authentication, routing, limits, logging and billing data in one place. Applications usually talk to it through one common API, so switching providers becomes a configuration change. Common options include LiteLLM, Portkey, OpenRouter, Cloudflare AI Gateway and Kong AI Gateway, and many teams start with one of these before building their own.

Teams often add one after a bill nobody can explain. A typical case: several teams call several providers with keys pasted into separate services, the monthly bill jumps, and nobody can say which feature caused it because no request carries a team or feature tag. The culprit turns out to be a batch job retrying failed calls in a tight loop. With a gateway, every request carries a team and feature tag, per-team budgets trigger alerts, and the next runaway job gets throttled before it shows up on an invoice.

Typical responsibilities:

| Concern | What the gateway does |
|---|---|
| Keys and access | Holds provider keys; services get scoped internal tokens |
| [Cost tracking](./cost-tracking.md) | Tags requests by team, feature and model |
| [Rate limits](./rate-limits.md) | Per-team quotas, shared provider limits |
| Reliability | [Retries and timeouts](./retries-and-timeouts.md), [fallback models](./fallback-models.md) |
| Routing | Sends requests to models by rule, as in [model routing](./model-routing.md) |
| [Caching](./caching.md) | Exact-match response caching; semantic caching only with a tuned similarity threshold, since a near match can return the wrong answer |
| [Observability](./observability.md) | Central logs and traces, with [PII redaction](./pii-redaction.md) |

The gateway becomes critical infrastructure, so it has to be built like it. It adds a network hop to every call, which matters for [time to first token](./time-to-first-token.md), and it must pass [streaming](./streaming.md) responses through without buffering them. If it goes down, every LLM feature goes down with it, so it needs redundancy and health checks like any other shared service.

Keep it thin. A gateway that rewrites prompts or adds business logic turns into a bottleneck every team has to queue behind. The parts that belong there are the cross-cutting ones: identity, limits, routing, logging and spend.

_Usage:_

- "Route it through the gateway or finance will never know which feature it was."
- "The gateway was buffering the stream, so TTFT jumped by two seconds."
- "Swapping providers was a config change at the gateway; no service redeploys."
