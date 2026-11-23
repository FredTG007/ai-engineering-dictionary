---
title: Distillation
description: Training a smaller, cheaper model to imitate a larger model's outputs on your task so you keep most of the quality at lower cost.
difficulty: advanced
interview: "A large model tags millions of documents well but costs more than the feature earns. How would you distill it, and how would you know the student is good enough?"
interviewAnswer: "A strong answer samples inputs that match production, curates teacher outputs with validators or a judge, fine-tunes a small student, and evaluates it on a golden set labeled independently of the teacher. It also checks that the task is narrow enough, reads the license terms, and routes low-confidence cases back to the teacher."
buildThis:
  title: Distill a large model into a small one for a narrow task
  goal: Generate labeled examples with a large model, fine-tune a small open model on them, and compare both on a held-out set.
  steps:
    - Pick a narrow task such as tagging support tickets into ten categories, and send 500 to 1,000 realistic inputs to a large model, saving each input and output.
    - Filter the outputs with a validator (valid label, valid JSON) and spot-check 50 by hand, dropping anything wrong.
    - "Write the kept pairs as JSONL chat records with a `messages` field, the format Hugging Face TRL's `SFTTrainer` accepts."
    - "Fine-tune a small model such as Qwen2.5-0.5B-Instruct with `SFTTrainer` (a free Colab GPU is enough, or use LoRA to save memory)."
    - Score teacher and student on 100 inputs you labeled yourself and compare accuracy, latency and cost per call.
  skills:
    - dataset prep
    - synthetic data
    - fine-tuning
    - evaluation
  time: a weekend
  stretch: "Route inputs where the student's top label has low probability to the teacher and measure how much quality that recovers."
---

Distillation is the process of using a large, capable model as a teacher to train a smaller student model. The idea comes from Hinton, Vinyals and Dean's "Distilling the Knowledge in a Neural Network" (2015), where the student learns to match the teacher's full probability distribution over outputs rather than just its top answer. That form still applies when you own the teacher's weights. With API models you only get text back, so the common version today is simpler: run the teacher on many representative inputs, collect its outputs, and [fine-tune](./fine-tuning.md) the student on those input and output pairs. Either way the student learns to reproduce the teacher's behavior on that task, usually at a fraction of the cost and with much lower latency.

The usual motivation is a feature that works well but costs too much at scale. A typical case: a document-tagging feature runs on millions of records, the large model's labels are excellent, but the monthly [inference](./inference.md) bill is larger than the revenue the feature brings in. The team runs the large model on a sample of a few thousand documents, trains a small model on the results, and serves the student instead. If the task is narrow, quality on their [evals](./evals.md) typically drops by a little while cost drops by an order of magnitude.

Distillation works best on narrow, well-defined tasks. Classification, extraction into a fixed schema, routing decisions, and short rewrites distill well because the student only needs to cover a limited range of behavior. Open-ended reasoning and broad conversation distill poorly; the student mimics the surface style without the underlying capability, and quality falls off sharply on inputs unlike the training set.

Teacher outputs need curating before you train on them. Teacher mistakes become student mistakes, so filter outputs with validators, spot checks, or an [LLM-as-judge](./llm-as-judge.md). Make sure the input sample matches production traffic, including the awkward edge cases, and keep a held-out [golden dataset](./golden-dataset.md) labeled independently of the teacher so you are not only measuring how well the student copies.

Check the provider's terms before distilling. Some commercial model licenses restrict using outputs to train competing models, while many [open-weight models](./open-weight-models.md) permit it. Distillation also pairs naturally with [model routing](./model-routing.md): the student handles the common cases, and the router escalates unusual or low-confidence inputs to the teacher.

_Usage:_

- "Distill the tagger into the small model; the big one is overkill for twelve labels."
- "Filter the teacher outputs first, or the student learns its mistakes too."
- "The student is great on invoices and terrible on anything else, which is expected."
