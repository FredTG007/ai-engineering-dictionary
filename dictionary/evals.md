---
title: Evals
description: Repeatable tests that score an LLM system's outputs against expectations so you can tell whether a change helped or hurt.
difficulty: beginner
interview: "An engineer made the bot friendlier, spot-checked five chats and shipped, and a week later replies were missing order numbers. What process would have caught this?"
interviewAnswer: "Look for a fixed, representative dataset scored automatically on every change, with scoring chosen per task (programmatic checks, reference similarity, LLM-as-judge, human review). Strong answers also measure components separately, run the suite in CI, and add production failures as new cases."
buildThis:
  title: Write unit tests for a prompt template
  goal: Build a small automated suite that runs a prompt over fixed inputs and checks the outputs with programmatic assertions.
  steps:
    - Write 20 test cases as a list of inputs, each with the checks its output must pass (contains an order number, valid JSON, under 80 words).
    - Send each input through your prompt template with one API call per case, using a pinned model version.
    - "Express the checks as pytest tests (or use promptfoo's YAML assertions) and print a pass rate per check."
    - Change one line of the prompt, rerun the suite, and compare the pass rates with the first run.
  skills:
    - testing
    - assertions
    - Python
  time: an afternoon
  stretch: Add an LLM-as-judge check with a one-line rubric for tone, and compare its verdicts with your own on ten outputs.
---

Evals are repeatable tests that run an LLM system over a fixed set of inputs and score the outputs, so that you can compare one version of the system against another with numbers rather than impressions. They play the role unit and integration tests play in ordinary software, adapted for outputs that are probabilistic and often free-form.

Teams usually start writing evals after a change that looked good and was not. A familiar pattern: an engineer tweaks the [system prompt](./system-prompt.md) to make answers friendlier, spot-checks five conversations, and ships. A week later support tickets show the bot has stopped including order numbers in many of its replies. Five hand-picked examples cannot catch a pattern that only shows up across real traffic.

An eval has three parts: inputs, a way to run the system, and a way to score the result. Inputs often come from a [golden dataset](./golden-dataset.md) of curated cases. Scoring varies by task:

| Scoring method | Good for | Weakness |
|---|---|---|
| Exact or programmatic match ([assertion-based evals](./assertion-based-evals.md)) | Classification, extraction, [structured output](./structured-output.md) | Cannot judge open-ended text |
| Reference similarity | Short factual answers | Penalizes valid rewordings |
| [LLM-as-judge](./llm-as-judge.md) | Tone, helpfulness, groundedness | Needs its own calibration |
| Human review | Final say on subtle quality | Slow and expensive |

Good evals measure the parts separately. In a [retrieval-augmented generation (RAG)](./rag.md) system, score retrieval (was the right document found?) independently from generation (was the answer correct and supported?). In an agent, score whether the right tool was chosen separately from whether the final answer was right. When a number drops, this tells you where to look.

Evals only help if they run often. Wire them into CI so prompt and model changes are checked before merge, which is the basis of [regression evals](./regression-evals.md). Keep the suite fast enough that people do not skip it, and keep adding cases from production failures that [error analysis](./error-analysis.md) turns up, grouped into a [failure taxonomy](./failure-taxonomy.md) so the suite covers the modes that matter. An eval suite that has not grown in three months is probably measuring last quarter's problems.

_Usage:_

- "What did the evals say? Don't tell me it 'feels better.'"
- "Retrieval score is flat, generation dropped four points. It's the new prompt."
- "Add that ticket to the eval set so we never ship this bug again."
