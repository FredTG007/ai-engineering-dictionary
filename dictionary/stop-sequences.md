---
title: Stop Sequences
description: Strings that make the model stop generating as soon as they appear in the output.
difficulty: intermediate
interview: "Your classifier prompt asks for a single label, but after a model upgrade every reply adds a paragraph explaining the choice, and output cost has tripled. What is a cheap fix, and what could go wrong with it?"
interviewAnswer: "A good answer adds a stop sequence at the boundary after the label, such as a newline, so generation ends before the explanation, saving tokens and time. It notes the risks: the string may appear inside legitimate content and truncate it, the client should check the finish reason to tell a stop-sequence cut from a length cut, and a prompt fix or eval should back it up."
buildThis:
  title: Build a stop-sequence tester
  goal: Measure how much output and latency a stop sequence saves on a real prompt, and how often it fires early.
  steps:
    - "Write a prompt that tends to produce a trailing section you do not want, such as a \"Sources:\" list or a sign-off."
    - Run fifty generations without a stop sequence and record output tokens, time and finish reason per request.
    - Run the same fifty with the section header as a stop sequence and record the savings and how many ended with the stop-sequence finish reason.
    - Scan both sets for cases where the stop string appeared inside wanted content and cut it short.
  skills:
    - Python
    - API calls
    - Latency
  time: under an hour
  stretch: Compare the stop-sequence approach with a prompt instruction that asks the model to omit the section, on both cost and reliability.
---

A stop sequence is a string you give the API alongside the prompt; as soon as the generated text contains it, the model stops and the sequence itself is dropped from the output. It is the cheapest control you have over where output ends. Chat models already use a built-in end-of-turn token for this purpose, and custom stop sequences let you add your own boundaries on top.

The common uses are all about boundaries. A delimiter such as a closing tag stops a model from adding commentary after a block of [structured output](./structured-output.md). A section header stops a model that insists on appending a summary or sign-off nobody wanted. With a [base model](./base-vs-chat-model.md), a stop sequence such as a newline followed by the user's label is what prevents the model from writing the user's next turn itself. Each of these also caps [tokens](./tokens.md), which saves money and shortens [latency](./latency.md), because the model never generates the part you would have thrown away.

A typical case: after a model upgrade, a summarizer starts ending every reply with a long "Sources:" section that the prompt did not ask for and the UI does not display. Cost and tail latency both rise. Adding "Sources:" as a stop sequence brings them back down the same day, and buys time to fix the prompt so the section is not generated at all.

| Situation | Stop sequence | Effect |
| --- | --- | --- |
| Unwanted trailing section | The section's header | Output ends before it is written |
| Model invents the next user turn | The user label, e.g. a newline then "User:" | Generation halts at the turn boundary |
| One item wanted from a list | The newline after the first item | Returns one item cheaply |
| Closing a block | The closing tag or fence | No commentary after the block |

The main pitfall is the stop string appearing inside legitimate content. A stop sequence on "Sources:" will also cut a summary that happens to say "the report's sources: internal and external". Choose distinctive multi-character strings, and use a bare newline only when the output is a single line by design. Check the provider's limits too: OpenAI accepts at most four stop strings, and some reasoning models do not support the parameter at all, so check before relying on it.

[Streaming](./streaming.md) needs one more check. Hosted APIs such as OpenAI's and Anthropic's hold back a partial match and never send the stop string itself, even when streaming. What the client must do is read the finish reason so it knows why the stream ended. Anthropic reports `stop_reason: "stop_sequence"` and names the matched string; OpenAI reports `finish_reason: "stop"` for both a natural end and a stop sequence, and `"length"` when the token limit cut the reply. Some self-hosted servers and client-side stop matching do leak a few characters of the stop string, so test yours. A stop sequence is a guard and should be paired with an eval that checks outputs are complete.

_Usage:_

- "Add 'Sources:' as a stop sequence for now and fix the prompt properly next sprint."
- "It stopped mid-sentence because the stop string showed up inside the quote."
- "For the base model the stop is the user label, otherwise it talks to itself."
