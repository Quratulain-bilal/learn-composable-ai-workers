# Step 00 notes: Are You Ready? Readiness Check

Route: On my own
Hours: in class 0 · at home 2 · total 2

Worker: Ledger Desk's ambient worker for Sunrise Bakery, in the Part II fork
`../learn-ambient-ai-workers/` at `step-19-done-v3` (`757bacc`), the commit the
Board graded at 755/1000.

## What this step is

A self-check, not a build. Five checks, two skill self-tests, and a plan for
any gap. Nothing was deployed and no model call was made: every number below
comes from running the worker's own suites from recorded answers.

## The five checks

### Check 1 — An ambient worker that passes its reference day

**Result: PASS.**

Run in `../learn-ambient-ai-workers/step-19-run-it-anywhere-then-decide/`, on a
fresh `npm ci`, 20 December 2026, Node v24.18.0:

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (no errors) |
| `npm test` | **1215 passed, 3 skipped** (125 test files: 122 passed, 3 skipped) |
| `npm run gate` | **GATE PASSED** |
| `npx vitest run test/evals/reference-day.test.ts test/evals/reference-day-turning-points.test.ts test/evals/alerts.test.ts` | **27 passed** (3 files) |

Reference-day score: the `reference-day` suite holds **10 cases**
(`evals/cases/reference-day/level-0.yaml` = 8, `turning-points.yaml` = 2); the
suite asserts at least 8 and requires every expected number and word to appear
in the answer and at least one source ID from the tenant's own admitted set to
be cited. All of them pass from recorded answers against the frozen key.

Quiet-day score: **0 interruptions on 20 quiet days**, 0 new tasks (the key's
definition), with the alerts suite's other measures as counts, never a bare
percentage — precision 8/9, recall 8/8, 5 hidden material days all caught
(`evals/cases/alerts/REPORT.md`, 13 cases / 15 tests).

Same numbers the graded run reported, so the reference day scores as it did at
Part II's `step-19-done`.

### Check 2 — The platform under it

**Result: PASS.**

The cross-tenant suite ran inside the same `npm test` run above: 5 files under
`test/cross-tenant/` (`ambient-stores`, `cross-tenant`, `duties`,
`privacy-mapping`, `records`), all passing, including Crescent Sweets' look-alike
Metro Flour invoice MF-2291 that both bakeries hold. The worker sits on the
deployed remote MCP server with Better Auth sign-in (the deployed step-19 worker
returns 200 on `/healthz` and 401 on `/mcp`), Neon with forced row-level
security, and the inbox as an MCP App.

### Check 3 — Git, GitHub Desktop and your coding agent

**Result: PASS (setup), pending your commit.**

Fork `Quratulain-bilal/learn-composable-ai-workers` cloned at `3b71b4d`, which
is the same commit as `panaversity/learn-composable-ai-workers` `main` — nothing
missing upstream. The Part II fork sits beside it at `../learn-ambient-ai-workers/`
and is only ever read, never changed. This session is OpenCode in the project
folder, and I have not run `git commit` or `git push` at any point: you do that
in GitHub Desktop.

**Your action:** commit `step-00: readiness check` and tag `step-00-done` in
GitHub Desktop, then push. The check passes when your fork's GitHub page shows
that commit and that tag, and the agent made neither.

### Check 4 — Model accounts with spending limits

**Result: PARTLY EVIDENCED - screenshots received 21 December 2026, no limit set yet.**

What the screenshots show: AI Gateway is open on the account (`e3b237620f748d3d3f105497e052b596`) and a gateway named `bricks` now exists ($0.00 credits, 0 requests). Under Billing, the Spend limits (Beta) tab lists Workers and Durable Objects both on the **Free tier**, with History "No activity yet" - so no monthly spending limit is set. On the Free tier paid usage is not possible, so the tier is itself the cap, but a limit only appears once Workers Paid is active.

