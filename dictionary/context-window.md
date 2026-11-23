---
title: Context Window
description: The maximum number of tokens a model can consider in one request, covering both the input you send and the output it writes.
difficulty: beginner
interview: "Users say your assistant forgets constraints they gave early in long chats, yet no request ever errors. What is likely happening and how would you fix it?"
interviewAnswer: "The likely cause is truncation of history to stay under the token limit. A good answer logs what gets dropped and how full the window gets, and suggests fixes such as pinning key facts, summarizing older turns or retrieving on demand, noting that bigger windows cost more and dilute attention."
buildThis:
  title: Watch a history trimmer drop facts from a long chat
  goal: Simulate a growing conversation against a token budget and see exactly which turns get dropped and when.
  steps:
    - "Write a fake 60-turn chat where turn two states a constraint, such as \"I'm vegetarian\", and later turns are ordinary requests."
    - "Count tokens per turn with `tiktoken` (or your provider's token-counting endpoint) and set a budget that includes room for the reply."
    - Implement a trimmer that drops the oldest turns once the total exceeds the budget, and print which turns are dropped at each step.
    - Add a second strategy that pins the constraint or summarizes old turns, and compare when each one loses the constraint.
  skills:
    - tokenization
    - Python
    - context design
  time: under an hour
  stretch: Send the trimmed histories to a real model and check whether its later answers still respect the constraint.
---

The context window is the hard limit on how much text a model can see in a single call. It is measured in [tokens](./tokens.md) and includes everything: the [system prompt](./system-prompt.md), conversation history, retrieved documents, tool results and the response the model is about to generate. Anything outside the window does not exist for that request. Output usually has its own, much smaller cap as well (a max-output-tokens limit), and on reasoning models the hidden thinking tokens also take up room, so a long prompt can leave too little space and cut the reply short.

Running out of room fails in two ways. The loud way is an API error because the request exceeded the limit. The quiet way is worse: your own code truncates older messages to fit, and the model loses information with no error to show for it. A typical case: an assistant starts ignoring a user's dietary restrictions late in long conversations. The restriction was stated in turn two, and the history trimmer dropped it once the chat grew past a certain length.

A bigger window is not a free fix. Long inputs cost more, increase [time to first token](./time-to-first-token.md), and models tend to pay less attention to material buried in the middle of a long context than to the start and end. Stuffing an entire knowledge base into a large window often performs worse than retrieving the five most relevant passages with [RAG](./rag.md).

| Strategy | When it helps | Cost |
| --- | --- | --- |
| Truncate oldest messages | Short chats, simple bots | Unlogged loss of early facts |
| Summarize history | Long conversations | Extra call, some detail lost |
| Retrieve on demand | Large document sets | Retrieval pipeline to build |
| Pin key facts | User preferences, constraints | Manual curation |

Treating the window as a budget is the core of [context engineering](./context-engineering.md). Decide what deserves space on every call, measure how full the window gets in real traffic, and log what was dropped. That turns a mysterious "it forgot" bug into something you can see and fix.

_Usage:_

- "We're hitting the context window on long tickets, so the history trimmer is eating the original complaint."
- "Just because it fits in the window doesn't mean the model will use it."
- "Pin the user's constraints at the top so they survive truncation."
