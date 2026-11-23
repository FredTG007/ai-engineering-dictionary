---
title: Skill Library
description: A catalog of named, reusable procedures an agent loads on demand, each with its own instructions and any scripts or tools it needs.
difficulty: intermediate
interview: "Three teams each wrote their own 'send invoice' prompt for the company agent and they disagree about which fields are required. How would a skill library fix this and how would you keep it trustworthy?"
interviewAnswer: "A good answer moves the procedure into one named, versioned skill with a clear description and an owner, so every team's requests load the same instructions. It covers how the agent discovers skills from short descriptions, why the description must be accurate, and adding tests per skill that run before a new version is published."
buildThis:
  title: Build a three-skill library with a router
  goal: Package three small procedures as SKILL.md folders and let a model load the right one per request.
  steps:
    - Write three skills as folders, each with a SKILL.md file whose frontmatter holds a name and a one-line description, followed by the full instructions.
    - Write a loader that reads only the name and description of every skill into a short menu that goes in the system prompt.
    - When a request arrives, ask the model which skills it needs, then add the full body of each chosen SKILL.md to the context and run the task.
    - Add three test inputs with expected properties per skill and a runner that reports pass or fail per skill.
  skills:
    - Prompt design
    - Python
    - Testing
    - File layout
  time: a day
  stretch: Version each skill and have the runner diff outputs between the current and previous version on the same test inputs.
---

A skill library is a collection of named procedures an [agent](./agent.md) can load when a task calls for them. Each skill holds the instructions for one job, and often the scripts, templates or reference files that go with it. Instead of one long [system prompt](./system-prompt.md) that tries to describe every task, the agent sees a short menu of skill descriptions and pulls in the full instructions only for the skills it selects. It can load more than one skill in the same task.

The term comes from Voyager (Wang et al., 2023), a Minecraft agent that stored working code as reusable skills and retrieved them for new tasks. The most common form today is Anthropic's Agent Skills format (October 2025): a folder with a `SKILL.md` file whose name and short description are always in context, while the body and any bundled scripts or files load only when the model decides the skill is relevant. That loading pattern is called progressive disclosure, and it keeps dozens of skills available without filling the [context window](./context-window.md).

The library solves a duplication problem that grows with the team. Early on, every feature gets its own prompt and its own ad hoc [tool calling](./tool-calling.md) setup. Within a year the same procedure exists in several places, each slightly different, and nobody knows which is correct. For example, picture three teams that each wrote a "summarize a contract" prompt: one flags auto-renewal clauses, one ignores them, one summarizes only the first ten pages. A single skill with one owner and one version history removes that drift.

| Part of a skill | What it contains | Why it is separate |
|---|---|---|
| Description | One or two lines the agent reads to choose | Keeps the menu small and cheap |
| Instructions | The full prompt, loaded only when selected | Saves context tokens on every other task |
| Resources | Scripts, templates, reference files, or the [MCP](./mcp.md) tools it relies on | Loaded or run only when needed |
| Tests | Example inputs with expected properties | Good practice for shipping new versions, not part of the format |

Operating a skill library is mostly discipline. Apply [prompt versioning](./prompt-versioning.md) to each skill so a change can be rolled back on its own. Keep descriptions accurate, because a vague description makes the agent pick the wrong skill and an overstated one makes it pick a skill that cannot do the job. Skills also make [handoffs](./handoffs.md) cleaner, since a specialist can be defined as "this skill with this context". If a skill's steps are fully fixed, consider whether it should be a plain workflow instead; the [workflows vs agents](./workflows-vs-agents.md) question applies to each skill individually.

_Usage:_

- "There are three 'summarize contract' prompts in the repo. Pick one, make it a skill, delete the others."
- "The agent loaded the expense-report skill for a travel booking question. The description is too vague."
- "Every skill ships with its own tests, even though the format doesn't require them."
