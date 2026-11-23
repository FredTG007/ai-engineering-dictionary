---
title: Retrieval Metrics
description: Scores such as recall@k, MRR and nDCG that measure whether retrieval returns the right documents near the top.
difficulty: intermediate
interview: "After a chunking change, your RAG answer scores dropped but nobody can say whether retrieval or generation got worse. Which retrieval metrics would you compute, and on what data?"
interviewAnswer: "A strong answer starts from a labeled set of queries with known relevant chunks, recall@k at the cutoff actually sent to the model, MRR for how high the first relevant result ranks, nDCG for graded relevance, comparing before and after, and slicing by query type."
buildThis:
  title: "Calculate MRR and recall@k for a mini RAG pipeline"
  goal: Write an evaluation script that computes retrieval metrics against a labeled set of queries.
  steps:
    - Create a test set of 30 or more queries, each paired with the IDs of its relevant chunks, giving some queries two or three relevant IDs.
    - Run your retriever and save the top 10 chunk IDs for each query.
    - "Write functions for recall@5, hit rate@5 and mean reciprocal rank (MRR), and note where recall and hit rate differ."
    - Change one retrieval setting, such as chunk size, and print the metrics before and after, broken down by query type.
  skills:
    - RAG
    - retrieval metrics
    - Python
  time: an afternoon
  stretch: "Grade relevance from 0 to 3 for a subset of queries, add nDCG@5, and plot recall as k goes from 1 to 10."
---

Retrieval metrics measure the search half of a [RAG](./rag.md) system on its own, separate from what the model writes. You need a set of queries where you know which documents or chunks are relevant, then you run retrieval and score how many of them came back and how high they ranked.

The most useful metric is usually recall@k: the share of relevant items that appear in the top k results, where k is the number of chunks you actually put in the prompt. If the answer needs one chunk and it sits at position 12 while you send the top 5, the model never sees it. Precision@k, the share of the top k that is relevant, matters when irrelevant chunks distract the model or waste [tokens](./tokens.md).

Ranking-aware metrics tell you whether the good results come first. Mean reciprocal rank (MRR) takes the position of the first relevant result for each query, scores it as one divided by that rank, and averages across queries, so a hit at rank 1 scores 1.0 and a hit at rank 4 scores 0.25. Normalized discounted cumulative gain (nDCG) handles graded relevance, where some documents are more useful than others: each result's gain is discounted by the logarithm of its position, and the total is divided by the score of an ideal ordering, giving a number between 0 and 1.

| Metric | Question it answers | Use when |
|---|---|---|
| Recall@k | Did the needed chunks make the cut? | Almost always; set k to your prompt budget |
| Precision@k | How much of the context is noise? | Context is long or noisy |
| MRR | How high is the first good hit? | One right answer per query |
| nDCG@k | Is the order close to ideal? | Relevance is graded, not yes/no |

These metrics are how you settle arguments. For example, imagine answer quality drops after a [chunking](./chunking.md) change and the team spends a week tweaking prompts. Computing recall@5 on the [golden dataset](./golden-dataset.md) would have shown a large drop right away, caused by new chunks that split tables away from their headings. The prompt was never the problem.

Report the numbers per query type, not just on average. A [hybrid search](./hybrid-search.md) or [reranking](./reranking.md) change can raise the average while hurting identifier lookups, and the [evals](./evals.md) for answer quality should sit alongside these, not replace them.

_Usage:_

- "Recall at 5 dropped eighteen points after the re-chunk, that's your regression."
- "MRR is fine; the right doc is always near the top, the model just ignores it."
- "We grade relevance zero to three, so nDCG is the number we track."
