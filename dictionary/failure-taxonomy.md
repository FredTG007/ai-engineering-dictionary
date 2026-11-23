---
title: Failure Taxonomy
description: A named, counted list of recurring failure modes, built from notes on real traces and used to decide what to fix and automate.
difficulty: intermediate
interview: "Your travel booking agent fails in many different-looking ways at the final step, and every engineer has a pet theory about why. How would you produce a list the team can agree on and act on?"
interviewAnswer: "Look for reading full agent traces and noting the first step that went wrong, since one bad tool call explains many downstream symptoms. A good answer groups those notes into a handful of named modes, counts them, fixes the largest first, and turns each mode into an eval so its count can be tracked release to release."
buildThis:
  title: Build a failure taxonomy from one hundred agent traces
  goal: Turn free-text notes on real or simulated agent failures into a counted list of named modes with an automated check for the top one.
  steps:
    - Gather one hundred failed traces from an agent you run, or generate them by running a small tool-calling agent over realistic tasks and keeping the failures.
    - For each trace, find the first step that went wrong and write a one-line note on it in a spreadsheet, without choosing categories yet.
    - Group the notes into five to eight named modes and count how many traces fall into each.
    - Write an automated check for the most common mode (a Python rule or a short LLM-as-judge prompt) and run it over the same hundred traces to see how well it agrees with your labels.
  skills:
    - error analysis
    - labeling
    - agent traces
    - spreadsheets
    - Python
  time: a day
  stretch: Re-run the taxonomy after one fix and show how the counts shifted.
---

A failure taxonomy is the short list of named ways your system breaks, each with a count of how often it happens. It is the output of [error analysis](./error-analysis.md): you read real traces, write a free note on what went wrong in each, then group the notes into modes and count them. The taxonomy turns a vague feeling that the system is bad into a ranked list of specific problems you can fix, measure and automate.

Agents are where it pays off most, because failures look varied at the end and share causes near the start. For example, imagine a travel booking [agent](./agent.md) that books the wrong flight, quotes a fare that no longer exists, or gives up halfway, and each engineer blames something different. Someone pulls 100 failed runs from [tracing](./tracing.md) and, for each one, notes the first step that went wrong. Grouped, about a third of the runs trace back to a single mode: the agent passed dates to the flight search tool in day-month order when the tool expected month-day, so every later step worked on the wrong flights. Fixing the date format in the tool schema clears the largest bucket, and many of the "wrong fare" and "gave up" complaints disappear with it.

The method is deliberately plain. Note first, categorize later, because deciding the categories up front makes you see only those categories. Note the first thing that went wrong, since a bad tool call at step two causes a wrong answer at step six and counting both inflates the downstream symptom. Keep the modes coarse at first, around five to eight, and split one only when it is big enough to deserve its own fix.

| Mode | Count | Example note |
| --- | --- | --- |
| Wrong tool arguments | 34 | Sent 04/07 as April 7 for a July 4 trip |
| Ambiguous place resolved wrongly | 21 | "Portland" searched as Oregon, user meant Maine |
| Missing detail not asked for | 17 | Booked one seat without asking how many travelers |
| Ignored tool result | 12 | Search returned a fare change, agent quoted the old fare |
| Reasoning error | 9 | Counted a 40-minute layover as enough for a terminal change |
| Format | 7 | Markdown table sent to an SMS channel |

The taxonomy is what the rest of the eval stack hangs from. Each mode with a count worth caring about becomes a check: a rule in [assertion-based evals](./assertion-based-evals.md) where the failure can be stated as a rule, a criterion in a judge rubric where it cannot. For agents, many modes are best checked in [trajectory evals](./trajectory-evals.md), which look at the steps and not only the final answer. Modes also tell a generator what to stress when you build [synthetic eval data](./synthetic-eval-data.md), and they give the [golden dataset](./golden-dataset.md) a reason for every case it contains.

Rebuild the taxonomy after each significant change. Fixing the top mode reshuffles the list, and new features bring new modes. Tracking the counts over time, alongside the usual [evals](./evals.md), is the closest thing an LLM product has to a bug tracker that reflects what users actually hit.

_Usage:_

- "Half of these 'wrong fare' tickets start with the same bad date argument three steps earlier."
- "Write the note first and pick the category later, or you'll only see the categories you expected."
- "Each mode over ten percent gets its own eval by Friday."
