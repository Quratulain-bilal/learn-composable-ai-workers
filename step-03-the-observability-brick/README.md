# Step 03: The Observability Brick: See Every Run, on Any Runtime

Step 2 gave every run one trace shape so the evals could score it. In this step that shape becomes how you see your worker at work: every duty run and every wake, on every runtime, sent to a store the company controls, redacted before it leaves, kept or dropped by a sampling rule you wrote, readable only by the company it belongs to, and turned into a short list of **service level objectives** (SLOs), alerts and a cost per company. You finish able to answer "why did the worker do that, or why did it stay quiet?" from one trace, in minutes, without opening a vendor's console.

> 🧾 **Ledger Desk's ask:** When Nadia asks why the worker withdrew its Thursday option for Metro Flour at 08:30, and why it didn't alert her about the Gulf Pack invoice, Ledger Desk wants the answer from one trace in two minutes, on whichever runtime ran it, and it must be impossible for Bilal at Crescent Sweets to see one of Nadia's runs.

> 🏁 **Meet or beat Duet and Dots:** Both products keep their logs and traces to themselves. Your observability brick writes one trace per run in the company's own store, so an enterprise can audit every wake, on any runtime.

> 🎓 **In a class?** This step is part of **class 2 of 17**, with step 2. Open the [class 2 workspace](../docs/classes/class-02.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/). Reading a trace: what ran, in what order, and what it cost.
- [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/). Each SDK sends traces somewhere of its own, which is why you keep one shape.
- [23.3 Why did the session go quiet?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reading-a-session/). Reading a hosted runtime's session log, and what it can't tell you.
- [23.12 Who may watch a run in the browser?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/the-portals-own-pages/). Watching runs is access to data, so it needs the same rules as the data.
- [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/). Failures named by kind, so a dashboard counts something you can fix.
- [24.10 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/how-todays-tools-realize-it/). Tracing and eval tools in practice, and what they lock you into.
- [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/). Cost per run and per company, read from the spans.
- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/). Telemetry is tenant data too: it is scoped, kept for a set time and deleted.

**Official docs:**

