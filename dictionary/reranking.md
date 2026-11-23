---
title: Reranking
description: A second pass where a slower, more accurate model reorders retrieved candidates by how well they answer the query.
difficulty: intermediate
interview: "Logs show the correct chunk is retrieved but sits at rank 14 while only the top 5 reach the prompt. How would you fix this without blowing your latency budget?"
interviewAnswer: "Look for retrieving wide then reranking with a cross-encoder or small model that reads query and passage together, tuning candidate count against p95 latency, batching with a timeout and fallback to original order, and using rerank scores as an abstain threshold tuned on evals."
buildThis:
  title: Add a cross-encoder reranker to keyword search
  goal: Improve basic text search results by passing the top candidates through a dedicated cross-encoder reranker model.
  steps:
    - Write 20 questions over a small document set and label the chunk that answers each, then retrieve the top 20 chunks per question with BM25 (rank_bm25) or vector search.
    - Load a small open-weight cross-encoder such as cross-encoder/ms-marco-MiniLM-L6-v2 or BAAI/bge-reranker-base with sentence-transformers.
    - Score each (query, candidate) pair with the reranker and sort by the new scores.
    - Compare how often the labeled chunk lands in the top five before and after reranking.
  skills:
    - information retrieval
    - Hugging Face
    - Python
  time: an afternoon
  stretch: Time the reranker at 20, 50 and 100 candidates and find the point where extra candidates stop improving the top five.
---

Reranking is a second pass over retrieved candidates in which a more precise model scores each one against the query and reorders the list. The first-stage retriever is built for speed across millions of documents; the reranker is built for accuracy across a few dozen.

The symptom that leads teams to add a reranker is usually "the right document was retrieved but not used." Logs show the correct chunk sitting at position 14, while only the top 5 make it into the prompt. Fast retrievers compare a query embedding with document [embeddings](./embeddings.md) computed independently, so they cannot weigh how specific words in the question relate to specific words in the passage. A reranker, usually a cross-encoder or a small [LLM](./llm.md), reads the query and each candidate together and catches those relationships.

The standard shape is retrieve wide, rerank narrow. Pull 50 to 100 candidates using [hybrid search](./hybrid-search.md), rerank them, and pass the best 5 to 10 to the model. This lets the cheap step optimize for [recall](./retrieval-metrics.md) and the expensive step optimize for precision.

| Setting | Effect of increasing it |
|---|---|
| Candidates retrieved | Better recall, more reranker cost and latency |
| Candidates kept after rerank | More context for the model, more tokens per call |
| Reranker model size | Better ordering, slower scoring |

The cost is real and shows up in [latency](./latency.md). A typical pattern: p95 response time climbs sharply after adding a hosted reranker over 100 candidates, and cutting to around 40 candidates recovers most of the time with little loss in answer quality. Batch the scoring call, set a timeout, and fall back to the original order if the reranker is slow or unavailable.

Rerankers also give you a useful signal. Their scores are usually more reliable for thresholding than raw similarity, so you can drop candidates below a threshold and let the model say "I don't know" instead of answering from weak context. Score ranges differ between rerankers, so a threshold does not transfer when you change model; tune it with [evals](./evals.md) in your [RAG](./rag.md) pipeline instead of picking it by intuition.

_Usage:_

- "Recall is fine, the right chunk is in the top 50. It's just ranked 14th. Add a reranker."
- "Rerank 40, not 100. The extra 60 bought us latency and nothing else."
- "If the top rerank score is under 0.3, we tell the user we couldn't find it."
