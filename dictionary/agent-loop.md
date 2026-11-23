---
title: Agent Loop
description: The control loop that repeatedly calls the model, runs any tools it requests and feeds results back until the task ends.
difficulty: intermediate
interview: "An agent asked to find a paper that does not exist kept searching until someone killed the process by hand. What would you change in the loop that drives it?"
interviewAnswer: "Look for max steps and token budgets, repeated-call detection, per-tool timeouts, returning concise tool errors as results the model can act on, telling the user plainly when a limit stops the run, context trimming, and per-step tracing so runs can be replayed."
buildThis:
  title: Build a basic model reasoning and tool loop
  goal: Write a Python script where an LLM calls a math tool, receives the output, and continues until finished.
  steps:
    - "Define a simple Python function like a calculator or a current time checker, plus its JSON schema for the provider's tool-calling API (Anthropic or OpenAI SDK)."
    - Write a loop capped at a fixed number of steps that sends the conversation and tool definitions to the model.
    - "If the reply requests a tool call, append the model's reply to the history, run the matching function, and append the result tied to that call's ID."
    - Loop until the model returns a final answer or the step cap is hit, and print a clear message when the cap stops the run.
  skills:
    - Python
    - API Integration
    - Control Flow
  time: an afternoon
  stretch: Add repeated-call detection that stops the run when the model makes the same tool call with the same arguments three times in a row.
---

The agent loop is the piece of ordinary code that drives an [agent](./agent.md): call the model, check whether it requested any tools, execute them, append the results to the conversation, and call the model again, repeating until the model returns a final answer or a limit is hit. The model makes decisions; the loop makes them happen and decides when to stop.

Most agent incidents are loop incidents. A typical case: a research assistant is asked to find a paper that does not exist. It searches, finds nothing, rephrases, searches again, and keeps going. The loop has no step limit and no budget, so the run makes well over a hundred calls before someone kills the process by hand. The model is behaving reasonably given what it sees; the loop gives it no reason to stop.

A minimal loop looks like this in pseudocode:

```
for step in range(MAX_STEPS):
    reply = model(messages, tools)
    if not reply.tool_calls:
        return reply.text
    messages.append(reply)               # the assistant turn with its tool calls
    for call in reply.tool_calls:
        result = run_tool(call)          # validate, authorize, time out
        messages.append(result)          # tool result, tied to call.id
return "Stopped: step limit reached"
```

Production loops add several controls around this core:

| Control | Prevents |
|---|---|
| Max steps and token budget | Runaway cost and endless retries |
| Per-tool timeouts | One slow API stalling the whole run |
| Repeated-call detection | The same failing call made over and over |
| Approval gates | Irreversible actions without a human check |
| Context trimming | History growing past the [context window](./context-window.md) |

Loops also need to handle errors in a way the model can use. When a tool fails, return a short, specific error as the tool result instead of crashing, so the model can try something else. When the loop stops due to a limit, tell the user plainly rather than returning a half-finished answer as if it were complete.

Observability is essential because the loop is where behavior unfolds over time. Record each step, the model's tool choice, the arguments, the result and the tokens used, ideally with [tracing](./tracing.md) so a run can be replayed. Patterns like [ReAct](./react-pattern.md), [planning](./planning.md) and [memory](./memory.md) are mostly additions to this loop rather than replacements for it.

_Usage:_

- "There's no max_steps in the loop. That's how one run burned through the whole day's test budget."
- "Return the API error to the model as a tool result. Don't throw."
- "It called the same search six times in a row. Add repeat detection."
