---
title: Citation Verification
description: Checking that each cited passage actually supports the claim it is attached to before the answer reaches the user.
difficulty: intermediate
interview: "Your contract review assistant cites the right clause but states a notice period the clause never mentions. Reviewers trust it because of the citation. How would you catch this automatically?"
interviewAnswer: "A strong answer notes that a citation only proves a document was retrieved, then splits the answer into claims and checks each against its cited span with an entailment model or a judge. It adds cheap deterministic checks for numbers and dates (after normalizing formats), and decides what happens to unsupported claims: drop, rewrite or flag for a human."
buildThis:
  title: Build a claim-by-claim citation checker
  goal: Verify that every sentence a RAG answer cites is actually supported by the quoted source text.
  steps:
    - Generate twenty answers from a local RAG setup with a sentence-level citation on each claim.
    - Write a checker that extracts each claim and the cited chunk, then asks a small model (an NLI cross-encoder from Hugging Face, or a cheap LLM) whether the chunk supports, contradicts or does not mention the claim.
    - Add a deterministic pass that normalizes numbers, dates and percentages, then flags any that appear in a claim but not in the cited chunk.
    - "Report the share of unsupported claims per answer and hand-label a sample to measure the checker's own accuracy."
  skills:
    - RAG
    - LLM-as-judge
    - regular expressions
    - Python
  time: a day
  stretch: Rewrite the answer with unsupported claims removed and measure how often the result is still useful.
---

Citation verification is a check that runs after generation and before display. It takes each claim in the answer, finds the source passage the answer cites for it, and tests whether that passage really supports the claim. A citation that fails the test counts as a defect in the answer, the same as a wrong fact.

The need comes from a specific way that [grounding](./grounding.md) goes wrong. Retrieval returns the right document, the model attaches the right citation, and the sentence next to the citation is still invented. For example, imagine a contract review assistant that cites the termination clause of a supplier agreement, which is the right clause, while stating a 60-day notice period the clause never mentions. The clause says 90 days. Because the citation is present and accurate, a lawyer skimming the summary trusts the number. The citation shows that a document was retrieved. It says nothing about whether the claim came from it.

Verification closes that gap by checking each claim against its cited span rather than the whole answer against the whole corpus. The usual pipeline splits the answer into atomic claims, pairs each with its cited chunk, and asks whether the chunk entails the claim. A small natural-language-inference model is fast and cheap for this; an [LLM-as-judge](./llm-as-judge.md) prompt is more flexible but slower. Numbers, dates, names and percentages deserve a separate deterministic pass. A failed match on a number or date is a strong signal of a [hallucination](./hallucination.md) and worth a second check, but normalize formats first, since "30 days" and "one month", or "1,000" and "1000", will not match as strings. These checks belong alongside your other [assertion-based evals](./assertion-based-evals.md).

| Check | Catches | Cost | Misses |
| --- | --- | --- | --- |
| Exact match of numbers and names | Invented figures | Negligible | Same value written differently, derived totals |
| Entailment model per claim | Unsupported sentences | Milliseconds per claim | Subtle reasoning gaps |
| Judge model per claim | Nuanced support | Hundreds of milliseconds | Judge errors, prompt drift |

Some provider APIs reduce the problem at the source. Anthropic's Citations feature, for instance, returns citations tied to exact spans of the documents you pass in, so quoted text is guaranteed to exist in the source. That removes the "right page, invented sentence" case for quotes, though a paraphrased claim around a quote can still overreach, so post-hoc checks remain useful.

What you do with a failed claim is a product decision. Options include removing the sentence, rewriting it with a second model call that sees the verdict, downgrading the citation to "related reading", or routing the whole reply to a human. Some teams run verification as part of [output filtering](./output-filtering.md) in the live path; others run it offline over a sample and use the failure rate as a release gate for [RAG](./rag.md) changes.

The check has its own error rate, so measure it. Hand-label a few hundred claim and span pairs, score the verifier against them, and track false positives, because a verifier that strips true sentences makes the assistant less useful in a way that is harder to spot than one that lets fabrications through.

_Usage:_

- "The citation was right and the notice period was wrong; nobody checked the span against the sentence."
- "Run the entailment check on every claim before we show the summary, and drop anything it can't support."
- "The verifier agrees with our labels 94 percent of the time. Good enough to gate releases, not yet to block replies."
