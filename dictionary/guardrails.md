---
title: Guardrails
description: Checks placed around an LLM's inputs and outputs to block, fix or flag content and actions that break your rules.
difficulty: beginner
interview: "Your support bot promised a customer a delivery date despite a system prompt telling it never to. What guardrails would you add and where in the request path?"
interviewAnswer: "A good answer explains why prompt instructions are not enforcement, then covers input and output checks that block, rewrite or escalate, layering cheap rule and schema checks before classifiers or LLM judges, latency and false-positive costs, and how streaming affects when output can be checked."
buildThis:
  title: Build an input and output guardrail pipeline
  goal: Wrap a chatbot with layered input and output checks and measure what each layer catches and wrongly blocks.
  steps:
    - Write rule checks for what rules do well, such as card numbers, email addresses, a blocklist of terms and a length limit.
    - "Add a classifier on input and output, such as Llama Guard or Prompt Guard run locally, or a provider moderation endpoint like OpenAI's free Moderation API."
    - Wrap your main model call in a pipeline that runs the input checks before it and the output checks after it, returning a short refusal when one trips.
    - Run 30 test messages (normal, borderline and hostile) through it and count catches and false positives per layer.
  skills:
    - Guardrails
    - Safety
    - Content moderation
    - Python
  time: an afternoon
  stretch: "Log every blocked input and output with the layer that blocked it to a local SQLite database and review a week's worth for false positives."
---

Guardrails are the checks you wrap around a model call to enforce rules the model itself cannot be trusted to follow every time. They run on the way in, inspecting user input and retrieved context, and on the way out, with [output filtering](./output-filtering.md) of the model's response or proposed action before it reaches a user or a system. For agents, [allowlisting](./allowlisting.md) the tools and destinations each task may touch is the same idea applied to actions. A guardrail can block, rewrite, redact, retry or escalate.

The need comes from the fact that instructions in a [system prompt](./system-prompt.md) are suggestions, not constraints. A typical case: a retail chatbot has a clear instruction never to promise delivery dates, yet under pressure from an insistent customer it says an order will "definitely arrive Friday", and the company has to decide whether to honor it. An output check that flags date commitments catches that regardless of what the model decided to do.

Guardrails come in several flavors, and most production systems combine them:

| Type | Example | Typical cost |
|---|---|---|
| Rule-based | Regex for card numbers, blocklists, length limits | Microseconds |
| Schema | Validating [structured output](./structured-output.md) against a JSON schema | Milliseconds |
| Classifier | A small model such as Llama Guard or Prompt Guard, or a moderation endpoint such as OpenAI's Moderation API | Tens of milliseconds |
| LLM check | A second model judging policy compliance | Hundreds of milliseconds |

Frameworks such as NeMo Guardrails and Guardrails AI package several of these layers so you do not have to wire each one yourself.

Every guardrail adds [latency](./latency.md) and a chance of false positives, so be deliberate. Run cheap deterministic checks first and reserve LLM-based checks for higher-risk paths. When a streaming response is involved, decide whether you check chunks as they arrive or buffer the whole answer, because a violation discovered after the text is on screen is too late.

Guardrails miss things, so treat them as one layer among several. They work alongside [prompt injection](./prompt-injection.md) defenses, [PII redaction](./pii-redaction.md) and [content moderation](./content-moderation.md), and they need testing as much as the model does, ideally through regular [red teaming](./red-teaming.md).

_Usage:_

- "The output guardrail caught it; the model really did try to quote an internal price list."
- "Our guardrails added 400 milliseconds, so we moved the LLM check off the hot path."
- "False positives are up; the profanity filter is blocking anyone named Dick."
