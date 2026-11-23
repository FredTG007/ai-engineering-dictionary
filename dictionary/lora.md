---
title: LoRA (Low-Rank Adaptation)
description: A cheap fine-tuning method that trains small add-on matrices instead of all model weights, producing compact swappable adapters.
difficulty: advanced
interview: "You need distinct tone and terminology for twenty enterprise customers on one self-hosted model. How would LoRA adapters fit, and what are the operational trade-offs?"
interviewAnswer: "A good answer explains training small low-rank matrices on a frozen base, so each customer gets a compact adapter instead of a full model copy. It then covers serving many adapters on one base, rank and data quality, retraining when the base changes, and evaluating each adapter against the base."
buildThis:
  title: Train LoRA adapters at three ranks and serve them on one base
  goal: Find the smallest LoRA rank that learns a task, then serve two adapters from one base model.
  steps:
    - Prepare two small chat-format JSONL datasets (around 200 examples each) for two different styles or tasks, and hold out 20 examples of each.
    - Train adapters for the first task at ranks 4, 16 and 64 (alpha set to twice the rank) with Hugging Face PEFT plus TRL or Unsloth on a free Colab GPU.
    - Score each rank on the held-out set and note adapter size and training time.
    - "Train an adapter for the second task at the best rank, then serve the base model with both adapters through vLLM's LoRA support and pick one per request."
  skills:
    - PEFT
    - Fine-tuning
    - Evaluation
    - vLLM
    - Python
  time: a weekend
  stretch: Merge the best adapter into the base weights, then compare latency and output against serving it as a separate adapter.
---

LoRA is a way to fine-tune a large model by training only a small number of extra parameters, introduced by Hu et al. at Microsoft in 2021 ("LoRA: Low-Rank Adaptation of Large Language Models"). Instead of updating every weight in the network, it freezes the original model and learns pairs of thin matrices that are added alongside selected layers. The result is an adapter that is often a few megabytes to a few hundred megabytes, compared with many gigabytes for a full copy of the model.

The practical reason teams adopt LoRA is cost and hardware. A typical case: full fine-tuning of a mid-sized [open-weight model](./open-weight-models.md) needs a multi-GPU node the team does not have, while a LoRA run of the same [fine-tune](./fine-tuning.md) fits on a single GPU overnight. For narrow tasks such as classification or a house style, LoRA results on [evals](./evals.md) are often close to a full fine-tune, though not always, so compare on your own task.

Adapters also change how you serve models. Because the base model stays frozen, one deployment can load many adapters and choose one per request, for example a separate adapter per customer or per task. This avoids running a full model copy for each variant, which would multiply GPU memory needs. Serving stacks for [GPU serving](./gpu-serving.md) increasingly support loading and switching adapters on the fly. Adapters kept separate add a small overhead per request; an adapter merged into the base weights adds no inference latency at all, but can no longer be swapped.

LoRA has a few settings that matter in practice. The rank controls adapter capacity: too low and the model cannot learn the task, too high and you lose the efficiency benefit and risk overfitting. The alpha setting scales the adapter's effect and is usually set relative to rank, often equal to it or twice it. Which layers receive adapters also affects quality. Variants such as [QLoRA](./qlora.md) combine LoRA with [quantization](./quantization.md) of the frozen base model, cutting memory further so larger models fit on smaller cards.

The limits are the same as for fine-tuning generally. LoRA teaches style, format, and narrow skills well, but it does not make a model reliably know new facts, and a poorly curated dataset produces a poorly behaved adapter however efficient the training was. Treat adapters as versioned artifacts, tied to a specific base model version, because an adapter trained on one base will not work on another.

_Usage:_

- "Train a LoRA adapter per customer and hot-swap them on the shared base model."
- "Rank 8 underfit; bump it to 32 and rerun the eval."
- "That adapter was trained on the old base checkpoint, it won't load on the new one."
