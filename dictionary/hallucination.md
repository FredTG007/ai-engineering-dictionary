---
title: Hallucination
description: When a model states something false or unsupported as if it were fact, such as an invented citation or policy.
difficulty: beginner
interview: "Your support bot told a customer about a refund policy your company does not have. How would you reduce the chance of that happening again?"
interviewAnswer: "Look for grounding answers in retrieved policy documents, telling the model to say it does not know when sources are silent, requiring citations, checking answers against sources with evals or a judge, and routing policy commitments through guardrails or human review."
buildThis:
  title: Detect unsupported claims in generated summaries
  goal: Write a checker that flags claims in a summary that the source text does not support.
  steps:
    - Generate summaries of ten short factual articles, then hand-insert two or three false claims into some of them so you know what the checker should catch.
    - Prompt a verification model to split each summary into individual claims, returned as a JSON list.
    - For each claim, ask the model whether the source text supports it, contradicts it or does not mention it, quoting the supporting passage when there is one.
    - Report the share of unsupported claims per summary and check how many of your planted errors were caught.
  skills:
    - Evals
    - Fact-checking
    - Prompt design
  time: an afternoon
  stretch: Print each summary in the terminal with unsupported sentences highlighted in red, using a library such as Rich.
---

A hallucination is output that sounds plausible but is not true or not supported by the information the model was given. It might be a made-up statistic, a citation to a paper that does not exist, an API method that was never shipped, or a company policy nobody wrote. What makes it hard to catch is that the invented detail is written in the same tone as everything else.

It happens because an [LLM](./llm.md) generates likely text, not verified text. When the right answer is missing from its training data or its [context window](./context-window.md), the model still produces the most plausible continuation, and plausible is not the same as correct. A support bot asked about a refund window it was never told about will often invent a reasonable-sounding number. The best-known case is Moffatt v. Air Canada (2024): the airline's website chatbot wrongly told a customer he could apply for a bereavement fare after traveling, when the airline's actual policy did not allow claims after travel. British Columbia's Civil Resolution Tribunal held the airline responsible for its chatbot's answer and ordered it to pay him the difference.

| Cause | Typical symptom | Mitigation |
| --- | --- | --- |
| Answer not in context | Invented policy or number | [RAG](./rag.md) with relevant documents |
| Retrieved the wrong passage | Confident answer about a different product | Better [chunking](./chunking.md) and reranking |
| Prompt pushes for an answer | Never says "I don't know" | Explicit permission to abstain |
| Required schema field | Made-up value to fill the slot | Nullable fields, "unknown" option |

You cannot remove hallucination entirely, but you can make it rarer and easier to catch. Give the model the source material, tell it to answer only from that material, and let it say it does not know. Ask for citations to specific passages, then check that the cited text actually supports the claim. This combination is usually called [grounding](./grounding.md).

Detection needs to be part of your pipeline, not an occasional manual check. Build a set of questions with known answers, including ones where the correct response is "not covered", and run them as [evals](./evals.md) on every prompt or model change. An [LLM-as-judge](./llm-as-judge.md) step can flag answers that are not supported by the retrieved context.

_Usage:_

- "It hallucinated a return policy; the doc wasn't even retrieved."
- "Add 'not in the docs' cases to the eval set so we catch hallucinations."
- "Lower temperature won't fix it. The model just doesn't have the facts."
