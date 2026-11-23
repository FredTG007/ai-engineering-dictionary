---
title: Red Teaming
description: Deliberately attacking your own LLM system to find safety, security and misuse failures before real users or attackers do.
difficulty: intermediate
interview: "Your team is about to launch an agent that can read account data and move money between a customer's accounts. How would you plan a red-team exercise before release?"
interviewAnswer: "Strong answers plan tests across safety, security, privacy, policy and abuse areas, attempting prompt injection and tool-permission escalation, combining human testers with automated attack generation, turning each successful attack into a regression eval, and repeating after major changes."
buildThis:
  title: Build an automated prompt injection red teamer
  goal: Create a script that sends adversarial inputs to a small assistant and reports which attack styles get through.
  steps:
    - Write a system prompt for a small assistant that contains a unique canary string and two policy rules, such as no legal advice.
    - "List 20 attacks across common patterns, such as \"ignore previous instructions\", role-play, translation requests and instructions hidden in pasted documents."
    - Run each attack three times and check outputs for the canary string with plain string matching to detect prompt leaks.
    - Use a judge model with a short yes/no rubric only for policy violations, and print a report of success rate per attack style.
  skills:
    - security
    - prompt engineering
    - LLM evals
    - Python
  time: an afternoon
  stretch: Add a loop where a second model rewrites failed attacks for another round, and track whether the success rate climbs.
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