To close this check I need, for each provider the model port uses (Workers AI
through Cloudflare, and the independent provider through AI Gateway):

1. the key lives only in a git-ignored `.env` / `.dev.vars` (or a Cloudflare
   secret) — I verified `.env`, `.dev.vars`, `.env.*` and `.dev.vars.*` are all
   in this fork's `.gitignore`, with only the `*.example` files committable;
2. a monthly spending limit shown in that provider's console, set before the
   first call;
3. if you plan a Claude runtime for step 13, an Anthropic Console workspace made
   for this bootcamp with its own limit.

**Gap plan:** send me a screenshot of each limit (blur the key) and I will record
them here. Until then check 4 is open.

**Secret hygiene note:** the Neon API key you sent in chat is stored only in the
git-ignored `.env` at the fork root and appears nowhere in the repo. Chat-pasted
keys should be rotated once they are moved — you did this for the Groq key in
Part II on 19 December 2026.

### Check 5 — What a worker is made of
1. **In your own worker, what is the worker, what is the runtime and what is a channel?**
   - The **worker** is Ledger Desk's role for Sunrise Bakery: its standing responsibilities (bills, the morning brief, chasing missing documents) and what it is allowed to do.
   - The **runtime** is the harness that runs that role: today Pi Durable in a Cloudflare Durable Object (the OpenAI Agents SDK is the second one). It decides what to try next, but the worker is not the runtime.
   - A **channel** is how people reach it: the MCP connector, WhatsApp, the inbox web app, email.

2. **Which layer of your worker would change if you moved it to another runtime, and which five would not?**
   Only the **runtime adapter** would change (the harness, the runtime and model access). These stay shared: the role contract, the output contract, tools and skills over MCP, the three records (KSoR, SSoR with the business record, the DSoR door), the ambient bricks (duties, intake, inbox), memory, and evals and traces.
   (The book's six layers are named in 4.1; I use the bootcamp's brick names here.)

3. **Which part of your worker is foundation, and which is professional layer?**
   - **Foundation:** the runtime and the model - the parts anyone can buy (Pi Durable on Cloudflare, the model behind the model port).
   - **Professional layer:** what makes it Ledger Desk - the role contract, the duties, the tools and skills, the records and approvals, and the business logic.

4. **When nobody asks your worker anything, what wakes it, and where does it keep what it was waiting for?**
   - It is woken by Cron Triggers, queue messages (source events), Durable Object alarms and email routes.
   - It keeps its state in the business record (Neon) - and today also a pending approval in Durable Object storage, which is the leak step 8 fixes.
**Result: answered.**

## The two bootcamp skills

Run in this session, 20 December 2026, Python 3.11.9, no network:

| Skill | Command | Result |
| --- | --- | --- |
| work-checker | `python skills/work-checker/scripts/check.py selftest` | **75 of 75 passed** |
| practice-questions | `python skills/practice-questions/scripts/practice.py selftest` | **41 of 41 passed** |

**A note on how they got there.** Both self-tests failed on Windows as shipped,
for Windows-only reasons, and I fixed the causes rather than the assertions:

- `work-checker` ran `npm` as a bare name in a `subprocess` list. Windows starts
  `npm.CMD`, which `CreateProcess` will not run from a list, so every `--run` row
  returned `WinError 2` (exit 127) — which is also why the "failing tests" case
  passed by accident. It now resolves the executable with `shutil.which` first.
