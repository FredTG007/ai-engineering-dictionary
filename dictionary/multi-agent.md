---
title: Multi-Agent System
description: An architecture where several LLM agents with separate roles, prompts or tools coordinate to complete a task.
difficulty: advanced
interview: "A teammate proposes splitting your single agent into five specialized agents. What would make you agree, and what failure modes would you watch for?"
interviewAnswer: "Agrees only if roles need different tools, context or permissions and a single agent measurably fails. Watches for lost context in handoffs, agents looping or contradicting each other, multiplied cost and latency, and harder debugging, so traces across agents and clear ownership matter."
buildThis:
  title: Build a writer and editor agent pair
  goal: Coordinate two distinct LLM roles where one drafts content and the other reviews and refines it.
  steps:
    - Define system prompts and task boundaries for a writer agent and an editor agent.
    - "Write a Python script that passes the writer's draft to the editor."
    - Let the editor send revision requests back to the writer in a loop capped at three rounds, ending early when the editor approves.
    - Print the final output and the message history between agents.
  skills:
    - Multi-agent design
    - Prompt design
    - Python
  time: an afternoon
  stretch: Add a third critic agent that scores the draft and terminates the loop when the score clears a threshold.
---

A multi-agent system splits work across more than one [agent](./agent.md), each with its own instructions, tools and often its own model. A common shape is an [orchestrator](./orchestrator-worker.md) that breaks a request into subtasks and hands them to specialist workers, such as a researcher, a coder and a reviewer, then merges their results. Other shapes include peer agents passing messages or a pipeline where each agent transforms the previous one's output.

The usual motivation is that one agent with everything in its prompt starts to degrade. A typical case: a due-diligence assistant grows to a couple of dozen tools and a multi-page [system prompt](./system-prompt.md), and starts skipping steps and calling the wrong search tool. Splitting it into a planner plus a few narrow workers, each seeing only its own handful of tools, can bring tool-selection errors down sharply.

Each gain comes with a cost:

| Gain | Cost |
|---|---|
| Smaller, focused prompts per agent | More LLM calls, so higher cost and [latency](./latency.md) |
| Parallel subtasks | Harder to debug across agent boundaries |
| Different models per role | Information lost in handoffs between agents |
| Isolated tool permissions | Coordination failures, loops and duplicated work |

[Handoffs](./handoffs.md) are where most multi-agent bugs live. When the orchestrator summarizes a subtask for a worker, it can drop a constraint the user stated, and the worker produces something that violates it. Passing structured briefs rather than free-text summaries, and giving each agent a clear stopping condition in its [agent loop](./agent-loop.md), reduces this.

Before reaching for multiple agents, check whether better [planning](./planning.md) or a tighter tool set in one agent would do. When you do go multi-agent, invest early in [tracing](./tracing.md) so you can see which agent said what, because "the system gave a wrong answer" is nearly impossible to diagnose otherwise.

_Usage:_

- "The reviewer agent keeps approving everything because it never sees the original requirements."
- "Going multi-agent tripled our token spend for a two-point accuracy gain."
- "Give the research agent read-only tools; only the executor should be able to write."
