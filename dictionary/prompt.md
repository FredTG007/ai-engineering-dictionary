---
title: Prompt
description: The full input text sent to a language model for one request, including instructions, context, examples and user input.
difficulty: beginner
interview: "Your summarizer started ignoring its formatting rules after someone pasted a long customer email into it. What would you check in the prompt?"
interviewAnswer: "A good answer treats the prompt as the full assembled input: system instructions, examples, context and user text. It looks at ordering, clear delimiters around untrusted content, conflicting instructions, length pushing rules out of focus, and logging the exact final prompt sent."
buildThis:
  title: Build a structured prompt from a template file
  goal: Combine system instructions, few-shot examples, context and user input into one prompt you can test and change safely.
  steps:
    - Write the prompt in a text file with XML-style tags for instructions, context, examples and the user message.
    - Load the template from the file and fill it with a renderer that errors on a missing slot, for example Jinja2 with StrictUndefined.
    - Run the prompt on five edge-case inputs, such as an empty message and a very long pasted email, and check each output against the format rules.
    - Remove one section at a time and re-run the five inputs to find which sections matter.
  skills:
    - templating
    - XML tags
    - few-shot
    - Python
  time: under an hour
  stretch: Write a test that runs the prompt 10 times and asserts the output parses as JSON with the required keys every time.
---

A prompt is everything you send to a model in a single request. In casual usage it means the user's question, but in an engineered system it is a structured document: instructions, the [system prompt](./system-prompt.md), retrieved context, examples, conversation history and finally the user's message. The model sees all of it as one sequence of [tokens](./tokens.md) and generates a continuation.

The prompt is the main lever you have over model behavior without retraining. Small changes in wording, ordering or formatting can shift accuracy noticeably. For example, imagine a team that changes "Answer briefly" to "Answer in one sentence" to tidy up a summarizer, and a downstream parser that expects bullet points starts failing on most requests. Nobody tested the change because it looked cosmetic.

That kind of incident is why prompts belong in version control and behind tests. Treat them like code: keep them in files as a [prompt template](./prompt-template.md) rather than scattered string literals, review changes, and run [evals](./evals.md) against a fixed set of inputs before shipping. [Prompt versioning](./prompt-versioning.md) lets you tie every production response back to the exact prompt that produced it, which is the first thing you want during an incident.

A good prompt is specific about the task, the audience, the output format and what to do when the answer is unknown. Vague instructions such as "be helpful" leave the model to guess. Concrete ones such as "If the documents do not contain the answer, reply 'I don't know' and nothing else" give it a clear rule and make failures easier to detect. Adding a couple of worked examples, known as [few-shot prompting](./few-shot-prompting.md), is often the fastest way to pin down format and tone.

Prompts also form an attack surface. Any text you include from users, web pages or documents can contain instructions that compete with yours, which is the root of [prompt injection](./prompt-injection.md).

_Usage:_

- "Don't hotfix the prompt in prod; open a PR and run the evals."
- "The prompt is 80 percent retrieved context and 20 percent instructions."
- "Which prompt version produced this answer?"
