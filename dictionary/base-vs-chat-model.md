---
title: Base Model vs Chat Model
description: A base model continues documents; a chat model has been post-trained to answer, follow instructions and stop at the right point.
difficulty: beginner
interview: "A self-hosted assistant answers the user's question and then keeps going, writing a made-up follow-up question from the user and answering that too. What has most likely gone wrong?"
interviewAnswer: "The deployment is probably serving a base checkpoint rather than the instruct or chat variant, or applying no chat template, so the model treats the transcript as a document to continue. The fix is to load the chat checkpoint with its template, confirm the end-of-turn token is a stop condition, and add an eval that checks for fabricated user turns."
buildThis:
  title: Spot the base model from its output
  goal: Build a small classifier that tells whether a response came from a base or a chat model.
  steps:
    - Use Hugging Face transformers to collect fifty chat-style responses each from a small base checkpoint and its instruct variant, such as Qwen3-0.6B-Base and Qwen3-0.6B.
    - Write simple heuristics such as fabricated user turns, missing answers and run-on text.
    - Score every response and measure how often each heuristic fires per model.
    - Package the check as a script that warns when a deployment looks like a base model.
  skills:
    - Python
    - Hugging Face
    - Evals
  time: an afternoon
  stretch: Run the check against a real serving endpoint on every deploy and fail the pipeline if it trips.
---

A base model and a chat model usually share the same architecture and parameter count, with the chat model's weights adjusted by [post-training](./pretraining-vs-post-training.md). The base model is what comes out of pretraining: a document completer that, given some text, produces the text most likely to come next. The chat model has been further trained on conversations, so it treats input as a dialogue, answers the latest turn, and stops when the answer is done.

The difference shows up in how each one must be prompted. A base model does not understand "you are a helpful assistant" as an instruction; it sees it as the opening of a document and continues in kind. To get useful work from one, you frame the task as a document whose natural continuation is the answer, such as a filled-in table or a question-and-answer list. A chat model expects [message roles](./message-roles.md), a [system prompt](./system-prompt.md) and a [chat template](./chat-template.md) that marks where each turn starts and ends.

Deploying the wrong one is a common and confusing failure. A typical case: someone self-hosting an [open-weight model](./open-weight-models.md) pulls the base checkpoint instead of the instruct variant, because the names differ only by a suffix. The assistant answers reasonably, then invents a follow-up question from the user, answers that, and keeps the conversation going by itself until it hits the output limit. Responses run long, cost several times what was planned, and the fabricated user turns can end up quoted in bug reports as things customers actually said.

| Trait | Base model | Chat model |
| --- | --- | --- |
| Input treated as | A document to continue | A conversation to respond to |
| Knows when to stop | Stops at the end of a document (end-of-text token), not the end of an answer; in a chat-style prompt it often runs to the limit | Yes, emits an end-of-turn token |
| Follows a system prompt | Not reliably | Yes |
| Best use | Research, custom fine-tunes, completion tasks | Assistants and agents |

Base models still have a place. They suit [fine-tuning](./fine-tuning.md) runs with enough data to teach your own format and behavior; with a small dataset, such as a few thousand examples for a LoRA, start from the instruct variant instead. Base models can also outperform chat models on pure completion tasks where instruction tuning adds unwanted chattiness. For almost everything user-facing, though, start from the chat variant and confirm the end-of-turn token is configured as a stop condition.

_Usage:_

- "It's writing the user's next message for them, we must be serving the base checkpoint."
- "We only have two thousand examples, so fine-tune the instruct checkpoint, not the base."
- "The names only differ by a suffix, so add a deploy check that pings the model and looks for fabricated turns."
