---
title: Workflows vs Agents
description: The design choice between code that fixes the sequence of LLM calls and a model that decides its own next step at runtime.
difficulty: intermediate
interview: "A team built a fully autonomous agent to triage IT helpdesk tickets, and it is slow, expensive and hard to debug, yet the tickets follow about five known paths. What would you recommend, and when would an agent still be the right call?"
interviewAnswer: "A good answer replaces the agent with a workflow of fixed steps, such as classify then route then draft, because the paths are known, which makes cost, latency and testing predictable. It keeps agentic steps only where the number or order of steps cannot be known ahead of time, and gives those a step limit."
buildThis:
  title: Compare a fixed pipeline with an agent on the same tickets
  goal: Triage thirty IT helpdesk tickets once with a fixed classify-route-draft pipeline and once with a tool-using agent, and compare them.
  steps:
    - Write thirty short helpdesk tickets covering password resets, access requests, hardware faults, software installs and a few that do not fit any category.
    - "Build the workflow: one call classifies the ticket into a category, your code routes it to a fixed handler prompt for that category, and one call drafts the reply."
    - Build an agent with the same handlers exposed as tools, a loop where the model picks the next tool call, and a cap of eight steps.
    - Run both on all thirty tickets and compare accuracy, tokens, latency and how often two runs of the same ticket took different paths.
  skills:
    - Pipeline design
    - Tool calling
    - Control flow
    - Evaluation
  time: an afternoon
  stretch: Add the agent only as a fallback for tickets the classifier marks as other, and measure whether the hybrid beats both.
---

A workflow is a system where your code decides the order of LLM calls and tools, while an [agent](./agent.md) is a system where the model decides what to do next at runtime. This distinction was set out in Anthropic's "Building Effective Agents" (December 2024), which also catalogs the patterns in between: prompt chaining, routing, parallelization, orchestrator-workers and evaluator-optimizer. Both use the same parts: prompts, [tool calling](./tool-calling.md) and [structured output](./structured-output.md). The difference is who holds the control flow, and that choice shapes cost, [latency](./latency.md) and how easy the system is to test.

Teams often start with an agent when a workflow would have done the job. Picture an IT helpdesk agent given a dozen tools and the instruction "resolve the ticket". It works in demos, but in production each ticket takes many model calls, tail latency runs to tens of seconds, and no two runs of the same ticket look alike. The logs then show that almost every ticket follows one of five paths: password reset, access request, hardware fault, software install or escalation. Rebuilding it as a workflow (classify, route to one of five fixed handlers, draft a reply) usually cuts cost sharply and makes every path testable with ordinary [evals](./evals.md).

| | Workflow | Agent |
|---|---|---|
| Who picks the next step | Your code | The model |
| Cost and latency | Predictable | Varies per run |
| Testing | Each step on its own | Whole trajectories |
| Good fit | Known paths, high volume | Open-ended tasks with unknown steps |
| Main risk | Rigid when an input does not fit | Loops, drift, surprising actions |

Most systems sit between the two. A common shape is a fixed pipeline that hands one open-ended research step to a small [agent loop](./agent-loop.md) with a step limit. Routing and [orchestrator-worker](./orchestrator-worker.md) patterns also sit in the middle: code sets the overall structure while a model makes bounded choices inside it.

A useful rule is to let production logs make the case: begin with fixed steps, and hand the model control only over the kinds of input the fixed path keeps getting wrong. Autonomy costs tokens, time and debugging effort.

_Usage:_

- "Ninety percent of tickets take the same five paths. Build it as a workflow."
- "Keep the pipeline fixed and let the agent loose only on the research step."
- "We can't write a regression test for 'whatever the agent felt like doing'."
