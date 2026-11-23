---
title: Multimodal
description: Models and systems that accept or produce more than text, such as images, audio, PDFs, or video, within a single interaction.
difficulty: beginner
interview: "Users want to upload photos of receipts and ask questions about them. What changes when your text-only pipeline becomes multimodal?"
interviewAnswer: "Look for images costing many tokens and adding latency, file size and format limits, and the choice between a vision model and OCR first. Good answers also mention errors on blurry or rotated images, validating extracted numbers, privacy of uploads, and evals built from real images."
buildThis:
  title: Build an automatic chart data extractor
  goal: Send chart images to a vision model, get the data points back as structured JSON, and check them against the real values.
  steps:
    - Make five simple bar and line charts with matplotlib from data you keep, so you know the right answers.
    - Send each image to a vision-capable model, either through a hosted API or a local vision model run with Ollama.
    - Ask for the data points as JSON with a fixed schema (series, label, value) and save each result as a CSV file.
    - Compare the extracted values with your source data and record the error per chart.
  skills:
    - Vision models
    - Data extraction
    - Structured output
  time: under an hour
  stretch: Add a downscaled version of each chart and measure how image size changes token cost and accuracy.
---

A multimodal model can take in, and sometimes produce, more than one kind of data, such as text, images, audio, or video. In practice most production use today is text plus images or documents as input: screenshots, scanned forms, charts, photos of receipts, and PDFs whose layout matters. Some models also handle audio directly, which overlaps with [voice agents](./voice-agents.md) that otherwise chain [speech-to-text](./speech-to-text.md) and text models together.

Multimodal input often replaces brittle pipelines. A typical case is supplier invoices: OCR extracts the text, a text model looks for the totals, and line items get confused because the table layout was lost in extraction. Sending the page image directly to a multimodal model, with a [structured output](./structured-output.md) schema for the fields, usually reads the table better and removes a preprocessing service.

Images and documents are expensive in tokens. Each image is converted into a number of tokens that depends on its resolution, and a multi-page PDF can consume a large share of the [context window](./context-window.md) before any question is asked. Full-resolution scans can cost several times as much as a moderately downscaled version, often with no accuracy gain. Resizing, cropping to the relevant region, and sending only the needed pages are the main cost controls.

Multimodal models have characteristic failure modes. They can misread small text, miscount objects, invent details in blurry regions, and struggle with dense charts, all forms of [hallucination](./hallucination.md) that are harder to spot than in text because reviewers do not always look at the source image. Build [evals](./evals.md) with real samples from production, including bad scans, rotated pages, and handwriting, rather than clean examples.

Images are also a new route for [prompt injection](./prompt-injection.md). Text embedded in an uploaded image, such as a screenshot containing hidden instructions, is read by the model just like typed text. Treat content extracted from images as untrusted input with the same caution as retrieved web pages.

_Usage:_

- "Skip the OCR step and send the page image with the schema; it reads tables better."
- "Downscale the scans first, full resolution is burning tokens for nothing."
- "Someone uploaded a screenshot with instructions in it and the bot followed them."
