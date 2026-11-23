---
title: PII Redaction
description: Detecting and removing or masking personal data such as names, emails and card numbers before it reaches a model, log or store.
difficulty: intermediate
interview: "A compliance review found patient names and birth dates in your third-party prompt logs. How would you redesign redaction for the LLM pipeline?"
interviewAnswer: "Strong answers redact before the provider call, trace exporter, vector store and training data, combining regex, NER and LLM detection, reversible placeholders restored on output, the risk of stripping context the model needs, and testing for false negatives on messy input."
buildThis:
  title: Build a local PII scrubber
  goal: Mask names, emails and phone numbers in text before it goes to an external API, and restore them in the reply.
  steps:
    - Detect emails and phone numbers with regex and names with spaCy NER, or use Microsoft Presidio, which combines both.
    - "Replace each detected value with a numbered placeholder such as [EMAIL_1] and keep the mapping in a dictionary for the conversation."
    - Write 50 messy test sentences with typos, mixed languages and split numbers, and count missed entities as false negatives.
    - Call a model with the masked text, swap the placeholders back in the reply, and confirm your logs only contain masked text.
  skills:
    - regex
    - spaCy
    - Presidio
    - Python
  time: an afternoon
  stretch: Add a custom recognizer for an internal ID format, such as account numbers, and measure how many false positives it adds.
---

PII redaction is the process of finding personally identifiable information in text and replacing it with placeholders or removing it before that text goes somewhere it should not. In LLM systems the risky destinations are the model provider's API, your logs and [observability](./observability.md) tools, your [vector database](./vector-database.md), and any dataset you might later use for [fine-tuning](./fine-tuning.md).

The trigger is often an audit rather than an outage. A typical case: a healthcare scheduling assistant logs full prompts and completions for debugging, and a compliance review later finds patient names, dates of birth and medication details sitting in a third-party logging tool with broad internal access. Nothing has leaked externally, but the cleanup is slow and the logging contract may need renegotiating.

Detection combines several techniques, each with blind spots:

| Method | Good at | Weak at |
|---|---|---|
| Regex and checksums | Card numbers, emails, phone formats | Names, addresses, free-form context |
| Named-entity models | Names, locations, organizations | Unusual formats, domain-specific IDs |
| LLM-based detection | Contextual cases like "my daughter Emma" | Cost, latency, consistency |

A common pattern is reversible redaction. You replace "Jane Doe, `jane@example.com`" with "[PERSON_1], [EMAIL_1]", send the masked text to the model, and swap the real values back into the response before showing it to the user. The mapping is kept only for the conversation, so the same placeholder means the same person on later turns, in a short-lived encrypted store that is never logged. This keeps the model useful while the provider and your logs see only masked values, as long as detection caught them.

Redaction has costs. Aggressive masking can strip context the model needs, so a support bot that cannot see an order number may [hallucinate](./hallucination.md) one. False negatives are the bigger worry, so treat redaction as one of several [guardrails](./guardrails.md), and test it with realistic, messy input such as typos, mixed languages and numbers split across lines.

_Usage:_

- "Redact before the trace exporter, not after; the raw prompt was already in the logs."
- "The NER model missed every Ghanaian surname in the test set."
- "We restore the placeholders on the way out so the customer still sees their own name."
