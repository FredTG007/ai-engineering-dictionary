---
title: Regression Evals
description: Evals run automatically on every change to catch cases where something that used to work stops working.
difficulty: intermediate
interview: "A prompt change to make answers concise also dropped a required medical disclaimer, and nobody noticed for two weeks. How would you design a suite to block that at merge time?"
interviewAnswer: "A good answer builds a CI suite from past bugs, compliance cases and key intents with clear pass conditions, handles non-determinism with repeats, pass rates and low temperature where the model allows it, comparing per-category scores to a baseline, and tying results to prompt and model versions."
buildThis:
  title: Set up automated regression evals for prompt updates
  goal: Build a CI-style eval script that prevents prompt updates from breaking previously passing test cases.
  steps:
    - Create a JSONL file of 30 or more cases drawn from past bugs and must-keep behaviors, each tagged with a category and a pass condition.
    - Write a Python script that runs the current prompt against every case three times.
    - Score with code assertions (required phrases, regex, JSON schema) where possible and an LLM-as-judge with a yes/no rubric only where needed.
    - Store the pass rate per category as a baseline, and exit non-zero only if a category drops more than a set margin below it.
  skills:
    - evals
    - CI/CD
    - Python
  time: an afternoon
  stretch: Hook the script into a GitHub Action so it automatically runs and comments on pull requests that modify prompt files.
---

Regression evals are evals that run automatically whenever the system changes, with the specific job of catching anything that used to work and no longer does. They are the LLM equivalent of a regression test suite in CI: less about measuring overall quality and more about guarding what you have already fixed.

The need is driven by how changes interact in LLM systems. A small edit meant to fix one behavior often breaks another. For example, a line added to the [system prompt](./system-prompt.md) telling the model to be concise can fix rambling answers and also make the model drop the safety disclaimer required on medical questions. Nobody notices, because nobody looks at medical questions while testing conciseness.

A regression suite is built from cases you already care about. It typically draws from a [golden dataset](./golden-dataset.md), with priority given to past bugs, compliance-critical behaviors and high-traffic intents. Each case needs a clear pass or fail condition, scored by code where possible and by an [LLM-as-judge](./llm-as-judge.md) where not.

| Trigger | What to run |
|---|---|
| Prompt edit | Full regression suite |
| Model or provider upgrade | Full suite, plus a manual review of diffs |
| Retrieval or chunking change | Retrieval-focused cases and end-to-end answers |
| Tool or schema change | Agent and tool-selection cases |

Non-determinism makes regression checks noisier than ordinary tests. A case that passes 9 times out of 10 will eventually fail on a change that had nothing to do with it. Set [temperature](./temperature.md) low for eval runs where the model allows it (otherwise rely on repeats), repeat flaky cases several times and use pass rates, and compare against the baseline's score rather than demanding 100 percent. A threshold like "no category drops more than two points" is more practical than "every case passes."

Make the suite cheap enough to run on every pull request, and keep a larger nightly run for depth. For changes that happen without a pull request, such as a provider updating a model, [canary prompts](./canary-prompts.md) in live traffic fill the gap. Pair it with [prompt versioning](./prompt-versioning.md) so every result is tied to the exact prompt and model that produced it. When a regression slips through anyway, add that case to the suite the same day.

_Usage:_

- "The concise-mode PR failed regression on the medical disclaimer cases."
- "That one's flaky; it passes seven of ten on main too. Look at the category score."
- "We bumped the model version and three extraction cases regressed. Blocking the upgrade."
