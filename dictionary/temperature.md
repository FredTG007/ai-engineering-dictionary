---
title: Temperature
description: A sampling setting that controls how random a model's word choices are; low values are focused, high values more varied.
difficulty: beginner
interview: "Your extraction pipeline returns different field values for the same document on repeated runs. How do you think about temperature here?"
interviewAnswer: "A good answer explains that temperature scales the randomness of token sampling and that zero or near-zero suits extraction where the model allows it. It notes that many current frontier models reject the parameter, that low temperature does not guarantee determinism, and that structured output, validation and lower reasoning effort carry most of the consistency work."
buildThis:
  title: Build a temperature comparison sweep
  goal: Generate the same prompt at several temperature settings and measure how much the outputs vary.
  steps:
    - Pick a model that still accepts temperature, such as a small local model through Ollama (for example Llama 3.2 3B or Qwen2.5 3B), or an API model whose docs list the parameter.
    - "Write a Python script that sends one creative prompt and one extraction prompt five times each at every setting from 0.0 to the provider's maximum (1.0 on Anthropic where accepted, 2.0 on OpenAI and Gemini; 2.0 is a sensible top end for Ollama) in steps of 0.25."
    - Print the responses for each setting side by side and count how many distinct outputs each setting produced.
    - Note where the extraction prompt starts returning different field values and where the creative prompt turns incoherent.
  skills:
    - Python
    - Ollama
    - Sampling
  time: under an hour
  stretch: Calculate and plot the embedding distance between outputs at each temperature.
---

Temperature is a parameter that controls how much randomness goes into choosing each next token. At every step the model produces a probability for every possible next [token](./tokens.md). Temperature reshapes that distribution before sampling: low values sharpen it so the most likely token almost always wins, high values flatten it so less likely tokens get picked more often.

Whether you can set it depends on the model. Many current frontier models no longer accept a temperature setting and return an error if you send one: OpenAI's [reasoning models](./reasoning-models.md) (the o-series and GPT-5 reasoning models) and Anthropic's Claude models from Opus 4.7 onward fix sampling and give you effort or thinking controls instead. On those models, consistency comes from [structured output](./structured-output.md), validation and lower reasoning effort. Temperature is still a live control on open-weights models you serve yourself and on many older or smaller hosted models. Ranges differ too: Anthropic accepts 0 to 1 where the parameter is supported, OpenAI and Gemini 0 to 2.

Where it is available, it is a dial between consistency and variety. Near zero, the same prompt tends to give the same answer, which suits extraction and classification. Around 0.7 to 1.0, outputs vary more, which can help brainstorming or creative copy. Much above 1.0, text becomes erratic quickly.

| Temperature | Typical use | Risk |
| --- | --- | --- |
| 0 - 0.2 | Extraction, classification, JSON | Repetitive phrasing |
| 0.3 - 0.7 | Chat, summaries, support replies | Mild variation between runs |
| 0.8 - 1.2 | Brainstorming, marketing drafts | More factual slips and drift |

A frequent production symptom is flaky behavior that nobody can reproduce. For example, an extraction pipeline on a model that accepts temperature might return invalid JSON a few percent of the time because temperature was left at the API default of 1.0. Lowering it, together with schema-enforced output, removes most of those failures and makes [evals](./evals.md) stable enough to compare prompt versions.

Low temperature does not make a model correct. It makes it consistent, which includes being consistently wrong. It also does not guarantee identical outputs, since some serving stacks are not fully deterministic. If a model produces a [hallucination](./hallucination.md) at temperature 0, the fix is better context or [grounding](./grounding.md).

Temperature interacts with [top-p sampling](./top-p-sampling.md), which trims the candidate list instead of reshaping it. Where both are accepted, most providers recommend adjusting one and leaving the other at its default. Check the model's documentation before sending either, because on many current models the request fails.

_Usage:_

- "Set temperature to zero for the extractor on the local model, we want boring and repeatable."
- "The new model rejects temperature, so we're relying on the JSON schema and validation for consistency."
- "Temperature won't fix a hallucination, the doc just isn't in context."
