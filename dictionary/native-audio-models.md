---
title: Native Audio Models
description: Models that take in or produce audio directly, instead of chaining speech-to-text, a text model and text-to-speech.
difficulty: intermediate
interview: "Your voice agent's cascade pipeline takes almost two seconds per turn and customers talk over it. A native audio model cuts that to under a second, but your compliance team is nervous. What changes, and how would you decide?"
interviewAnswer: "A good answer weighs the latency and expressiveness gains from skipping transcription against losing a text step that sits before the audio, where filters, grounding and evals operate. It notes that realtime APIs return transcripts alongside the audio but too late to block it, and proposes a pilot that measures both turn latency and policy violations."
buildThis:
  title: Benchmark a cascade against a native audio model
  goal: Measure turn latency and answer quality for a cascade voice pipeline and a native audio model on the same recorded questions.
  steps:
    - Record twenty short spoken questions as audio files, including two with background noise and one with an interruption.
    - Build a cascade from open-source parts, such as faster-whisper for speech-to-text, a text model, and Piper or Kokoro for text-to-speech, timing each stage.
    - Send the same audio to a speech-to-speech API such as the OpenAI Realtime API or the Gemini Live API, timing the full turn.
    - Tabulate time to first audible word, total turn time and whether each answer was correct.
  skills:
    - Voice pipelines
    - Latency measurement
    - Python
    - Audio APIs
  time: a day
  stretch: Run your text filters on the transcript the native API returns for its own speech, and measure how far it lags behind the audio the user would already have heard.
---

A native audio model consumes or produces audio tokens directly inside one model, rather than passing through the usual three-stage chain of [speech-to-text](./speech-to-text.md), a text model and [text-to-speech](./text-to-speech.md). The model hears the waveform rather than a transcript of it, and it can speak rather than hand text to a separate synthesizer. Some models do only one direction, audio in or audio out, and some do both. Vendor docs also call them speech-to-speech or realtime models.

The gains are latency and everything that gets lost in a transcript. A cascade adds the time of each stage plus the gaps between them, and each handoff drops information: tone, hesitation, laughter, emphasis, the fact that two people are talking. For example, imagine [voice agents](./voice-agents.md) for appointment booking where a cascade takes close to two seconds per turn and callers start talking before the reply begins. A native model can bring the turn well under a second, handle interruptions more gracefully, and match the caller's pace.

The losses are about control. In a cascade the transcript is the place where everything happens: you log it, run [output filtering](./output-filtering.md) on it, ground it against retrieved documents, and build evals from it. Most realtime APIs do return a text transcript of the model's speech, and can transcribe the caller's audio with a separate model, but both arrive alongside or after the audio and may not match it exactly. So there is no clean text gate before the user hears the reply. A filter has to act on a live stream and cut it mid-sentence, and compliance teams will ask how you prove what the bot actually said.

| Property | Cascade pipeline | Native audio model |
| --- | --- | --- |
| Turn [latency](./latency.md) | Sum of three stages plus gaps | One model, usually well under a second |
| Tone and interruptions | Mostly lost at transcription | Heard and reproduced |
| Transcript for logs and filters | Free, and it comes before the audio | Available, but not a gate: arrives with the audio |
| Swap one component | Easy | Whole model changes |
| Cost | Three bills, often cheaper total | Audio tokens, typically pricier per minute |

Choose by product need. If the conversation is short, factual and regulated, a cascade with good [turn detection](./turn-detection.md) may be fast enough and far easier to audit. If naturalness and interruption handling are the product, a native model wins, and you should plan the transcript logging, the filtering strategy and the evals before launch rather than after the first complaint. Native audio is one case of the broader [multimodal](./multimodal.md) trend, and the same question applies to images and video: fewer handoffs, less control at the seams.

_Usage:_

- "Native audio got us under a second, but compliance says the transcript arrives too late to block anything."
- "The cascade loses the sigh. The native model heard it and slowed down."
- "Keep the cascade for the regulated flows and pilot native audio on the booking line."
