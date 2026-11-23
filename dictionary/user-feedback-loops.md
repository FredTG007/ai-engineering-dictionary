---
title: User Feedback Loops
description: Collecting signals from real users, explicit ratings and implicit behavior, and feeding them back into evals, prompts and data.
difficulty: intermediate
interview: "Your assistant has a thumbs-up/down button that almost nobody clicks, and the few ratings are mostly angry. How would you build a feedback loop that actually improves the product?"
interviewAnswer: "Look for combining sparse explicit ratings with implicit signals such as retries, edits, copy actions and escalations, linking each signal to the full trace, reviewing and labeling the failures, turning confirmed failures into eval cases, and watching for bias in who leaves feedback."
buildThis:
  title: Build an LLM output thumbs rating app
  goal: Create a minimal web app that logs user thumbs-up and thumbs-down feedback alongside prompt inputs.
  steps:
    - Build a simple web interface with an input box and output display.
    - Add thumbs-up and thumbs-down buttons next to each generated response.
    - Save the prompt, response, rating, timestamp and any regenerate or copy clicks to a local SQLite table.
    - Write a summary script that prints out prompts that received negative ratings.
  skills:
    - FastAPI
    - HTML
    - Data logging
  time: an afternoon
  stretch: Add a text input field for optional user comments when a negative rating is submitted.
---

A user feedback loop is the process of capturing what real users think of a model's output, in what they say and in what they do, and feeding that back into how the system is built. The loop only counts as closed when a signal from production ends up changing something: an eval case, a prompt, a retrieval fix or training data.

Explicit feedback alone is usually too thin to steer by. A thumbs-up/down button typically gets clicked on a small fraction of conversations, and mostly by frustrated users. The more useful signal is usually in behavior that is easy to forget to log: users who regenerate an answer several times, rewrite the draft before sending it, or ask for a human right after the bot replies. Once those events are tied to the [tracing](./tracing.md) data for each conversation, you can find the worst failures without waiting for anyone to click a button.

| Signal | Type | What it often means |
|---|---|---|
| Thumbs up/down, star rating | Explicit | Satisfaction, but sparse and skewed toward anger |
| Written comment | Explicit | Rich detail, rare |
| Regenerate or retry | Implicit | The first answer missed |
| Heavy edits before use | Implicit | Close, but not right |
| Copy, accept, send unchanged | Implicit | Useful as is |
| Escalation to a human | Implicit | Failure or lack of trust |

Raw signals need review before they become ground truth. A thumbs-down can mean the answer was wrong, slow, correct but unwelcome, or that the user clicked by accident. Sample flagged conversations, read them, and label the actual failure, then add confirmed cases to your [golden dataset](./golden-dataset.md) so [regression evals](./regression-evals.md) catch them next time. Preference pairs from real usage can later feed [RLHF](./rlhf.md)-style training, but only after this kind of cleaning.

Watch the biases in who gives feedback and when. Unhappy users rate more often, power users more than casual ones, and a change to the UI can move feedback rates without any change in quality. Compare signals over time and across versions, as in [A/B testing prompts](./ab-testing-prompts.md), rather than reading any single number as the truth.

_Usage:_

- "Nobody clicks thumbs-down, but they hit regenerate constantly. Log that."
- "Every confirmed bad answer from feedback goes into the golden set by Friday."
- "Rating volume dropped after the redesign. Check the button before celebrating."
