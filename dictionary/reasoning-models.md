---
title: Reasoning Models
description: Models trained to think through a problem in hidden or visible steps before answering, trading time and tokens for accuracy.
difficulty: intermediate
interview: "Switching your claims-analysis step to a reasoning model halved errors, but timeouts and cost per claim jumped. How would you deploy it sensibly?"
interviewAnswer: "Look for thinking tokens billed as output and inflating cost and time to first token, revisiting timeouts, routing only the steps that measurably benefit or tuning effort settings, keeping simple tasks on fast models, and prompting with goals and constraints instead of step-by-step scripts."
buildThis:
  title: Compare thinking off and on for the same model
  goal: Measure how much accuracy, latency and cost change when you turn reasoning on for one model on hard word problems.
  steps:
    - Collect 30 multi-step math or logic word problems with known numeric answers.
    - Call the same model with thinking off and with thinking on (or at low and high reasoning effort), running each problem three times per setting.
    - Log correctness, time to first token, total time, and input, output and reasoning token counts from the usage fields.
    - Print accuracy, median latency and cost per problem for each setting, and list the problems only one setting solved.
  skills:
    - API integration
    - benchmarking
    - evals
  time: an afternoon
  stretch: Read the returned thinking text or summary, where the provider exposes one, for the problems that thinking fixed, and note what changed in the approach.
---

A reasoning model is an [LLM](./llm.md) trained to work through a problem step by step before giving its final answer. Where [chain-of-thought](./chain-of-thought.md) prompting asks an ordinary model to show its working, reasoning models do this by default, generating an extended internal sequence of thinking tokens that may be hidden, summarized, or returned depending on the provider. On most current models from the main providers, reasoning is a mode of the same model rather than a separate product: you switch thinking on or off, or set an effort level, per request.

These models help most on problems with many dependent steps. Multi-step math, code debugging, planning over several constraints, and analysis of long documents with conflicting details all improve noticeably. For example, imagine an insurance-claims assistant that keeps missing exclusions buried in policy clauses. Turning on reasoning for the analysis step can cut its error rate on [evals](./evals.md) substantially, with no prompt changes.

The cost is paid in time and tokens. Thinking tokens are usually billed as output, and a hard question can produce thousands of them before the visible answer starts. In the claims example, [time to first token](./time-to-first-token.md) can jump from under a second to many seconds, and cost per claim can rise several times over. Timeouts tuned for ordinary models then start killing legitimate requests, which is why [retries and timeouts](./retries-and-timeouts.md) need revisiting when you adopt one.

Reasoning models are often unnecessary for simple tasks. Classification, short extraction, rewriting, and casual chat rarely benefit, and extra thinking can even cause the model to overcomplicate an easy answer. A sensible pattern is [model routing](./model-routing.md): send straightforward requests to a fast model with thinking off and reserve thinking, or higher effort settings, for the steps that measurably need them.

Prompting them is a little different. Detailed step-by-step instructions that helped older models can interfere with the model's own reasoning; stating the goal, constraints, and expected output format clearly tends to work better. In an agent, reasoning models are often used for the [planning](./planning.md) step while cheaper models execute the individual tool calls.

_Usage:_

- "Only the underwriting step needs the reasoning model; the rest can stay on the fast one."
- "First token is fifteen seconds now. Bump the timeout or lower the thinking effort."
- "Strip the 'think step by step' line from the prompt; it already does that."
