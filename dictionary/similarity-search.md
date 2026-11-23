---
title: Similarity Search
description: Finding the stored items whose vectors are closest to a query vector, used to retrieve content by meaning rather than keywords.
difficulty: intermediate
interview: "Your vector search returns documents that look related but rarely contain the answer. How do you diagnose and improve it?"
interviewAnswer: "A good answer checks whether the embedding model fits the domain, then chunk size and boundaries, the distance metric, top-k and the approximate index recall settings. It measures recall on labeled queries and adds reranking, or hybrid keyword search for exact terms."
buildThis:
  title: Build a local semantic search engine from scratch
  goal: Index a folder of text files and search them by meaning using local embeddings and cosine similarity.
  steps:
    - Write a script to read text files from a local folder and split them into paragraph chunks.
    - Generate embeddings for each chunk with a free local model, such as all-MiniLM-L6-v2 through the sentence-transformers library.
    - Store the vectors in a NumPy array and the text chunks in a parallel list, saved to disk so you only embed once.
    - Take a text query, embed it, compute cosine similarity against all chunks, and print the top matches.
  skills:
    - Embeddings
    - Vector DB
    - Python
  time: under an hour
  stretch: Add a command-line interface so you can query your document folder interactively in your terminal.
---

Similarity search is the process of finding the items in a collection that are most similar to a query, measured by the distance between their vectors. You turn the query into an [embedding](./embeddings.md), compare it against stored embeddings using a measure such as cosine similarity or dot product, and return the top k closest results. It is how a [RAG](./rag.md) system finds passages relevant to a question that may not share any exact words with them.

Exact search compares the query with every stored vector, which is accurate but slow once you have millions of items. Production systems almost always use approximate nearest neighbor indexes, such as HNSW or IVF, that trade a little accuracy for large speed gains. A [vector database](./vector-database.md) manages these indexes for you, but the trade-off is still yours to tune.

| Setting | Higher value means | Watch out for |
| --- | --- | --- |
| top k | More candidates retrieved | More tokens, more noise in the prompt |
| Index search breadth | Better recall | Slower queries |
| Similarity threshold | Fewer, more relevant results | Empty results for unusual queries |

The closest vectors are not always the relevant ones, and that gap causes real bugs. For example, an HR assistant can answer a question about the UK parental leave policy from the US document, because the two are worded almost identically and the US one ranks slightly higher. Similarity search did its job; the system had no way to know which country the user was in. [Metadata filtering](./metadata-filtering.md) on region fixes this kind of miss.

Results also depend heavily on what you index. Chunks that are too large blur several topics together, chunks that are too small lose context, and duplicate content crowds out everything else in the top k. Measure retrieval quality directly with a set of queries and known relevant passages, and consider adding [reranking](./reranking.md) to reorder the candidates with a more precise model.

_Usage:_

- "Similarity search pulled the US policy because it's nearly the same text."
- "Bump top k to 20 and let the reranker pick the best five."
- "Recall dropped after we tightened the HNSW settings."
