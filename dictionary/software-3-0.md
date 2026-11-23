---
title: Software 1.0 / 2.0 / 3.0
description: Three ways to program behavior, with explicit code, learned weights, or natural-language prompts to a model.
difficulty: beginner
interview: "A claims manager edited the insurance assistant's prompt in an admin panel on Friday, and automatic claim approvals doubled over the weekend. What does this incident say about how your team treats prompts, and what would you change?"
interviewAnswer: "Strong answers treat prompts as program code written in natural language that needs the same discipline as other code: version control, review, evals before release and a rollback path. The fix is to move prompts into the repo behind a regression suite and a release process, and to keep eligibility rules in code, instead of banning edits."
buildThis:
  title: Solve one task three ways
  goal: Implement the same text classification with rules, a trained model and a prompt, then compare them.
  steps:
    - Choose a small labeled dataset, such as the SMS Spam Collection, and split it into train and test sets.
    - Write a rule-based classifier with keyword lists and regexes.
    - Train a scikit-learn logistic regression on TF-IDF features from the same training split.
    - Write a prompt for a hosted LLM and run it zero-shot on the test split.
    - Compare accuracy, cost per thousand items, and how long each took to change when you add a new category.
  skills:
    - Python
    - scikit-learn
    - Prompting
  time: a day
  stretch: Write a short decision note on which approach you would ship and under what conditions you would switch.
---

Software 1.0, 2.0 and 3.0 is a framing from Andrej Karpathy for three different ways of getting a computer to do something. He described Software 2.0 in a 2017 essay and extended the idea to Software 3.0 in his June 2025 talk "Software Is Changing (Again)". In 1.0 a person writes explicit instructions in a programming language. In 2.0 the "program" is the weights of a neural network, found by training on data instead of written by hand. In 3.0 the program is a [prompt](./prompt.md) written in plain English, and the computer that runs it is a large language model.

The framing is useful because it says what kind of artifact a prompt is. A prompt is source code written in natural language and run by a probabilistic interpreter. That has consequences for how a team should handle it. Prompts need version control and review, behavior needs to be tested with [evals](./evals.md) as well as unit tests, and a change needs a rollback path.

Teams that treat prompts as copy pay for it. Picture an operations lead who edits an HR assistant's prompt directly in an admin panel to make it sound warmer. The rewrite also drops the line that kept the assistant from discussing individual salaries, and nobody notices until an employee shares a screenshot. There was no diff, no review and no test to catch it. Moving prompts into the repository with [prompt versioning](./prompt-versioning.md) and a regression suite closes that gap.

| Layer | The program is | Changed by | Tested with |
| --- | --- | --- | --- |
| Software 1.0 | Hand-written code | Editing code | Unit and integration tests |
| Software 2.0 | Learned weights | [Fine-tuning](./fine-tuning.md) and retraining on data | Held-out datasets and metrics |
| Software 3.0 | Prompts in natural language | Editing text | Evals and regression suites |

Most real systems mix all three. Code handles routing, validation and anything that must be exactly right; weights handle perception and judgment; prompts handle instructions that change often or are hard to specify formally. The design skill is deciding which layer each requirement belongs in, and keeping a human able to step in, which is what an [autonomy slider](./autonomy-slider.md) is for.

_Usage:_

- "That prompt is production code; it goes through review like everything else."
- "Validation stays in 1.0, I don't want a model deciding whether an email address is valid."
- "We moved the tone rules into the prompt and the eligibility rules back into code."
