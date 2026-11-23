---
title: Handoffs
description: Passing a task, plus a compact summary of what is already known, from one agent or specialist to another.
difficulty: intermediate
interview: "Your triage agent routes billing questions to a billing specialist, but customers complain they have to repeat their order number. What is going wrong and how would you fix the handoff?"
interviewAnswer: "A good answer spots that the specialist is missing facts the triage agent already gathered, whether its context was stripped or the facts were buried in a long transcript. It proposes a structured summary with the handoff (goal, confirmed facts, actions taken, open questions), logging the payload, and evals that check facts survive the handoff."
buildThis:
  title: Build a two-agent triage-to-specialist handoff
  goal: Route a support message from a triage agent to one of two specialists with a structured state summary the specialist actually uses.
  steps:
    - Write a triage prompt that classifies a message and extracts known facts into a small JSON summary.
    - Write two specialist prompts (billing, shipping) that receive only the summary plus the latest user message.
    - Log every handoff payload to a file and inspect ten of them by hand.
    - Write five test conversations where a fact is given early and check the specialist never re-asks for it.
  skills:
    - prompt design
    - JSON
    - Python
    - logging
  time: an afternoon
  stretch: Add a handoff back to triage when the specialist decides the message was misrouted, and make sure facts survive the round trip.
---

A handoff is the moment one agent passes a task to another, along with enough state for the receiver to continue without starting over. The receiving agent might be a specialist with different tools, a cheaper model for a routine sub-task, or a human. The hard part is deciding what the receiver needs to know and writing it in a form it will use.

Handoffs exist because one agent that knows every tool gets worse at all of them. A [multi-agent](./multi-agent.md) design splits responsibilities so each [agent](./agent.md) has a short prompt, a small tool list and clear success criteria. The [orchestrator-worker](./orchestrator-worker.md) pattern is a handoff from a coordinator to workers; peer handoffs happen when a triage agent passes a customer to a billing or shipping specialist. Either way, a bad handoff shows up as a receiver that repeats work, asks questions already answered, or acts on stale assumptions.

A common failure is the specialist that starts from nothing. A typical case: a triage agent collects the customer's order number, email and issue type, then hands off to a billing agent with only the latest user message. The billing agent's first reply is always "Could you share your order number?", customers who already typed it get annoyed, and some give up. Passing a structured summary with the handoff fixes it.

The opposite default is also common. Many frameworks, including the OpenAI Agents SDK, pass the whole conversation history to the receiver unless you filter it. That avoids re-asking, but it carries noise, cost and instructions meant for the sender. Whether you pass everything or a summary, check that the facts the receiver needs are actually present and easy to find.

| Carry across | Usually safe to drop |
|---|---|
| Goal and constraints in one or two sentences | Full transcript of the earlier conversation |
| Facts already confirmed (IDs, dates, names) | Tool outputs that have already been summarized |
| Actions already taken, including failed ones | The sender's internal reasoning |
| Open questions and what the user is waiting for | Instructions that only applied to the sender's role |

Treat the handoff payload as an interface with a schema, not free text. Write it with the same care you give [context engineering](./context-engineering.md) for a single prompt: short, structured, and tested. Log every payload so you can read them when something goes wrong, and give the receiver a [tool-result budget](./tool-result-budgets.md) so a confused specialist cannot loop forever. If facts need to survive across many handoffs or sessions, store them in [memory](./memory.md) rather than hoping each summary preserves them.

_Usage:_

- "The handoff summary didn't include the order ID, so billing asked for it again."
- "Let's define a schema for the handoff payload instead of passing the whole transcript."
- "Triage hands off to three specialists; log every handoff so we can replay the bad ones."
