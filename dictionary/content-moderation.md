---
title: Content Moderation
description: Classifying user inputs and model outputs for harmful or off-policy content such as hate, self-harm, violence or sexual material.
difficulty: intermediate
interview: "Your moderation filter blocks too many harmless medical questions but still misses some abusive ones. How do you tune it?"
interviewAnswer: "A good answer checks both inputs and outputs, uses per-category thresholds instead of one global cutoff, and measures precision and recall on a labeled set of real traffic. It also mentions domain-specific policy, human review for borderline cases, and the latency cost of each check."
buildThis:
  title: Build a two-way content moderation filter
  goal: Screen both user inputs and model replies for harmful content, with a separate threshold per category.
  steps:
    - "Write a Python function that calls OpenAI's moderation endpoint (free) or runs Llama Guard locally and returns per-category scores."
    - Pick the categories you act on, such as hate, self-harm, sexual content and violence, and set a threshold for each.
    - "Wrap your LLM call so the user's input is checked first and a polite refusal is returned if it trips a threshold."
    - "Run the same check on the model's reply before returning it, and replace any flagged reply with a safe fallback."
    - Test with a small labeled set of harmless and harmful messages, including medical questions, and count false positives.
  skills:
    - safety
    - Python
    - classification
    - evals
  time: an afternoon
  stretch: Log flagged inputs to a local CSV file with timestamps for manual review later.
---

Content moderation in an LLM application means checking text, and sometimes images or audio from [multimodal](./multimodal.md) inputs, against a set of harm categories and deciding what to do when something matches. It runs in both directions: on user input, to catch abuse or requests you will not serve, and on model output, to catch anything harmful the model produced despite its training. It is one specific kind of [guardrail](./guardrails.md), focused on harm categories rather than business rules.

The need is easy to underestimate until it bites. A typical case: a language-learning app lets users chat freely with a tutor persona, and users find that the tutor will continue explicit role-play if it is framed as vocabulary practice. The model's built-in safety training reduces this but does not prevent it, and the app has no output check at all. Input checks alone would not have caught it, because each user message looks harmless on its own.

Most teams use a dedicated moderation classifier rather than asking the main model to police itself. Common choices are OpenAI's moderation endpoint, which is free to use, and open-weight safety classifiers such as Llama Guard that you run yourself. Classifiers are fast, cheap, and return per-category scores you can threshold differently for different products. A mental-health support app might route self-harm signals to a crisis flow rather than blocking, while a children's product might block at a much lower threshold than an internal tool.

Choosing thresholds is a trade-off between harm and frustration. Set them too strict and you block legitimate questions about medicine, history or safety, which users experience as the product being broken. Set them too loose and harmful output gets through. Review flagged samples regularly, track false-positive rates alongside catches, and keep labeled examples in your [evals](./evals.md).

Moderation also interacts with [streaming](./streaming.md). If you stream tokens to the user as they are generated, an output check that only runs on the complete response is too late. Options include moderating in chunks, delaying the stream slightly, or retracting a message after the fact, each with its own cost to [latency](./latency.md) and user experience. Moderation also complements [jailbreak](./jailbreak.md) defenses, catching harmful output however it was elicited.

_Usage:_

- "The moderation API flagged a question about chemotherapy dosages as self-harm."
- "We stream with a 200-token buffer so moderation can catch things before they render."
- "Set the violence threshold lower for the kids' app than for the internal tool."