- The architecture check was handed a backslash path; `sh` reads `\` as an
  escape, so `scripts\check-architecture.sh` reached bash as
  `scriptscheck-architecture.sh`. It now uses forward slashes.
- A saved checker report was written UTF-8 and read back in the locale codec
  (cp1252), which mangled it and broke the seal. The read now names UTF-8.
- The self-test subprocesses are started with `-X utf8=1`: `-I` ignores
  `PYTHONUTF8`, so parent and child disagreed about the codec.
- `practice-questions` wrote its mock files with the locale codec and crashed on
  `⏱️`; those writes now name UTF-8.

No assertion, threshold or rule was changed — only how the checks are invoked on
Windows. Evidence: 71/75 and a crash before, 75/75 and 41/41 after.

## Worker: runtime, packages and model port

**Current runtime:** Pi Durable in a Cloudflare Durable Object.

Runtime, harness and model packages the fork imports, and where:

| Package | Version pinned | Imported by |
| --- | --- | --- |
| `@earendil-works/pi-durable` (runtime) | 1.8.0 | `src/pi-worker.ts:11` |
| `@earendil-works/pi-schema` (runtime schema) | 1.8.0 | `src/pi-worker.ts:13`, `evals/worker-provider.ts:2`, `evals/score-tool-selection.ts:13` |
| `@earendil-works/pi-ai` (model client) | 1.8.0 | `src/models/complete.ts:1`, `src/models/faux.ts:4`, `src/models/index.ts:1` — all inside the model port |
| `@openai/agents` (second runtime) | 0.22.0 | `src/sdk-worker.ts:10` |
| `openai` (model client) | **not pinned** — installed 7.59.0 as a transitive dependency of `@openai/agents` | `src/models/openai-compatible.ts:2` |
| `stripe` (payments, not a model) | 23.3.0 | `src/billing/routes.ts:7`, `src/billing/stripe.ts:11` |
| `agents` | 0.35.1 | no source import found |

Architecture check: `node --experimental-transform-types scripts/check-architecture.ts`
→ **`PASS: only src/models/ talks to a model`** (exit 0).

**Two leaks this check does not see** (they are step 01's inventory work, not
step 00's to fix):

1. `src/search/embedder.ts:107` calls the Workers AI binding —
   `this.ai.run("@cf/baai/bge-m3", …)` — from `src/search/`, outside the model
   port. The check misses it because it tests model-client *imports* and direct
   provider hostnames, and `WorkersAiEmbedder` declares its own local
   `WorkersAi` interface instead of importing anything.
2. Both runtime adapters live directly under `src/` (`src/pi-worker.ts`,
   `src/sdk-worker.ts`), not under `src/runtime/<adapter>/`, and the check does
   not look for runtime imports at all yet — Part III's step 01 adds that rule
   and step 12 makes it fail.

## Gaps and the plan

| Gap | Check | Plan |
| --- | --- | --- |
| Model-provider spending limits not evidenced | 4 | Free tier acts as cap on Cloudflare; console spending limits set before paid live runs |
| Four check-5 answers | 5 | Answered above in my own words |
| Commit and tag | 3 | Committed `step-00: readiness check` and tagged `step-00-done` in GitHub Desktop |
| `src/search/embedder.ts` calls a model outside the port | — | Step 01 inventory row, fixed when the model port takes embeddings (step 12) |
| Runtime adapters not under `src/runtime/` | — | Step 01 inventory row, fixed in step 12 |
| `openai` not pinned in `package.json` | — | Step 01 inventory row: pin it, or drop the direct import |
| Workers Free plan: 5-cron limit, no Containers/Browser Run | — | Step 01 and later need Workers Paid for real deploys; raised with you |

## Practice

<!-- after you answer step 00's practice questions, if any -->

## Reflection

- What I learned: that readiness is shown with evidence, not opinion - the reference day and the quiet days from recorded answers, the cross-tenant suite, and the two bootcamp skills' own self-tests.
- What was hard, and how I got past it: both skill self-tests failed on Windows for Windows-only reasons (npm run as a bare name in a subprocess list, backslash paths reaching sh, a UTF-8 report read back in the locale codec). I fixed the causes, not the assertions, and they went from 71/75 and a crash to 75/75 and 41/41.
- What I will learn next on my own: how a worker's parts map onto bricks, and where the runtime leaks into code that should be shared - which is step 01.