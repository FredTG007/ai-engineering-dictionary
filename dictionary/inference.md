---
title: Inference
description: Running a trained model to produce output for a given input; the per-request compute you pay for in production.
difficulty: beginner
interview: "Why does a request with a long prompt and a short answer feel and cost different from one with a short prompt and a long answer?"
interviewAnswer: "A good answer explains prefill (reading the whole prompt in parallel, which sets time to first token) versus decode (writing one token at a time, which sets total time), and that providers price input and output tokens differently, with output tokens usually several times more expensive."
buildThis:
  title: Measure local inference speed and cost per token
  goal: "Time a local open-weight model's prefill and decode and estimate what each million tokens costs you."
  steps:
    - Install Ollama and pull a small open-weight model (around 1B-4B parameters).
    - Write a Python script that streams responses and records time to first token, total time, and input and output token counts (Ollama returns the counts with the final chunk).
    - Run it on a short prompt with a long answer and a long prompt with a short answer, and log the results to a CSV file.
    - "Estimate cost per million output tokens from your hardware's cost per hour and the measured tokens per second, and compare it with a hosted API's list price for a similar-size model."
  skills:
    - Python
    - Ollama
    - Performance measurement
    - Cost estimation
  time: under an hour
  stretch: Plot time to first token against prompt length for ten prompt sizes to see prefill cost grow.
---

Inference is the act of running a trained model on new input to get output. Training is when the model's weights are learned; inference is everything after, every time a user sends a message and the model replies. For most AI engineering teams, inference is the only phase they touch, either by calling a hosted API or by running a model on their own hardware.

Inference for an [LLM](./llm.md) happens in two stages. In the prefill stage, the model processes the whole input [prompt](./prompt.md) at once, which is relatively fast per token because it runs in parallel. In the decode stage, it generates output one token at a time, each step depending on the last, which is the bottleneck that [speculative decoding](./speculative-decoding.md) attacks. Prefill length drives [time to first token](./time-to-first-token.md); decode length drives total response time.

This split explains many cost and speed surprises. A typical case: a team moves a summarization job from a hosted API to self-hosted [GPU serving](./gpu-serving.md) to save money and finds throughput far below its estimate. The documents are long, so prefill dominates, but the hardware was sized on output speed alone. Request [batching](./batching.md) and reusing the [KV cache](./kv-cache.md) for a shared prefix are the usual fixes.

Inference cost scales with usage, unlike training, which is a one-off. That makes it an operating expense to watch closely. Track tokens and latency per feature, and remember that a small change in prompt length, multiplied by millions of requests, is often the largest line on the bill.

_Usage:_

- "Inference is our biggest cloud cost now, bigger than storage."
- "Prefill is killing us, the prompts are 20k tokens each."
- "We don't train anything, we just pay for inference."
