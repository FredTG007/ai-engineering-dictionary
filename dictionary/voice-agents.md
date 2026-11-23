---
title: Voice Agents
description: AI agents that hold spoken conversations in real time, combining speech recognition, an LLM and speech synthesis.
difficulty: intermediate
interview: "Callers keep talking over your phone booking agent and conversations spiral, with median response time around 2.4 seconds. How would you bring that down?"
interviewAnswer: "A good answer measures delay per stage across speech-to-text, turn detection, LLM and text-to-speech, then streams every stage and starts synthesis on the first sentence. It also considers faster models for simple turns, short ear-friendly replies without markdown, a speech-to-speech model as an alternative, and testing with real audio."
buildThis:
  title: Build a mic-in, speech-out voice loop
  goal: Talk to an LLM through your microphone and hear it answer, with the delay of each stage printed after every turn.
  steps:
    - Capture microphone audio with sounddevice and end the turn after about 700 milliseconds of non-speech from Silero VAD.
    - Transcribe the turn locally with faster-whisper (the small or base model).
    - Stream the reply from an LLM and send the first complete sentence to a local TTS model such as Kokoro or Piper while the rest is still generating.
    - Print the end-of-turn wait, transcription time, LLM time to first token and TTS time to first audio, plus the total voice-to-voice delay.
  skills:
    - Python
    - Speech-to-text
    - Text-to-speech
    - Streaming
    - Latency
  time: a weekend
  stretch: Rebuild the same loop on Pipecat or LiveKit Agents, add barge-in so speaking stops playback, and compare the latency numbers.
---

A voice agent is an [agent](./agent.md) you talk to instead of type to. It listens to audio, works out what the caller said, decides how to respond, possibly calls tools, and speaks back, all within the rhythm of a normal conversation. Phone support lines, appointment booking, drive-through ordering and in-car assistants are typical uses.

Most voice agents are built as a pipeline:

| Stage | Job | Typical delay |
|---|---|---|
| [Speech-to-text](./speech-to-text.md) | Turn caller audio into text | 100–300 ms |
| [Turn detection](./turn-detection.md) | Decide the caller has finished | 200–800 ms |
| LLM | Generate the reply, maybe call tools | 300–1500 ms to first token |
| [Text-to-speech](./text-to-speech.md) | Turn reply text into audio | 100–300 ms to first audio |

The rows do not simply add up. Streaming speech-to-text and turn detection run on the same audio at the same time, so voice-to-voice delay is roughly the endpointing wait, plus LLM time to first token, plus TTS time to first audio, plus network.

The alternative is a speech-to-speech model, one of the [native audio models](./native-audio-models.md) such as OpenAI's Realtime API or Gemini Live, which takes and produces audio directly. Those have been generally available since 2025 and are a standard option, trading some control and observability over the text for lower delay and more natural prosody.

[Latency](./latency.md) is the defining constraint. In text chat, a two-second wait is fine. On a phone call, anything above about a second feels like the line went dead, and callers start saying "hello?" which the system then treats as a new utterance. For example, a booking agent that takes well over two seconds to answer gets talked over, restarts its reply, and the conversation spirals. Streaming every stage, starting speech synthesis on the first sentence and using a faster model for simple turns are the usual ways to get under a second.

Voice also changes how you write prompts. Responses must be short, free of markdown, bullet points and URLs, and phrased for the ear. Numbers, dates and email addresses need to be spoken in a way that will not be misheard. Interruptions, background noise, accents and hold music all show up in production in ways a text-only team will not anticipate.

Test with real audio instead of transcripts. Many voice-agent failures happen in recognition or turn-taking before the LLM ever sees the input.

_Usage:_

- "The agent reads the confirmation code too fast; nobody can write it down."
- "We're at 1.4 seconds voice-to-voice, and callers are already interrupting."
