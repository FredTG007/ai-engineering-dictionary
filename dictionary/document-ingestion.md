---
title: Document Ingestion
description: The pipeline that turns PDFs, web pages and other sources into clean, structured text and metadata ready for retrieval.
difficulty: intermediate
interview: "Your insurance claims assistant quotes the wrong deductible, and the source is a PDF table that was extracted as jumbled text. How would you redesign ingestion and catch this earlier?"
interviewAnswer: "Look for parsers that keep layout and tables, with OCR or vision models for scanned pages, and headings and table structure carried into chunks. Good answers also attach metadata such as source, date and permissions, handle deduplication and incremental re-indexing, and spot-check parsed output alongside retrieval evals."
buildThis:
  title: Parse messy PDFs into clean chunks with metadata
  goal: Extract text and tables from real PDFs, strip repeated headers and footers, and save structured chunks with source metadata.
  steps:
    - Collect five PDFs, including at least one with a multi-column layout and one with a table you care about.
    - "Extract text and page numbers with `pymupdf`, and tables with `pdfplumber` (or try Docling for layout-aware parsing of both)."
    - Write cleaning functions that drop lines repeated on most pages (headers, footers, page numbers) and render each table as Markdown rows.
    - Split the result into chunks by heading, attach source file, page and section heading to each, and save them as JSONL.
    - Open the chunk that holds your table and check that every row and column survived intact.
  skills:
    - PDF parsing
    - table extraction
    - data cleaning
    - Python
  time: an afternoon
  stretch: Run the same PDFs through a second parser and diff the chunks to see where they disagree.
---

Document ingestion is everything that happens between a source file and a searchable index: fetching documents, parsing them into text, cleaning that text, attaching metadata and handing it to [chunking](./chunking.md) and [embeddings](./embeddings.md). In a [RAG](./rag.md) system it is the least glamorous stage and often the one causing the wrong answers.

Parsing is where most quality is lost. A PDF stores characters and their positions on the page, not paragraphs or tables, so a naive extractor can merge two columns line by line, drop table borders so cells run together, or repeat headers and footers on every page. A common case: a claims assistant quotes the wrong deductible because the coverage table in the policy PDF came out as one long run of numbers. The right chunk was retrieved, but no model could tell which number belonged to which plan. Scanned documents add OCR errors on top.

| Source | Common problem | Typical approach |
|---|---|---|
| Text PDFs | Columns merged, tables flattened | Layout-aware parser, table extraction |
| Scanned PDFs, images | No text layer | OCR or a [multimodal](./multimodal.md) model |
| HTML pages | Menus, cookie banners, footers | Boilerplate removal, keep headings |
| Slides and spreadsheets | Meaning lives in layout | Convert per slide or per sheet with labels |
| Wikis and tickets | Duplicates and stale copies | Deduplicate, keep last-modified date |

Structure is worth keeping. Headings, list nesting and table rows tell the chunker where sensible boundaries are, and a chunk that carries its section heading retrieves far better than an orphaned paragraph. Converting everything to Markdown-like text with headings and tables intact is a common middle ground; tools such as PyMuPDF, pdfplumber, Docling and Unstructured cover most cases.

Metadata is captured here or not at all. Source URL, document date, product, language and access permissions all feed [metadata filtering](./metadata-filtering.md) and citations later. Missing permissions at ingestion time is how internal-only documents end up in answers to customers.

Ingestion also has to run continuously. Documents change, so pipelines need incremental updates, deletion of removed sources and a record of which parser version produced each chunk. Spot-check parsed output by eye, and track [retrieval metrics](./retrieval-metrics.md) after parser changes, because a parser upgrade can change every chunk in the index at once.

_Usage:_

- "Open the parsed text before blaming the embeddings. The table is soup."
- "After re-ingesting with the layout-aware parser, the deductible questions started working."
- "Ingestion drops the permissions field, so we can't filter by team yet."
