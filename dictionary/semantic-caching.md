---
title: Semantic Caching
description: Reusing a stored LLM response when a new query means roughly the same thing as an earlier one, judged by embedding similarity.
difficulty: intermediate
interview: "You want a semantic cache in front of your help bot to cut costs. What could go wrong and how would you guard against it?"
interviewAnswer: "Strong answers explain embedding queries and matching above a similarity threshold, then focus on wrong hits where small words like team or not change the meaning. They tune the threshold on labeled pairs, key the cache on prompt version and model, scope it by tenant or product, exclude personalized, time-sensitive and multi-turn queries, and track the wrong-hit rate."
buildThis:
  title: Build a semantic cache with a measured threshold
  goal: Put a cache in front of an LLM call that returns earlier answers for rephrased questions, with a threshold you picked from labeled data.
  steps:
    - Store each query, its embedding, the prompt version, the model name and the response in SQLite, using a free local embedding model such as sentence-transformers all-MiniLM-L6-v2.
    - "Write thirty query pairs from one domain and label each pair same or different, including near misses such as \"delete my account\" and \"delete my team account\"."
    - Compute the similarity for every pair and pick the lowest threshold that gives no wrong hits on the labeled set.
    - On each new query, look up the closest cached query with the same prompt version and model; return its answer above the threshold, otherwise call the LLM and save the result.
  skills:
    - Embeddings
    - Caching
    - Vector search
    - Python
  time: an afternoon
  stretch: Replay fifty rephrased test queries and log hit rate, wrong hits found by hand, and estimated dollars saved.
---

Semantic caching serves a previously generated answer when a new request is close in meaning to one already seen, even if the wording differs. Instead of keying the cache on the exact prompt text, you compute an [embedding](./embeddings.md) of the query, run a [similarity search](./similarity-search.md) against embeddings of past queries, and if the closest match is above a similarity threshold, return its stored response without calling the model.

The appeal is the hit rate. Exact-match [caching](./caching.md) rarely helps with natural language because users phrase the same question in endless ways: "how do I reset my password", "forgot password help", "can't log in, need new password". A semantic cache can treat these as one question. On repetitive help-desk traffic this can turn a hit rate in the low single digits into a substantial share of requests, cutting both model spend and median latency on those requests.

The danger is that two questions can be close in embedding space and still need different answers. For example, a help bot can serve the answer for "how do I delete my account" to someone who asked "how do I delete my team account", which involves a different and far more destructive process. The embeddings are close; the correct answers are not. Small words such as "not", "team", "before" and product names can flip the meaning while barely moving the vector.

Several practices reduce wrong hits:

- Tune the similarity threshold on real queries labeled as same or different instead of guessing a number.
- Key the cache on the prompt version and the model as well as the query, so a prompt change or model upgrade does not serve stale answers.
- Scope the cache with [metadata filtering](./metadata-filtering.md) by product, language, user tier or tenant so near-duplicates from different contexts cannot match.
- Exclude personalized or time-sensitive questions entirely, and cache only single-turn or fully self-contained questions.
- Optionally verify a candidate hit with a cheap classifier or small model before serving it.

Semantic caching suits high-volume, repetitive, non-personalized traffic such as FAQ and documentation bots. It is a poor fit for open-ended conversation or anything where context from earlier turns changes the right answer. Monitor wrong-hit rates from user feedback and sampled reviews as well as the hit rate.

_Usage:_

- "Partition the semantic cache by tenant; one customer just saw another's FAQ answer."
- "It's matching 'cancel subscription' with 'pause subscription', which is a very different flow."
- "Lowering the threshold doubled the hit rate and the wrong answers with it. Go back to the labeled pairs."
