---
title: Vector Database
description: A database built to store embeddings and quickly find the ones nearest to a query vector, often alongside metadata filters.
difficulty: intermediate
interview: "Your assistant keeps quoting a pricing page that was edited two months ago. What would you check in the retrieval index, and how do you prevent it recurring?"
interviewAnswer: "Strong answers suspect ingestion that only adds new documents and never re-embeds edited or deleted ones. They add change detection and a re-indexing pipeline, keep raw text and record the embedding model per vector, and enforce metadata filters like tenant inside the query itself."
buildThis:
  title: Index, filter and update embeddings in pgvector or Qdrant
  goal: Load fifty thousand embeddings into a real vector store, query it with a tenant filter, and measure index recall against brute force.
  steps:
    - "Run pgvector in Docker (or Qdrant's free local image) and load about fifty thousand chunk embeddings with a document ID and a tenant tag on each."
    - Build an HNSW index and write a query that returns the top ten matches restricted to one tenant inside the query itself.
    - Edit one source document, delete its old chunks and re-embed only that document, then confirm a query returns the new text.
    - Run one hundred queries both through the index and by brute force, and report recall at ten and query latency.
  skills:
    - SQL
    - Embeddings
    - Docker
    - Python
  time: a day
  stretch: Raise the HNSW search breadth setting (ef_search in pgvector, ef in Qdrant) in steps and plot recall against latency.
---

A vector database stores [embeddings](./embeddings.md) and answers the question "which stored vectors are closest to this one?" quickly, even across millions or billions of items. It builds approximate nearest neighbor indexes, usually HNSW, for [similarity search](./similarity-search.md), stores the original text or an ID alongside each vector, and usually supports [metadata filtering](./metadata-filtering.md) so you can restrict results by tenant, date, language or document type.

You do not always need a dedicated product. Up to tens of millions of vectors, a vector extension such as pgvector in the Postgres you already run is usually enough, and it keeps your data in one place with existing backups and access controls. Dedicated vector databases such as Qdrant, Weaviate, Milvus and Pinecone help at larger scale, with high query volume, or when you want filtering and sharding tuned for vectors. Most of them, and Postgres through extensions, now also support keyword and [hybrid search](./hybrid-search.md).

The operational problems are mostly about keeping the index in step with the source data. A typical case: an assistant keeps quoting a pricing page that was changed weeks earlier, because the ingestion job only adds new pages and never re-embeds edited ones. A more serious one: one customer's documents show up in another's answers because the tenant filter lives in application code that a new endpoint bypasses. Filtering in the query itself, enforced on every call, is safer.

Plan for re-indexing from the start. Changing your embedding model or [chunking](./chunking.md) strategy means rebuilding the whole index, which can take hours. Keep the raw text and a pipeline that can regenerate everything, track which embedding model produced each vector, and watch query latency and recall as the collection grows.

_Usage:_

- "We don't need a new vector database yet, pgvector handles our volume."
- "The index is stale, edited docs never got re-embedded."
- "Tenant filtering has to happen in the vector query, not after."
