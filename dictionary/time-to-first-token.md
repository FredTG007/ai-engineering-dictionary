---
title: Time to First Token (TTFT)
description: The delay between sending a request and receiving the first generated token, which sets how responsive an AI feature feels.
difficulty: intermediate
interview: "Users say your chat assistant feels sluggish even though total response time is unchanged since you added a long system prompt and retrieval. What do you measure and fix?"
interviewAnswer: "Look for separating time to first token from total latency, then prefill cost growing with prompt length, retrieval and reranking steps that run before generation, streaming output, prompt caching for shared prefixes, and tracking p50 and p95 TTFT separately."
buildThis:
  title: Build a latency tracker for LLM requests
  goal: Measure and log the time elapsed between sending a prompt and receiving the first generated token.
  steps:
    - Write a Python script that records time.perf_counter() right before sending a streaming request through the OpenAI or Anthropic SDK, or to a local Ollama model.
    - Record a second timestamp at the first streamed event of any kind, and a third at the first chunk that contains visible answer text.
    - Print both delays in milliseconds, so thinking time on reasoning models shows up as the gap between them.
    - Repeat twenty times per prompt and report p50 and p95.
  skills:
    - Python
    - Performance profiling
    - Networking
  time: under an hour
  stretch: Compare TTFT across different input prompt lengths to see how prompt size affects prefill duration.
---

Time to first token is how long it takes from sending a request until the model emits its first piece of output. It covers network time, queueing at the provider, and the prefill phase of [inference](./inference.md), where the model reads the entire prompt before it can write anything. When responses are [streamed](./streaming.md), TTFT is the moment the user stops staring at a spinner.

TTFT is the metric users feel most directly in chat interfaces. A reply that starts after 400 milliseconds and takes six seconds to finish usually feels faster than one that appears all at once after four seconds. That is why it deserves its own dashboard panel, separate from total [latency](./latency.md).

The biggest driver you control is prompt length. Prefill time grows with the number of input [tokens](./tokens.md), so every retrieved document, tool definition and line of conversation history adds delay before the first word. A common pattern is TTFT creeping up over months without any single change looking guilty: the system prompt grows with each incident fix, retrieval goes from three chunks to twelve, and long chats send the full history on every turn. Trimming retrieval and summarizing older turns brings it back down.

Several other factors push TTFT up. Large models take longer to prefill than small ones. Reasoning models may spend seconds thinking before the first visible token, and reasoning is on by default for many frontier models. Track time to the first streamed event separately from time to the first visible answer token, and lower reasoning effort on latency-sensitive routes. Provider queueing spikes at busy times, which shows up as TTFT variance rather than a steady increase. Cold starts on self-hosted endpoints can add many seconds to the first request after a quiet period.

The most effective fixes are shorter prompts and [prompt caching](./prompt-caching.md), which lets the provider skip prefill for a repeated prefix such as a long system prompt. Measure TTFT per route and per model in your [observability](./observability.md) stack, and alert on its p95, not just the average.

_Usage:_

- "TTFT is 3 seconds because we're stuffing twelve chunks into every prompt."
- "Cache the system prompt prefix and measure TTFT again before and after."
- "Users don't care about total time if TTFT is under a second."
