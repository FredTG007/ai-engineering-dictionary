---
title: Batching
description: Grouping multiple requests so they are processed together, raising hardware efficiency or lowering cost at the expense of latency.
difficulty: advanced
interview: "Your self-hosted model serves one user fast, but queues grow to minutes once a dozen users arrive. Why, and how would you tune serving to hit a p95 target?"
interviewAnswer: "A strong answer explains that decode is memory-bound, so one sequence at a time leaves GPU compute idle, and that continuous batching raises throughput at the cost of per-request latency and time to first token. It should mention KV cache memory as the limit on concurrency, capping concurrent sequences to hold p95, and keeping provider batch APIs off interactive paths."
buildThis:
  title: Send requests concurrently, then through a batch API
  goal: Run the same fifty-item job three ways and compare wall-clock time and cost.
  steps:
    - Create a JSONL file of fifty short text classification tasks with known labels.
    - "Send them one at a time, then concurrently with `asyncio` and a semaphore capped at ten, and record wall-clock time for each run."
    - Handle 429 rate-limit errors with exponential backoff and jitter so the concurrent run finishes cleanly.
    - Convert the same tasks into a batch file for the OpenAI or Anthropic Message Batches API, submit it, poll until it completes, and compare cost and turnaround with the two synchronous runs.
  skills:
    - Async Python
    - Batch APIs
    - Rate limits
    - Cost analysis
  time: an afternoon
  stretch: Serve a small open-weight model with vLLM on a rented GPU and measure tokens per second at 1, 8 and 32 concurrent requests to see server-side batching at work.
---

Batching means processing several requests together instead of one at a time. In LLM systems the word covers two related ideas: server-side batching, where an inference engine runs many users' requests through the GPU in the same forward pass, and provider batch APIs, where you submit a large set of offline jobs for cheaper, slower processing. Both trade some per-request latency for much better efficiency. Sending many requests in parallel from your own code is concurrency, which is useful but is neither of these.

Server-side batching is what makes self-hosted models cost-effective. A GPU generating tokens for a single request spends most of its time waiting on memory, leaving compute idle. Picture a self-hosted model served one request at a time: a single user gets decent speed, but [throughput](./throughput.md) collapses as soon as a dozen users arrive, and queues grow to minutes. Continuous batching, where new requests join the running batch as soon as others finish, typically raises total tokens per second several-fold on the same hardware. Engines such as vLLM and TGI do this by default.

Batch size is a direct trade-off between throughput and [latency](./latency.md). Larger batches use the GPU more fully, but each request shares compute with more neighbors, so individual responses slow down and [time to first token](./time-to-first-token.md) rises under load. Batches are also bounded by memory, since every sequence in the batch needs space in the [KV cache](./kv-cache.md). Serving configurations usually cap concurrent sequences to keep p95 latency within a target.

Provider batch APIs suit work that does not need an immediate answer. Nightly classification, backfilling [embeddings](./embeddings.md), running large [evals](./evals.md), and bulk summarization can be submitted as a file of requests. OpenAI and Anthropic return results within a 24-hour window, usually much sooner, at about half the synchronous price. Batch jobs also typically draw from a separate quota, which keeps them from competing with interactive traffic for [rate limits](./rate-limits.md).

The main mistake is batching work that users are waiting on. A report generator moved to a batch API to save money would leave users who clicked "generate" waiting up to an hour. Keep interactive paths on synchronous calls, and move only genuinely asynchronous jobs to batch processing.

_Usage:_

- "Send the reindex through the batch API, it's half price and nobody's waiting on it."
- "Continuous batching tripled tokens per second, but p95 went up, so cap the batch size."
- "Don't batch the chat endpoint; people are staring at a spinner."
