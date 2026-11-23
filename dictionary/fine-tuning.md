---
title: Fine-Tuning
description: Further training a pretrained model on your own examples so it adopts a specific format, style, or narrow skill more reliably.
difficulty: intermediate
interview: "A team wants to fine-tune a model on the internal wiki so it can answer policy questions. How would you respond, and where would fine-tuning fit better?"
interviewAnswer: "Strong answers explain that fine-tuning is poor at storing and updating facts and that RAG suits changing knowledge with citations. They place fine-tuning on format, style, fixed labels or replacing long few-shot prompts, and mention data quality over volume, held-out evals against a prompt baseline, and retraining overhead."
buildThis:
  title: Fine-tune a small open model to write in one style
  goal: Teach a small open-weights model one consistent output style and measure whether it beats a prompt-only baseline.
  steps:
    - "Write 60-100 examples as chat-format JSONL (a `messages` list with user and assistant turns) in the target style, and hold out 10 for testing."
    - "Fine-tune a small open model (around 1B-4B parameters) with a free Colab GPU and Unsloth or TRL's SFTTrainer, or with a hosted fine-tuning API."
    - Write the best prompt-only version you can for the base model, using a few of your examples as few-shot demonstrations.
    - Run both on the 10 held-out inputs and score style match and correctness side by side.
  skills:
    - Fine-tuning
    - Dataset preparation
    - JSONL
    - Python
    - Evaluation
  time: an afternoon
  stretch: Train a second run on a deliberately noisy copy of the data and compare, to see how much data quality matters.
---

Fine-tuning means continuing to train an existing [LLM](./llm.md) on a dataset of your own examples so that its weights shift toward the behavior you want. In its most common form, [supervised fine-tuning](./supervised-fine-tuning.md), you provide pairs of inputs and ideal outputs, the training process adjusts the model, and you get a new model version that you call like any other. It changes how the model behaves by default, rather than relying on instructions in each [prompt](./prompt.md).

The most common mistake is reaching for fine-tuning to teach the model facts. A typical case: a team trains a model on its internal wiki so it can answer policy questions, and the model produces fluent answers that blend old and new versions of the same policy. Fine-tuning is poor at reliably storing and updating knowledge, and every wiki change means another training run. [Retrieval-augmented generation (RAG)](./rag.md) suits that problem better, because the index can be updated in minutes and the answer can cite the passages it used.

Fine-tuning works well for consistent form and narrow skills. Good fits include always producing a strict output format, matching a house writing style, classifying into a fixed label set, or handling a domain's jargon. A classification feature that needed a 2,000-token [few-shot prompting](./few-shot-prompting.md) block to behave reliably, for example, can often be replaced by a fine-tuned small model with a short prompt, cutting both cost and latency.

Data quality matters more than data quantity. A few hundred carefully reviewed examples usually beat thousands of noisy ones, because the model learns the noise too. Hold out a test set before training, and compare the fine-tuned model against the best prompt-only baseline on your [evals](./evals.md). Many teams discover the baseline was nearly as good once the prompt was improved, which saves the ongoing cost of maintaining a custom model.

Fine-tuning creates operational obligations. Each custom model must be retrained when the base model is deprecated, re-evaluated when data changes, and versioned like code. Parameter-efficient methods such as [LoRA](./lora.md) make training cheaper and let you serve several variants on one base model, while [distillation](./distillation.md) is a specific use of fine-tuning to transfer a large model's behavior into a smaller one.

_Usage:_

- "Don't fine-tune to teach it the travel policy; put the policy in retrieval."
- "The fine-tuned small model matches the big one on classification at a tenth of the cost."
- "We need 300 clean examples, not 5,000 scraped ones."
