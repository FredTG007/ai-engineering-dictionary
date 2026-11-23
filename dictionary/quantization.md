---
title: Quantization
description: Storing model weights with fewer bits, such as 8 or 4 instead of 16, so models use less memory and run faster at some quality cost.
difficulty: advanced
interview: "Your 70B model barely fits on your GPUs and you want to quantize it to 4-bit. How would you decide whether the quality loss is acceptable?"
interviewAnswer: "A good answer weighs memory and speed gains from fewer bits per weight, chooses a bit width and a method (GGUF, AWQ, GPTQ), and runs the golden eval set on both versions. It watches for losses on reasoning, long context or non-English tasks, and checks real throughput on the target hardware."
buildThis:
  title: Compare a 4-bit and a 16-bit local model
  goal: Compare the memory use, generation speed and answer quality of a 4-bit model against the 16-bit build of the same model.
  steps:
    - Pull the 4-bit (q4_K_M) GGUF build of a small open-weight model such as Llama 3.2 3B with Ollama or llama.cpp.
    - Run 20 prompts with known answers and record RAM or VRAM use and tokens per second.
    - Download the 16-bit (fp16) build of the same model and repeat the same run.
    - Compare accuracy on the 20 prompts, memory and speed between the two builds.
  skills:
    - GGUF
    - Ollama
    - hardware optimization
    - inference
  time: an afternoon
  stretch: "Use llama.cpp's llama-perplexity on the Q2_K, Q4_K_M, Q8_0 and F16 builds of the same model and plot perplexity against tokens per second."
---

Quantization reduces the numeric precision used to store and compute a model's weights, and sometimes its activations and [KV cache](./kv-cache.md). A model trained in 16-bit floating point can be converted to 8-bit or 4-bit representations, cutting its memory footprint by half or more. Less memory means a model fits on smaller or fewer GPUs, and less data to move per token usually means faster generation.

Teams typically reach for quantization when a model does not fit their hardware. A 70-billion-parameter [open-weight model](./open-weight-models.md) needs roughly 140 GB of GPU memory at 16-bit, which means two expensive cards. A 4-bit version fits on a single card with room left for the cache. A typical catch: the quantized model makes more arithmetic mistakes in an invoice-checking flow that spot checks never covered.

The quality cost is real but uneven. Eight-bit quantization is close to lossless for most workloads. Four-bit is often acceptable for chat and summarization but can hurt math, code, long-context recall, and strict [structured output](./structured-output.md). Smaller models tend to suffer more than larger ones, because they have less redundancy to absorb the lost precision. Nearly all LLM quantization is post-training quantization, applied to finished weights, using formats such as GGUF k-quants (llama.cpp, Ollama), AWQ and GPTQ (common in vLLM), or bitsandbytes (common for fine-tuning).

| Precision | Memory vs 16-bit | Typical quality impact |
|---|---|---|
| 16-bit (FP16/BF16) | 1x | Baseline |
| 8-bit | ~0.5x | Usually negligible |
| 4-bit | ~0.25x | Small on large models; measure reasoning, math and code |
| Below 4-bit | <0.25x | Often significant degradation |

The only reliable way to choose a level is to measure on your own tasks. Run your [evals](./evals.md) on both the full-precision and quantized versions, paying attention to the categories most sensitive to precision. Also measure [throughput](./throughput.md) and latency on your actual [GPU serving](./gpu-serving.md) stack, since speedups depend on whether the hardware and kernels support the chosen format efficiently. Quantization is common when serving locally, and it is also how [LoRA](./lora.md) variants like [QLoRA](./qlora.md) fit large base models onto modest hardware during training.

_Usage:_

- "The 4-bit build fits on one card, but it fumbles the totals on long invoices."
- "Run the eval at 8-bit first; it's usually free quality-wise."
- "Quantizing the KV cache got us double the concurrent sessions."
