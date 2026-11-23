---
title: Next-Token Prediction
description: The training objective behind language models, where the model guesses a probability for every possible next token.
difficulty: beginner
interview: "A form-filling assistant keeps completing customer addresses with plausible but wrong postcodes. How does the training objective explain this, and what would you change?"
interviewAnswer: "A good answer explains that the model predicts likely text rather than looking facts up, so a postcode that fits the pattern beats one it was never shown. The fix is to supply the real value in the prompt or via a lookup tool, lower sampling randomness where the API allows it, and add a check that rejects completions for fields the model cannot know."
buildThis:
  title: Watch a model pick its next token
  goal: Print the top candidate tokens and their probabilities at each step of a short completion.
  steps:
    - Load a small open-weight model such as Qwen3-0.6B or GPT-2 locally with the Hugging Face transformers library.
    - Feed it a sentence fragment and read the logits for the final position.
    - Apply softmax to the logits and print the ten most likely tokens with their probabilities.
    - Append the chosen token and repeat for ten steps, once greedily and once with sampling.
  skills:
    - Python
    - Hugging Face
    - Probability
  time: an afternoon
  stretch: Plot how the probability of the top token changes as you raise the temperature from 0.1 to 2, treating 0 as greedy argmax.
---

Next-token prediction is the objective a language model learns during pretraining and supervised fine-tuning: given every token so far, output a probability for each token in the vocabulary being the next one. Training pushes those probabilities toward whatever token actually came next in the data. Later preference and reinforcement stages use other losses, but the model still produces output one token at a time. Everything an [LLM](./llm.md) does in production, from answering questions to calling tools, is this one step repeated until a stop condition is hit.

Each step outputs a probability distribution, and your sampling settings turn it into text. Picking the single most likely token every time is greedy decoding. Sampling draws from the distribution, with [temperature](./temperature.md) and [top-p sampling](./top-p-sampling.md) reshaping it first on models that expose those settings. The same prompt can therefore produce different outputs, and the right setting depends on whether you want a deterministic classifier or varied marketing copy.

This objective is why models are confidently wrong. For example, imagine a form-filling assistant that completes partial customer records. It fills in postcodes that look correct for the city but belong to a different street, and nobody notices for a week. The model has learned what postcodes for that city tend to look like, without learning which postcode goes with which address. From its point of view, a plausible postcode is a good prediction. That is the mechanism behind [hallucination](./hallucination.md): there is no separate "look up the fact" step, only "predict likely text".

The fix is to stop asking the model to know things it cannot know. Move the postcode to a lookup tool, tell the model in the prompt to leave unknown fields blank, and add a validation rule that rejects any postcode not matching the address database. Lowering sampling randomness for that field also helps where the API allows it, since variety is a liability when there is exactly one right answer.

Understanding the objective also clarifies what [tokens](./tokens.md) and [pretraining versus post-training](./pretraining-vs-post-training.md) mean. Pretraining is next-token prediction on huge amounts of text. Post-training starts with the same objective on curated conversations, then adds preference and reinforcement stages that reward whole responses. The model remains a predictor throughout; post-training changes which continuations it rates as likely.

_Usage:_

- "It has no postcode table. It writes what a postcode here usually looks like."
- "At temperature zero we get the same wrong answer every time, which at least makes it reproducible."
- "The model doesn't know the field is empty; it just sees a prompt where the next token is probably a number."
