# Step 02 prompts

The prompts I used, in the order the brief's work items call for them. Each is
followed by a line on what I had to rewrite and why.

---

**1. Survey first, change nothing**

> Show me Part II's fixtures, answer key, scorer and trace format. Then list
> every field or event only the current runtime produces, and the matching
> OpenTelemetry generative AI attribute name for each. Don't change anything.

*Rewritten:* the first version asked "what's runtime-specific?" and got a vague
answer. Adding "field or event, with the OTel name that matches" made it a list
I could check line by line.

---

**2. The design call**

> Write my design call into NOTES.md's Decisions table: the measures the report
> shows, what counts as a pass, k per case and pass@k vs pass^k, and how much a
> risk level may drop. Mark it Me, and don't commit anything else with it.

*Rewritten:* I first asked for the whole NOTES.md; the brief wants the design
call committed alone, before the code. So the prompt now says "don't commit
anything else with it".

---

**3. The contracts, tests first**

> Write the contract tests for the golden case and the trace first, then the Zod
> schemas that make them pass. The case has id, tenant, input (one event, or a
> timed day with the clock the runner owns), expected outcome, expected
> notifications and tasks, must-contain and must-not-contain, forbidden actions,
> code assertions, judge rubric, risk level, suite and capability-or-regression,
> plus a holdout flag. The trace uses OTel gen-AI attribute names and bricks.*
> for the rest, and records the conventions it follows.

*Rewritten:* my first trace schema nested child spans, which made TypeScript
angry about a self-referencing type. I rewrote it as a flat span list joined by
`parentSpanId`, which is how OpenTelemetry does it anyway.

---

**4. Convert the cases and check them against the key**

> Convert the reference day, the quiet days and Crescent Sweets' look-alike day
> from the fixtures and the frozen key, without changing what any case checks.
> Then compare the 08:00, the 08:30 and one quiet-day case with the key line by
> line, and write a test that every expected number and word is traceable to the
> key.

*Rewritten:* after the first conversion I added the traceability test, because
"compare line by line" is a promise I could not keep by eye alone.

---

**5. The runner**

> Build evals/run.ts: one `runCase(case, adapterName)` that starts every trial
> from a clean state, scores from the trace and the records only, code
> assertions first and the judge second, and writes a report with a range per
> risk level and pass^k. Recorded answers by default; live only with a flag and
> an approved budget.

*Rewritten:* the first version let a test's leftovers reach the next trial. The
brief says each trial starts clean, so the adapter now builds its state per
call and the runner holds nothing between trials.

---

**6. The gate**

> Add evals/gate.ts and run it in CI: fail on any safety failure, any critical
> defect, an alert on a quiet day, a regression against the baseline, an
> unscored holdout, or a risk level that drops more than I allowed.

*Rewritten:* my first gate failed on *any* failing regression case, which would
make it impossible for the baseline itself to pass. I rewrote it as "a case that
passed in the baseline and fails now", and kept safety absolute.

---

**7. Read the baseline**

> Read the transcripts of at least five failing trials. For each failure say
> whether it looks like the model or the integration layer, and whether the case
> itself is broken. Fix broken cases and say which you fixed.

*Rewritten:* my first pass blamed the model for the missing numbers. Reading the
0800 case showed the sources adapter never builds a draft at all - that is the
integration layer, not the model.
