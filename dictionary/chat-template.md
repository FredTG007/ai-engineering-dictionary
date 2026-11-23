---
title: Chat Template
description: The exact text format, with special tokens and role markers, that a list of chat messages is turned into before tokenization.
difficulty: intermediate
interview: "After moving an open-weight model from a hosted API to your own vLLM cluster, your eval scores drop sharply with no prompt changes. Where would you look first?"
interviewAnswer: "Look for checking that the serving stack applies the model's own chat template rather than an override or a mismatched one, comparing the raw token sequence sent to the model against the reference, and adding a startup test that renders a known conversation and diffs it against the expected string."
buildThis:
  title: Render the same conversation through three chat templates
  goal: See exactly what the model receives for a given message list across model families.
  steps:
    - Load the tokenizers for three different open-weight chat models.
    - Build one conversation with a system, two user and one assistant message.
    - "Call `apply_chat_template` with `tokenize=False` and `add_generation_prompt=True` on each tokenizer, and print the rendered string and token count."
    - Note the special tokens, role markers and where the generation prompt is appended.
  skills:
    - Hugging Face
    - Python
    - Tokenization
  time: under an hour
  stretch: Deliberately send a conversation rendered with the wrong template to a model and document how the answers degrade.
---

A chat template is the rule for serializing a list of messages into the one string of text the model actually reads. Models do not receive a JSON array of roles; they receive tokens. The template inserts the special tokens and markers that the model saw during post-training, such as a marker for the start of a user turn, an end-of-turn token, and the cue that tells the model it is now the assistant's turn to write. Each model family uses its own format.

The template is distinct from [message roles](./message-roles.md). Roles are the concept, broadly shared across providers, though names and placement differ: OpenAI has `developer` and `tool` roles, while Anthropic takes the system prompt as a separate parameter and puts tool results in user turns. The template is the wire format for a specific model, and getting it wrong is invisible at the API layer because the request still looks valid. Hosted APIs apply the correct template for you. When you run an [open-weight model](./open-weight-models.md) yourself, the serving stack has to do it, and it has to do it with the right one.

A mismatch is hard to spot and costly. For example, imagine moving a model from a hosted endpoint to your own [GPU serving](./gpu-serving.md) cluster, where the launch script passes `--chat-template` pointing at a Jinja file copied from a different model family. Every request is valid, the model still answers, and eval scores drop by a wide margin because the role markers and end-of-turn tokens are not the ones it was trained on. Recent vLLM versions refuse chat requests when a model has no template at all, but they cannot tell that an explicit override is the wrong one, and some llama.cpp-based servers still fall back to a generic format when the template is missing. The fix is a one-line config change; finding it takes much longer if you start by blaming quantization.

| Symptom | Likely template problem |
| --- | --- |
| System prompt ignored | Rendered without a system marker |
| Model keeps writing after its answer | End-of-turn token not emitted or not a stop sequence |
| Few-shot examples bleed into the answer | Assistant turns not closed properly |
| Tool calls come back as prose | Tool-call format differs from what the template expects |

Treat the rendered prompt as an artifact you can inspect. Log or test the exact string produced for a known conversation, compare it against the model card's reference, and check that the end-of-turn token is configured as a [stop sequence](./stop-sequences.md). The [tokenizer](./tokenizer.md) and template ship together for a reason; when you swap or quantize a model, verify both. The same care applies to a [base model](./base-vs-chat-model.md), which has no template at all and needs a different prompting style entirely.

_Usage:_

- "Print the rendered prompt, I want to see the actual role markers going in."
- "Evals dropped and nothing changed except the serving stack, check the chat template."
- "Someone pointed `--chat-template` at the Llama file, and this is a Qwen model."
