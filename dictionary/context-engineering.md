---
title: Context Engineering
description: The practice of deciding exactly what information goes into a model's context on each call, in what form and in what order.
difficulty: intermediate
interview: "Your agent's answers got worse after you added more retrieved documents, tool outputs and history to every call. How do you decide what goes into the context?"
interviewAnswer: "Strong answers treat context as a limited budget: rank and trim retrieved chunks, summarize old turns and verbose tool results, place key instructions and evidence where the model attends well, and measure quality, cost and latency per context change with evals."
buildThis:
  title: Assemble a dynamic context window builder
  goal: Write a script that gathers system prompts, user history, and retrieved facts into an optimized prompt payload.
  steps:
    - Create modular text templates for system instructions, few-shot examples, and retrieved context.
    - "Write a function that counts tokens per section, using `tiktoken` for OpenAI models or the provider's token-counting endpoint for others."
    - Build a trimming routine that drops the oldest conversation messages if the total token count exceeds a limit.
    - Assemble the final messages list for the API call, with stable content first and the user question last.
  skills:
    - tokenization
    - Python
    - context design
  time: an afternoon
  stretch: Add priority weighting so critical system rules are never dropped when trimming context.
---

Context engineering is the work of deciding what goes into the model's [context window](./context-window.md) on every call: which instructions, which retrieved documents, which conversation history, which tool results, and in what order and format. Prompt writing is one part of it. The larger part is the code that assembles everything around the prompt. The term spread in mid-2025, when engineers including Shopify's Tobi Lütke and Andrej Karpathy argued it describes the work better than "prompt engineering", and Anthropic later published guidance under the same name.

It becomes a discipline of its own once a system has several sources competing for space. A typical failure: an assistant performs well in demos, then starts ignoring its formatting rules in long sessions. The instructions themselves are fine. Dozens of turns of history and several large tool outputs have pushed the [system prompt](./system-prompt.md) far from the end of the context, and the rules get drowned out, a common case of [context rot](./context-rot.md). The fix is in what surrounds the prompt, so rewording the prompt does little.

Most context decisions are trade-offs between completeness, cost and focus.

| Decision | More | Less |
|---|---|---|
| Retrieved chunks | Higher chance the answer is present | Lower cost, less distraction |
| Conversation history | Better continuity | Fewer stale or conflicting details |
| Tool output detail | Model sees everything | Model sees what matters |
| Examples | Clearer format | Room for actual content |

A few habits hold up across systems. Summarize or trim old conversation turns instead of passing them verbatim. Strip tool responses down to the fields the model needs; a raw 8,000-token JSON payload is rarely the right input. Put stable content first so it can benefit from caching, and put the most decision-relevant material close to the question. Label each section clearly so the model can tell instructions from data, which also helps against injected text.

Treat context assembly as code you test. Log the exact final context for each request, because a bug in what you sent looks identical to a model mistake from the outside. Run [evals](./evals.md) when you change retrieval depth, history length or summarization, not only when you change wording. In [agent](./agent.md) systems and [RAG](./rag.md) pipelines alike, what the model was shown usually limits quality more than how the question was worded.

_Usage:_

- "The prompt is fine. We're stuffing 40 turns of history in front of it."
- "Trim the tool response to five fields before it goes back into context."
- "Dump the full assembled context for that trace. I bet the doc never made it in."
