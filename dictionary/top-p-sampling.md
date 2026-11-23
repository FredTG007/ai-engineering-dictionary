---
title: Top-p Sampling
description: A sampling method that limits each next-token choice to the smallest set of tokens whose probabilities add up to p.
difficulty: intermediate
interview: "Generated product copy from your self-hosted model has random foreign tokens in some places and odd repetition in others, and both temperature and top-p were changed. How do you debug it?"
interviewAnswer: "A good answer explains that top-p keeps the smallest set of tokens reaching probability p while temperature reshapes the distribution, so tuning both at once is hard to reason about. It resets both to defaults, adjusts one knob at a time, notes that many hosted frontier models no longer accept top_p at all, and that sampling does not fix factual errors."
buildThis:
  title: Build a top-p sampler from scratch
  goal: Write a Python function that takes next-token probabilities and applies top-p filtering before sampling.
  steps:
    - Create a dictionary of dummy tokens and their probabilities that sum to 1.
    - Sort the tokens in descending order of probability.
    - Keep tokens up to and including the first one that takes the cumulative probability to p or above, and drop the rest.
    - Renormalize the kept probabilities, sample a token with NumPy, and test the edge case where the top token alone exceeds p.
  skills:
    - Python
    - Probability
    - NumPy
  time: under an hour
  stretch: Combine temperature scaling and top-p filtering into one sampling function and run it on real logits from a small Hugging Face model.
---

Top-p sampling, also called nucleus sampling, restricts which tokens the model is allowed to pick at each step. It was introduced by Holtzman et al. in "The Curious Case of Neural Text Degeneration" (2019). The model ranks every candidate [token](./tokens.md) by probability, then keeps the smallest set of top tokens whose combined probability reaches the threshold p. Sampling happens within that shortlist. With p set to 0.9, the long tail of unlikely tokens making up the last 10 percent is discarded.

The point is to cut off nonsense without forcing the model to always take the single most likely word. When the model is confident, the nucleus might contain one or two tokens; when it is uncertain, it might contain dozens. That adaptive behavior is what distinguishes top-p from top-k, which keeps a fixed number of candidates regardless of confidence.

Top-p and [temperature](./temperature.md) both control randomness, and changing both at once makes behavior hard to reason about. Temperature reshapes the probabilities; top-p then trims the list. For example, someone trying to make product copy "creative but safe" might set temperature to 1.3 and top-p to 0.5. The two settings pull against each other, and the text comes out oddly repetitive in some places and bizarre in others. Resetting top-p to its default and tuning only temperature gives predictable results.

On many current hosted frontier models you cannot set top-p at all: OpenAI's reasoning models and Anthropic's Claude models from Opus 4.7 onward reject `top_p` with an error, and you steer them with effort or thinking settings instead. Where it is available, such as open-weights models you serve yourself and older or smaller hosted models, leave it at the default and adjust temperature first. Reach for top-p when you see rare, off-topic tokens slipping into otherwise sensible output, such as random foreign words or broken formatting in long generations. Check the API documentation for the [LLM](./llm.md) you call before sending either parameter.

Neither setting addresses accuracy. If outputs contain a [hallucination](./hallucination.md), the usual cause is missing or misleading context, and the fix belongs in the [prompt](./prompt.md) or retrieval.

_Usage:_

- "Don't touch top-p and temperature together, pick one."
- "On the local model, top-p at 0.9 cut the stray Cyrillic tokens in long outputs."
- "The new hosted model rejects top_p, so take it out of the shared config."
