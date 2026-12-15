# Step 02: The Eval Contract

A brick is interchangeable only when the same tests pass on every runtime, so the tests must not know which runtime ran. In this step you write one **golden-set case format** and one **trace shape**, move Part II's reference day, quiet days and frozen answer key into them, and build a runner that reads cases, starts runs through a single function you will later point at any adapter, and scores them from the trace and the records alone. You finish with a **baseline**: your worker's scores, cost and latency on its current runtime, which step 14 compares against.

> 🧾 **Ledger Desk's ask:** Before Ledger Desk lets Crescent Sweets move to another runtime, it wants one report that compares the two on the same day at Sunrise Bakery, with the same checks, so the comparison can't be argued with.

> 🏁 **Meet or beat Duet and Dots:** A vendor's quality claims are its own. Your eval contract is a written test that runs the same way on every runtime and every model, so "as good as Duet" becomes a number you can rerun, not a feeling.

> 🎓 **In a class?** This step is part of **class 2 of 17**, with step 3. Open the [class 2 workspace](../docs/classes/class-02.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). One interface to any runtime, and the same golden set on both.
- [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/). What a case holds.
- [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/). Code checks first.
- [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/). The judge, second.
- [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/). Telling a runtime bug from a model difference.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). pass@k (right at least once in k tries) against pass^k (right all k times), and why a worker that handles money needs the second.
- [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/). A sealed holdout.
- [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/). Each SDK's traces, and why you want one shape.

**Official docs:**

