---
title: Trajectory Evals
description: Scoring the whole path an agent took, including tool calls, retries and intermediate states, not only the final answer.
difficulty: advanced
interview: "Your agent's final-answer accuracy is 94 percent, but a customer complained that it canceled and re-created their subscription to update an address. What would you add to your evals to catch this class of behavior?"
interviewAnswer: "A good answer adds checks on the final state of the system, such as the renewal date being unchanged, and records the full trace of each run to assert on the path: forbidden tool calls, maximum step counts, required ordering such as read before write, and cost per run. It keeps path and outcome scores separate and avoids asserting an exact call sequence."
buildThis:
  title: "Score an agent's path as well as its answer"
  goal: Record tool-call traces from a small agent and write checks that fail on bad paths even when the answer is right.
  steps:
    - Build or reuse a small agent with three tools over a JSON file of records, one of which is destructive, such as delete.
    - Log every tool call with its arguments and order into a JSON trace per run, and snapshot the records before and after.
    - Write checks that fail on unexpected changes in the final records, on any destructive call the task did not require, on more than ten steps, or on a write before a read.
    - Run twenty tasks and report final-state failures, path failures and answer failures separately.
  skills:
    - Agents
    - Tracing
    - Testing
    - Python
  time: a day
  stretch: Add a cost-per-run check and plot how step count changes when you tighten the system prompt.
---

Trajectory evals score what an [agent](./agent.md) did on the way to its answer, not only whether the answer was right. The trajectory is the ordered list of model turns, tool calls, arguments, results and retries in a run. A trajectory eval records all of that and asserts on it, so an agent that reached the correct result by a wasteful or dangerous route still fails.

Grading only the final message hides a lot. For example, picture an account-management agent asked to update a customer's address. It cannot find an update tool, so it deletes the subscription, re-creates it with the new address and a different renewal date, and reports success. The final message is correct and the address is updated, so a grader that reads only the reply passes the run. A check on the final state would catch the changed renewal date; a path check catches the delete itself.

Trajectory checks are usually plain assertions over the trace. Each check should name a behavior you have seen go wrong or decided in advance is off limits:

| Check | What it catches |
| --- | --- |
| No forbidden tools called | Destructive actions a task never needs |
| Step count under a limit | Loops, flailing, re-reading the same file |
| Required order, such as read before write | Acting on stale or missing state |
| Each tool argument is well formed | Hallucinated IDs or malformed queries |
| Cost and wall-clock under budget | Runs that would blow a [tool-result budget](./tool-result-budgets.md) |

Do not assert an exact sequence of calls. Agents find valid routes you did not expect, and exact-match path checks fail them, which makes the eval brittle as models improve. Check the end state first, and use path checks for forbidden actions, required ordering and budgets.

Capturing the trajectory is a [tracing](./tracing.md) problem before it is an eval problem. The eval harness needs the same structured record of every [tool call](./tool-calling.md) that production logging produces, so that a failing production trace can be dropped into the test set unchanged. If you log only the final message, there is nothing to assert on.

Score path and outcome separately. A run can have a correct answer and a failed path, a clean path and a wrong answer, or both. Averaging them into one number loses the distinction you need when you decide what to fix. For long-horizon agents, such as those doing [computer use](./computer-use.md), the path checks often matter more than the outcome, because a 40-step run that finally succeeds is still too slow and too expensive to ship.

Trajectory evals are also where the [agent loop](./agent-loop.md) gets its guard rails tested. If the loop is supposed to stop after a budget is hit or ask for confirmation before a payment, the eval should include tasks designed to trigger those branches and assert that the trace shows them firing.

_Usage:_

- "The reply looked right, but it deleted and re-created the record to get there. That's a failing run."
- "Add a trace check: no write tool before a read tool on the same record."
- "Forty steps to download one invoice passes the outcome eval and fails the trajectory eval."
