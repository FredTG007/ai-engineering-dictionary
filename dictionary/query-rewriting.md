---
title: Query Rewriting
description: Using a model or rules to turn a user's raw question into one or more better search queries before retrieval runs.
difficulty: intermediate
interview: "Follow-up questions like 'and what about the annual plan?' retrieve nothing useful in your RAG chatbot. How would query rewriting help, and what does it cost?"
interviewAnswer: "Look for rewriting a follow-up into a standalone query using chat history, expanding or splitting into several queries, and handling synonyms. Trade-offs include an extra model call adding latency and cost, and rewrites that drift from what the user meant, so log and evaluate them."
buildThis:
  title: Build a follow-up query rewriter
  goal: Turn context-dependent follow-up questions into standalone search queries and measure the retrieval gain.
  steps:
    - "Write 20 short conversations that end in a follow-up such as \"and does it include SSO?\", and label the chunk that answers each one."
    - Prompt a small, fast model with the chat history and the follow-up to output one standalone search query.
    - Run both the raw follow-up and the rewritten query against a local vector index such as Chroma.
    - "Compare recall@5 for raw and rewritten queries, and log both query strings side by side."
  skills:
    - RAG
    - query transformation
    - prompting
    - search
  time: an afternoon
  stretch: Generate three variations of each query in parallel and merge the result lists with reciprocal rank fusion.
---

Query rewriting is the step where you transform what the user typed into a query that your retrieval system can actually match well. Users write short, ambiguous, conversational messages; search indexes respond best to explicit, self-contained phrasing. A rewriting step sits between the two.

Multi-turn chat is where the need shows first. A user asks about the Enterprise plan, then follows up with "and does it include SSO?" Embedding that follow-up on its own retrieves generic SSO docs, or nothing useful, because "it" carries no meaning to the index. A [RAG](./rag.md) assistant without a rewrite step will often answer such follow-ups about the wrong product; a rewrite that resolves pronouns against the conversation history fixes most of them.

Several rewriting techniques are common, and they can be combined:

- **Contextualization:** rewrite a follow-up into a standalone question using prior turns.
- **Expansion:** generate a few alternative phrasings or synonyms and search with each.
- **Decomposition:** split a compound question into sub-questions that are retrieved separately, see [query decomposition](./query-decomposition.md).
- **Hypothetical answer:** have the model draft a plausible answer and embed that, since it often sits closer to real documents than the question does, see [HyDE](./hyde.md).
- **Filter extraction:** pull structured constraints, like a date range or product name, out of the text and turn them into [metadata filtering](./metadata-filtering.md) conditions.

Rewriting costs an extra model call, so it shows up directly in [latency](./latency.md) and [time to first token](./time-to-first-token.md). A small, fast model is usually enough for this job, and you can skip the rewrite entirely for first-turn questions that are already specific. Running multiple expanded queries in parallel and merging the results keeps the added delay to roughly one round trip.

Rewrites can also go wrong. A model that "helpfully" adds assumptions can steer retrieval away from what the user meant. Log the original and rewritten query side by side, and include rewrite-sensitive cases in your [evals](./evals.md) so a prompt change to the rewriter cannot degrade retrieval unnoticed.

_Usage:_

- "The follow-up just says 'what about Canada?', so we need to rewrite it with the previous turn."
- "Rewriting added 300 ms; let's move it to the small model."
- "Log both queries so we can see when the rewriter invents a constraint."