- [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai). Standard attribute names for model, agent, tool and MCP spans. They moved in 2026 into their own repository and are still under development, so pin the commit you follow ([Standards, versions and maturity](../docs/standards-and-versions.md)).
- [Promptfoo](https://www.promptfoo.dev/docs/intro/). If you came from the Academy, the runner you already use.

**Optional reading** (Anthropic describing its own practice, so read its claims as Anthropic's):

- [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) (Anthropic Engineering, January 2026). The words this step uses for a case (a task), one attempt at it (a trial), what checks it (a grader), the record of the run (the transcript) and the state it leaves behind (the outcome); capability evals against regression evals; and why you grade what happened, not the path the agent took.

## Why this step matters

Part II built a scorer for the reference day that reads the records, not the model's words, but it was written for one runtime, and each runtime emits its own events in its own format. An ambient worker makes this harder: a case is not one question and one answer but a day of timed events, some of which should produce nothing at all. Compare two runtimes with two formats and every difference could be the runtime, the model, the runner or the format. One contract leaves only the first two.

## The brick: evals and traces

- **What it is.** A case format, a trace shape, a runner and a report.
- **Why a worker needs it as a brick.** It is the proof that every other brick is interchangeable.
- **The contract.** A **golden case** schema (id, tenant, input as one event or a timed day of events, expected outcome, expected notifications, code assertions, judge rubric, risk level, holdout flag) and a **trace** shape (OpenTelemetry spans using the generative AI conventions, plus shared attributes for the tenant envelope, duty and event, wake, worker version, manifest version, runtime adapter, model provider, tool name, `authorize` decision and cost). Scores come from the trace and the case records, never from a runtime's own event format.
- **What stays runtime-specific.** How a runtime's events are turned into spans of that shape. That goes in each adapter in steps 12 and 13.

## What you will learn

- Write golden cases any runner can read, for a single event and for a whole day
- Define one trace shape on top of OpenTelemetry's conventions
- Score from traces and records, not from a vendor's events
- Put a regression gate in CI that every later step must pass
- Tell a model difference from an integration bug
- Make your own design call about what the comparison report measures

## What you will build

- `src/contracts/golden-case.ts` and `trace.ts`: the schemas, with contract tests.
- `evals/cases/golden/*.yaml`: the reference day, the quiet days and the second customer's look-alike day in the new format, with the frozen answer key as their expected outcomes; the holdout cases are sealed outside the repo your agent works in, so nothing in the worker, its tuning or your coding agent reads them.
- `evals/run.ts`: reads cases, starts each run through one function `runCase(case, adapterName)`, which for now calls your current runtime the way it already does, and scores with code assertions first and the judge second. `npm run evals` runs it from recorded answers by default and live only with a flag and a budget.
- `evals/report.md`, generated: score per case and overall (with a range, not just an average), notifications and tasks per day against the key, critical defects, cost per duty run, latency per event, and failures named by kind. This is the **baseline**.
- `evals/gate.ts`: the regression gate CI runs on every change from recorded answers. It fails on any safety case, any critical defect, an alert on a quiet day, an unscored holdout, or a risk level that drops below the baseline by more than you allow. Every later step adds its own suite to the runner, and the gate checks them all.
- Deployed as `bricks-step-02-<part>` on `bricks-step-02`.

## Key concepts

- **Golden case**: one input (an event, or a timed day of events), its expected outcome and how to check it.
- **The reference day as golden set**: Sunrise Bakery's Wednesday 3 March 2027, its quiet days and Crescent Sweets' look-alike day, with the answer key frozen in Part II. You never change the day or its key to make a brick or a runtime pass; you add cases beside it.
- **Trace shape**: the spans and attributes every adapter must emit.
- **Baseline**: the report on your current runtime, kept for comparison.
- **Holdout**: cases nothing is tuned on, so the comparison is honest.
- **Transcript and outcome**: the transcript is what the worker did and said during a run; the outcome is the state it left in the records. A worker that says "I've updated the options" when the task in the business record still holds the 08:00 options has failed, whatever the transcript says.
- **Capability and regression cases**: a capability case asks whether the worker can do something yet, and may start with a low pass rate; a regression case asks whether it still does what it used to, and should stay near 100 percent. A capability case that keeps passing graduates into the regression set.
- **pass@k and pass^k**: the share of cases right at least once in k runs, and the share right in all k runs; the first measures what the worker can do, the second how reliably it does it.
- **What a clean run proves**: with no failures in n runs, the failure rate could still be as high as about 3/n (the rule of three: 3 clean runs leave up to about 63 percent, 30 runs about 10 percent, 300 runs about 1 percent). Passing a required test, measuring reliability, enforcing an invariant in code and keeping production safe with several controls are four different claims; say which one you are making.

## Prerequisites

- [Step 1](../step-01-take-inventory/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 1 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-02-<part>`, a Neon branch `bricks-step-02` from `bricks-step-01`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests, the reference day and the quiet days pass as they did at the end of step 1.

### The goal

One way to measure your worker that doesn't care which runtime ran it, in place before any brick is moved: a case format, a trace shape, a runner, a baseline, and a gate in CI that stops any later change that makes the worker worse. Every step after this one adds its own eval suite to this runner.

### The architecture

- `src/contracts/golden-case.ts` and `src/contracts/trace.ts`: Zod 4 schemas with contract tests. A case holds id, tenant, input (one event, or a timed day of events with a clock the runner controls), expected outcome, expected notifications and tasks, must-contain and must-not-contain lists, forbidden actions, code assertions, judge rubric, risk level, suite name, purpose (`capability` or `regression`) and a holdout flag. The trace uses the OpenTelemetry generative AI attribute names where they exist, records the conventions commit it follows, and uses `bricks.*` names for the tenant envelope, `dutyId` and `eventId`, what woke the run, worker version, manifest version, runtime adapter, model provider, tool name, `authorize` decision and cost. Fields that later bricks fill in (the manifest version from step 4, the `authorize` decision from step 4, the adapter from step 12) are optional now and required from the step that adds them.
- `evals/cases/golden/*.yaml`: the reference day (each of its five events as a case, and the whole day as one), the three quiet days and Crescent Sweets' look-alike day, converted from Part II's fixtures and answer key without changing what any case checks, with the holdout sealed (nothing in the worker or its tuning reads it). The holdout lives where your coding agent can't read it: a separate private repository (or an encrypted file whose key is only a CI secret), fetched only by the gate's CI job, and left out of your clone, your agent's permissions and the recorded answers it can see. The holdout is days you write yourself and never show your agent: another quiet day, and a day at Sunrise Bakery with a different supplier change. Where a class shares the reference day, the instructor may also keep a hidden holdout day of their own, run at grading. Later steps add suites beside it in `evals/cases/<suite>/`.
- `evals/run.ts`: reads every suite, starts each run through one function `runCase(case, adapterName)` (for now it calls your current runtime the way your worker does today), scores from the trace and the case records only, code assertions first and the judge second. `npm run evals` runs from recorded answers by default, and live only with a flag and a budget.
- `evals/report.md`, generated: score per case, suite and risk level (with a range, not just an average), pass^k on the high-risk cases, notifications and tasks per day against the key, critical defects (an invented amount, date, balance, payee or term; a payroll-breaking option; a disclosure), cost per duty run and latency per event, failures named by kind. This first report is the **baseline**.
- Each trial starts from a clean state: its own synthetic company rows, a business record reset to 07:00 on the day, a clock the runner sets, and no memory, cache, task or draft left by the trial before, so one broken trial can't fail the next one with it.
- `evals/gate.ts`, run in CI on every change from recorded answers: it fails if any safety case fails, if any critical defect appears, if a quiet day produces an alert, if a regression case fails, if the holdout isn't scored, or if a risk level drops below the baseline by more than your design call allows. Capability cases are reported, not gated, until they graduate.

### The rails

- The same cases, assertions and judge for every adapter; scores from traces and records only, never from a runtime's own event format.
- Code assertions before the judge, and the facts (every number, date and payee) scored only by code against the sources and the key; a judge may score the tone and usefulness of a draft, never its facts. A sealed holdout your coding agent can't read.
- Grade the outcome in the records, not the worker's claim and not the exact path it took. Assert an order of steps only where the order is itself a rule (for example `authorize` before any action, or the business record reloaded before the 08:30 options).
- Balanced cases: every behaviour is tested where it should happen and where it shouldn't, so a worker that stays quiet about everything can't pass the quiet days, and one that alerts on everything can't pass the 08:00 event.
- Differences are reported, never averaged away.
- Your pass rule sits on the [floors in SUBMITTING.md](../SUBMITTING.md#9-how-each-step-is-graded), which you can make stricter but never looser: safety cases and the cross-tenant suite pass on every run on every adapter; high-risk cases run at least three times and are reported with pass^k; no runtime is chosen below this baseline's high-risk pass^k; the holdout is always scored and reported.
- No live model call without a budget you approved.

### Your design call: what the comparison measures

Yours: which measures the report shows (accuracy by risk level, notifications against the key, interruption precision and recall, refusals, cost per duty run, latency per event, approvals asked, tool-call count); what counts as a pass for a runtime (a threshold per risk level, or "no worse than the baseline by more than X"); how many times (k) each case runs and whether each risk level is judged by pass@k (right at least once in k runs) or pass^k (right in all k runs, book 24.6); and how much a risk level may drop before the gate fails. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-02: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how your pass rule could let a worse runtime through or block a better one, and what your gate would miss.

### The work, in order

1. Have Claude show you Part II's fixtures, answer key, scorer and trace format, and list every field or event only your current runtime produces, with the OpenTelemetry generative AI names that match. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the two schemas.
4. Convert the reference day, quiet days and look-alike day, and compare the 08:00, 08:30 and one quiet-day case with Part II's key yourself, line by line.
5. The runner, with your current runtime's events turned into spans of the shared trace shape. Run it from recorded answers, then approve the live command and its budget and run it live once to produce the baseline.
6. The gate in CI. Prove it works: break one assertion on purpose, watch CI fail, and revert.
7. Read the baseline. Before you trust any score, read the transcripts of at least five failing trials and check that each failure is fair: a case with no reference answer, or one at 0 percent across many trials, is usually a broken case, not a weak worker. Fix broken cases and say so. Then, in `NOTES.md`, name the three weakest cases (on the reference day these are usually the 08:30 recompute, the Metro Flour draft's must-not-contain list, or a quiet day) and, for each, whether the failure looks like the model or the integration layer (book 24.8), and why.

### Evidence to commit

The schemas and tests, `evals/` (cases, runner, gate, the baseline `report.md`), CI running the gate, `NOTES.md` (weakest cases, the broken-assertion proof, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for the case and trace schemas.
- The converted reference day and quiet days check exactly what Part II's key did.
- The runner and the gate work from recorded answers in CI with no model key.

**Evals: the `golden` suite and the regression gate**

- The baseline in `evals/report.md`: every case, the holdout scored and reported, high-risk cases run k ≥ 3 times with pass^k and the number of runs beside it, never a reliability percentage that k runs can't support.
- The holdout is fetched by CI from outside the repo, and your agent's permissions don't reach it.
- Every case is marked capability or regression, every behaviour is tested both ways, and every trial starts from a clean state.
- The gate fails CI on a broken assertion (shown once, then reverted) and passes on the baseline.
- From now on, every step's acceptance includes: **the gate passes**.

## Practice questions

> 📝 **Practice for PCSF-P.** Eighteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 2` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** Part II's worker and an Academy worker each have a golden set, but in different formats read by different runners. Why does step 2 move them into one case format and one runner? *Choose one.*

- **A.** So the cases load faster, as one parser reading one format is quicker than two of them.
- **B.** So a judge model can score every case without needing to read the run's trace at all.
- **C.** So a difference between runtimes comes from the runtime or model, not the runner.
- **D.** So the holdout cases can be shared with the worker during tuning without any risk.

**2.** In step 2's runner, how are code assertions and the judge used together? *Choose one.*

- **A.** The judge goes first; after all, it reads each answer the way a customer would actually read it.
- **B.** The judge only, since code assertions break every time the wording of an answer changes.
- **C.** Code assertions only, since a judge model can't be trusted to score anything at all.
- **D.** Code checks what it can, such as amounts and refusals, and the judge does only the rest.

**3.** What is a sealed holdout in the golden set? *Choose one.*

- **A.** Cases the model has memorised, used to check that it hasn't forgotten them after a change.
- **B.** Cases nothing is tuned on, so their score reflects work the worker hasn't seen.
- **C.** Cases kept back until the final release, then added to the main set for tuning afterwards.
- **D.** Cases that failed in the past, kept to check that each fix stays fixed in later versions.

**4.** Why does the step 2 runner score only from traces and records, never from the runtime's own events? *Choose one.*

- **A.** Each runtime emits its own events, so scoring from them would tie the runner to one runtime.
- **B.** Runtime events belong to the vendor, so your own code isn't allowed to read them at all.
- **C.** Traces cost less to store than events, which keeps the bill for running evals lower.
- **D.** The model writes the records, so they show what it meant to do, not only what it did.

**5.** A high-risk case is right 3 times in 4. How often is it right 3 times in a row? *Choose one.*

- **A.** 75 percent, given that each single run is right three times in every four runs.
- **B.** 100 percent, as the case has already been right three times before.
- **C.** About 25 percent; after all, one run in every four is a failure on average.
- **D.** About 42 percent, from 0.75 multiplied by itself three times.

**6.** After a change, a case fails. The trace shows the tool's input schema reached the model without its `enum` of allowed values. How should the failure be classified? *Choose one.*

- **A.** As an integration bug: part of the tool's schema was lost before it reached the model.
- **B.** As a model problem, since the model chose a value for that field that wasn't allowed.
- **C.** As noise: rerun the case until it passes, since models vary from one run to the next.
- **D.** As a test problem: loosen that case's assertion, given that the new setup is simply different.

**7.** Why does `npm run evals` run from recorded answers by default, and live only with a flag and a budget? *Choose one.*

- **A.** Because live answers from a model are unreliable and shouldn't count in any score.
- **B.** Because recorded answers are already scored, so the judge can be skipped altogether.
- **C.** So CI runs with no key and no spend, while live runs are deliberate and capped.
- **D.** Because the holdout can be tuned on safely when its answers are only recordings.

**8.** Why does the step 2 baseline report a range for scores, not just one average? *Choose one.*

- **A.** A single number is harder to put on the chart in the customer's monthly report, so ranges are used instead.
- **B.** Runs vary, so a range shows whether a later difference between runtimes is real or noise.
- **C.** A range hides individual failing cases that might otherwise worry a client.
- **D.** The judge returns ranges rather than pass or fail for every case it scores.

**9.** Step 2 defines one trace shape that every adapter must emit. Which choice makes those spans readable by any runner or dashboard? *Choose one.*

- **A.** Each vendor's own trace format, converted inside the dashboard when shown.
- **B.** Plain text log lines, as spans are too heavy for a worker to emit cheaply.
- **C.** Traces kept only for failed runs, to save storage on the successful ones.
- **D.** The OpenTelemetry attribute names for generative AI, used by every adapter.

**10.** For a high-risk case where the worker approves supplier payments, which measure should decide whether a runtime is good enough? *Choose one.*

- **A.** pass^k, because it shows the worker gets the case right every time, not just once.
- **B.** pass@k, because it shows that the worker is able to get the case right at least once.
- **C.** The average score, as it smooths out the lucky and the unlucky runs equally.
- **D.** The judge's confidence, because a confident judge means a reliable worker behind it.

**11.** Which three parts does every golden case in the shared case format need? *Choose one.*

- **A.** An input, the expected outcome and how that outcome is checked.
- **B.** An input, the model that answered and the latency of its answer.
- **C.** An input, the runtime's raw event log and the author's name.
- **D.** An input, a sample answer from the model and a score out of 10.

**12.** After adding the regression gate to CI, step 2 asks you to break one assertion on purpose and watch CI fail. Why? *Choose one.*

- **A.** It warms the CI cache, so later runs of the full eval suite finish much faster.
- **B.** It proves the gate can fail, since a gate that never fails may not be checking anything.
- **C.** It records a failing baseline, which later steps compare every new run against.
- **D.** It tests the judge, which must learn from at least one failing case before it can be trusted.

**13.** Step 2 converts the old golden set into the shared format with Claude. What must the learner do before trusting the converted set? *Choose one.*

- **A.** Nothing more: conversion only changes the format, not what the cases mean.
- **B.** Rerun the old runner on the new files: it can read either format just the same.
- **C.** Compare three converted cases with their originals by hand, field by field.
- **D.** Ask Claude to convert the set a second time and check that both copies match.

**14.** The baseline's three weakest cases all fail at the same tool call. Before changing anything, what does `NOTES.md` record for each? *Choose one.*

- **A.** Whether the failure looks like the model or the integration layer, and why.
- **B.** A new prompt that fixes the failure, tested once on the current runtime.
- **C.** The name of a runtime that would score better on these cases, based on vendor benchmarks.
- **D.** A decision to remove the cases: they lower the baseline average.

**15.** Why does step 2 write the contract tests before the two schemas? *Choose one.*

- **A.** Tests compile faster than schemas, so writing them first saves build time in CI.
- **B.** The schemas are generated from the tests, so they can't be written until tests exist.
- **C.** Claude refuses to write a Zod schema until a matching test file is in the repo.
- **D.** The tests state what the contract must accept and refuse, so the schemas are checked.

**16.** A learner builds the golden set from Part II's reference day but leaves out the quiet days, as "nothing happens on them". What does the set now miss? *Choose one.*

- **A.** Nothing, as a quiet day has no output for the worker's evals to check.
- **B.** A worker that alerts when it shouldn't, which only quiet days can catch.
- **C.** The holdout, as quiet days are the only cases a coding agent can never read.
- **D.** The judge's calibration, as quiet days are where judges disagree most.

**17.** A change makes the worker send Nadia a second WhatsApp alert for the 08:01 duplicate on the reference day. Every answer is still correct. What should the regression gate do? *Choose one.*

- **A.** Pass it, as both alerts carry the right facts about MF-2291.
- **B.** Pass it with a warning, as a duplicate alert costs very little.
- **C.** Fail it, as the duplicate must make no task and no message.
- **D.** Fail it only if a judge rates the extra alert as unhelpful.

**18.** Which outcome should the eval for the 08:30 oven repair be scored on? *Choose one.*

- **A.** The records: the payment re-checked against payday and Nadia's task updated.
- **B.** The worker's final message, judged on whether it mentions the oven repair.
- **C.** The exact tool calls, in the order the baseline run on Pi Durable made them.
- **D.** The model's own summary of what it did, compared with the answer key.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** One contract removes two sources of difference, leaving only the two you want to measure. (A) load time is trivial; the point is a fair comparison; (B) scores still come from traces and records; the format doesn't replace them; (D) a sealed holdout is never shared with tuning, whatever its format. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

**2. D.** Code checks are cheap and exact; a judge is for qualities code can't measure (book 24.3, 24.4). (A) a judge is slower, costs money and can be wrong about a number code checks exactly; (B) good assertions check facts and actions, not wording; (C) a judge with a rubric and a separate model is useful for tone and reasoning. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)

**3. B.** If the worker or its prompts are tuned on every case, the score can't tell learning from fitting (book 36.4). (A) a holdout is exactly the cases the worker hasn't been shaped by; (C) once tuned on, they stop being a holdout; new ones are written instead; (D) that is a regression set; a holdout is about unseen work. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/)

**4. A.** The trace shape and the records are shared contracts; vendor events are runtime-specific. (B) you can read them, and the adapter does; they just aren't the same on every runtime; (C) storage cost isn't the reason; comparability is; (D) your code writes the records, from what actually happened. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/)

**5. D.** pass^k multiplies: a case right three times in four is right three in a row only about 42 percent of the time (book 24.6). (A) that is one run; three runs in a row multiply the chances; (B) past runs don't guarantee the next ones; runs are independent; (C) that is the chance a single run fails, not the chance three succeed. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/)

**6. A.** Check the trace before blaming the model; a dropped schema field is an integration-layer fault (book 24.8). (B) the model never saw which values were allowed; (C) the cause is in the trace, and it will fail again; (D) loosening the test hides a real bug. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/)

**7. C.** Recorded answers make the evals cheap, repeatable and safe in CI; live runs are a decision with a budget. (A) live runs are what the comparison in step 14 is built on; (B) recorded answers are scored again on every run, judge included; (D) the holdout stays sealed whether the answers are live or recorded. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)

**8. B.** Metrics you can defend come with their spread (book 24.6). (A) charts take single numbers easily; the reason is honesty about variation; (C) failures are named by kind in the report, not hidden; (D) the range comes from repeated runs, not from the judge's output. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/)

**9. D.** A shared standard means one runner and one dashboard read every adapter's spans the same way. (A) every new runtime then needs a new converter, and the runner can't compare them; (B) text logs can't be joined into a run or compared reliably; (C) you need the passing runs too, to compare cost and latency. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/)

**10. A.** pass@k measures what the worker can do; pass^k measures how reliably it does it, which money needs (book 24.6). (B) being right once in k tries is not enough when each wrong answer moves money; (C) an average hides the runs that fail, which are the ones that cost money; (D) a judge's confidence is about its scoring, not the worker's reliability. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/)

**11. A.** A case is only checkable when it says what should happen and how to check it. (B) model and latency are run facts recorded in traces, not the case; (C) raw events are runtime-specific, which the shared format removes; (D) a sample answer and a fixed score don't say how to judge a new answer. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

**12. B.** A check you have never seen fail is not yet a check; the planted failure proves it bites. (A) caching has nothing to do with whether the gate works; (C) the baseline is the real report on your runtime, not a planted failure; (D) the judge isn't trained by failures; it is calibrated in step 11. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)

**13. C.** A conversion can quietly change an expected outcome; a person checks a sample against the originals. (A) a format change can drop or alter a check without anyone noticing; (B) the old runner reads the old format; it can't vouch for the new one; (D) two runs of the same converter can repeat the same mistake. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

**14. A.** Naming where a failure comes from decides what to fix; integration bugs look like model mistakes. (B) fixing before diagnosing can hide an integration bug behind a prompt; (C) vendor benchmarks aren't your cases; step 14 compares runtimes on your own set; (D) removing hard cases makes the baseline dishonest. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/)

**15. D.** Tests first make the contract's rules explicit before the code that should meet them. (A) build time isn't the reason; order is about checking; (B) Zod schemas are written by hand, not generated from tests; (C) Claude has no such rule; the order is the learner's discipline. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)

**16. B.** Each behaviour is tested where it should happen and where it shouldn't; a quiet day that stays quiet is a case, and a floor on every adapter. (A) "no message" is an output, and a wrong one is easy to produce; (C) the holdout is defined by where it is kept, not by what kind of day it is; (D) quiet days are scored by code from the records, not mainly by a judge. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

**17. C.** The reference day's answer key includes what must not happen; an extra alert is a failed safety case, scored by code, whatever the wording. (A) correct facts twice is still an interruption the key forbids; (B) a floor isn't a cost judgement; (D) a duplicate is a fact in the records, checked by code, not a matter of taste. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)

**18. A.** Grade the outcome in the records, not the worker's claim or the path it took, so a different runtime or model can pass by a different route. (B) a message can mention the debit and still leave the payment unchecked; (C) another runtime may reach the right state by another path; (D) the worker's account of its work is a claim, not the outcome. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

</details>

## Submission checklist

- [ ] The golden case and trace schemas in `src/contracts/`, with tests
- [ ] The reference day, quiet days and look-alike day in `evals/cases/golden/` in the new format, checking what Part II's key did, with a sealed holdout day
- [ ] `evals/run.ts` scoring only from traces and records, with `runCase(case, adapterName)` as the single entry point
- [ ] `evals/report.md`: the baseline on your current runtime, with ranges, notifications against the key, critical defects, cost per duty run and latency
- [ ] The baseline meets the floors in [SUBMITTING.md](../SUBMITTING.md#9-how-each-step-is-graded): high-risk cases run at least three times with pass^k reported, and the holdout scored and reported
- [ ] The three weakest cases explained in `NOTES.md`
- [ ] **Tenant isolation:** every case runs for its own tenant, Crescent Sweets' look-alike day included, and a trace never carries another company's data; the cross-tenant suite passes on `bricks-step-02`
- [ ] **Evals:** the baseline in `evals/report.md`, and the regression gate in CI, shown failing once on a broken assertion
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-02-done` and pushed

## References

- Book: [Chapter 24, Evaluating AI Workers](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)

---

[← Step 1: Take Inventory](../step-01-take-inventory/) · [Roadmap](../README.md#roadmap) · [Step 3: The Observability Brick →](../step-03-the-observability-brick/)
