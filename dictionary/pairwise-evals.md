---
title: Pairwise Evals
description: Comparing two outputs for the same input and recording which is better, instead of scoring each one on an absolute scale.
difficulty: intermediate
interview: "Your 1-to-10 judge scores barely move between two prompt versions, yet reviewers say version B is clearly better. How would you set up an eval that can detect the difference?"
interviewAnswer: "A strong answer proposes switching to pairwise comparison on the same inputs, running each pair in both orders to cancel position bias, allowing ties, reporting win rate with a confidence interval, controlling for length bias, and checking judge agreement with human picks."
buildThis:
  title: Build a side-by-side model comparison tool
  goal: Compare two model outputs for the same prompt and record a preference vote to rank them.
  steps:
    - Write a script that runs 30 or more prompts through two configurations, such as two prompt versions on the same model.
    - Build a command-line or Streamlit view that shows both answers unlabeled, in random left-right order.
    - Ask an LLM judge to pick the better answer or a tie, running every pair in both orders and counting a win only when both orders agree.
    - Save results to a CSV and report the win rate with a bootstrap confidence interval, plus how often the longer answer won.
  skills:
    - LLM-as-judge
    - Statistics
    - Python
  time: an afternoon
  stretch: Add a third configuration, fit a Bradley-Terry model to the win/loss table to get one strength score each, and compare it with a simple Elo update.
---

Pairwise evals show a judge two outputs for the same input, usually from two versions of your system, and ask which one is better. The result is a win rate rather than an average score. Picking the better of two answers is an easier and more consistent judgment than placing one answer on a scale, for humans and models alike.

The problem pairwise evals solve is a flat absolute score. For example, you rewrite a summarization prompt and your [LLM-as-judge](./llm-as-judge.md) gives both versions nearly the same average out of 10, while every reviewer who reads them side by side prefers the new one. Absolute scores tend to bunch in a narrow band and shift with small changes to the rubric or the judge; a direct comparison forces a decision on exactly the difference you changed.

| | Absolute scoring | Pairwise |
|---|---|---|
| Question asked | "How good is this answer?" | "Which of these two is better?" |
| Sensitivity to small changes | Low | High |
| Output | Mean score per version | Win, loss and tie rate |
| Comparing many versions | Easy, score each once | Needs many pairs or a rating system |
| Tells you if it is good enough | Yes, against a threshold | No, only which is better |

Judges have a strong position bias, toward the first or the second slot depending on the model, so every pair must run twice. Show A then B, then B then A, and count a win only when the judge agrees in both orders; otherwise record a tie. Length bias matters too, because judges tend to prefer the longer answer, so check whether your winner simply writes more. Calibrate the judge on a sample of pairs that humans have already picked.

Pairwise results answer "better" but not "good". A new prompt can win 70 percent of comparisons and still fail a hard requirement, so keep absolute pass/fail checks in your [regression evals](./regression-evals.md) alongside the comparison. Report the win rate with a confidence interval, since 55 percent on 40 pairs is noise. The same chosen/rejected pairs also make good training data for preference methods such as [DPO](./dpo.md).

_Usage:_

- "Absolute scores were flat, but B wins 68 percent head to head."
- "Run every pair in both orders. The judge leans toward one slot regardless of content."
- "Is B actually better, or just longer?"
