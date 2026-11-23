---
title: Model Routing
description: Sending each request to the model best suited to it, so easy tasks use cheap fast models and hard ones get stronger models.
difficulty: intermediate
interview: "Most of your traffic is simple FAQ questions, yet every request goes to your most expensive model. How would you design a router, and how would you know it works?"
interviewAnswer: "A good answer routes by rules or a small classifier, sends easy requests to a cheap fast model and escalates hard or low-confidence ones. It measures quality per route on an eval set, cost and latency savings and misroute rates, and keeps fallbacks separate for provider failures."
buildThis:
  title: Build a cost-aware model router
  goal: "Send simple queries to a small model and complex ones to a strong model, escalating when the small model's answer fails a check."
  steps:
    - Write 40 mixed test queries and define simple-versus-complex rules (length, keywords, whether tools are needed).
    - Send simple queries to a small model (local Ollama or a cheap API tier) and complex ones to a strong model.
    - "Escalate to the strong model when a validator rejects the small model's answer, such as invalid JSON or a missing required field (a cascade)."
    - Log the route, model, tokens and cost for every query, and compare total cost and quality against sending everything to the strong model.
  skills:
    - Routing
    - Heuristics
    - Cost optimization
    - Evals
  time: an afternoon
  stretch: Replace the rules with a small classifier trained on your logged routes, and measure how often it misroutes compared with the rules.
---

Model routing is the practice of choosing which model handles a request based on what the request needs. Instead of sending everything to one large model, a router inspects each call and directs it to a small, cheap model, a large capable model, or a specialist, depending on difficulty, task type, or customer tier. It is primarily a cost and [latency](./latency.md) tool, not a reliability mechanism.

Teams usually start routing when the bill is dominated by work that did not need a frontier model. A typical case: an internal assistant sends every message, including "thanks" and "what's the status of ticket 4821", to the most expensive model available, and a review of the logs shows that most of the traffic is simple lookups or small talk. Routing those to a small model cuts spend substantially, and the median response gets faster because the small model generates tokens more quickly.

Routers come in a few shapes, and simpler is usually better. Rule-based routing uses obvious signals: the endpoint called, the length of the input, whether tools are required, or the user's plan. Classifier-based routing runs a cheap model or a lightweight classifier that labels each request as easy or hard before dispatch. Cascade routing tries the small model first and escalates if a confidence check or a validator rejects the answer. Each step up adds complexity and its own failure modes, so start with rules and only add a classifier when the rules clearly miss.

Build evals per route. A router that misjudges difficulty sends hard questions to a weak model, and users experience that as random drops in quality, which is hard to debug. Score each route with [evals](./evals.md) on a [golden dataset](./golden-dataset.md) that covers each category, and log the chosen model on every request in your [tracing](./tracing.md) so you can slice quality and cost by route. [LLM-as-judge](./llm-as-judge.md) scoring on sampled production traffic is a practical way to catch misroutes.

Routing is related to, but distinct from, [fallback models](./fallback-models.md). Routing picks a model before the call based on the request; fallbacks switch models after a failure. Many systems use both: a router chooses the primary for each request, and a fallback chain sits behind it for outages.

_Usage:_

- "Route anything without tool calls to the small model and see if CSAT moves."
- "The router sent a contract-review question to the cheap tier, that's where the bad answer came from."
- "Log the route on every trace so we can compare cost per category."
