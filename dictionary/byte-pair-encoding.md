---
title: Byte-Pair Encoding (BPE)
description: The merge-based algorithm most tokenizers use to split text into subword pieces, which is why token counts vary by language.
difficulty: intermediate
interview: "Your cost dashboard shows support tickets in Thai costing far more per ticket than English tickets of similar content. Why, and what can you do about it?"
interviewAnswer: "Look for the point that BPE vocabularies are built from merge frequencies in training text that skews toward English and code, so scripts with fewer learned merges split into more, smaller pieces and cost more tokens for the same meaning. Fixes include measuring tokens per language in cost tracking, trimming prompts for those languages, or choosing a model whose tokenizer was trained on more multilingual text."
buildThis:
  title: Train a tiny BPE tokenizer from scratch
  goal: Implement the merge loop on a small corpus and watch the vocabulary form.
  steps:
    - Take a few thousand lines of text and convert them to UTF-8 bytes, so the starting vocabulary is the 256 byte values.
    - Count adjacent pairs, merge the most frequent pair into a new symbol, and repeat two hundred times.
    - Print the first fifty merges and tokenize a few new sentences with the result.
    - Compare token counts for English, Python code and a non-Latin script sample of similar meaning, then explain the gap from your merge list.
  skills:
    - Python
    - Tokenization
    - Algorithms
  time: an afternoon
  stretch: "Tokenize the same samples with `tiktoken` (o200k_base) and explain why its counts are so much lower than your 200-merge version."
---

Byte-pair encoding is the algorithm that builds the vocabulary used by most modern tokenizers. It began as a compression method (Philip Gage, 1994) and was adapted for neural machine translation by Sennrich, Haddow and Birch in 2016, whose version started from characters. Modern byte-level BPE, used since GPT-2, starts with the 256 byte values as the only symbols, counts which adjacent pair appears most often in a training corpus, merges that pair into a new symbol, and repeats until the vocabulary reaches a target size. The result is a list of merge rules. Encoding new text replays those rules, so frequent words become one token while rare words shatter into several.

Because merges are learned from frequency, a [tokenizer](./tokenizer.md) behaves in ways that surprise people. A word with a leading space is usually a different token from the same word without one. Capitalized and lowercase forms are separate tokens. Many tokenizers split long numbers into chunks of one to three digits (some into single digits), so the model never sees a large number as one unit and arithmetic is harder than it looks. Code indentation can consume a token per run of spaces. The tokenizer never sees meaning, only byte statistics.

The most expensive surprise is usually language. Imagine [cost tracking](./cost-tracking.md) broken down by region showing Thai support tickets costing two to three times as much as English tickets with similar content. The tokenizer's training data leaned toward English, so Thai script had far fewer learned merges and the same content took more tokens. Comparing by word count is misleading here, since Thai does not put spaces between words; compare by characters or by meaning instead. The same effect eats into the [context window](./context-window.md), so long conversations in such languages get truncated sooner. Newer tokenizers with larger, more multilingual vocabularies have narrowed this gap, but rarely closed it.

| Text | Why BPE handles it well or badly |
| --- | --- |
| Common English words | Frequent, so one merge covers the whole word |
| Non-Latin scripts | Fewer merges learned, so more tokens for the same content |
| Long numbers | Split into fixed small digit chunks, never one unit |
| Indented code | Whitespace runs become their own tokens |

The practical response is to measure rather than assume. Count [tokens](./tokens.md) with the exact tokenizer of the model you call, break the numbers down by language and content type, and budget prompts accordingly. When one language dominates your cost, compare tokenizers across model families, since a vocabulary trained on more multilingual text can cut the bill substantially without touching the prompt.

_Usage:_

- "Same ticket, translated, and the Thai version is more than double the tokens."
- "It's splitting the invoice numbers into three-digit groups, that's a tokenizer thing."
- "Leading space and no leading space are two different tokens, so your few-shot examples don't match."
