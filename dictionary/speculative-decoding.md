---
title: Speculative Decoding
description: A serving technique where a small draft model guesses several tokens ahead and the large model checks them in one pass.
difficulty: advanced
interview: "Your self-hosted model streams too slowly for a chat product at low traffic, but GPUs are mostly idle. Would speculative decoding help, and how would you know it is working?"
interviewAnswer: "Look for the point that decoding is memory-bandwidth bound, so one verification pass over several drafted tokens costs little more than one token. Strong answers add that acceptance rate sets the speedup, the output distribution is preserved, gains shrink at high batch sizes, and the proof is tokens per second and acceptance rate measured on real traffic."
buildThis:
  title: Build a mini speculative decoding loop
  goal: Write a greedy speculative decoding loop with a small draft model and a larger target model, and check it against the built-in version.
  steps:
    - Load a small draft model and a larger target model from the same family with Hugging Face transformers, such as Qwen2.5-0.5B-Instruct and Qwen2.5-3B-Instruct, so they share a tokenizer.
    - Write a loop where the draft model greedily proposes four tokens.
    - "Run the target model once over the prompt plus the draft, keep drafted tokens up to the first one the target would not have chosen, and append the target's own token at that point."
    - "Confirm the output matches plain greedy generation from the target, then compare tokens per second with it and with transformers' built-in generate(assistant_model=...)."
  skills:
    - Python
    - Hugging Face
    - Inference optimization
  time: an afternoon
  stretch: Implement a threshold check to dynamically adjust draft length based on how often the draft model guesses correctly.
---

Speculative decoding speeds up generation by letting a cheap model guess ahead and an expensive model check the guesses. It was described independently by Leviathan et al. (2023) and Chen et al. (2023). A small draft model proposes the next few [tokens](./tokens.md), say four or five, and the large target model runs a single forward pass over all of them at once. Every proposed token the target agrees with is kept; at the first disagreement, the target's own choice replaces it and drafting starts again from there.

It works because normal decoding wastes the hardware. Generating one token at a time is limited by how fast the GPU can read the model's weights and [KV cache](./kv-cache.md) from memory, not by arithmetic, so checking five tokens in one pass costs little more than producing one. If the target accepts three drafted tokens on average, you get roughly three or four tokens for the price of one large-model step plus some cheap draft steps.

The output does not get worse. With greedy decoding the result is identical to what the target would have produced alone. With sampling, a rejection-sampling acceptance rule keeps the output distribution the same as the target model's, so [temperature](./temperature.md) and [top-p sampling](./top-p-sampling.md) behave as before. This is what separates it from simply serving a smaller model.

| Factor | Effect on speedup |
|---|---|
| Acceptance rate | The main driver; predictable text such as code or boilerplate accepts more |
| Draft model cost | Must be much cheaper than the target, or the gain disappears |
| Batch size | Large batches already use the GPU well, so gains shrink |
| Tokens drafted per step | Too many wastes work after the first rejection |

A typical pattern: a self-hosted coding assistant with GPUs mostly idle outside peak hours adds a small draft model from the same family. Code completions, which are predictable, can come close to doubling in tokens per second, while free-form chat gains much less because acceptance is lower. At peak, with large batches, the improvement can nearly vanish, since [batching](./batching.md) is already keeping the GPUs busy.

Variants avoid a separate draft model: Medusa and EAGLE add small prediction heads to the target model, and prompt-lookup decoding drafts by copying n-grams that already appear in the prompt, which works well for edits and summaries. Whatever the method, measure acceptance rate and end-to-end [latency](./latency.md) on real traffic, because the gains depend heavily on what your users ask for. Most modern [GPU serving](./gpu-serving.md) engines, including vLLM, SGLang and TensorRT-LLM, support it as a configuration option.

_Usage:_

- "Acceptance rate is around 70 percent on code, closer to 40 on chat."
- "The draft model has to share the tokenizer, so we picked the 1B from the same family."
