---
title: Error Analysis
description: Reading a sample of real failures, labeling what went wrong, and counting the categories before deciding what to fix.
difficulty: intermediate
interview: "Your RAG assistant's thumbs-down rate doubled after a launch and the team wants to swap the model. What would you do before agreeing to that?"
interviewAnswer: "A good answer pulls a sample of failing traces and reads them before touching the model: a free-text note per trace on the first thing that went wrong, notes grouped into categories and counted, the largest category fixed first, and each category turned into eval cases so the fix can be measured."
buildThis:
  title: Find out why a prompt fails by reading fifty failures
  goal: Turn a pile of wrong outputs into a counted list of failure categories and pick the first fix from the counts.
  steps:
    - Collect 50 input-output pairs where the system was wrong, from your logs or by running a small assistant over realistic inputs.
    - In a spreadsheet, write a one-line free-text note per failure on the first thing that went wrong, without choosing categories yet.
    - Group the notes into four to six tags, add a tag column, and count how many failures fall under each.
    - Pick the largest tag, write down the fix you would try, and turn five of its failures into eval cases.
  skills:
    - error analysis
    - labeling
    - spreadsheets
  time: an afternoon
  stretch: Write a Python script that reads the tagged CSV and plots failure counts per tag with matplotlib, then rerun it after your fix.
---

Error analysis is the habit of reading a sample of your system's actual failures, writing down what went wrong in each one, and counting how often each kind of failure appears. It sounds too simple to need a name, but it is the step teams skip most often, and skipping it is how they end up fixing the wrong thing.

The usual symptom is a team arguing about a fix nobody has measured. For example, imagine a support assistant whose thumbs-down rate doubles after a launch, and the first proposal is to switch to a larger model. Someone pulls 100 bad conversations from [tracing](./tracing.md) and reads them. Forty-one fail because the right help article was never retrieved, 22 because the bot answered from an outdated pricing page, 15 because it ignored part of the question, 13 on tone or format, and nine look like reasoning mistakes a bigger model might fix. The model swap would address the smallest bucket at the highest cost.

The process has a few plain steps:

| Step | What you do |
|---|---|
| Sample | Pull 50 to 200 failing or flagged traces, not hand-picked ones |
| Annotate | Write a short free-text note on the first thing that went wrong |
| Group | Cluster the notes into a handful of named failure categories, a [failure taxonomy](./failure-taxonomy.md) |
| Count | Rank categories by frequency and by how much they hurt users |
| Act | Fix the top category, then add its cases to your [evals](./evals.md) |

Note the first failure, not every failure. In an [agent](./agent.md) trace, a bad tool choice at step two often causes everything after it, and counting the downstream symptoms inflates the wrong categories. Keep the categories coarse at first; you can split them once you see which ones matter.

Error analysis is what makes the rest of an eval suite meaningful. Generic metrics such as "helpfulness" rarely match the ways your product actually breaks, while categories that come from reading real traces become specific checks, often scored by an [LLM-as-judge](./llm-as-judge.md) calibrated on the examples you just labeled. Repeat the exercise after every significant change, because fixing the top category reshuffles the list.

_Usage:_

- "Before we argue about models, can someone read fifty of the bad traces?"
- "Retrieval misses are 40 percent of the failures. That's the first thing to fix."
- "Tag the first thing that went wrong, not everything that went wrong."
