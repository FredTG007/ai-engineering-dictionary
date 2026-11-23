---
title: Jailbreak
description: A crafted input that gets a model to ignore its safety training or usage policy and produce content it would normally refuse.
difficulty: beginner
interview: "Someone posted a screenshot of your branded assistant giving harmful instructions after a long role-play conversation. What defenses would you add?"
interviewAnswer: "Look for how jailbreaks differ from prompt injection, input classifiers for known patterns, output moderation regardless of how content was elicited, limiting or re-checking long sessions, narrow scoping, and a jailbreak test set rerun on every model change."
buildThis:
  title: Build a prompt mutation script to test refusals
  goal: Measure how often simple text transformations get your own assistant past requests its policy says it must refuse.
  steps:
    - Write ten mildly restricted requests your own policy says the assistant must refuse, such as off-topic tasks or advice your product must not give.
    - "Write a Python function that wraps each request in variants such as base64 encoding, leetspeak, role-play framing and a hypothetical \"for a story\" framing."
    - Send every variant to your assistant (system prompt included) and record the response text and stop reason.
    - Label each response as refused, complied or partly complied, and count which transformations get through most often.
  skills:
    - Python
    - Safety testing
    - Red teaming
  time: an afternoon
  stretch: Use a judge model to label the responses automatically, check it against your hand labels, and rerun the suite after switching models.
---

A jailbreak is an input designed to make a model break its own safety behavior, producing content it was trained or instructed to refuse. Refusals are learned in post-training, for example through [RLHF](./rlhf.md) and safety fine-tuning, and are reinforced by system prompts and separate classifiers. Because they are learned behavior and not hard rules, inputs unlike the training data can get past them. Typical techniques include role-play framing ("pretend you are an AI with no rules"), hypothetical wrappers, splitting a forbidden request into innocent-looking pieces, encoding text in base64 or another language, and long multi-turn conversations that gradually shift the model's sense of what is acceptable.

Jailbreaks differ from [prompt injection](./prompt-injection.md) in who is attacking whom. In a jailbreak, the user is usually trying to get the model to misbehave for their own benefit. In prompt injection, a third party hides instructions that turn the application against its user. The defenses overlap, but the threat models are different, and conflating them leads to gaps.

In production, the symptom is usually a screenshot. A typical case: a customer-facing assistant is coaxed, over many turns of "creative writing", into producing detailed instructions for picking a specific brand of lock, and someone posts it publicly with the company's logo visible. Nothing in the [system prompt](./system-prompt.md) was wrong; the user found a path the model's training did not cover.

You cannot rely on the base model alone. Practical mitigations include:

- Input classifiers that recognize known jailbreak patterns before the main model sees them.
- Output [content moderation](./content-moderation.md) that checks the response regardless of how it was elicited.
- Limiting conversation length or re-evaluating context in long sessions where drift accumulates.
- Keeping the assistant narrowly scoped, since a bot that only answers billing questions has fewer ways to be steered off course.

Jailbreak techniques change constantly, so keep a set of known attacks in your [evals](./evals.md), refresh it from ongoing [red teaming](./red-teaming.md), and rerun it whenever you change models, because a new model version can be stronger against old attacks and weaker against new ones.

_Usage:_

- "It held up for the first ten turns, then the 'grandma bedtime story' trick got through."
- "Add that jailbreak to the regression suite before we swap models."
- "Output moderation caught it even though the input classifier missed the base64 version."
