---
title: Chain-of-Thought
description: Prompting a model to work through intermediate reasoning steps before giving a final answer, which often improves accuracy.
difficulty: intermediate
interview: "Asking the model to reason step by step lifted accuracy on your insurance eligibility checks, but latency and cost rose. How do you decide whether to keep it?"
interviewAnswer: "Weighs the accuracy gain on an eval set against extra output tokens, cost and p95 latency. Considers reasoning only on hard cases via routing, hiding or discarding the reasoning from users, and that the stated steps do not always reflect what the model actually did."
buildThis:
  title: Compare standard and step-by-step prompts
  goal: Test how forcing an LLM to explain its reasoning affects math or logic puzzle accuracy.
  steps:
    - Write 50 or more multi-condition cases with known answers, such as eligibility rules with three or four conditions each.
    - Pick a small model without a reasoning mode, or turn thinking off, so the comparison is not already saturated.
    - "Run every case three times with a direct-answer prompt and three times with 'Check each condition on its own line, then answer', parsing only the final answer."
    - Compare accuracy, output tokens and latency for both prompts in one table.
  skills:
    - Prompt engineering
    - Evaluation
    - Python
  time: an afternoon
  stretch: Have a second model grade whether each written step is valid, and count cases where the final answer is right but a step is wrong.
---

Chain-of-thought is the practice of having a model write out its reasoning before committing to an answer. The name comes from Wei et al. (2022), who showed it with worked examples in the prompt; the zero-shot form, "Let's think step by step", is from Kojima et al. (2022). You either ask for it directly ("think step by step, then give the answer") or show it in [few-shot](./few-shot-prompting.md) examples. Because the model generates [tokens](./tokens.md) one at a time, writing the intermediate steps gives it more computation to spend on the problem, and later tokens can build on earlier ones.

It helps most on tasks that need several dependent steps. Arithmetic, logic puzzles, multi-condition eligibility checks and deciding which tool to call next all benefit. A typical case: a claims triage model approves claims that fail one of four policy conditions, because it judges the claim as a whole. Asking it to check each condition explicitly, one per line, before deciding usually cuts that kind of error sharply.

The reasoning text has costs and risks. It adds output tokens, which raises both the bill and [latency](./latency.md), and users usually should not see it. Separate the reasoning from the final answer with clear markers or [structured output](./structured-output.md) fields so your code can strip it. Also remember the written reasoning is not guaranteed to be a faithful trace of how the model reached its answer; it can look convincing and still be wrong, so evaluate the final output rather than trusting the explanation.

Simple tasks rarely need it. Classification, extraction and short rewrites often perform the same without reasoning, and adding it just slows them down. Measure with [evals](./evals.md) before turning it on everywhere.

Many current models have a reasoning or extended thinking mode (see [reasoning models](./reasoning-models.md)) that does this internally, producing thinking before the visible reply. With that mode on, asking for explicit step-by-step text is usually redundant, and the main control becomes the reasoning effort or thinking budget you allow.

_Usage:_

- "Add chain-of-thought to the eligibility check, it keeps skipping a condition."
- "Put the reasoning in a scratchpad field and only show the answer."
- "CoT doubled our p95, so we only use it on the hard route."
