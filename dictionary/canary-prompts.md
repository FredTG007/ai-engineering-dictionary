---
title: Canary Prompts
description: Fixed probe prompts sent through the live system on a schedule, with alerts when their outputs change, to catch regressions early.
difficulty: intermediate
interview: "A config change in your LLM gateway broke JSON output for part of your traffic, and nobody noticed for a week because every request returned 200. How would you detect this kind of change within minutes next time?"
interviewAnswer: "A good answer sends a small fixed set of prompts through the real production path on a schedule and checks each output with deterministic assertions, using a similarity threshold over repeated runs for free text rather than exact-match hashes, since hosted models are not bit-for-bit deterministic. It ties a tripped canary to an action: paging someone, rolling back the change, or routing to a fallback."
buildThis:
  title: Run a canary probe against your LLM endpoint every hour
  goal: Detect an upstream change by checking a fixed set of probe outputs against assertions and a stored baseline.
  steps:
    - Write ten prompts with checkable expectations, such as a JSON shape, a required key, a fixed classification label, or a refusal on a probe that should be refused.
    - Record a baseline run, setting temperature to zero only if your model accepts it, and save each output with the assertions it passes.
    - Schedule the probes with cron or a scheduled GitHub Actions workflow; fail a probe on a broken assertion, or when three repeated runs of a free-text probe all fall below an embedding-similarity threshold against the baseline.
    - Post to a Slack or Discord webhook when any probe fails, including the prompt, the output and the failed check.
  skills:
    - Monitoring
    - Assertions
    - Scheduling
    - Python
  time: an afternoon
  stretch: Lower the max output tokens in your client config so long answers get cut off, and confirm the canary fires within one scheduled run.
---

Canary prompts are a fixed set of probe requests sent through the production path on a schedule, with each output checked against expectations and a recorded baseline. The name borrows from the canary in a coal mine: they are not real traffic, they are cheap to run, and when they change you know something upstream has changed before users tell you. The same practice is also called synthetic monitoring or probe prompts. The thing that changed can be a provider's model update, a prompt edit that slipped through, a broken retrieval index, or a config change in a [gateway](./llm-gateway.md).

Do not confuse them with two other uses of "canary" in this field. A canary release sends a small share of real traffic to a new version before a full rollout. A canary token is a secret string planted in a prompt or document so you can detect when it leaks or gets echoed back. Canary prompts are neither: they are fixed, synthetic requests that watch a live system.

Config changes are a common trigger. For example, imagine an extraction service behind a shared gateway, where another team lowers the default max output tokens to cut costs. Long documents now produce JSON that stops mid-object, the parser drops those records, and every request still returns 200, so no dashboard moves. A canary set of ten fixed extraction prompts, including one long document, with a schema assertion on each, would flag the change within one cycle instead of when a downstream report looks wrong.

Good canaries have checkable expectations. Check them with [assertions](./assertion-based-evals.md): the output parses, a key is present, a classification label matches, a refusal fires on a probe that should be refused. Set temperature to zero where the model accepts it, but do not rely on it: hosted APIs are not bit-for-bit deterministic even at zero, and current Claude models and OpenAI reasoning models reject the parameter outright. So never alert on an exact-hash mismatch for free text. Compare free-text probes against the baseline with an embedding similarity threshold, and alert only when several repeated runs fall below it. Keep the set small, roughly 10 to 30 prompts, so the cost is negligible and the alert is readable.

| Signal | Offline [regression evals](./regression-evals.md) | Canary prompts |
| --- | --- | --- |
| When it runs | Before a release | Continuously in production |
| What it catches | Your changes | Changes you did not make or did not test |
| Size | Hundreds of cases | A handful of probes |

Canaries sit between [online and offline evals](./online-vs-offline-evals.md). They run against the live stack, which gives them the production prompt, model, index and config, but they use fixed inputs, which keeps the outputs comparable over time. That makes them an early detector for [drift](./drift.md) in the system itself rather than in user behavior.

Wire the alert to an action. A tripped canary should page someone, roll back the last config or prompt change, or route traffic to a [fallback model](./fallback-models.md) until a person has looked. Log canary results alongside your [observability](./observability.md) data so the moment of change lines up with everything else you can see.

_Usage:_

- "Canary four started failing the schema check right after the gateway deploy."
- "Don't hash the outputs, they won't match byte for byte. Assert on the shape."
