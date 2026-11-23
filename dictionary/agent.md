---
title: Agent
description: An LLM system that decides its own next steps, calling tools and reacting to results in a loop until a task is done.
difficulty: beginner
interview: "Product wants an agent to resolve refund tickets end to end. How do you decide whether it should be an agent or a fixed workflow, and what controls would you require?"
interviewAnswer: "Refund tickets mostly follow known steps, so a good answer leans toward a workflow with at most a small agentic section, and requires controls such as step and token caps, least-privilege tools, human approval for irreversible actions like refunds, step logging, and evaluating path as well as outcome."
buildThis:
  title: Build a file search and summary agent
  goal: Create a script that lists local files, reads matching documents, and answers questions about them.
  steps:
    - "Write three distinct Python tools: list directory, read file text, and search text."
    - Configure an LLM client (the Anthropic or OpenAI Python SDK both support tool calling) with system instructions explaining when and how to use these tools.
    - Implement an execution loop that runs each requested tool, returns the result to the model and stops after a fixed number of steps.
    - Test the agent with a multi-step user request like finding a specific note and summarizing it.
  skills:
    - Tool Use
    - Python
    - File I/O
  time: an afternoon
  stretch: Give the agent a memory log file so it can recall findings across separate runs.
---

An agent is an LLM-based system that decides for itself what to do next in pursuit of a goal, typically by choosing tools to call, observing the results, and repeating until it judges the task complete. The defining feature is that the model controls the sequence of steps, rather than following a fixed path written in code.

The distinction matters because it changes how a system fails. A fixed [workflow](./workflows-vs-agents.md) that classifies a ticket, retrieves an article and drafts a reply fails in predictable places. Give an agent the same job plus access to a refund API, and a new failure appears: the model reads a frustrated customer's message, decides a refund is the fastest resolution, and calls the API, even though refunds over a set amount were supposed to need a manager's sign-off. The policy lived in the prompt, and the prompt was advice; nothing in the code stopped the call. A workflow would only have reached the refund step through an explicit approval branch.

An agent is built from a few parts working together:

| Part | Role |
|---|---|
| Model | Reads the situation and picks the next action |
| Tools | Functions the model can invoke, through [tool calling](./tool-calling.md) |
| Loop | Code that runs the model, executes tools and feeds results back, the [agent loop](./agent-loop.md) |
| State | Conversation, intermediate results and [memory](./memory.md) |
| Limits | Step caps, [tool-result budgets](./tool-result-budgets.md), permissions and approval gates |

Use an agent when the path genuinely cannot be known in advance. Research tasks, debugging, and multi-system lookups where the next step depends on what the previous one found are good fits. When the steps are known, a plain workflow is cheaper, faster and easier to test, even if each step uses a model. Many production systems are mostly workflow with a small agentic section where flexibility is needed, and larger ones split the work across specialists using [handoffs](./handoffs.md). A cheap quality lever inside the loop is [reflection](./reflection.md), a second pass where the model checks its own draft before acting on it.

Agents need tighter operational controls than single model calls. Cap the number of steps and total tokens, scope each tool to the minimum permissions it needs, and require [human-in-the-loop](./human-in-the-loop.md) approval for irreversible actions like payments or deletions. Log every step so a bad run can be replayed, and evaluate agents on both the final outcome and the path taken, since a correct answer reached through a risky action is still a problem.

_Usage:_

- "Does this need to be an agent, or is it three steps we could just hard-code?"
- "The approval rule is in the prompt, so it's a suggestion. Put it in the refund tool."
- "The agent can draft the refund, but a human clicks approve."
