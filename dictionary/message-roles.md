---
title: Message Roles
description: The system, user, assistant and tool labels on each chat message that tell the model who said what and what to trust.
difficulty: beginner
interview: "A colleague puts all the bot's rules at the top of the first user message instead of in the system prompt, and the rules keep getting ignored after a few turns. Why, and what would you change?"
interviewAnswer: "Look for the point that models are post-trained to weight the system role as standing instructions and user turns as requests, so rules in a user message fade as the conversation grows and are easier for later user text to override. The fix is moving rules to the system message (or developer role), keeping user content in user turns, and using assistant turns for examples of desired output."
buildThis:
  title: Test how role placement changes behavior
  goal: Measure whether the same instruction is followed more reliably in the system role than in the user role.
  steps:
    - Write one strict rule such as always replying in exactly three bullet points.
    - Build twenty short multi-turn conversations that tempt the model to break the rule.
    - Run each conversation twice, once with the rule in the system message and once at the top of the first user message.
    - Count rule violations for each placement and record the difference.
  skills:
    - Prompting
    - Python
    - Evals
  time: under an hour
  stretch: Add a third variant that repeats the rule as a short reminder in every user turn and see whether it helps or hurts.
---

Message roles are the labels attached to each message in a chat request. The common ones are system for standing instructions from the developer, user for what the person said, assistant for what the model said earlier, and tool for results returned from a function call. The model is post-trained on conversations that use these labels, so it has learned to treat each role differently: the system turn as rules to keep, user turns as requests to answer, assistant turns as its own prior words, and tool turns as data. That is a trained tendency, not enforcement; instructions injected into a tool result can still be followed.

The roles are the concept; the [chat template](./chat-template.md) is how they are written for a given model, and the API wire formats differ. OpenAI calls the instruction role `developer` on its newer models. Anthropic takes the system prompt as a separate top-level parameter and returns tool results as blocks inside a user turn. Gemini names the assistant role `model` and takes a separate system instruction. A prompt built from clean roles still ports between providers more easily than one that mashes everything into a single text block.

Putting content in the wrong role causes bugs that are hard to spot. A typical case: an assistant's rules sit at the top of the first user message because an early prototype had no system field. The rules work for short chats and fade as conversations grow, until the bot ignores its own formatting constraints several turns in. Because the rules live in a user turn, any later user turn carries the same authority and can override them, which makes [prompt injection](./prompt-injection.md) much easier. Moving the rules into the [system prompt](./system-prompt.md) and leaving user turns for user content fixes the fading and removes the easiest override, without changing a word of the rules.

| Role | Carries | Should contain | Should not contain |
| --- | --- | --- | --- |
| system | Standing instructions | Persona, rules, output format, stable reference text | Untrusted text (user uploads, web pages, tool output) |
| user | Requests | What the person actually said, retrieved context clearly marked | Developer rules |
| assistant | Prior model output | Earlier answers, worked examples | Hidden instructions |
| tool | Function results | Raw data from [tool calling](./tool-calling.md) | Anything meant as a command |

Roles also give you a clean way to show rather than tell. [Few-shot examples](./few-shot-prompting.md) work well as alternating user and assistant turns before the real request, because the model reads its own earlier answers as a pattern to continue. End the request with the real user message, so the model's reply is the next assistant turn.

_Usage:_

- "Move the rules into the system message; they don't belong in a user turn."
- "The tool role helps, but the model can still follow text inside that JSON, so that step gets no write tools."
- "Put the examples in as fake assistant turns, it copies its own style better than a description."
