---
title: Tokens
description: The chunks of text a language model actually reads and writes, and the unit you are billed and rate-limited by.
difficulty: beginner
interview: "Your LLM bill tripled this month with flat traffic, and the only recent change was a feature that adds API data to prompts. How do you investigate?"
interviewAnswer: "Strong answers measure input and output tokens per feature, note that JSON keys, braces and quotes tokenize poorly, and trim fields or reformat the data compactly. They also check output and reasoning tokens, which are priced higher than input, and add per-feature cost tracking so spikes surface in days."
buildThis:
  title: Build a token-budget cost calculator
  goal: Create a command-line tool that estimates API costs and tracks character-to-token ratios across different model tokenizers.
  steps:
    - "Count tokens with tiktoken for OpenAI models, Hugging Face tokenizers for open-weights models, and the provider's count-tokens endpoint for Claude and Gemini."
    - Write a function that counts tokens for any input text file with each of those methods.
    - Put current per-million input and output prices for each model in a small config file and estimate the cost of the file as input plus an assumed output length.
    - Print a table comparing token counts, characters per token and estimated cost across models.
  skills:
    - Python
    - API pricing
    - CLI
  time: under an hour
  stretch: Build a local web UI using Streamlit that highlights individual tokens with alternating background colors as you type.
---

Tokens are the units a language model processes, mostly text but also images and audio once they are encoded. A [tokenizer](./tokenizer.md) splits input into pieces that are often whole common words, fragments of rarer words, punctuation or whitespace. As a rough rule, one token is about four characters of English, but code, numbers and non-English text usually take more tokens per character.

Tokens matter because almost every limit and cost in an [LLM](./llm.md) system is measured in them. The [context window](./context-window.md) is a token budget. Provider pricing is per million input and output tokens, with output usually priced several times higher. Three details often dominate the bill: [reasoning models](./reasoning-models.md) bill their hidden thinking as output tokens even when you never see it, cached prompt prefixes from [prompt caching](./prompt-caching.md) are billed at a fraction of the normal input price, and images and audio are converted to tokens too. [Rate limits](./rate-limits.md) are often expressed as tokens per minute. If you only think in characters or words, your estimates will drift.

A common production surprise is the bill that jumps without any change in traffic. A typical cause is a feature that pastes full JSON API responses into the prompt. The payloads are full of repeated keys, quotes and braces, all of which tokenize poorly. Trimming unused fields and reformatting the data as compact text often cuts input tokens by more than half. Proper [cost tracking](./cost-tracking.md) per feature would have caught it in days rather than weeks.

Output tokens deserve separate attention because they drive both cost and [latency](./latency.md). The model generates output one token at a time, so a response twice as long takes roughly twice as long to finish. Asking for concise answers, capping the maximum output length, and avoiding verbose formats are the cheapest optimizations available. Always count with the tokenizer for the specific model you call, since different model families split the same text differently.

_Usage:_

- "That prompt is 9k tokens before the user even types anything."
- "Output tokens are four times the price, so tell it to stop writing essays."
- "Run it through the tokenizer, character counts are useless for budgeting."
