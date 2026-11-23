---
title: LLM-as-Judge
description: Using a language model with a scoring rubric to grade another model's outputs when exact-match checks are not possible.
difficulty: intermediate
interview: "You want to replace manual review of chatbot answers with an LLM judge. How would you make sure its scores can be trusted?"
interviewAnswer: "A good answer calibrates the judge against human-labeled examples and measures agreement, uses a clear rubric with specific criteria, and checks for position, length and self-preference bias. It also weighs pairwise versus absolute scoring and plans periodic hand re-audits of samples."
buildThis:
  title: Build an LLM-as-judge evaluation pipeline
  goal: Grade fifty model outputs against a rubric with a judge model and check how far its verdicts agree with yours.
  steps:
    - Gather fifty prompt-response pairs from a task that needs qualitative grading, such as summaries or support replies.
    - Write a judge prompt with a narrow rubric (one question, defined pass/fail labels, a short reason before the verdict) and a JSON output schema.
    - Send each pair to a current mid-tier model from a different family than the one being graded, such as Claude Haiku 4.5 or GPT-5 mini, and pin the model version.
    - "Label 30 of the pairs yourself and report the judge's agreement rate, then read every disagreement."
  skills:
    - Python
    - Evals
    - Rubric design
    - JSON
  time: an afternoon
  stretch: Run the judge three times on every pair and measure how often its verdict flips.
---

LLM-as-judge is the technique of using a language model to grade outputs from your system, guided by a rubric, when a simple programmatic check cannot decide whether an answer is good. It makes it possible to score qualities like correctness of a free-form answer, tone, completeness or groundedness across thousands of cases without a human reading each one.

It fills a gap that every team hits. Exact-match scoring works for classification, but for a support reply there are many correct phrasings and many subtly wrong ones. A string-similarity metric, for example, will rate a reply as highly similar to the reference even when it says "you are eligible" where the reference says "you are not eligible." A judge model asked the specific question "does the answer reach the same eligibility conclusion as the reference?" catches that.

Good judges are narrow and explicit, which is mostly a matter of [rubric design](./rubric-design.md). A prompt that asks "rate this answer from 1 to 10" produces noisy, inflated scores. Prompts that work better ask one question at a time, define each label, require a short justification before the verdict, and return [structured output](./structured-output.md) such as `{"supported": false, "reason": "..."}`. Binary or three-level scales are easier to calibrate than wide numeric ranges.

Judges have known biases that you need to control for:

- **Position bias:** in [pairwise comparisons](./pairwise-evals.md), preferring whichever answer comes first. Swap the order and average.
- **Length bias:** favoring longer answers regardless of quality.
- **Self-preference:** rating outputs from the same model family more kindly.
- **Leniency:** passing answers that sound confident.

A judge is itself a model you have to evaluate. Before trusting it, have humans label a sample of a hundred or so cases and measure how often the judge agrees. Re-check that agreement when you change the judge prompt or model, and pin the judge model version. Set [temperature](./temperature.md) low where the model allows it; several current models, including OpenAI's reasoning models and recent Claude models, fix sampling and reject the parameter, so run the judge more than once on borderline cases instead. Used this way, an LLM judge becomes a dependable scorer inside your [evals](./evals.md), and it is especially useful for checking [grounding](./grounding.md) in [RAG](./rag.md) outputs.

_Usage:_

- "The judge agreed with our human labels 88 percent of the time. Good enough for CI."
- "Swap the A/B order. I think the judge just likes whichever answer it sees first."
- "Make it output pass/fail with a reason, not a score out of ten."
