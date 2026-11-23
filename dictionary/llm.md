---
title: LLM (Large Language Model)
description: A neural network trained on huge amounts of text to predict the next token, used as the core engine of most AI products.
difficulty: beginner
interview: "A product manager asks why the support assistant gave two different answers to the same question an hour apart. How do you explain what the LLM is doing?"
interviewAnswer: "Look for next-token prediction over a probability distribution, sampling settings like temperature, and the fact that the model keeps no memory between calls. Good answers also note knowledge cutoffs, fluent but unverified output, and pinning the model version and settings to narrow variation."
buildThis:
  title: Build a tiny character-level language model from scratch
  goal: Train a minimal neural network in PyTorch that predicts the next character in a text file.
  steps:
    - "Load a small text file like Shakespeare's works and convert characters to integer indices."
    - Define a simple embedding and linear layer stack using PyTorch.
    - Write a training loop with cross-entropy loss to optimize next-character prediction.
    - Generate new text by sampling characters autoregressively from the trained model.
  skills:
    - PyTorch
    - Foundations
    - Neural networks
    - Python
  time: a day
  stretch: Upgrade the model architecture from a simple feedforward network to a tiny single-head attention block.
---

A large language model is a neural network, almost always a [transformer](./transformer.md), trained to predict the next piece of text given everything before it, an objective called [next-token prediction](./next-token-prediction.md). That objective, repeated over trillions of [tokens](./tokens.md) and followed by [post-training](./pretraining-vs-post-training.md) on instructions and human feedback, produces a system that can summarize, translate, classify, write code and hold a conversation. Nothing in the model "knows" facts the way a database does; it has learned statistical patterns that usually line up with facts, and sometimes do not.

For an engineer, the useful mental model is a stateless function. You send a [prompt](./prompt.md), the model reads it inside a fixed [context window](./context-window.md), and it returns generated text. It does not remember the previous request unless you send that history again. Teams that miss this point end up confused when a chatbot "forgets" the user's name halfway through a session, when the real cause is that the conversation history was trimmed before the call.

The gap between a pattern matcher and a source of truth shows up quickly in production. For example, an internal HR assistant that answers leave questions straight from the model will sooner or later state a carry-over allowance the company never had, in the same tone as its correct answers. That is [hallucination](./hallucination.md), and it is a property of how these models work rather than a bug in one vendor's release. The usual fix is feeding the assistant the actual policy text through [RAG](./rag.md) and checking answers with [evals](./evals.md).

Choosing a model is mostly a trade-off between quality, cost and speed. Larger models tend to reason better but cost more per token and take longer to respond; smaller ones are cheap and fast but stumble on multi-step tasks. Many current models also let you trade latency and cost for more reasoning per request through a thinking or effort setting, covered under [reasoning models](./reasoning-models.md). Most production systems end up using more than one model, sending easy requests to a small one and hard ones to a large one, which is the idea behind [model routing](./model-routing.md).

_Usage:_

- "Most of the work is in the retrieval and the evals around the LLM."
- "Swap the LLM for the smaller one on classification, it's ten times cheaper and just as accurate."
- "Remember the LLM is stateless, so we have to resend the chat history every turn."
