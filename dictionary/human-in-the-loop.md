---
title: Human-in-the-Loop
description: A design where a person reviews, approves or corrects an AI system's output or action before it takes effect.
difficulty: intermediate
interview: "Your procurement agent can now place orders directly, and leadership wants a human check. Where would you put it so it actually catches mistakes?"
interviewAnswer: "Strong answers gate irreversible or high-value actions with approval, route only low-confidence or flagged cases to reviewers, show reviewers the evidence, watch for rubber-stamp approval rates, and log reviewer edits as labeled data for evals."
buildThis:
  title: Create an approval workflow for AI drafts
  goal: Pause an automated email generator so a human can edit and approve drafts before sending.
  steps:
    - Write a script that generates a customer outreach email draft using an LLM.
    - "Save the generated draft to a local JSON file with a status of 'pending_approval'."
    - Build a simple command-line prompt that lets a user edit the text or approve it.
    - "Update the status to 'approved' and simulate dispatching the final version."
  skills:
    - Human review
    - Workflows
    - CLI
  time: under an hour
  stretch: Build a minimalist local web UI using Streamlit to make reviewing and editing drafts easier.
---

Human-in-the-loop means a person sits at a defined checkpoint in an AI workflow and must approve, edit or reject what the system proposes. The checkpoint might be before an [agent](./agent.md) sends an email, before a payment over a threshold is made, or when the model's confidence is low. The point is to keep consequential or irreversible decisions under human control while still letting automation handle the routine bulk.

The need usually becomes obvious after an incident. For example, imagine a procurement agent that places orders directly through [tool calling](./tool-calling.md). A misread unit field turns "12 boxes" into "12 pallets", and the order ships before anyone notices. An approval step for any order above a set value costs reviewers a few minutes a day and catches exactly this kind of mistake.

Where you put the human matters more than whether you have one, and products often expose that choice as an [autonomy slider](./autonomy-slider.md). Common patterns include:

- **Approve before action:** the agent pauses and waits for sign-off on writes, payments or external messages.
- **Review on escalation:** only low-confidence or policy-flagged cases go to a person.
- **Audit after the fact:** a sample of completed work is reviewed to catch drift and feed [evals](./evals.md).

Badly designed review steps fail without anyone noticing. If reviewers see hundreds of near-identical approvals a day, they start clicking "approve" without reading, which gives you the latency of a human check with none of the safety. Keep the queue small by routing only what genuinely needs judgment, show reviewers the evidence the model used, and make rejecting as easy as approving.

Human corrections are also valuable data. Every edit a reviewer makes is a labeled example of what the system got wrong, and teams that log these systematically can grow a [golden dataset](./golden-dataset.md) and tune [guardrails](./guardrails.md) far faster than teams that treat review as a pure cost.

_Usage:_

- "Anything that touches a customer's bank details goes to a human, no exceptions."
- "Approval rate is 99.8 percent, which tells me nobody is actually reading these."
- "Pipe the reviewer edits into the eval set so we stop making the same mistake."
