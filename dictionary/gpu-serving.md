---
title: GPU Serving
description: Running model inference on your own GPU infrastructure, including the engines, scaling, and capacity planning it requires.
difficulty: advanced
interview: "Your team wants to move a high-volume workload from a hosted API to self-hosted GPUs to save money. How would you plan capacity and scaling, and what costs would you count?"
interviewAnswer: "Strong answers start from the memory budget for weights plus KV cache, then cover quantization and parallelism across GPUs, continuous batching engines, load testing throughput and latency, slow cold starts, scaling on queue depth with warm replicas and an API fallback, and cost per million tokens including ops time."
buildThis:
  title: Serve an open model on one GPU with vLLM
  goal: Run an OpenAI-compatible inference server for a small open-weights model and measure how it behaves under load.
  steps:
    - "Get a machine with one NVIDIA GPU (a cloud instance or a rented GPU), create a fresh virtual environment and `pip install vllm`, which brings a matching PyTorch."
    - "Pick a small open-weights instruct model (roughly 1B-8B parameters) that fits your GPU memory and appears on vLLM's supported-models list."
    - "Start the server with `vllm serve <model>` and set `--max-model-len` and `--gpu-memory-utilization` to fit your GPU."
    - Call it with the OpenAI Python client pointed at the local base URL, with streaming on, and record time to first token and tokens per second.
  skills:
    - GPU serving
    - vLLM
    - Infrastructure
    - Inference
  time: an afternoon
  stretch: "Benchmark with vLLM's own benchmark tool (`vllm bench serve` in recent versions) or GuideLLM to get tokens per second, TTFT and latency at several concurrency levels."
---

GPU serving is the work of hosting a model on GPUs you control and exposing it as an API to your applications. Rather than calling a provider, you choose hardware, run an inference engine that loads the weights and schedules requests, and handle scaling, monitoring, and upgrades yourself. It is how teams run [open-weight models](./open-weight-models.md), custom [fine-tuned](./fine-tuning.md) models, or workloads that cannot leave their network.

The motivation is usually cost at scale, data control, or latency, and the surprise is usually operational effort. A typical case: a team moves a high-volume summarization workload off a hosted API to save money. The GPU bill is lower, but the first weeks bring out-of-memory crashes, cold starts where new nodes take many minutes to load weights, and an engineer spending most of their time tuning the engine. The savings only hold up once those costs are counted and the operations are automated.

Memory is the central planning constraint. The model weights must fit, plus the [KV cache](./kv-cache.md) for every concurrent sequence, plus engine overhead. A rough budget starts with parameter count times bytes per parameter, adjusted by [quantization](./quantization.md), and then reserves the rest for cache. Large models are split across several GPUs with tensor or pipeline parallelism, which adds interconnect requirements and complexity.

Modern inference engines handle most of the hard scheduling. Open-source servers provide continuous [batching](./batching.md), paged cache memory, prefix caching, streaming, adapter loading for [LoRA](./lora.md), and an API compatible with common client libraries. Your job is to pick sensible limits for context length and concurrency, and to verify the resulting [throughput](./throughput.md) and latency under realistic load.

Autoscaling GPU serving is harder than scaling web servers. GPUs are expensive to keep idle, slow to provision, and models take minutes to load, so naive autoscaling reacts too late to traffic spikes. Common patterns keep a warm minimum of replicas, scale on queue depth or KV cache utilization rather than CPU, and route overflow to a hosted model through a fallback path. Track GPU utilization and cost per million tokens to confirm self-hosting still beats the API price.

_Usage:_

- "New replicas take ten minutes to load weights, so scale on queue depth, not CPU."
- "We're memory bound at 32k context; either quantize or add a second card."
- "Self-hosting only wins if the GPUs stay busy. Work out our break-even utilization before we sign the reservation."
