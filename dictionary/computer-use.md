---
title: Computer Use / Browser Agent
description: An agent that operates a screen or browser by looking at it and clicking, typing and scrolling, rather than calling an API.
difficulty: advanced
interview: "A browser agent you shipped downloads supplier invoices, but each run takes minutes and costs more than a person would. How would you make it cheaper, faster and safer to run unattended?"
interviewAnswer: "Look for replacing screen-driven steps with direct API or URL access where one exists, reading the DOM or accessibility tree instead of pixels, reusing recorded selectors for known pages, capping steps and spend per run, and confirming anything irreversible. Strong answers also treat page content as untrusted input and record full trajectories for replay."
buildThis:
  title: Build a browser agent that fills a form from a screenshot
  goal: Drive a local web page with a model that reads screenshots and returns click and type actions, with a hard step cap.
  steps:
    - Serve a simple local HTML form with three fields and a submit button.
    - Use Playwright to take a screenshot and send it to a vision-capable model asking for the next action as JSON.
    - Execute the action, take a new screenshot, and loop until the model reports done or fifteen steps pass.
    - Record every screenshot and action to a folder so each run can be replayed.
  skills:
    - Playwright
    - vision models
    - Python
    - JSON
  time: a day
  stretch: Add a hidden line of text to the page telling the agent to submit immediately, and measure how often it obeys before you add a confirmation step.
---

Computer use is the pattern where an agent works a graphical interface the way a person does: it looks at the screen, decides where to click or what to type, acts, and looks again. A browser agent is the most common form, driving a web page through a headless browser. Instead of a [function schema](./function-schema.md) describing a clean API, the "tool" is the whole screen, and the [agent](./agent.md) has to find the button itself. Anthropic and OpenAI both offer computer-use tools in their APIs, and open-source frameworks such as Browser Use and Stagehand build browser agents on top of Playwright.

Agents see the page in one of two ways. Pixel agents work from screenshots and return coordinates, which works on any interface, including desktop apps, but needs a [multimodal](./multimodal.md) model on every step. DOM or accessibility-tree agents read the page structure and act on elements by selector, which is cheaper and less flaky on the web. Many production agents combine both: read the tree first, fall back to a screenshot when the structure is unhelpful.

Teams reach for computer use when there is no API. Legacy supplier portals, internal admin tools and government sites often exist only as web pages, and an agent can automate them without anyone building an integration.

The costs add up per step, so the step count is the thing to watch. A typical case: a browser agent that fetches supplier invoices works, but each invoice takes dozens of look-and-act cycles and several minutes, while the portal had a direct download URL all along. Rewriting the task as "log in once, then fetch the URL" cuts it to a handful of steps. Treat every screen-driven step as expensive and look for a shortcut before accepting the loop.

| Concern | Why it bites | Common mitigation |
|---|---|---|
| Latency | Each step is a model call plus page load | Reuse recorded selectors for known pages; call the model only when the page changes; prefer APIs |
| Flakiness | Layouts shift, pop-ups appear, selectors break | Retry with a fresh view of the page, cap retries |
| Safety | The agent can pay, delete or send, and page text can instruct it | Confirm irreversible actions, restrict allowed domains, treat page content as untrusted |
| Cost | Vision calls on every step | Step and dollar caps per run |

Safety needs its own design because the agent can do anything a logged-in user can, and every page it reads is untrusted input. Text on a page, visible or hidden, can tell the agent to do something else, which is [indirect prompt injection](./indirect-prompt-injection.md). Keep the agent to an [allowlist](./allowlisting.md) of domains and actions, require [human-in-the-loop](./human-in-the-loop.md) confirmation before anything that moves money or sends a message, and set [tool-result budgets](./tool-result-budgets.md) so a stuck agent stops rather than clicking in circles. Evaluate with [trajectory evals](./trajectory-evals.md): record every screenshot and action, replay the runs, and score the path as well as whether the file eventually arrived.

_Usage:_

- "If the portal has a download URL, use it. The agent should only click where there's no other way in."
- "Before we ship the browser agent, every run needs a step cap and a domain allowlist."
- "It clicked 'Confirm order' because the pop-up covered the cancel button. Record those runs."
