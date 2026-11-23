---
title: Speech-to-Text (STT)
description: Converting spoken audio into written text, the first stage of most voice AI pipelines.
difficulty: beginner
interview: "Your voice ordering bot keeps mishearing product names and customers repeat themselves. Where do you start?"
interviewAnswer: "A good answer starts by measuring word error rate on real call audio, then adds custom vocabulary or prompts the STT model with product names, and checks audio quality issues like noise and phone codecs. It also mentions streaming versus batch latency, accents, and confirming critical fields back to the user."
buildThis:
  title: Build a local voice memo transcriber
  goal: Create a command-line tool that turns local audio files into written transcripts using Whisper.
  steps:
    - Install ffmpeg and the openai-whisper or faster-whisper Python package on your machine.
    - Write a Python script that accepts an audio file path as an argument.
    - Process the audio with a local Whisper model to generate text with timestamps.
    - Save the resulting transcript to a clean markdown file.
  skills:
    - Python
    - Whisper
    - Audio processing
  time: under an hour
  stretch: Add speaker diarization using pyannote.audio to separate different voices in a meeting recording.
---

Speech-to-text, also called automatic speech recognition or ASR, turns audio into a transcript that downstream systems can read. In a [voice agent](./voice-agents.md), it is the first stage: whatever the STT model writes down is all the [LLM](./llm.md) knows about what the caller said. If recognition is wrong, the most capable model in the world will confidently answer the wrong question.

Errors cluster in predictable places. Proper nouns, product names, account numbers, accents and noisy environments are the usual culprits. For example, an insurance claims line might hear the policy prefix "QX" as "Q ex" or "queue X", so lookups fail and the agent tells callers their policy does not exist. Custom vocabulary hints for the prefix, plus a check of the recognized number against the expected format, address both halves of that failure.

Two modes matter for production. Batch transcription processes a complete recording and is accurate and cheap, which suits call analytics and meeting notes. Streaming transcription emits partial results as the person speaks, which is essential for live conversation but noisier: early partials get revised as more audio arrives. Voice agents generally act only on final segments, though some speculatively start work on partials to save time.

When choosing or tuning STT, watch these factors:

- **Word error rate** on your own audio, not a vendor benchmark, since phone-line audio at 8 kHz behaves very differently from studio recordings.
- **Latency** from end of speech to final transcript, which directly adds to response time.
- **Custom vocabulary** support for domain terms and names.
- **Language and accent coverage** for your real user base.

STT also interacts closely with [turn detection](./turn-detection.md), because the same audio stream drives both, and with [PII redaction](./pii-redaction.md), since transcripts of calls often contain card numbers and addresses read aloud.

_Usage:_

- "WER is fine on the benchmark and terrible on our call-center audio."
- "It transcribed 'cancel my order' as 'can sell my order' and the agent tried to help them sell it."
- "Add the drug names to the custom vocabulary list."
