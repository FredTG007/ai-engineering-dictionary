---
title: Grounding
description: Making a model base its answer on specific supplied sources, and checking that each claim can be traced back to them.
difficulty: intermediate
interview: "Your HR policy assistant cited a parental-leave rule that does not exist in any document you gave it. How would you design the system to stay grounded?"
interviewAnswer: "Look for supplying retrieved sources, instructing the model to answer only from them and say when it cannot, and requiring citations per claim, plus automated checks that each claim maps to a source, refusal when retrieval is weak, and evals that measure unsupported claims."
buildThis:
  title: Build a source-cited answer generator
  goal: Make a model answer only from supplied paragraphs with inline source IDs, then check the citations.
  steps:
    - "Put three short reference paragraphs about a niche topic in the prompt, each labeled with an ID like [S1]."
    - Instruct the model to answer using only those paragraphs, cite a source ID after every sentence, and say so when the answer is not there.
    - Write a validator that flags any sentence without a citation and any ID that was not in the context.
    - Ask five questions, including two the sources cannot answer, and check the model declines those instead of citing something.
  skills:
    - Grounding
    - Citations
    - Prompt design
    - Validation
  time: under an hour
  stretch: Add a judge call that checks whether each cited paragraph actually supports the sentence that cites it.
---

Grounding means tying a model's output to specific evidence you supplied, so that each claim in the answer can be traced to a source rather than to the model's general training. A grounded answer is one you can check line by line against the documents in the context.

The need for it is clearest after an embarrassing [hallucination](./hallucination.md). Picture a benefits assistant that tells an employee their dental coverage includes orthodontics for adults. The retrieved policy document is in the context and says the opposite; the model blended it with common patterns from its training data. Retrieval worked; the model did not answer from what it retrieved. That is the gap between having the right information in the prompt and actually answering from it.

Grounding has a prompt side and a verification side. On the prompt side, you instruct the model to answer only from the provided sources, to cite the passage behind each claim, and to say clearly when the sources do not contain the answer. Asking for [structured output](./structured-output.md) with a citation field per claim makes those references easy to parse and display. Some providers also use the word for built-in features, such as Gemini's grounding with Google Search, or return span-level citations for you, as Anthropic's Citations feature does.

On the verification side, you check the answer after it is generated, which is the job of [citation verification](./citation-verification.md). Common approaches include confirming that each cited passage exists and was actually in the context, using a second model as an [LLM-as-judge](./llm-as-judge.md) to decide whether each claim is supported, and flagging answers where a high share of sentences have no citation. These checks can run inline for high-stakes flows or offline on sampled traffic.

Track grounding as a number. In a [retrieval-augmented generation (RAG)](./rag.md) system, track a groundedness rate alongside answer correctness in your [evals](./evals.md). The two diverge in useful ways: an answer can be correct but ungrounded, meaning the model got lucky from prior knowledge, which will break the day your documents change. An answer can also be grounded but wrong, which points to a bad or outdated source document rather than a model problem. Knowing which case you are in tells you whether to fix the prompt, the retrieval, or the content.

_Usage:_

- "The policy was right there in context. It's a grounding problem, not retrieval."
- "Every sentence needs a citation ID, or the judge marks it unsupported."
- "Groundedness dropped to 82 percent after we switched models. Hold the rollout."
