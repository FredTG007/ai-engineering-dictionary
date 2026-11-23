---
title: Tokenizer
description: The component that splits text into the token IDs a model reads, usually learned with byte-pair encoding over a training corpus.
difficulty: intermediate
interview: "Your cost model, built on one provider's tokenizer, underestimated the bill by 30 percent after you switched model families, and Thai users cost more than English ones. What is going on?"
interviewAnswer: "A good answer explains that each model family has its own tokenizer and vocabulary, and that BPE merges frequent byte sequences, so well-represented languages compress better than others and code, numbers and whitespace tokenize differently. The fix is counting with the target model's tokenizer or count-tokens endpoint, per language and feature."
buildThis:
  title: Build a custom byte-pair encoding tokenizer
  goal: Write a Python script from scratch that trains a simple BPE tokenizer on a small text file and encodes new text.
  steps:
    - Count character pair frequencies in a sample text corpus.
    - Merge the most frequent pair into a new vocabulary token.
    - Repeat the merge process until reaching a target vocabulary size.
    - Write encode and decode functions to convert strings to integer ID arrays.
  skills:
    - Python
    - BPE
    - Text processing
  time: an afternoon
  stretch: Add regex pre-tokenization rules to prevent the tokenizer from merging across punctuation marks, matching real-world behavior.
---

A tokenizer converts text into the sequence of integer IDs a model actually processes, and converts the model's output IDs back into text. It is fixed when the model is trained, so every [LLM](./llm.md) family ships with its own, and the same sentence can become a different number of [tokens](./tokens.md) depending on which model you call.

Most current tokenizers use [byte-pair encoding](./byte-pair-encoding.md) (BPE) or a close relative. Training starts from individual bytes or characters and repeatedly merges the most frequent adjacent pair into a new symbol, until the vocabulary reaches a target size, commonly from about 32,000 to over 200,000 entries. Common words end up as single tokens, rarer words split into pieces, and in byte-level tokenizers anything unusual falls back to individual bytes, so no input is ever unrepresentable.

The merge rules reflect the training data, which produces uneven costs. A budget built from English traffic can badly underestimate users who write in Thai or Hindi, because those scripts were less common in the tokenizer's corpus and break into many more tokens per word. The same effect hits code, long numbers and unusual whitespace. Switching model families, or even moving to a newer model in the same family, can shift token counts for identical text by a noticeable margin in either direction, so a forecast built on the old tokenizer drifts.

| Input | Typical behavior |
|---|---|
| Common English words | One token each, often including the leading space |
| Rare words and names | Split into several subword pieces |
| Numbers | Split into chunks, which is one reason arithmetic is unreliable |
| Non-Latin scripts | Often many more tokens per word |
| JSON and code | Braces, quotes and indentation add up quickly |

Tokenization also explains some odd model behavior. A model sees "strawberry" as a few multi-letter pieces rather than individual letters, which is why it can miscount characters, and a stray trailing space can change how a prompt is split. For budgeting, [cost tracking](./cost-tracking.md) and [context window](./context-window.md) checks, always count with the exact tokenizer of the model you deploy. For hosted models with no published tokenizer, such as current Claude and Gemini models, use the provider's token-counting endpoint.

_Usage:_

- "Don't estimate with characters divided by four, run the real tokenizer."
- "Our Korean prompts are nearly three times the tokens of the English ones."
- "The new model's tokenizer splits our prompts into more tokens than the old one. Re-run the cost forecast."
