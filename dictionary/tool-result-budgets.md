---
title: Tool-Result Budgets
description: Caps on how much tool output an agent takes in, per result and per run, before it must truncate, stop or ask.
difficulty: intermediate
interview: "An overnight batch of agent runs cost eight times the usual amount, and one job made hundreds of tool calls without finishing. What budgets would you add and what should happen when a budget is hit?"
interviewAnswer: "A good answer caps the size of each tool result with truncation or pagination, and caps each run on tool calls, context tokens, wall-clock time and spend, set from measured normal usage. When a cap is hit the agent stops cleanly: it summarizes progress, returns a partial result or asks the user, and the cause is logged so repeated-call loops show up in evals."
buildThis:
  title: Add a spend meter to an agent loop
  goal: Wrap a tool-calling loop so it trims oversized tool results and stops with a summary when any run cap is exceeded.
  steps:
    - Write a small agent loop with two tools, such as read a file and search a folder, on any model that supports tool calling.
    - Cap each tool result at a fixed token count; above it, return the first part plus a note saying how to request the next page.
    - Add a budget object with caps for tool calls, total tokens and wall-clock seconds, checked before every call.
    - When a cap is hit, have the model write a one-paragraph summary of progress and return it instead of continuing.
    - Give the agent a task that cannot be finished and confirm it stops at the cap every time.
  skills:
    - Python
    - Tool calling
    - Cost tracking
  time: an afternoon
  stretch: Log which tool consumed the most budget per run and plot the distribution across fifty runs.
---

A tool-result budget limits how much an agent may take in from its tools. It works at two levels. Per result, it caps how many tokens a single tool output may add to the context, with truncation or pagination for anything larger. Per run, it caps the totals: tool calls, tokens added to the context, wall-clock seconds and dollars. When the agent reaches a run cap it must stop, summarize, or ask for permission to continue. The name is not standard; frameworks call the same controls max steps, max turns, or token and spend limits.

Budgets exist because an [agent loop](./agent-loop.md) has no natural end. The model keeps calling tools as long as it believes it is making progress, and a model can believe that for a very long time. A loop that retries a failing search, re-reads a file it has already seen, or scrolls through pages that never contain the answer will burn tokens steadily and look busy in the logs. A single oversized result, such as a full log file or a large API response, can also fill the context in one step and push out the instructions that mattered.

The failure usually shows up on the bill. Picture an overnight batch of research agents where one job is asked to find a configuration value that does not exist in the repository. It re-reads the same 40-kilobyte file hundreds of times. The harness trims old tool results to stay inside the [context window](./context-window.md), so the model never sees that it has already read the file, and the job runs until something external kills it. A cap of fifty tool calls per run, with identical calls counted double, would have stopped it within minutes.

| Budget | What it catches | Typical starting point |
|---|---|---|
| Tokens per tool result | One huge output flooding the context | A few thousand tokens, with a "next page" option |
| Tool calls per run | Retry loops, repeated reads | Two to three times the p95 of successful runs |
| Context tokens per run | Bloated context, [context rot](./context-rot.md) | Well under the model's window |
| Wall-clock seconds | Slow tools, stuck browsers | Longer than any legitimate run you have seen |
| Dollars per run | Everything above, in one number | A cost you would accept losing once |

What happens at the cap matters as much as the number. A hard kill loses all the work; a better design asks the model to write a short summary of what it found and what it was about to try, then returns that partial result or asks the user whether to continue. Most agent frameworks expose a max-steps setting, and some APIs accept a token budget the model is told about so it can wrap up before the cap. Record the reason in [cost tracking](./cost-tracking.md) so repeat offenders show up in review. Budgets pair with [retries and timeouts](./retries-and-timeouts.md) at the tool level and with provider [rate limits](./rate-limits.md), and they are mandatory for anything driving a screen through [computer use](./computer-use.md), where every step is expensive.

_Usage:_

- "The run hit its fifty-call cap and returned a summary instead of a result. Good, that's what it's for."
- "Cap the log tool at four thousand tokens and make it paginate."
- "Set a dollar budget per job before we let the agent run unattended."
