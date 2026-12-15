# Step 00: Are You Ready? Readiness Check

This bootcamp never starts from zero: you take apart the ambient worker you built in Part II. Before step 1, check that you have the five things every later step assumes: Ledger Desk's ambient worker passing Sunrise Bakery's reference day, the platform under it (MCP server, sign-in, tenant walls, Neon books), your Git, GitHub Desktop and coding-agent set-up, model accounts with spending limits, and the book's picture of what a worker is made of. This is a self-check, not a module. Each check has a short test. If you pass, skip its reading. If you don't, it sends you to the exact place that teaches it. You finish by setting up your fork and recording your results in `NOTES.md`.

> 🧾 **Ledger Desk's ask:** Crescent Sweets, Ledger Desk's second customer, has asked to run the worker on a runtime of its choice, and a physiotherapy clinic wants a worker of its own. Before Ledger Desk promises either, it wants to know what you already have and what you would have to build.

> 🎓 **In a class?** This step is part of **class 1 of 17**, with step 1. Open the [class 1 workspace](../docs/classes/class-01.md) for the day's plan and the brief. In class: instructions 1 to 3. At home: instruction 4 and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## How it works

1. **Set up.** Fork and clone this repo and open it in the Code tab of Claude Desktop ([Build it with Claude](#build-it-with-claude), instructions 1 and 2).
2. **Take the five checks below**, one at a time.
3. **Save your results** in `NOTES.md`, then commit, tag and push in GitHub Desktop.
4. **Close any gaps** with the reading or the program listed under each check you didn't pass.

| Check | Where to study | Time if you don't pass |
| --- | --- | --- |
| [1. An ambient worker that passes its reference day](#1-an-ambient-worker-that-passes-its-reference-day) | Part II steps 1 to 19 | 185 to 275 hours |
| [2. The platform under it](#2-the-platform-under-it) | The Academy's MCP steps, or Part II's other route (the CCDV-F Bootcamp Part II with the book's Labs 33 and 34) | 40 to 90 hours |
| [3. Git, GitHub Desktop and your coding agent](#3-git-github-desktop-and-your-coding-agent) | Part II's Step 00 | 1 to 2 hours |
| [4. Model accounts with spending limits](#4-model-accounts-with-spending-limits) | Book 21.13, 35.4, Part II step 3 | 1 hour |
| [5. What a worker is made of](#5-what-a-worker-is-made-of) | Book 2.3, 4.1, 32.1 | 2 to 3 hours |

## The five checks

### 1. An ambient worker that passes its reference day

**You're ready if** your fork of [Part II, Build Serverless Ambient AI Workers](https://github.com/panaversity/learn-ambient-ai-workers) is tagged `step-19-done`, and its worker holds Sunrise Bakery's standing duties, wakes once per event, keeps its tasks and decisions in the business record, interrupts Nadia only when it matters, binds her approvals to a revision, acts as itself with its own address, keys and budget, uses its own browser and computer, and switches model provider with zero bytes to a prohibited one.

**Test.** Run the reference day (Wednesday 3 March 2027) and the three quiet days with the runner you already have, from recorded answers, against your frozen answer key. You pass if the day scores as it did at Part II's `step-19-done`: two notifications on one task, the 08:01 duplicate stopped, the 08:15 restart resumed from the record, the 08:30 options recomputed, and no alert on any quiet day.

**If not:** finish Part II first. Every brick in this bootcamp is cut from that worker, so there is no shortcut.

### 2. The platform under it

**You're ready if** your worker sits on a deployed remote MCP server on Cloudflare Workers, with Better Auth sign-in, companies and roles, Neon books with forced row-level security, the inbox as an MCP App, at least one skill served over MCP, and a passing cross-tenant suite in which Crescent Sweets never sees Sunrise Bakery's data.

**Test.** Run your Part II fork's cross-tenant tests at `step-19-done`, including the look-alike Metro Flour invoice MF-2291 that both bakeries have. You pass if they pass.

**If not:** the Academy's MCP connector and app steps teach this; on Part II's other route, the CCDV-F Bootcamp Part II and the book's Labs 33 and 34.

### 3. Git, GitHub Desktop and your coding agent

**You're ready if** you can fork, clone, read a diff, commit, tag and push in GitHub Desktop, and work in the Code tab of Claude Desktop (or Codex or OpenCode), one session per step, with a permission rule that refuses `git commit` and `git push`.

**Test.** Do build instructions 1 to 4 below. You pass if your fork's GitHub page shows the `step-00: readiness check` commit and the `step-00-done` tag, and Claude made neither.

**If not:** use [Part II's Step 00](https://github.com/panaversity/learn-ambient-ai-workers/tree/main/step-00-readiness-check) and [How we work](../README.md#how-we-work-local-first-human-in-the-loop).

### 4. Model accounts with spending limits

**You're ready if** the two model providers your model port uses (through AI Gateway) each have a key and a monthly spending limit set before the first call, and, if you plan a Claude runtime in step 13, an Anthropic Console workspace made for this bootcamp with its own limit. Every key lives in a git-ignored `.env` or `.dev.vars` and nowhere else.

**Test.** Show each limit in its console, and ask Claude to check that `.env` and `.dev.vars` are git-ignored and that the example files hold only placeholders.

**If not, read:** [21.13 How do I keep the loop working next month?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/versions-models-and-keys/) and [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/).

### 5. What a worker is made of

**You're ready if** you can explain, without notes, the difference between the worker, the runtime and the channel; name the six layers and their verbs; say which four parts make the foundation and what the professional layer holds; and say what makes a worker ambient.

**Test.** Write four short answers in `NOTES.md` without help, then ask Claude to check them against the book:

1. In your own worker, what is the worker, what is the runtime and what is a channel?
2. Which layer of your worker would change if you moved it to another runtime, and which five would not?
3. Which part of your worker is foundation, and which is professional layer?
4. When nobody asks your worker anything, what wakes it, and where does it keep what it was waiting for?

**If not, read:** [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/), [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/), [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/) and [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/). Then read [Worker Bricks](../docs/worker-bricks.md).

## Why this step matters

Moving an ambient worker between runtimes is only safe if you know exactly what you are moving, including what it is waiting for while it sleeps. Ten minutes finding out that your reference day doesn't run from recorded answers, or that a key sits in a prompt, saves days later.

## What you will build

Your fork, cloned and open in the Code tab of Claude Desktop (or Codex or OpenCode) with commits and pushes refused; `step-00-readiness-check/NOTES.md` with the result of each check, your worker's current runtime, its runtime and model packages, its reference-day score, and the plan for any gap.

## Prerequisites

- The [README](../README.md), especially [Who it is for](../README.md#who-it-is-for)

## Build it with Claude

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** In this step, do just its first-time version: write a "Done when" sentence, give Claude a short brief, check the result and commit it yourself. This is the only step with prompts to paste. From step 1 on, each step gives you a brief and you write your own prompts ([how](../docs/writing-your-own-brief.md)).

**1. Fork, clone and open it.** Fork [panaversity/learn-composable-ai-workers](https://github.com/panaversity/learn-composable-ai-workers) and clone your fork in GitHub Desktop, into the same parent folder as your Part II fork (`learn-ambient-ai-workers`). Open it in the Code tab of Claude Desktop (or Codex or OpenCode) and follow [Set up once](../docs/your-coding-agent-and-github-desktop.md#set-up-once), including the set-up prompt that refuses `git commit` and `git push`.

**2. Start a session for this step.**

```text
Read AGENTS.md and docs/worker-bricks.md. In two short paragraphs, tell me what this bootcamp will ask of my ambient worker, and which of the five readiness checks in step-00-readiness-check/README.md you can help me test from my files. Don't change any file.
```

Your fork also brings the bootcamp's two skills, in `.claude/skills/` for Claude Code and `.agents/skills/` for Codex: the [work-checker](../docs/work-checker.md), which checks a step before you commit it, and [practice-questions](../docs/practice-questions.md), which asks you a step's questions one at a time and, in step 22, runs Mock A and Mock B as timed sittings. Check both work, in the same session:

```text
Run the work-checker skill's self-test and the practice-questions skill's self-test, and tell me how many tests each passed. Then use the work-checker skill to check step-00-readiness-check, without --run. Don't change any file.
```

(In the chat tab, upload `skills/work-checker-skill.zip` and `skills/practice-questions-skill.zip` in **Settings → Capabilities** instead.)

**3. Run the checks.** Take each check's test. For check 1, ask:

```text
Read my Part II fork at ../learn-ambient-ai-workers/ without changing it. Find my worker's last completed step, list every runtime, harness and model-provider package it imports and the files that import them, list where its duties, events and pending decisions are stored, where its own identity, browser and computer are wired in, and tell me the command that runs the reference day and the quiet days from recorded answers against my frozen answer key. Don't run anything that calls a model until I approve the command and its budget.
```

Run the day yourself after approving the command, and write the score in `NOTES.md`.

**4. Save, commit and tag.** Write `step-00-readiness-check/NOTES.md` with each check's result, the gaps and your plan. In GitHub Desktop, commit `step-00: readiness check`, tag it `step-00-done` and push.

## Submission checklist

- [ ] `NOTES.md` has the five checks, with results
- [ ] `NOTES.md` names your worker's current runtime, its runtime and model packages, and its reference-day and quiet-day scores
- [ ] Your four answers for check 5, in your own words
- [ ] The two bootcamp skills pass their self-tests in your session (work-checker and practice-questions)
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-00-done` and pushed

## References

- [Worker Bricks: One Ambient AI Worker, Any Runtime](../docs/worker-bricks.md)
- [Part II's reference day](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/reference-day.md)
- [Panaversity AI Method](../docs/panaversity-ai-method.md)

---

[← Part II: Ambient AI Workers](https://github.com/panaversity/learn-ambient-ai-workers) · [Roadmap](../README.md#roadmap) · [Step 1: Take Inventory →](../step-01-take-inventory/)
