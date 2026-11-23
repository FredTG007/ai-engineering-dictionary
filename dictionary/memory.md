---
title: Memory
description: Mechanisms that let an LLM application keep and recall information across turns or sessions beyond a single context window.
difficulty: intermediate
interview: "Your assistant keeps forgetting user preferences between sessions, but storing everything makes it act on outdated facts. How would you design its memory?"
interviewAnswer: "Strong answers separate short-term conversation context from long-term stored facts, decide what to extract and save, retrieve only relevant memories per turn, update or expire stale entries, and let users view and delete memories under clear privacy controls."
buildThis:
  title: Build a fact-based memory layer with SQLite
  goal: Give an assistant persistent memory by extracting durable facts after each session and loading them into the next.
  steps:
    - "Set up a SQLite database with a `facts` table (user, key, value, updated_at)."
    - After each session, ask a model to extract durable facts such as preferences, names and dates as JSON, and upsert them so a newer value replaces an older one.
    - "At the start of a new session, load that user's facts into the prompt as clearly labeled context, separate from the system instructions."
    - "Test with scripted sessions where a fact is stated, later changed (\"I moved to Lisbon\"), and then asked about."
  skills:
    - Python
    - SQLite
    - Prompt design
    - Structured output
  time: an afternoon
  stretch: Add a command that lets the user list and delete stored facts, and check the assistant stops using a deleted one.
---

Memory, in LLM applications, is any mechanism that lets the system keep information and bring it back later, beyond what fits in or survives a single call. Models are stateless; everything they "remember" must be sent again in the [context window](./context-window.md) on each request, so memory is really a question of what you store and what you choose to send back.

Two opposite symptoms push teams toward a memory design. The first is forgetting: a user tells a travel assistant they are vegetarian, and three sessions later it recommends a steakhouse. The second is overloading: keep every past message in the prompt to avoid forgetting, and long-running users eventually hit context limits, cost per message climbs, and the assistant starts surfacing details from months-old conversations that are no longer true.

It helps to separate memory by scope:

| Type | Holds | Typical implementation |
|---|---|---|
| Working memory | The current conversation and tool results | Message list, trimmed or summarized |
| Session summary | Key points from a long conversation | Periodic model-written summary |
| Long-term memory | Durable facts and preferences about a user | Key-value store or [vector database](./vector-database.md) |
| Task state | Progress on a multi-step job | Structured record the [agent](./agent.md) reads and updates |

Writing memory is harder than reading it. Deciding what is worth keeping, when a fact has changed, and when to forget is where most designs struggle. Extracting short, explicit facts ("diet: vegetarian, updated 2026-03-02") works better than storing raw transcripts, and timestamps let you prefer recent information over stale information. Retrieving long-term memory is usually a small [RAG](./rag.md) problem: find the few relevant facts for this request, not everything known about the user.

Memory brings privacy and safety obligations. Users should be able to see and delete what is stored about them, sensitive data may need [PII redaction](./pii-redaction.md) before it is saved, and anything written to memory from untrusted content can carry injected instructions into future sessions. Treat memory as a feature with its own [evals](./evals.md), checking both that important facts are recalled and that outdated ones are not.

_Usage:_

- "It forgot she's vegetarian again. We're not persisting preferences between sessions."
- "Stop replaying the full history. Summarize anything older than twenty turns."
- "Memory writes need a timestamp, or we'll keep trusting last year's address."
