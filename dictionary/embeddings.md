---
title: Embeddings
description: Lists of numbers that represent the meaning of text, so similar content ends up close together and can be compared.
difficulty: beginner
interview: "Search over your help center returns articles that share keywords with the query but miss its meaning. How could embeddings help, and what can go wrong?"
interviewAnswer: "Explains vectors that place similar meaning close together, compared with cosine similarity. Covers using the same embedding model for documents and queries, re-embedding everything when the model changes, weak handling of exact terms like IDs, and pairing with keyword search."
buildThis:
  title: Build a semantic search tool over your own notes
  goal: Embed a folder of text notes and search them by meaning with cosine similarity.
  steps:
    - Read a folder of text or Markdown notes and split them into short paragraphs, keeping the file name with each one.
    - "Embed every paragraph with a free local model such as `all-MiniLM-L6-v2` from sentence-transformers (or a hosted embedding API) and store the vectors in a numpy array."
    - Write a search function that embeds the query with the same model, computes cosine similarity against every stored vector, and prints the top five paragraphs.
    - Try ten queries that use different words from the notes they should find, and one query with an exact code or ID to see where meaning-based search misses.
  skills:
    - embeddings
    - vector math
    - cosine similarity
    - search
  time: an afternoon
  stretch: Replace the numpy array with a vector index such as FAISS or Chroma and add a keyword search fallback for exact terms.
---

An embedding is a vector, a fixed-length list of numbers, that represents the meaning of a piece of text. An embedding model reads a sentence, paragraph or document and outputs, say, 1,024 numbers. Texts with similar meaning produce vectors that point in similar directions, even if they share no words. "How do I reset my password" and "I forgot my login" end up close together.

Embeddings are what make [similarity search](./similarity-search.md) possible. You embed your documents once, store the vectors in a [vector database](./vector-database.md), then embed each incoming query and find the nearest stored vectors. This is the retrieval step at the heart of [retrieval-augmented generation (RAG)](./rag.md), and it also powers deduplication, clustering, recommendation and [semantic caching](./semantic-caching.md).

The vectors are only as good as the model that made them, and a mismatch does not raise an error. A common mistake is upgrading the embedding model for queries without re-embedding the stored documents. Search results become close to random, while every call still succeeds if the new model outputs vectors of the same length. Every stored vector must come from the same model and version as the query vectors, so a model change means a full re-index.

Embedding models also have blind spots. General-purpose models may not understand domain jargon, product codes or internal acronyms, and they often struggle with exact matches such as error codes or SKU numbers. That is one reason teams combine vector search with keyword search in [hybrid search](./hybrid-search.md). Long inputs are another issue: an embedding of a twenty-page document blurs many topics into one point, which is why documents are split by [chunking](./chunking.md) before embedding.

Practical choices include vector size, which affects storage and search speed, and whether to use a hosted or self-hosted model. Evaluate candidates on your own queries with known relevant results rather than relying on public leaderboards.

_Usage:_

- "We changed embedding models, so the whole index needs re-embedding."
- "Embeddings won't match SKU codes. Add keyword search."
- "Check recall on our own queries before switching embedding providers."
