---
title: Context Rot / Lost in the Middle
description: The drop in output quality as a model's input grows longer, including its tendency to under-use facts buried mid-context.
difficulty: intermediate
interview: "You moved from a 20-chunk RAG prompt to stuffing whole documents into a 200k-token context, and accuracy on your eval set fell. Why might that happen, and how would you arrange the prompt instead?"
interviewAnswer: "Look for the point that more tokens mean more distractors and near-duplicates competing with the right passage, plus a weaker but real position effect for material in the middle. Good answers keep retrieval and reranking, put key passages and the question at the edges, and test at real lengths with distractors rather than assuming a large window is used evenly."
buildThis:
  title: Measure how length and distractors hurt recall on your model
  goal: "Measure how answer accuracy changes with prompt length, the fact's position and the presence of similar but wrong facts."
  steps:
    - Write one short fact and a question it answers, then build filler prompts from unrelated text at 4k, 32k and 100k tokens.
    - Insert the fact at the start, in the middle and at the end of each filler length, and record accuracy over ten runs per cell.
    - Add two distractor facts that look like the real one but give a different answer (an older version, a different product), and rerun the grid.
    - Plot accuracy against length and position, with and without distractors, to see which effect matters more on your model.
  skills:
    - evals
    - Python
    - prompt design
    - plotting
  time: an afternoon
  stretch: Repeat the distractor run with the question asked before the documents and again after them, and compare.
---

Context rot is the drop in output quality as the input gets longer, even when the [context window](./context-window.md) is nowhere near full. The term was popularized by Chroma's 2025 report on long-context performance, which found that models degrade with length on simple tasks, and degrade faster when the input contains distractors that look like the answer. "Lost in the middle" is one specific cause. Liu et al. (2023), in "Lost in the Middle", moved the answer-bearing document through a list of retrieved documents and found a U-shaped curve: models used information at the start and end of the context more reliably than information in the middle.

The positional effect has shrunk in newer models, especially for simple lookups of one fact. The length and distractor effects have not. A model that finds a single planted fact at any position can still pick the wrong one of three similar passages, or lose track of the task when it has to reason over a long input.

The reason it matters is that large windows invite a tempting shortcut. If the window is 200k tokens, why bother with retrieval when you can paste the whole manual in? A typical case: a hardware support bot replaces a 20-chunk [RAG](./rag.md) prompt with the full documentation, and its eval score drops noticeably. Tracing the misses shows the relevant section sitting deep in the middle of the dump while the model answers from a more general passage near the end. The fact was present; the model did not use it.

Length hurts in two ways at once. Position effects mean middle content can get less attention. Volume effects mean more distractors compete with the right passage, and near-duplicates of the answer, say an older version of the same procedure, can win. Larger prompts also cost more per request and raise latency, so the dump is slower and more expensive as well as less accurate.

| Prompt design | Risk | Mitigation |
| --- | --- | --- |
| Whole corpus pasted in | Distractors win, middle content under-used | Keep retrieval, send only what matters |
| Many chunks in retrieval order | Best chunk lands in the middle | [Rerank](./reranking.md) and place the top results at the edges |
| Long agent transcripts | Early instructions fade | Restate goals near the end, summarize old tool output |

The practical defense is deliberate [context engineering](./context-engineering.md). Retrieve and rerank so only relevant passages go in, put the most important material first or last, and restate the question after the documents. For agents, apply [tool-result budgets](./tool-result-budgets.md) so stale output does not bury the task description. Stable prefixes also suit [prompt caching](./prompt-caching.md), so a well-ordered prompt tends to be cheaper too.

Test rather than assume. A needle-in-a-haystack run (a single fact planted in filler text) against the model you actually ship shows where plain recall falls off; adding distractors to the same run shows the failure you are more likely to see in production.

_Usage:_

- "The answer was in the context at token 60k and the model answered from the summary at the end instead."
- "Don't paste the whole manual; rerank and put the top three chunks right before the question."
- "The needle test passes at every length. Add the old version of the procedure as a distractor and it falls apart."
