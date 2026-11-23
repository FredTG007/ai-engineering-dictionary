---
title: Supervised Fine-Tuning (SFT)
description: Training a pretrained model on prompt and ideal-response pairs so it learns to imitate those responses.
difficulty: advanced
interview: "After SFT on 2,000 support transcripts, your model copies agents' typos and sometimes invents order numbers. What went wrong and how would you rebuild the dataset?"
interviewAnswer: "Strong answers explain that SFT imitates its data, including errors and facts the model cannot know. The rebuild cleans and reviews examples, removes answers that depend on information the model will not have, masks the loss to response tokens, holds out a test set, and compares against a prompt-only baseline."
buildThis:
  title: Fine-tune a small model on custom instructions
  goal: Train a small open-weights model on a few hundred prompt-response pairs with QLoRA and compare it with the base model.
  steps:
    - Write or collect two to three hundred reviewed prompt-response pairs, save them as JSONL in chat format, and hold out thirty for testing.
    - "Load a small instruct model such as Qwen2.5-1.5B-Instruct or Llama 3.2 1B in 4-bit with Unsloth or Hugging Face TRL's SFTTrainer, using the model's own chat template and loss on response tokens only."
    - Train a LoRA adapter for one to three epochs on a free Colab or Kaggle GPU.
    - Generate answers for the held-out prompts from the tuned and base models and compare them side by side.
  skills:
    - PyTorch
    - QLoRA
    - Hugging Face
  time: a day
  stretch: Evaluate the fine-tuned model against the base model using an automated LLM-as-judge scoring script.
---

Supervised fine-tuning (SFT) trains a pretrained model on examples of a prompt paired with the response you want, adjusting its weights so it produces similar responses to similar prompts. It is the most common form of [fine-tuning](./fine-tuning.md), and it is also the stage that turns a raw pretrained [LLM](./llm.md) into an instruction-following assistant before any preference training.

SFT teaches imitation, and the model imitates everything in the data. Picture a small model tuned on a few thousand raw support transcripts. It reproduces the agents' typos, their habit of saying "let me check that for you" with nothing to check, and order numbers that look plausible but do not exist. The human agents had looked those numbers up in a tool the model never sees, so the model learns to produce the shape of an order number without the lookup. That is a training-data cause of [hallucination](./hallucination.md).

The training objective is next-token prediction on the target response. Each example is formatted with the same [chat template](./chat-template.md) the model will see at inference time, and the loss is usually computed only on the response [tokens](./tokens.md), so the model learns to answer rather than to reproduce prompts. Getting the template wrong is a common bug that raises no error: the tuned model works in the notebook and degrades behind the serving stack.

| Choice | Typical guidance |
|---|---|
| Dataset size | Hundreds to a few thousand reviewed examples for a narrow task |
| Data source | Curated or corrected outputs, not raw logs |
| Method | Full fine-tuning or [LoRA](./lora.md) adapters |
| Held-out set | Split before training, never tuned against |
| Baseline | The best prompt-only version of the same task |

SFT has limits that preference methods address. It shows the model one good answer per prompt but never says which of two plausible answers is worse, so it is weak at teaching subtle quality judgments. Teams that need that usually follow SFT with [DPO](./dpo.md) or [RLHF](./rlhf.md) on preference pairs. Measure each stage with [evals](./evals.md) against the untuned baseline, because a better prompt sometimes closes most of the gap.

_Usage:_

- "SFT learned the agents' typos. Clean the transcripts before the next run."
- "Mask the loss to the assistant turns; we were training it to write user messages."
- "Strip any example where the answer depends on data the model won't have."