- [Exporting OpenTelemetry data from Workers](https://developers.cloudflare.com/workers/observability/exporting-opentelemetry-data/). Cloudflare's own export to any OpenTelemetry backend, with `head_sampling_rate`. In beta when this step was written and on the Workers Paid plan only, so check its status ([Standards, versions and maturity](../docs/standards-and-versions.md)).
- [Workers traces](https://developers.cloudflare.com/workers/observability/traces/). What Cloudflare traces for you, and what it doesn't.
- [OTLP specification](https://opentelemetry.io/docs/specs/otlp/). The wire format every OpenTelemetry backend accepts.
- [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai). The attribute names from step 2, and the rule that recording prompt and answer content is opt-in.
- [W3C Trace Context](https://www.w3.org/TR/trace-context/). The `traceparent` header that ties a run's spans together across Workers, Queues and, in step 16, other workers.

## Why this step matters

An ambient worker runs when nobody is watching, so its traces are the only way anyone sees what it did, and what it chose not to do. A worker you can only see through one vendor's console is a worker you can't move: the day you add a second runtime in step 13, half your runs disappear from view. Worse, a trace holds what the worker read and wrote, so a shared dashboard is a cross-company leak waiting to happen. Observability is a brick because it has to survive a change of runtime and obey the same tenant rules as the data.

## The brick: observability

- **What it is.** The path every span takes after the run: redaction, sampling, export, a store the company controls, a per-company read path, and the SLOs, alerts and cost views built on it.
- **Why a worker needs it as a brick.** Every later brick is debugged, priced and handed over through it: the adapters in steps 12 and 13 are compared by their traces, step 14's online evals read them, and step 20's runbook and price start from them.
- **The contract.** An observability policy in `src/contracts/observability.ts` (Zod 4) on top of step 2's trace shape: which attributes may carry content and which data classes are masked before export; the sampling rule, with the runs that are always kept; retention per data class; who may read a trace (only its own company, plus named operator roles whose every read is logged); and the SLOs, each with its threshold and the alert that fires when it is broken.
- **What stays runtime-specific.** How a runtime's own events become spans of the shared shape, and any console the vendor gives you. That translation moves into each adapter in steps 12 and 13; the console is a second view, never the record.

## What you will learn

- Send every run's spans to a store the company controls, on any runtime
- Redact before export, so no secret and no unmasked personal data leaves the worker
- Sample on purpose, keeping every run you will ever need to explain
- Read traces per company, and log every operator who reads one
- Set SLOs and alerts that a shop owner would recognise, and see cost per company and per duty
- Trace a sleeping worker: one trace per wake, linked to the task it belongs to
- Make your own design call about where traces go and how long they stay

## What you will build

- `src/contracts/observability.ts`: the policy schema, with contract tests.
- `src/observability/`: the redactor, the sampler and the exporter, run after each span ends and never in the way of the run.
- A trace store and a read path `explainCase(caseId)`, which answers from one case's spans: what woke the worker, what ran, which model and tool calls, what each cost, and where it stopped or why it stayed quiet.
- `OBSERVABILITY.md`: where traces go, what is redacted, the sampling rule, retention, who may read, and your SLOs.
- A dashboard (duty runs and wakes, notifications sent and held back, errors by kind, p50 and p95 latency from event to decision, cost per company and per duty) and the alerts, with a screenshot `dashboard.png`.
- `evals/cases/observability/`: the `observability` suite.
- Deployed as `bricks-step-03-<part>` on the Neon branch `bricks-step-03`.

## Key concepts

- **Span**: one timed piece of a run (a model call, a tool call, a step), with attributes; a **trace** is all the spans of one run.
- **OTLP**: OpenTelemetry's wire format, which any compatible backend accepts, so changing the store doesn't change the worker.
- **Head sampling**: deciding at the start of a run whether to keep its trace; cheap, but blind to how the run ends, so the runs you must keep are kept by rule.
- **Redaction**: removing or masking values before a span leaves the worker, by data class, not by hoping nobody looks.
- **SLO**: a target for a measure people care about (say, a material supplier change reaches the owner's inbox within ten minutes of the email, and the morning brief is ready by 07:35), with an alert when it is missed.
- **Linked traces**: an ambient task spans several wakes (08:00, the 08:15 restart, 08:30), so each wake is its own trace, linked to the task's first one by the task ID and an OpenTelemetry span link, never by one trace kept open while the worker sleeps.
- **Cost per company**: the model and tool cost of each company's runs, summed from the spans, per duty, which step 20 turns into a price.

## Prerequisites

- [Step 2](../step-02-the-eval-contract/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 2 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-03-<part>`, a Neon branch `bricks-step-03` from `bricks-step-02`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and the regression gate pass as they did at the end of step 2.

### The goal

Every duty run and every wake of your worker, on any runtime, leaves one complete trace in a store the company controls, with nothing in it that shouldn't leave the worker, readable only by its own company and named operators, and summed into SLOs, alerts and a cost per company. A person can answer "why did it do that?" and "why did it stay quiet?" from the task's linked traces, without the vendor's console.

### The architecture

- `src/contracts/observability.ts`: the policy, as Zod 4 data your code reads, not rules scattered through it. It names the attributes that may carry content, the data classes masked before export, the sampling rule and the runs always kept, retention per data class, the reader roles and the SLOs.
- `src/observability/redact.ts`, `sample.ts` and `export.ts`: run after a span ends. Redaction happens before sampling and export, so nothing unredacted is ever stored or sent. Export is asynchronous and can't fail a run; a failed export is counted and alerted on.
- The trace store your design call picks, reached by OTLP or by your own writer, with every trace keyed by company. The read path takes the company from the reader's verified identity, never from a query parameter, and writes an access record for every operator read.
- `explainCase(caseId)`: one case's linked traces, as a short readable answer (what woke it, what ran, model and tool calls, decisions recorded so far, the interruption decision, cost, where and why it stopped). Later steps add `authorize` decisions (step 4), output status (step 5) and door decisions (step 7) to it.
- The dashboard and alerts: runs, errors by kind (book 24.7), p50 and p95 latency and cost per company, plus at least two SLOs and an alert for traces that should exist but don't, including a scheduled duty that didn't run (no 07:30 brief trace by 07:40 is an alert).

### The rails

- Spans carry the tenant envelope from verified identity; a reader sees only their own company's traces, and every operator read is logged.
- No secret, token, password or card number in any span, ever. Prompt and answer content is off by default (the OpenTelemetry conventions make it opt-in) and on only for data classes your policy allows, masked.
- Sampling never drops an error, a refusal, a safety case, an eval run, an interruption sent, or a run that took or proposed a consequential action.
- A trace is evidence, not authority: no code reads telemetry to decide what the worker may do, and what happened to a case is recorded in the records (step 7), not only in a trace.
- Observability never stops the worker: export can fail, the run can't fail because of it, and the gap is alerted.
- Traces are tenant data: kept no longer than your retention rule, and deleted with the company (book 35.7).

### Your design call: where the traces go

Yours: where traces are stored (a store in your own Cloudflare and Neon accounts, an OpenTelemetry backend reached over OTLP, or Cloudflare's own Workers observability, alone or with export); what share of ordinary runs you keep; how long each data class is kept; and which two SLOs you set and at what thresholds. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-03: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what a customer's security review would ask about where its traces live (a trace of Nadia's day holds her balance and her supplier's email), what your sampling rate would hide on a bad day, and what your choice costs at ten times today's runs.

### The work, in order

1. Have Claude show you where your worker's traces go today, what the runtime's own console shows that your step 2 spans don't, and every attribute that could carry a secret or personal data. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the policy schema. Include a seeded secret and a seeded email address that must never appear in an exported span.
4. The redactor, sampler and exporter, then the store and the per-company read path. Prove a reader from one company can't see another's trace, and that an operator's read is logged.
5. `explainCase(caseId)`. Time yourself answering "why did the worker do this?" on the 08:30 recompute, the 08:01 duplicate and a quiet day, from the traces alone, and note the times in `NOTES.md`.
6. The dashboard, the two SLOs and their alerts. Break the exporter on purpose, watch the missing-trace alert fire, and restore it. Then skip the 07:30 brief on purpose and watch the missed-duty alert fire.
7. The `observability` suite in the runner. The gate passes.

### Evidence to commit

The policy and its tests, `src/observability/`, `OBSERVABILITY.md`, `dashboard.png`, the `observability` suite, `NOTES.md` (the three timed explanations, the broken-exporter proof, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for the policy schema.
- Redaction: the seeded secret and email never leave in any span; content capture is off unless the policy allows it.
- Sampling: errors, refusals, safety cases, eval runs and consequential runs are always kept, whatever the rate.
- Access: a reader from one company gets nothing from another's traces, and an operator read writes an access record.

**Evals: the `observability` suite**

- Every golden case leaves one complete trace per wake: a root span with the tenant envelope, duty, event, what woke it and worker version, a span for each model and tool call, and cost; the reference day's wakes are linked to one task.
- No exported span from any case carries the seeded secret, an unmasked email, or Nadia's private calendar entry.
- A run for one company is invisible to a reader from another.
- The missing-trace alert fires when the exporter is broken, and the missed-duty alert fires when the 07:30 brief is skipped (each shown once, then restored).
- **The gate passes.**

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 3` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** Ledger Desk's bills worker runs on a hosted runtime whose console shows every session clearly. In step 13 a second runtime is added for one customer. Why does step 3 send both runtimes' spans to one store the company controls? *Choose one.*

- **A.** The hosted console deletes sessions after a week, and the company's own store keeps them longer.
- **B.** So every run, on either runtime, can be explained and compared in one place and one shape.
- **C.** A second console costs more each month than a trace store the company runs on its own.
- **D.** The model reads its own past traces from the store to plan what it does in later runs.

**2.** A span from the bills worker carries the supplier's bank account number in a tool argument. Where should it be removed? *Choose one.*

- **A.** In the dashboard, by hiding that column from everyone who views traces.
- **B.** In the trace store, by a nightly job that masks account numbers it finds.
- **C.** In the worker, before sampling and export, by the company's redaction policy.
- **D.** In the vendor's backend, using its own rules for personal data.

**3.** The team sets head sampling to keep 10 percent of runs. Which runs must still be kept every time? *Choose one.*

- **A.** Errors, refusals, safety cases, eval runs and runs that acted.
- **B.** The fastest runs, as they show the worker at its best for each customer.
- **C.** Runs from the largest customers, by revenue, each month.
- **D.** Runs on weekdays, when the finance teams are at work.

**4.** An operator at Ledger Desk opens Karachi Foods' trace to help with a support ticket. What should the read path do? *Choose one.*

- **A.** Allow it, as operators work for Ledger Desk and can be trusted with every trace.
- **B.** Allow it only for a named operator role, and write an access record for the read.
- **C.** Refuse it, as only Karachi Foods' own users may ever read any of Karachi Foods' traces.
- **D.** Allow it, after the operator types Karachi Foods' company id into the search.

**5.** A reader's dashboard request includes `?org=org_karachi_foods`. How does the read path decide which company's traces to return? *Choose one.*

- **A.** From the query parameter, as the dashboard set it for the reader.
- **B.** From the most recent company the reader viewed in this session.
- **C.** From the company with the most runs that the reader can see.
- **D.** From the reader's verified identity, ignoring the parameter.

**6.** The trace exporter starts failing after a vendor outage. What should happen to the worker's runs? *Choose one.*

- **A.** They pause until the exporter recovers, so that no trace is lost.
- **B.** They retry each export inside the run until it succeeds.
- **C.** They go on; the failures are counted, and an alert fires for the team.
- **D.** They switch to writing traces into the case records.

**7.** Which pair is a sound SLO for Ledger Desk's bills worker, as a finance manager would understand it? *Choose one.*

- **A.** 95 percent of invoices decided within ten minutes, with an alert when missed.
- **B.** The model's average token count per run stays below a fixed limit set each quarter.
- **C.** Spans exported per second stay above the rate measured on the launch day.
- **D.** The dashboard loads in under two seconds for every operator at Ledger Desk.

**8.** Finance asks what each customer company cost Ledger Desk in model and tool calls last month. Where does the answer come from? *Choose one.*

- **A.** The model provider's invoice, split evenly across the customers.
- **B.** The cost attribute on each span, summed by the company on the span.
- **C.** The number of seats each customer pays for, times an average cost.
- **D.** A one-off survey of a week of runs, scaled up to cover the whole month.

**9.** Why is prompt and answer content left out of spans by default in step 3's policy? *Choose one.*

- **A.** Content makes spans too large for any tracing backend to accept.
- **B.** The model provider forbids storing its answers in traces.
- **C.** Spans with content can't be read by the eval runner.
- **D.** Content can carry personal data, so it's opt-in by class.

**10.** A customer leaves Ledger Desk and asks for its data to be deleted. What happens to its traces? *Choose one.*

- **A.** They are kept for good, as traces are Ledger Desk's own logs.
- **B.** They are anonymised by removing the customer's name only.
- **C.** They are moved to cheaper storage and kept for audits.
- **D.** They are deleted with the company, by the retention rules.

**11.** A run for one invoice shows a 40-second gap with no spans, then a tool call. What is the best first reading of the gap? *Choose one.*

- **A.** The model was thinking, which isn't traced, so the gap can be ignored.
- **B.** The runtime waited on something the spans don't show, to be found.
- **C.** The trace store lost spans, so the whole trace should be ignored.
- **D.** The worker was idle, which is expected on any hosted runtime.

**12.** A teammate proposes that `authorize` read recent traces to decide whether the worker may pay a supplier. What should the decision rest on instead? *Choose one.*

- **A.** Traces from the last hour for the same company, and no older ones.
- **B.** A trace showing that a person approved an earlier payment to that supplier.
- **C.** The contract, the records and signed approvals; traces are evidence only.
- **D.** Traces only when the trace store sits inside the company's own account.

**13.** The dashboard counts failures as "error" or "ok" only. What change makes it useful to the team? *Choose one.*

- **A.** Show failures by kind, such as tool error, refusal or timeout.
- **B.** Show the error rate to three decimal places instead of one.
- **C.** Show only the last hour of runs, so the chart stays easy to read.
- **D.** Show a green light whenever the error rate stays under 5 percent.

**14.** A team proposes sending traces to a vendor's tracing product through its own SDK, with no OpenTelemetry. What does that cost them as a brick? *Choose one.*

- **A.** Nothing, if the vendor's product has better charts.
- **B.** The vendor's SDK is slower than OpenTelemetry in Workers.
- **C.** Changing the store later means changing every adapter.
- **D.** Vendor tracing products can't store more than a day.

**15.** Step 3 asks you to explain three golden cases from their traces alone and to time yourself. What does this prove? *Choose one.*

- **A.** That the traces load quickly from the store on a normal day.
- **B.** That the model's reasoning is recorded in full inside its own spans.
- **C.** That `explainCase` answers the real question without the vendor's console.
- **D.** That the golden set has enough cases for the evals to run.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** Observability survives a change of runtime only if it doesn't live in one runtime's console (book 22.8). (A) retention is a policy choice; the reason is one view across runtimes; (C) price isn't the point; seeing every run in one shape is; (D) traces are evidence for people and evals, not input to the model. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/)

**2. C.** Redaction before export means nothing unredacted is ever stored or sent; later masking leaves a window and copies. (A) hiding a column leaves the value stored and readable by query; (B) until the job runs, the value sits in the store and its backups; (D) by then the value has already left the company's control. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**3. A.** Head sampling can't see how a run ends, so the runs you will need to explain are kept by rule. (B) fast runs are the ones least likely to need explaining; (C) a small customer's failed payment needs its trace just as much; (D) weekend runs can fail and act too. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/)

**4. B.** Watching runs is access to the company's data, so it needs a named role and an audit trail (book 23.12). (A) trust is not a control; a named role and a record are; (C) support needs some access, granted narrowly and logged; (D) a typed company id is input, not verified identity. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [23.12 Who may watch a run in the browser?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/the-portals-own-pages/)

**5. D.** The tenant comes from identity, never from input, for telemetry as for business data. (A) anyone can edit a query parameter; (B) session history is not authorization; (C) volume says nothing about who may read. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [23.12 Who may watch a run in the browser?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/the-portals-own-pages/)

**6. C.** Observability never stops the worker; the gap is made visible instead. (A) pausing invoices for a telemetry outage puts the business behind its own logs; (B) retrying inside the run makes the run depend on the exporter; (D) the records hold decisions, not spans, and mixing them muddles both. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/)

**7. A.** An SLO measures what the customer cares about, with a threshold and an alert. (B) tokens are a cost input, not a service the customer sees; (C) export rate measures the pipeline, not the work; (D) dashboard speed is Ledger Desk's tool, not the customer's service. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/)

**8. B.** Each model and tool span carries cost and the tenant, so cost per company is a sum (book 35.6). (A) an even split hides which customers are expensive; (C) seats don't measure what the worker did; (D) a sample guesses what the spans record exactly. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/)

**9. D.** The OpenTelemetry generative AI conventions make content capture opt-in; the policy turns it on only for allowed data classes, masked. (A) size is manageable; the risk is what the content holds; (B) no such rule; it is the company's data-handling choice; (C) the runner reads attributes and records, with or without content. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**10. D.** Traces are tenant data: scoped to the company, kept only as long as the rule says, and deleted with it (book 35.7). (A) traces hold what the worker read and wrote for that customer; (B) the content and ids still identify the company's data; (C) moving data is not deleting it. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**11. B.** A gap is a question: something ran or waited that your spans don't cover yet (book 23.3). (A) model calls are spans; a gap means something untraced; (C) losing spans would show as a missing-trace alert, not a gap; (D) an unexplained wait inside a run is not normal. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [23.3 Why did the session go quiet?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reading-a-session/)

**12. C.** Telemetry is sampled, redacted and best-effort; decisions rest on the contract, the records and signed approvals. (A) recent and scoped is still sampled, best-effort telemetry; (B) an approval is signed evidence for one action, not a trace; (D) where traces are kept doesn't make them a source of authority. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/)

**13. A.** Named failure kinds tell you what to fix; one error count doesn't (book 24.7). (B) precision doesn't say what went wrong; (C) a shorter window hides trends without explaining failures; (D) a light hides which failures are happening. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/)

**14. C.** OTLP keeps the store swappable; a vendor SDK ties every adapter's span code to one product (book 24.10). (A) charts don't make up for being locked in; (B) speed isn't the issue here; swappability is; (D) retention depends on the product and plan, not the SDK. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [24.10 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/how-todays-tools-realize-it/)

**15. C.** The goal is answering "why did it do that?" from your own traces, fast, on any runtime. (A) load time is part of it, but the point is a full answer; (B) the trace shows actions and calls, not a full record of reasoning; (D) the golden set's size is step 2's concern. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/)

</details>

## Submission checklist

- [ ] The observability policy in `src/contracts/observability.ts`, with tests
- [ ] Redaction, sampling and export in `src/observability/`, never able to fail a run
- [ ] A trace store keyed by company and a read path that takes the company from verified identity, with operator reads logged
- [ ] `explainCase(caseId)`, and the 08:30 recompute, the 08:01 duplicate and a quiet day explained from their linked traces alone, timed, in `NOTES.md`
- [ ] `OBSERVABILITY.md`, the dashboard (`dashboard.png`), two SLOs and their alerts, and the missing-trace and missed-duty alerts shown firing once
- [ ] **Tenant isolation:** every span carries its company from verified identity, Bilal can't read one of Nadia's traces, and the cross-tenant suite passes on `bricks-step-03`
- [ ] **Evals:** the `observability` suite passes and the regression gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-03-done` and pushed

## References

- Book: [Chapter 24, Evaluating AI Workers](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/) and [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)
- [Standards, versions and maturity](../docs/standards-and-versions.md)

---

[← Step 2: The Eval Contract](../step-02-the-eval-contract/) · [Roadmap](../README.md#roadmap) · [Step 4: The Role Manifest →](../step-04-the-role-manifest/)
