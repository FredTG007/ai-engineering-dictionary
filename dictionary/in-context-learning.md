---
title: In-Context Learning
description: Changing what a model does by putting instructions and examples in the prompt, with no change to its weights.
difficulty: beginner
interview: "Your classification prompt has grown to forty examples, and the examples now cost more than the answers. How do you decide whether to keep going in-context or fine-tune?"
interviewAnswer: "Strong answers note that in-context examples are paid for on every request while fine-tuning costs a training run plus often higher per-token or hosting prices, so the break-even depends on volume and prompt length. They suggest prompt caching, retrieving only the most relevant examples, and comparing both options on the same eval set instead of guessing."
buildThis:
  title: Measure how many examples a task really needs
  goal: Plot accuracy against the number of in-context examples for one classification task.
  steps:
    - Pick a labeled dataset with a few hundred rows and hold out a hundred for testing.
    - Build prompts with zero, two, five, ten and twenty examples drawn from the rest.
    - Run the test set through each prompt and record accuracy, tokens and cost.
    - Chart the three curves and find where more examples stop paying for themselves.
  skills:
    - Python
    - Prompting
    - Evals
  time: an afternoon
  stretch: Replace the fixed examples with the five nearest examples by embedding similarity and compare the curve.
---

In-context learning is the ability of a trained model to pick up a task from what is in its prompt. Instructions, a few worked examples, a document to answer from, a schema to follow: all of these change the model's behavior for that one request, and none of them change a single weight. The model is frozen; the learning happens in the [context window](./context-window.md) and disappears when the request ends.

It is the umbrella over the prompting techniques people use every day. [Few-shot prompting](./few-shot-prompting.md) is in-context learning from examples. A system prompt is in-context learning from instructions. Retrieval is in-context learning from documents. Strictly, the term comes from the few-shot literature (Brown et al., "Language Models are Few-Shot Learners", the GPT-3 paper, 2020) and means learning a task from examples in the prompt; engineers now use it for anything the prompt teaches. Framing it this way makes the trade-off explicit: you are renting behavior per request rather than buying it once.

The rent adds up. A typical case: a team routing internal IT requests adds an example every time it sees a mistake, until the prompt holds dozens of examples and thousands of [tokens](./tokens.md). At high volume, the examples alone cost more than the answers, and accuracy often stopped improving long before the last example was added. Trimming to the examples that actually help and enabling [prompt caching](./prompt-caching.md) on the shared prefix can cut the bill substantially with no change in quality.

| Approach | Pays when | Changes weights | Good for |
| --- | --- | --- | --- |
| In-context learning | Every request | No | Fast iteration, changing requirements, low volume |
| [Fine-tuning](./fine-tuning.md) or [LoRA](./lora.md) | Each training run, often plus a higher per-token or hosting price, and retraining when the base model is retired | Yes | Stable tasks, high volume, long example sets |

Choose in-context learning first and move on when the numbers say so. It needs no training pipeline, changes ship by editing text, and it works with models you cannot fine-tune. Switch to fine-tuning when the prompt is long, the task is stable, and volume is high enough that the per-request cost outweighs a training job. Either way, measure both on the same eval set before deciding, since the model may learn the task from five examples and make the whole question moot.

_Usage:_

- "We're paying for every example on every call, and the accuracy curve went flat a while ago."
- "It's all in-context, nothing is trained, so the fix is a prompt edit and a deploy."
- "If the task stops changing we'll fine-tune and drop the examples from the prompt."
