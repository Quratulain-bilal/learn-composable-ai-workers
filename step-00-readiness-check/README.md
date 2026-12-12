# Step 00: Are You Ready? Readiness Check

This bootcamp never starts from zero: you take apart a worker you already built. Before step 1, check that you have the five things every later step assumes: a deployed multi-tenant MCP server, a working AI Worker with a golden set, your Git and Claude project set-up, model accounts with spending limits, and the book's picture of what a worker is made of. This is a self-check, not a module. Each check has a short test. If you pass, skip its reading. If you don't, it sends you to the exact place that teaches it. You finish by setting up your fork and recording your results in `NOTES.md`.

> 🏬 **Stockroom's ask:** Stockroom's biggest prospect wants its worker on a different runtime from the one you built it on. Before Stockroom promises anything, it wants to know what you already have and what you would have to build.

## How it works

1. **Set up.** Fork and clone this repo and set up your Claude project ([Build it with Claude](#build-it-with-claude), instructions 1 and 2).
2. **Take the five checks below**, one at a time.
3. **Save your results** in `NOTES.md`, then commit, tag and push in GitHub Desktop.
4. **Close any gaps** with the reading or the program listed under each check you didn't pass.

| Check | Where to study | Time if you don't pass |
| --- | --- | --- |
| [1. An MCP server you can build on](#1-an-mcp-server-you-can-build-on) | Part I steps 1 to 10, or Academy steps 21 and 39 | 60 to 90 hours |
| [2. A worker with a golden set](#2-a-worker-with-a-golden-set) | Part II steps 1 to 12, or Academy steps 16 to 19 | 40 to 80 hours |
| [3. Git, GitHub Desktop and your Claude project](#3-git-github-desktop-and-your-claude-project) | Part I's or the Academy's Step 00 | 1 to 2 hours |
| [4. Model accounts with spending limits](#4-model-accounts-with-spending-limits) | Book 21.13, 35.4 | 1 hour |
| [5. What a worker is made of](#5-what-a-worker-is-made-of) | Book 2.3, 4.1, 32.1 | 2 to 3 hours |

## The five checks

### 1. An MCP server you can build on

**You're ready if** you have a deployed remote MCP server on Cloudflare Workers with Better Auth sign-in, companies and roles, business data on Neon with forced row-level security, a passing cross-tenant suite, and at least one skill served over MCP: [Part I](https://github.com/panaversity/learn-mcp) to step 10, or the Academy's MCP connector (its steps 21 and 39).

**Test.** Open that fork, find its highest `step-NN-done` tag, and run that step's cross-tenant tests. You pass if they pass and the tag is Part I's `step-10-done` or later (or the Academy's `step-40-done` or later).

**If not:** finish those steps first. The tools brick in step 6 is your own server, so there is no shortcut.

### 2. A worker with a golden set

**You're ready if** you have an AI Worker that does a real job for more than one company, acts through an action layer or DSoR door, and has a golden set you can run:

- **From Part II:** steps 1 to 12 at least (the worker on the Agent SDK and Managed Agents, a golden set and judge, the action layer). Steps 18 to 20 (versioned memory and the promotion protocol) make step 8 here much easier.
- **From the Academy:** steps 16 to 19 at least (the foundation memo, the durable worker on Pi Durable, Workflows, the case file), with the golden set from step 2 grown since.

**Test.** Run your worker's golden set on its current runtime and write the score in `NOTES.md`. You pass if it runs end to end for two companies and you can name the runtime package(s) it imports.

**If not:** finish those steps in Part II or the Academy first.

### 3. Git, GitHub Desktop and your Claude project

**You're ready if** you can fork, clone, read a diff, commit, tag and push in GitHub Desktop, and work in threads of a Claude project (or, as in the Academy, in Claude Code or Codex sessions) that is told never to commit or push.

**Test.** Do build instructions 1 to 4 below. You pass if your fork's GitHub page shows the `step-00: readiness check` commit and the `step-00-done` tag, and Claude made neither.

**If not:** use [Part I's Step 00](https://github.com/panaversity/learn-mcp/tree/main/step-00-readiness-check) or [the Academy's](https://github.com/panaversity/learn-ai-native-startup/tree/main/step-00-readiness-check), and [How we work](../README.md#how-we-work-local-first-human-in-the-loop).

### 4. Model accounts with spending limits

**You're ready if** you have an Anthropic Console workspace made for this bootcamp with a monthly spending limit, and, if you plan an open runtime on another model in step 11, that provider's key with its own limit (or an AI Gateway with a spending cap). Every key lives in a git-ignored `.env` or `.dev.vars` and nowhere else.

**Test.** Show each limit in its console, and ask Claude to check that `.env` and `.dev.vars` are git-ignored and that the example files hold only placeholders.

**If not, read:** [21.13 How do I keep the loop working next month?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/versions-models-and-keys/) and [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/).

### 5. What a worker is made of

**You're ready if** you can explain, without notes, the difference between the worker, the runtime and the channel; name the six layers and their verbs; and say which four parts make the foundation and what the professional layer holds.

**Test.** Write three short answers in `NOTES.md` without help, then ask Claude to check them against the book:

1. In your own worker, what is the worker, what is the runtime and what is a channel?
2. Which layer of your worker would change if you moved it to another runtime, and which five would not?
3. Which part of your worker is foundation, and which is professional layer?

**If not, read:** [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/), [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/), [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/) and [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/). Then read [Worker Bricks](../docs/worker-bricks.md).

## Why this step matters

Moving a worker between runtimes is only safe if you know exactly what you are moving. Ten minutes finding out that your golden set doesn't run, or that a key sits in a prompt, saves days later.

## What you will build

Your fork, cloned and in a Claude project; `step-00-readiness-check/NOTES.md` with the result of each check, your worker's current runtime and golden-set score, and the plan for any gap.

## Prerequisites

- The [README](../README.md), especially [Who it is for](../README.md#who-it-is-for)

## Build it with Claude

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** In this step, do just its first-time version: write a "Done when" sentence, give Claude a short brief, check the result and commit it yourself. This is the only step with prompts to paste. From step 1 on, each step gives you a brief and you write your own prompts ([how](../docs/writing-your-own-brief.md)).

**1. Fork, clone and make the project.** Fork [panaversity/learn-ai-worker-bricks](https://github.com/panaversity/learn-ai-worker-bricks), clone your fork in GitHub Desktop, and make a Claude project with the local folder, your fork, and your Part II or Academy folder. Put the instructions from [How we work](../README.md#how-we-work-local-first-human-in-the-loop) item 2 in the project.

**2. Start a thread for this step.**

```text
Read AGENTS.md and docs/worker-bricks.md. In two short paragraphs, tell me what this bootcamp will ask of my worker, and which of the five readiness checks in step-00-readiness-check/README.md you can help me test from my files. Don't change any file.
```

**3. Run the checks.** Take each check's test. For check 2, ask:

```text
Open my Part II (or Academy) folder read-only. Find my worker's last completed step, list every runtime or harness package it imports and the files that import them, and tell me the command that runs its golden set. Don't run anything that calls a model until I approve the command and its budget.
```

Run the golden set yourself after approving the command, and write the score in `NOTES.md`.

**4. Save, commit and tag.** Write `step-00-readiness-check/NOTES.md` with each check's result, the gaps and your plan. In GitHub Desktop, commit `step-00: readiness check`, tag it `step-00-done` and push.

## Submission checklist

- [ ] `NOTES.md` has the five checks, with results
- [ ] `NOTES.md` names your worker's current runtime, its runtime packages and its golden-set score
- [ ] Your three answers for check 5, in your own words
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-00-done` and pushed

## References

- [Worker Bricks: One AI Worker, Any Runtime](../docs/worker-bricks.md)
- [Panaversity AI Method](../docs/panaversity-ai-method.md)

---

[Roadmap](../README.md#roadmap) · [Step 1: Take Inventory →](../step-01-take-inventory/)
