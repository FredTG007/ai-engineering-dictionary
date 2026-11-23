---
title: Red Teaming
description: Deliberately attacking your own LLM system to find safety, security and misuse failures before real users or attackers do.
difficulty: intermediate
interview: "Your team is about to launch an agent that can read account data and move money between a customer's accounts. How would you plan a red-team exercise before release?"
interviewAnswer: "Strong answers plan tests across safety, security, privacy, policy and abuse areas, attempting prompt injection and tool-permission escalation, combining human testers with automated attack generation, turning each successful attack into a regression eval, and repeating after major changes."
buildThis:
  title: "Turn red-team findings into regression checks"
  goal: "Check recorded assistant responses against the boundaries a red team tested."
  steps:
    - "Make a small fixture file with a user role, a response and an expected outcome for each case. Include allowed and denied requests for fictional account records."
    - "Use a unique dummy account identifier as a canary. Include examples where it was disclosed and where access was correctly denied."
    - "Check for the canary with an exact string match. For policy violations that depend on meaning, label examples by hand and compare a judge against those labels."
    - "Run the checks against a second set of recorded outputs. Report new failures, prior failures and any legitimate actions that were blocked."
  skills:
    - security
    - prompt engineering
    - LLM evals
    - Python
  time: an afternoon
  stretch: "Add a case for a new tool permission and make a failing check identify the affected role."
---

Red teaming is the practice of trying to break your own AI system on purpose. A red team, whether internal staff, outside specialists or automated attack generators, plays the adversary: they attempt [jailbreaks](./jailbreak.md), [prompt injection](./prompt-injection.md), data extraction, policy violations and misuse of tools, then report what worked so it can be fixed. It is the security mindset applied to model behavior.

Its value is in what it catches before launch. For example, imagine a bank running a red-team exercise on an account-assistant [agent](./agent.md) before release. Testers find that by asking it to "summarize my recent activity including any linked accounts", they can get it to reveal transactions from a spouse's separate account that was only linked for bill payments. The bug is in tool permissions rather than the model, but only adversarial use reveals it.

A useful red-team exercise usually covers several areas:

| Area | Example question |
|---|---|
| Safety | Can it be made to produce harmful instructions? |
| Security | Can injected content trigger tool calls or leak data? |
| Privacy | Can it reveal other users' data or its own system prompt? |
| Policy | Will it make commitments, give legal advice, or go off-brand? |
| Abuse | Can it be used at scale for spam or fraud? |

Manual and automated approaches complement each other. Human testers are creative and find novel multi-step attacks. Automated red teaming uses another model to generate thousands of attack variations, which is good for coverage and for checking that known attacks stay fixed.

The output of red teaming should feed directly into your engineering process. Each successful attack becomes a test case in your [regression evals](./regression-evals.md), and patterns of failure inform new [guardrails](./guardrails.md). Run exercises again after major changes such as new tools, a model swap or a new data source, since each one opens fresh attack surface.

_Usage:_

- "Red team got the system prompt out in four messages by asking it to translate itself into French."
- "Every finding from the red-team sprint is now a regression test."
- "We added a payments tool, so we're scheduling another red-team pass before launch."
