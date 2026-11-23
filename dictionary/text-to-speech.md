---
title: Text-to-Speech (TTS)
description: Generating spoken audio from text, giving an AI system a voice for calls, assistants and accessibility.
difficulty: beginner
interview: "Callers say your voice agent sounds slow and mispronounces dosages and addresses. How would you improve the text-to-speech stage?"
interviewAnswer: "Strong answers stream LLM output and send sentence or clause chunks to TTS early, then measure time to first audio. They normalize numbers, units and abbreviations before synthesis, add pronunciation hints, stop playback on barge-in, and keep replies short."
buildThis:
  title: Build a text-to-speech reading assistant
  goal: Convert a local text file into a single audio file using an open-weights text-to-speech model that runs on your machine.
  steps:
    - Install a local open-weights TTS model such as Kokoro (the kokoro Python package) or Piper, plus ffmpeg.
    - Write a script that reads a text file, rewrites numbers, units and abbreviations into speakable words, and splits it into sentence chunks.
    - Synthesize each chunk to a WAV file and time how long the first chunk takes.
    - Join the chunks into one MP3 with ffmpeg or pydub and listen for mispronunciations.
  skills:
    - Python
    - Audio synthesis
    - Text normalization
  time: under an hour
  stretch: Add multi-voice support by assigning different speakers to alternating paragraphs in the text.
---

Text-to-speech converts written text into synthetic audio. In a [voice agent](./voice-agents.md), it is the final stage, turning the LLM's reply into something the caller hears. Modern neural TTS can sound close to human, with control over voice, speed and sometimes emotion, but the quality users perceive depends heavily on what text you feed it and how quickly it starts speaking.

Time to first audio matters more than total synthesis time. Users judge responsiveness by when the voice begins, not when the sentence ends. The common approach is to [stream](./streaming.md) the LLM's output, split it at sentence or clause boundaries, and send each piece to TTS as soon as it is ready, so speech begins while the model is still writing. This mirrors the role of [time to first token](./time-to-first-token.md) in text interfaces.

The most common production problems come from text that reads fine but sounds wrong. For example, a pharmacy assistant that writes "Take 2.5mg 2x/day" may hear its TTS engine say "two point five M G two X slash day", which confuses callers on exactly the detail that matters. The fix is a normalization step that rewrites units, abbreviations, dates and symbols into speakable words before synthesis, plus a [system prompt](./system-prompt.md) change telling the model to write for the ear.

Other details worth handling:

- **Pronunciation** of names, brands and acronyms, often fixed with phonetic hints or SSML markup.
- **Interruptions:** when the user starts speaking, playback must stop immediately, and the agent should know which part of its reply was actually heard.
- **Consistency:** the same voice and pacing across turns, since sudden changes feel jarring.
- **Cost:** TTS is often billed per character, so verbose replies cost twice, once in tokens and once in audio.

Some products skip this stage entirely with [native audio models](./native-audio-models.md) that speak directly, at the cost of less control over the text. Good TTS cannot rescue a reply that is too long. Keeping responses brief is the single most effective way to make a voice product feel fast and natural.

_Usage:_

- "TTS read 'Elm St. and Oak Dr.' as 'Elm Saint and Oak Doctor'. Normalize addresses first."
- "We start synthesis on the first comma now; it shaved 600 milliseconds off."
- "Stop playback the moment barge-in fires, not at the end of the sentence."
