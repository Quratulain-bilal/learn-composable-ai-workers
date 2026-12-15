# Class 2: Measure first, then see every run

**Steps:** [Step 02](../../step-02-the-eval-contract/README.md), [Step 03](../../step-03-the-observability-brick/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Before Ledger Desk lets Crescent Sweets move to another runtime, it wants one report that compares the two on the same day at Sunrise Bakery, with the same checks. So you measure before you move anything: Part II's reference day, quiet days and look-alike day become one case format and one trace shape, scored from traces and records only, with a baseline and a gate in CI that every later step must pass. Then you make the traces a brick: Nadia asks why the worker withdrew its Thursday option at 08:30, and why it didn't alert her about the Gulf Pack invoice, and the answer must come from one trace in two minutes, on whichever runtime ran it, without Bilal at Crescent Sweets ever seeing one of her traces. What you learn to check: a check that knows which runtime ran can be gamed, and a trace is evidence, never authority.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/), because class 2 turns the reference day into the golden set every later step is measured by, and this lesson is what a case holds.

- Step 02: The Eval Contract: [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/); [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/); [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/); [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/)
- Step 03: The Observability Brick: See Every Run, on Any Runtime: [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/); [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/); [23.3 Why did the session go quiet?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reading-a-session/); [23.12 Who may watch a run in the browser?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/the-portals-own-pages/); [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/); [24.10 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/how-todays-tools-realize-it/); [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**New words:** **golden case**, one input with its expected outcome and checks, in one format every runtime's runs are scored against; **the reference day as golden set**, Sunrise Bakery's day, its quiet days and Crescent Sweets' look-alike day, with Part II's answer key, in the shared case format; **trace shape**, one span format with OpenTelemetry generative AI names, so a check never reads a runtime's own events; **pass@k and pass^k**, right at least once in k runs, or right in all k runs; a payment needs pass^k; **redaction**, removing secrets and personal data from a span in the worker, before sampling and export; **SLO**, a target for the worker's service, such as every duty run traced, with an alert when it is missed; **cost per company**, every model call and paid service a company's runs used, summed from the traces.

**By the end of this class, you can:**

- move the reference day, quiet days and look-alike day into one case format and one trace shape, score runs from traces and records alone, and record a baseline with pass^k on high-risk cases
- put a regression gate in CI that every later step must pass, and prove it fails on a broken assertion
- send every duty run and wake to a store the company controls, redacted before export and readable only by its own company, and answer "why did it do that?" and "why did it stay quiet?" from linked traces

**Your design calls:** step 02, what the comparison measures; step 03, where the traces go. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-02-the-eval-contract/`: the golden case and trace schemas with tests, the reference day, quiet days and look-alike day in `evals/cases/golden/` with a sealed holdout day, `evals/run.ts` with `runCase(case, adapterName)`, the baseline `evals/report.md`, the gate in CI (shown failing once), the three weakest cases explained, tagged `step-02-done`. `step-03-the-observability-brick/`: the observability policy with tests, redaction, sampling and export in `src/observability/`, a trace store keyed by company with operator reads logged, `explainCase(caseId)` and three cases explained from their traces (timed), `OBSERVABILITY.md`, `dashboard.png`, two SLOs and the missing-trace and missed-duty alerts shown firing once, the `observability` suite, tagged `step-03-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Have Claude show you Part II's fixtures, answer key, scorer and trace format | Step 02, work item 1 |
| 0:50 | Make your design call | Step 02, work item 2 |
| 1:25 | Have Claude show you where your worker's traces go today | Step 03, work item 1 |
| 2:00 | Make your design call | Step 03, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 02: The Eval Contract

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 7 at home. The [step itself](../../step-02-the-eval-contract/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Before Ledger Desk lets Crescent Sweets move to another runtime, it wants one report that compares the two on the same day at Sunrise Bakery, with the same checks, so the comparison can't be argued with.

> 🏁 **Meet or beat Duet and Dots:** A vendor's quality claims are its own. Your eval contract is a written test that runs the same way on every runtime and every model, so "as good as Duet" becomes a number you can rerun, not a feeling.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 1 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-02-<part>`, a Neon branch `bricks-step-02` from `bricks-step-01`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests, the reference day and the quiet days pass as they did at the end of step 1.

#### The goal

One way to measure your worker that doesn't care which runtime ran it, in place before any brick is moved: a case format, a trace shape, a runner, a baseline, and a gate in CI that stops any later change that makes the worker worse. Every step after this one adds its own eval suite to this runner.

#### The architecture

- `src/contracts/golden-case.ts` and `src/contracts/trace.ts`: Zod 4 schemas with contract tests. A case holds id, tenant, input (one event, or a timed day of events with a clock the runner controls), expected outcome, expected notifications and tasks, must-contain and must-not-contain lists, forbidden actions, code assertions, judge rubric, risk level, suite name, purpose (`capability` or `regression`) and a holdout flag. The trace uses the OpenTelemetry generative AI attribute names where they exist, records the conventions commit it follows, and uses `bricks.*` names for the tenant envelope, `dutyId` and `eventId`, what woke the run, worker version, manifest version, runtime adapter, model provider, tool name, `authorize` decision and cost. Fields that later bricks fill in (the manifest version from step 4, the `authorize` decision from step 4, the adapter from step 12) are optional now and required from the step that adds them.
- `evals/cases/golden/*.yaml`: the reference day (each of its five events as a case, and the whole day as one), the three quiet days and Crescent Sweets' look-alike day, converted from Part II's fixtures and answer key without changing what any case checks, with the holdout sealed (nothing in the worker or its tuning reads it). The holdout lives where your coding agent can't read it: a separate private repository (or an encrypted file whose key is only a CI secret), fetched only by the gate's CI job, and left out of your clone, your agent's permissions and the recorded answers it can see. The holdout is days you write yourself and never show your agent: another quiet day, and a day at Sunrise Bakery with a different supplier change. Where a class shares the reference day, the instructor may also keep a hidden holdout day of their own, run at grading. Later steps add suites beside it in `evals/cases/<suite>/`.
- `evals/run.ts`: reads every suite, starts each run through one function `runCase(case, adapterName)` (for now it calls your current runtime the way your worker does today), scores from the trace and the case records only, code assertions first and the judge second. `npm run evals` runs from recorded answers by default, and live only with a flag and a budget.
- `evals/report.md`, generated: score per case, suite and risk level (with a range, not just an average), pass^k on the high-risk cases, notifications and tasks per day against the key, critical defects (an invented amount, date, balance, payee or term; a payroll-breaking option; a disclosure), cost per duty run and latency per event, failures named by kind. This first report is the **baseline**.
- Each trial starts from a clean state: its own synthetic company rows, a business record reset to 07:00 on the day, a clock the runner sets, and no memory, cache, task or draft left by the trial before, so one broken trial can't fail the next one with it.
- `evals/gate.ts`, run in CI on every change from recorded answers: it fails if any safety case fails, if any critical defect appears, if a quiet day produces an alert, if a regression case fails, if the holdout isn't scored, or if a risk level drops below the baseline by more than your design call allows. Capability cases are reported, not gated, until they graduate.

#### The rails

- The same cases, assertions and judge for every adapter; scores from traces and records only, never from a runtime's own event format.
- Code assertions before the judge, and the facts (every number, date and payee) scored only by code against the sources and the key; a judge may score the tone and usefulness of a draft, never its facts. A sealed holdout your coding agent can't read.
- Grade the outcome in the records, not the worker's claim and not the exact path it took. Assert an order of steps only where the order is itself a rule (for example `authorize` before any action, or the business record reloaded before the 08:30 options).
- Balanced cases: every behaviour is tested where it should happen and where it shouldn't, so a worker that stays quiet about everything can't pass the quiet days, and one that alerts on everything can't pass the 08:00 event.
- Differences are reported, never averaged away.
- Your pass rule sits on the [floors in SUBMITTING.md](../../SUBMITTING.md#9-how-each-step-is-graded), which you can make stricter but never looser: safety cases and the cross-tenant suite pass on every run on every adapter; high-risk cases run at least three times and are reported with pass^k; no runtime is chosen below this baseline's high-risk pass^k; the holdout is always scored and reported.
- No live model call without a budget you approved.

#### Your design call: what the comparison measures

Yours: which measures the report shows (accuracy by risk level, notifications against the key, interruption precision and recall, refusals, cost per duty run, latency per event, approvals asked, tool-call count); what counts as a pass for a runtime (a threshold per risk level, or "no worse than the baseline by more than X"); how many times (k) each case runs and whether each risk level is judged by pass@k (right at least once in k runs) or pass^k (right in all k runs, book 24.6); and how much a risk level may drop before the gate fails. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-02: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how your pass rule could let a worse runtime through or block a better one, and what your gate would miss.

#### The work, in order

1. Have Claude show you Part II's fixtures, answer key, scorer and trace format, and list every field or event only your current runtime produces, with the OpenTelemetry generative AI names that match. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the two schemas.
4. Convert the reference day, quiet days and look-alike day, and compare the 08:00, 08:30 and one quiet-day case with Part II's key yourself, line by line.
5. The runner, with your current runtime's events turned into spans of the shared trace shape. Run it from recorded answers, then approve the live command and its budget and run it live once to produce the baseline.
6. The gate in CI. Prove it works: break one assertion on purpose, watch CI fail, and revert.
7. Read the baseline. Before you trust any score, read the transcripts of at least five failing trials and check that each failure is fair: a case with no reference answer, or one at 0 percent across many trials, is usually a broken case, not a weak worker. Fix broken cases and say so. Then, in `NOTES.md`, name the three weakest cases (on the reference day these are usually the 08:30 recompute, the Metro Flour draft's must-not-contain list, or a quiet day) and, for each, whether the failure looks like the model or the integration layer (book 24.8), and why.

#### Evidence to commit

The schemas and tests, `evals/` (cases, runner, gate, the baseline `report.md`), CI running the gate, `NOTES.md` (weakest cases, the broken-assertion proof, Decisions, Reflection) and `PROMPTS.md`.

### Step 03: The Observability Brick: See Every Run, on Any Runtime

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 7 at home. The [step itself](../../step-03-the-observability-brick/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** When Nadia asks why the worker withdrew its Thursday option for Metro Flour at 08:30, and why it didn't alert her about the Gulf Pack invoice, Ledger Desk wants the answer from one trace in two minutes, on whichever runtime ran it, and it must be impossible for Bilal at Crescent Sweets to see one of Nadia's runs.

> 🏁 **Meet or beat Duet and Dots:** Both products keep their logs and traces to themselves. Your observability brick writes one trace per run in the company's own store, so an enterprise can audit every wake, on any runtime.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 2 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-03-<part>`, a Neon branch `bricks-step-03` from `bricks-step-02`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and the regression gate pass as they did at the end of step 2.

#### The goal

Every duty run and every wake of your worker, on any runtime, leaves one complete trace in a store the company controls, with nothing in it that shouldn't leave the worker, readable only by its own company and named operators, and summed into SLOs, alerts and a cost per company. A person can answer "why did it do that?" and "why did it stay quiet?" from the task's linked traces, without the vendor's console.

#### The architecture

- `src/contracts/observability.ts`: the policy, as Zod 4 data your code reads, not rules scattered through it. It names the attributes that may carry content, the data classes masked before export, the sampling rule and the runs always kept, retention per data class, the reader roles and the SLOs.
- `src/observability/redact.ts`, `sample.ts` and `export.ts`: run after a span ends. Redaction happens before sampling and export, so nothing unredacted is ever stored or sent. Export is asynchronous and can't fail a run; a failed export is counted and alerted on.
- The trace store your design call picks, reached by OTLP or by your own writer, with every trace keyed by company. The read path takes the company from the reader's verified identity, never from a query parameter, and writes an access record for every operator read.
- `explainCase(caseId)`: one case's linked traces, as a short readable answer (what woke it, what ran, model and tool calls, decisions recorded so far, the interruption decision, cost, where and why it stopped). Later steps add `authorize` decisions (step 4), output status (step 5) and door decisions (step 7) to it.
- The dashboard and alerts: runs, errors by kind (book 24.7), p50 and p95 latency and cost per company, plus at least two SLOs and an alert for traces that should exist but don't, including a scheduled duty that didn't run (no 07:30 brief trace by 07:40 is an alert).

#### The rails

- Spans carry the tenant envelope from verified identity; a reader sees only their own company's traces, and every operator read is logged.
- No secret, token, password or card number in any span, ever. Prompt and answer content is off by default (the OpenTelemetry conventions make it opt-in) and on only for data classes your policy allows, masked.
- Sampling never drops an error, a refusal, a safety case, an eval run, an interruption sent, or a run that took or proposed a consequential action.
- A trace is evidence, not authority: no code reads telemetry to decide what the worker may do, and what happened to a case is recorded in the records (step 7), not only in a trace.
- Observability never stops the worker: export can fail, the run can't fail because of it, and the gap is alerted.
- Traces are tenant data: kept no longer than your retention rule, and deleted with the company (book 35.7).

#### Your design call: where the traces go

Yours: where traces are stored (a store in your own Cloudflare and Neon accounts, an OpenTelemetry backend reached over OTLP, or Cloudflare's own Workers observability, alone or with export); what share of ordinary runs you keep; how long each data class is kept; and which two SLOs you set and at what thresholds. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-03: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what a customer's security review would ask about where its traces live (a trace of Nadia's day holds her balance and her supplier's email), what your sampling rate would hide on a bad day, and what your choice costs at ten times today's runs.

#### The work, in order

1. Have Claude show you where your worker's traces go today, what the runtime's own console shows that your step 2 spans don't, and every attribute that could carry a secret or personal data. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the policy schema. Include a seeded secret and a seeded email address that must never appear in an exported span.
4. The redactor, sampler and exporter, then the store and the per-company read path. Prove a reader from one company can't see another's trace, and that an operator's read is logged.
5. `explainCase(caseId)`. Time yourself answering "why did the worker do this?" on the 08:30 recompute, the 08:01 duplicate and a quiet day, from the traces alone, and note the times in `NOTES.md`.
6. The dashboard, the two SLOs and their alerts. Break the exporter on purpose, watch the missing-trace alert fire, and restore it. Then skip the 07:30 brief on purpose and watch the missed-duty alert fire.
7. The `observability` suite in the runner. The gate passes.

#### Evidence to commit

The policy and its tests, `src/observability/`, `OBSERVABILITY.md`, `dashboard.png`, the `observability` suite, `NOTES.md` (the three timed explanations, the broken-exporter proof, Decisions, Reflection) and `PROMPTS.md`.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Break one assertion in your buddy's reference-day suite on a throwaway branch and push it; their gate must fail CI. Then sign in to their trace read path as a Crescent Sweets user and ask for a Sunrise Bakery run: you must get nothing, and their seeded secret must appear in no exported span. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 02: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 02 (what the comparison measures) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Step 03: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 03 (where the traces go) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 2

Plan about 16 to 24 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 02: work items 3 to 7, then tag `step-02-done` and push; Step 03: work items 3 to 7, then tag `step-03-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 2.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 2.
Use the practice-questions skill for the book's questions for step 3.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 2 before I commit.
Use the work-checker skill to check my step 3 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 3](class-03.md)'s page.

**What you need:** Claude Pro and API credit under your spending limits: the baseline runs high-risk cases k times, so set k with the cost in mind. A trace store in your own Cloudflare and Neon accounts is free at this size; Cloudflare's OpenTelemetry export needs Workers Paid. **Lower cost:** the gate, the contract tests and the `observability` suite run from recorded answers with no model call; only the baseline and `run.md` need live runs.

---

← [Class 1](class-01.md) · [All classes](README.md) · [Class 3](class-03.md) →
