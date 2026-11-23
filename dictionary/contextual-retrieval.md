---
title: Contextual Retrieval
description: Prepending a short, document-aware description to each chunk before indexing so it stays findable once cut from its source.
difficulty: intermediate
interview: "Your finance assistant indexes quarterly reports, but questions about Q3 revenue keep pulling chunks from other quarters. Chunk size is already tuned. What would you try next?"
interviewAnswer: "A good answer spots that the chunks never say which company or quarter they belong to once cut from the report. It generates a sentence or two of context per chunk from the whole document, prepends it before both embedding and BM25 indexing, uses prompt caching to keep the per-chunk cost low, and measures recall before and after."
buildThis:
  title: Add generated context to every chunk and measure recall
  goal: Rebuild a chunk index where each chunk carries a model-written description of where it came from, then compare retrieval accuracy.
  steps:
    - Chunk three or four long documents with similar structure, such as reports from different years or product manuals for different models.
    - For each chunk, prompt a small, cheap model with the full document (marked for prompt caching) and the chunk, ask for two sentences situating it, and prepend that text to the chunk.
    - "Index both the original and the contextualized chunks in a local vector store (for example Chroma) and a BM25 index (for example `bm25s`)."
    - Run twenty questions that name a specific document and compare how often the right chunk appears in the top five.
  skills:
    - chunking
    - prompt caching
    - BM25
    - embeddings
    - Python
  time: an afternoon
  stretch: Measure the token cost of contextualizing with and without prompt caching on the full document.
---

Contextual retrieval is an indexing technique where, before a chunk is embedded or added to a keyword index, a model writes a short description of what the chunk is and where it sits in its source document, and that description is prepended to the chunk text. The chunk that gets stored says, in effect, "this is from Acme's Q3 2024 report, in the section on subscription revenue", followed by the original text. Anthropic described and named the technique in September 2024, reporting that it cut failed retrievals by roughly half when combined with BM25, and further with reranking. It has since become a common addition to [RAG](./rag.md) pipelines.

The failure it fixes is the orphaned chunk. [Chunking](./chunking.md) strips every passage of the headings, titles and preceding paragraphs that told a human reader what it was about. For example, imagine several years of quarterly reports indexed for a finance assistant. A sentence like "revenue grew 12 percent to 48 million" appears, with slightly different numbers, in many chunks that never name the quarter. A question about Q3 2024 revenue retrieves chunks from whichever quarter happens to phrase its sentence most similarly, and the assistant answers with the wrong period's figure. Metadata filters help when the user names the quarter exactly, which users rarely do.

Adding context changes what the [embeddings](./embeddings.md) and the [BM25](./bm25.md) index see. The contextualized chunk now contains the words "Q3 2024" and "Acme", so keyword matching finds them, and its vector shifts toward the right company and period. Because the technique improves both retrievers, it is usually paired with [hybrid search](./hybrid-search.md).

| Approach | Where the fix lives | Index cost | Request cost |
| --- | --- | --- | --- |
| Larger chunks | Chunking | None | More tokens per request |
| [Parent-document retrieval](./parent-document-retrieval.md) | Retrieval step | Small | Larger context |
| Contextual retrieval | Indexing | One model call per chunk | Small (50-100 extra tokens per retrieved chunk) |

The cost is one generation call per chunk at indexing time, with the whole document in the prompt each time. For a large corpus that is expensive unless the document is cached. With [prompt caching](./prompt-caching.md), the full document is written to the cache once and each chunk's call reads it at a fraction of the normal input price. Anthropic's write-up put the one-time cost at about a dollar per million document tokens with a small model; check your own provider's cache pricing before relying on that figure. Re-run the step whenever a document changes, since stale context misleads as much as missing context.

_Usage:_

- "Sixteen chunks say revenue grew 12 percent and none of them say which quarter. Prepend the context before you embed."
- "Contextualizing the corpus came to about seventy dollars with caching; the estimate without it was six hundred."
- "Now that chunks name the product, BM25 finally hits the right manual."
