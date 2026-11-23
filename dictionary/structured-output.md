---
title: Structured Output
description: Getting a model to return data in a fixed machine-readable shape, such as JSON matching a schema, instead of free text.
difficulty: intermediate
interview: "About 2 percent of your extraction responses fail JSON parsing and crash a downstream job. How would you make the output reliable?"
interviewAnswer: "A good answer reaches for provider schema-constrained modes or tool schemas, validates every response against the schema, checks the finish reason for truncation and refusals, and uses bounded retries with the error fed back plus a safe fallback. It also notes that valid JSON can still hold wrong values, so field-level checks and evals still matter."
buildThis:
  title: Build an invoice data extractor
  goal: Extract vendor names, dates, and line items from messy invoices into a strict JSON schema.
  steps:
    - Define a Pydantic model for the invoice, with nullable fields for anything that may be missing.
    - Call a model with schema enforcement turned on, using the structured-output parse helper in the OpenAI or Anthropic SDK, or the Instructor library.
    - Run it over ten sample invoices, including one long enough to hit a low max-tokens limit.
    - Check the finish reason before parsing, validate each result with Pydantic, and compare the extracted values with the invoices by hand.
  skills:
    - Python
    - Pydantic
    - JSON Schema
  time: under an hour
  stretch: Handle validation failures by feeding the error back to the model for one bounded retry, and log how often it succeeds.
---

Structured output means constraining a model to produce data your code can parse reliably, usually JSON that matches a defined schema. Instead of asking for a paragraph and scraping it with regular expressions, you specify the fields, types and allowed values, and the model fills them in. Many APIs now support this natively, either through a JSON mode that only promises valid JSON, or by enforcing a schema during generation. Schema enforcement uses constrained decoding: at each step, tokens that would break the schema are masked out. Providers accept only a subset of JSON Schema, with limits on recursion, numeric ranges and optional fields, so check that your schema is accepted.

The need becomes obvious the first time a parser breaks in production. A typical case: an order-extraction service works in testing, then throws exceptions on a small share of real emails. The model sometimes wraps the JSON in a markdown code fence, sometimes adds a friendly sentence before it, and occasionally returns "quantity": "two" instead of a number. Switching to schema-enforced output removes those format failures. What remains are truncated objects when the output hits the max-token limit mid-object, and refusals, so the code still checks the finish reason before parsing.

A valid shape does not mean correct content. A schema guarantees that "invoice_total" is a number; it does not guarantee the number is right. Models under a strict schema can still invent values to fill required fields, which is a form of [hallucination](./hallucination.md) that parsing will never catch. Make fields optional or nullable when the information may be missing, add an explicit "unknown" option to enums, and check accuracy with [evals](./evals.md) instead of trusting that parsing succeeded.

Schema design affects quality. Clear field names and short descriptions act like instructions. Putting a reasoning field before the answer field gives the model room for [chain-of-thought](./chain-of-thought.md) inside the structure. Deeply nested schemas with dozens of fields tend to degrade accuracy; splitting one large extraction into two smaller calls often works better.

Structured output is also the foundation of [tool calling](./tool-calling.md). When a model decides to call a tool, it is producing arguments that must match a [function schema](./function-schema.md), and the same rules about clear names, nullable fields and validation apply.

_Usage:_

- "Turn on schema enforcement, I'm done stripping code fences."
- "The JSON parses fine, the values are just wrong."
- "Make that field nullable or it'll invent a date every time."
