---
title: Orchestrator-Worker
description: A pattern where a planning call decides the subtasks for each request at runtime, separate calls do them, and one call merges them.
difficulty: intermediate
interview: "Your report generator uses one giant prompt to research and write about ten competitors, and it keeps dropping some of them. How would you restructure it with orchestrator-worker or simpler routing patterns, and what would you monitor?"
interviewAnswer: "A good answer describes an orchestrator that plans one subtask per competitor, parallel workers with focused context, and a synthesis step, compared with simpler routing, chaining or fan-out where the subtasks are known; plus monitoring fan-out size, per-worker failures, total tokens and whether the synthesis drops worker results."
buildThis:
  title: Build a research report generator
  goal: Use an orchestrator to break a topic into subtopics, fetch content in parallel workers, and merge results.
  steps:
    - Write an orchestrator prompt that returns a JSON list of one to eight subquestions, as many as the topic needs, and enforce the cap in code.
    - Run one worker call per subquestion concurrently with asyncio, each with a timeout.
    - Pass all worker outputs to a final synthesis prompt that writes the report with one section per subquestion.
    - Try a narrow topic and a broad one, log each plan, and check the report covers every subquestion.
  skills:
    - Concurrency
    - Orchestration
    - Python
  time: an afternoon
  stretch: Add a check after synthesis that flags any worker result the final report does not mention, and retry the merge once.
---

Orchestrator-worker is a pattern with a planner at the top. One LLM call, the orchestrator, reads the request and writes a plan of subtasks; each subtask goes to its own worker call; a final step merges what the workers return. The plan is produced fresh for every request, so a question about two competitors gets two workers and a question about ten gets ten. It sits between a single prompt and a full [multi-agent](./multi-agent.md) system.

It usually solves a coverage problem. For example, imagine a competitive-analysis tool that uses one long prompt to research and summarize ten competitors, and whose reports often skip some of them or give the last ones a single thin sentence. Splitting the job so an orchestrator lists the competitors, one worker researches each with a focused context, and a final call merges the results fixes the gaps. Each worker has a small, clear job, and the orchestrator's plan makes missing pieces easy to spot.

Before reaching for a planner, check whether a simpler structure covers your inputs, because it often does:

| Structure | Who decides the subtasks | Fits when |
|---|---|---|
| Fixed chain | Your code, as an ordered list of steps | Every request needs the same steps |
| Routing | Your code, after a classifier picks one branch | Requests fall into a few known types |
| Fixed fan-out | Your code, as a set list of parallel calls | The split is always the same, such as one call per section |
| Orchestrator-worker | The model, per request | The number or kind of subtasks changes from one request to the next |

All four are [workflows](./workflows-vs-agents.md) in the sense Anthropic's "Building effective agents" (December 2024) uses, which lists orchestrator-workers as the most dynamic of its workflow patterns. The control flow is still your code, but the subtask list is written by the model, which brings back some of the unpredictability of an [agent](./agent.md). Routing in particular is often confused with [model routing](./model-routing.md); one picks a handler by task type, the other picks a model by cost or difficulty, and a system can do both.

Running it in production needs the usual controls. Cap how many workers the orchestrator can create, because a bad plan with forty subtasks can multiply the bill. Run workers in parallel with timeouts so one slow call does not hold up the whole result. Record the plan and every worker's output in [tracing](./tracing.md), and check in [evals](./evals.md) that the synthesis step actually uses each worker's result instead of dropping one.

_Usage:_

- "The orchestrator planned 38 subtasks for a two-line question. Cap the fan-out."
- "This doesn't need an orchestrator. It's three categories; just route it."
- "Workers run in parallel, so latency is the slowest worker plus the merge."
