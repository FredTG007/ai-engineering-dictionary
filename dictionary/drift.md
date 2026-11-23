---
title: Drift
description: Change over time, gradual or sudden, in model behavior, user inputs or data that erodes the quality of a system that once worked.
difficulty: intermediate
interview: "Your extraction pipeline started returning dates in a new format with no deploy on your side, and offline evals still look fine. What is happening and how do you prevent it?"
interviewAnswer: "Strong answers suspect a provider alias that moved to a new snapshot, pin explicit versions and gate upgrades with regression evals, and track deprecation dates. They also note that input and data drift make the golden dataset stale, so sample live traffic into evals and alert on shifts in format, length and refusal rates."
buildThis:
  title: Detect topic shift in user inputs between two weeks
  goal: "Compare last week's user prompts with this week's, by vocabulary and by embeddings, to spot new topics before quality drops."
  steps:
    - Export two batches of user prompts from different weeks (or build them from a public dataset by splitting on date).
    - "Count word frequencies in each batch with scikit-learn's `CountVectorizer` (English stop words removed) and list the terms whose share grew most."
    - "Embed both batches with a small local model such as `all-MiniLM-L6-v2` from sentence-transformers and compare the batch centroids with cosine distance."
    - "Cluster this week's prompts and print a few examples from any cluster that has few close neighbors in last week's batch."
  skills:
    - text statistics
    - embeddings
    - clustering
    - Python
  time: an afternoon
  stretch: "Run the comparison daily on a schedule and alert when the centroid distance or a new cluster's size passes a threshold you chose from past weeks."
---

Drift is the gap that opens between the conditions your system was built and tested for and the conditions it actually faces in production. It can be gradual, as user questions slowly shift, or sudden, as when a provider swaps the model behind an alias. In LLM systems it shows up in three main forms: the model changes underneath you, the inputs users send change, or the data you retrieve from changes. In each case there is often no error to alert on; quality erodes until someone notices.

The labels differ from classic machine learning, which can confuse readers with that background. There, a shift in the input distribution is called data drift or covariate shift, a change in what the right answer is for the same input is concept drift, and model drift usually means a fixed model's accuracy decaying as the world moves on. This entry uses the labels LLM application teams tend to use, shown in the table below.

Model drift is the version most specific to LLM engineering. A typical case: a team calls a provider alias such as "latest", and one morning their extraction pipeline starts returning dates in a different format because the provider rolled the alias to a new snapshot. Nothing was deployed on their side, so the change log shows nothing. Pinning an explicit model version and treating upgrades as deliberate releases, gated by [regression evals](./regression-evals.md), is the standard defense. Pinned snapshots are retired on a published schedule, often within a year or so, so track deprecation dates and plan the upgrade before it is forced on you.

Input drift happens when users start asking different things. A support bot launched for billing questions gradually receives more questions about a new product line it was never prompted for, and its [hallucination](./hallucination.md) rate climbs because it tries to answer anyway. The prompts and [golden dataset](./golden-dataset.md) still reflect launch-day traffic, so offline scores stay high while real-world quality falls.

| Type | What changes | Typical signal |
|---|---|---|
| Model drift | Provider updates weights or alias | Format or tone changes with no deploy |
| Input drift (data drift in classic ML) | Users' questions and language | New topics, rising "I don't know" or refusals |
| Knowledge-base drift | Documents, catalog, policies | Stale or contradictory retrieved answers |

A related problem that looks like drift is an index built with mixed [embeddings](./embeddings.md) model versions after a partial reindex; that is a migration bug, and the fix is a full reindex.

Catching drift requires watching production, not only running tests before release. Useful practices include sampling live traffic into periodic [evals](./evals.md), clustering incoming queries to spot new topics, tracking refusal and fallback rates, and alerting on shifts in output length or format. [Observability](./observability.md) dashboards that plot these over weeks make slow decay visible. When drift is detected, refresh the golden dataset from recent traffic so your offline numbers track reality again.

_Usage:_

- "Nothing deployed, but the outputs changed. Check whether the provider moved the alias."
- "Our eval set is from launch; it doesn't cover half of what users ask now."
- "The pinned snapshot retires in March. Put the upgrade and the eval run on the roadmap now."
