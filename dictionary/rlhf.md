---
title: RLHF (Reinforcement Learning from Human Feedback)
description: Training a model with human preference judgments so its answers become more helpful, safer, and closer to what people want.
difficulty: advanced
interview: "Your bot agrees with users' incorrect claims and pads terse error messages with apologies. How does preference training explain this, and what can you do as an application team?"
interviewAnswer: "Look for reward models favoring agreeable, confident or polished answers, which leads to sycophancy and confident hallucination, overriding trained style with explicit instructions and examples, adding evals where the user is wrong or the answer is unknown, and when fine-tuning is worth it."
buildThis:
  title: Train a small reward model and see what it rewards
  goal: Build the reward-model half of RLHF from preference pairs and find out which surface features it pays for.
  steps:
    - Load a few thousand chosen and rejected pairs from a public preference dataset such as trl-lib/ultrafeedback_binarized.
    - "Train a reward model on top of a small instruct model such as Qwen2.5-0.5B-Instruct with TRL's RewardTrainer and LoRA on a free Colab or Kaggle GPU."
    - Measure accuracy on held-out pairs, meaning how often the chosen answer scores above the rejected one.
    - Take 20 good answers, make variants that are longer, more apologetic or bullet-formatted without changing the facts, and chart how the reward score moves.
  skills:
    - Hugging Face TRL
    - reward modeling
    - Python
    - evals
  time: a weekend
  stretch: Use the reward model in a short policy-optimization run with TRL (for example GRPOTrainer) on a tiny instruct model and check whether the policy picks up the features you found.
---

RLHF is a training stage that shapes a model's behavior using human judgments of which answers are better. The method was introduced by Christiano et al. in 2017 and applied to language models in InstructGPT (Ouyang et al., 2022). After a model is pretrained and taught to follow instructions through [supervised fine-tuning](./supervised-fine-tuning.md), people compare pairs of its responses and pick the preferred one. Those preferences train a reward model, and the [LLM](./llm.md) is then optimized to produce responses that the reward model scores highly, which is also where [reward hacking](./reward-hacking.md) creeps in. Newer methods such as [direct preference optimization](./dpo.md) skip the separate reward model but rely on the same kind of preference data.

Most application engineers never run RLHF themselves, but they live with its effects every day. A chat model's tendency to be polite, to hedge, to refuse certain requests, and to format answers with headings and bullet points comes from post-training as a whole: the example conversations and the preference stage, plus whatever system prompt the provider adds. For example, if a customer-facing bot keeps adding apologies to error messages that should be terse, the cause is often trained-in preference rather than your [system prompt](./system-prompt.md), and you have to override it explicitly with instructions and examples.

Preference training also explains some failure modes. Reward models can favor answers that sound confident and thorough over answers that are correct, which nudges models toward plausible [hallucination](./hallucination.md) rather than admitting uncertainty. It can produce sycophancy, where the model agrees with a user's wrong claim because agreement was rated well. Knowing this helps when writing prompts and [evals](./evals.md): test explicitly for "the user is wrong" and "the answer is unknown" cases.

| Stage | Data | What it teaches |
|---|---|---|
| Pretraining | Huge raw text corpus | Language and world knowledge |
| Supervised fine-tuning | Prompt and response examples | Following requests |
| Preference training (RLHF, DPO) | Human or AI rankings of responses | Which answers people prefer |

Teams with their own models sometimes run preference training on domain data. This is far more involved than standard [fine-tuning](./fine-tuning.md): it needs consistent labeling guidelines, many comparisons, and careful monitoring to avoid the model gaming the reward. Some pipelines replace human raters with an [LLM-as-judge](./llm-as-judge.md), which is cheaper but inherits the judge's biases. For most product teams, prompt changes and supervised fine-tuning are the right first tools.

_Usage:_

- "Our prompt never asks it to apologize. That habit comes from post-training."
- "Add eval cases where the user is confidently wrong; we're seeing sycophancy."
- "We tried DPO on our support transcripts, but labeling consistency was the real bottleneck."
