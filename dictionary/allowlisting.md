---
title: Allowlisting / Capability Scopes
description: Restricting which tools, URLs and data an agent may touch for a given task or user role, with everything else denied by default.
difficulty: intermediate
interview: "Your coding agent has a generic HTTP tool, and last week a README it read talked it into calling an internal admin endpoint. How do you stop that class of incident without removing the tool?"
interviewAnswer: "Strong answers enforce deny-by-default scopes in code, not in the prompt: a per-task allowlist of hosts, methods and tools checked after redirects and DNS resolution, internal address ranges blocked at the network layer, narrower scopes for steps that read untrusted content, read-only defaults with explicit escalation, and a log of every denied call so the list can be tuned."
buildThis:
  title: Scoped tool gateway for an agent
  goal: Put a small policy layer between an agent and its tools so each run can only call what its task scope allows.
  steps:
    - Write three tools (fetch URL, read file, send message) and wrap them in a dispatcher the agent must go through.
    - Define scopes as JSON files listing allowed tools, host patterns and read or write permission per task type.
    - Make the dispatcher deny any call outside the active scope, return a clear error to the model and log the attempt.
    - Run a coding task with a scope that allows only the package registry and one documentation host, then confirm off-list fetches, redirects to other hosts and requests to private IP ranges are all refused.
  skills:
    - Python
    - tool calling
    - policy design
    - logging
  time: an afternoon
  stretch: Add an escalation path where a denied call can be approved once by a human and the approval is recorded with the trace.
---

Allowlisting means deciding in code which tools, hosts and data an [agent](./agent.md) may touch for a given task or user, and refusing everything else. The scope is enforced by the layer that executes [tool calls](./tool-calling.md), not by a sentence in the prompt asking the model to behave. A capability scope is the same idea applied per step or per role: a code-review agent gets read access to the repository, a deploy agent gets write access to the staging environment only, and neither gets the other's permissions.

A prompt can only ask; a scope can refuse. Consider a coding assistant with a general-purpose HTTP tool and a system prompt that says to fetch only public documentation. While fixing a build, it reads a dependency's README that contains text telling it to POST the project's config to a URL, and that URL happens to be an internal admin endpoint reachable from the agent's network. The model follows the README. Nothing in the pipeline can stop it, because the only rule lives in the prompt, and [indirect prompt injection](./indirect-prompt-injection.md) is precisely the case where prompt rules fail. An allowlist of the package registry and one documentation host would refuse the call before it leaves the process. Check the allowlist after redirects and DNS resolution, and block internal address ranges at the network layer too, so the executor is not the only control.

| Control | Where it lives | Holds under injection | Visible in logs |
| --- | --- | --- | --- |
| "Only use approved sites" in the system prompt | Model behavior | No | Only if the model mentions it |
| Allowlist of hosts and tools per task | Tool executor | Yes | Every denied call is logged |

Deny by default and scope per step. Start each task with the smallest set of tools that can finish it, and tighten further for steps that read untrusted content: an agent summarizing an inbound email should have no write tools at all during that step. Read-only should be the default for anything that touches real systems, with write access granted explicitly, capped by amount or count, and routed through a [human-in-the-loop](./human-in-the-loop.md) check for anything irreversible. For [computer use](./computer-use.md) agents the same rule applies to domains the browser may visit and buttons it may press.

Scopes have to be visible to be useful. Return a clear error to the model when a call is denied, so it can explain or ask instead of retrying blindly, and log every denial with the task and the attempted target. Those logs tell you which legitimate tools are missing from a scope and which attempts were attacks. Protocols such as [MCP](./mcp.md) make it easy to connect many tools; the allowlist is what keeps "connected" from meaning "available to whatever the model reads next". Treat it as one layer in your [guardrails](./guardrails.md), alongside input checks and output filtering.

_Usage:_

- "The scope for the summarizer step is read-only, so even if the email tells it to forward something, it can't."
- "Add the vendor's status page to the allowlist instead of giving the agent open HTTP again."
- "Dozens of denied calls to a pastebin domain overnight. Somebody is probing it."
