# Step 03 prompts

The prompts I used, in the brief's order. Each is followed by a line on what I had to rewrite and why.

---

**1. Survey, change nothing**

> Show me where the worker's traces go today (config, code and console), what the runtime's own console shows that step 2's spans don't, and every attribute that could carry a secret or personal data. Don't change anything.

*Rewritten:* my first version asked "is tracing set up?" and got a yes. Asking for the three places separately (config, code, console) is what found the one vendor `tracing` call in `src/mcp/server.ts`.

---

**2. The design call**

> Write my design call into NOTES.md's Decisions table: where traces are stored, the share of ordinary runs kept, retention per data class, and the two SLOs with thresholds. Mark it Me, and commit nothing else with it.

*Not rewritten* after the four-way question was answered.

---

**3. The contract, tests first**

> Write the contract tests for the observability policy first, then the Zod schema that makes them pass: attributes and their data classes, the masking, the sampling rule with its always-keep list, retention per data class, readers and whether reads are logged, and the SLOs with their alerts. Include a seeded secret and a seeded email that must never appear in an exported span.

*Rewritten:* my first test only checked that the schema parsed. The brief says the seeded secret and email must be in the test, so I rewrote it to seed both into a span and assert on the redacted output - which is how I found that an unknown attribute needed the paranoid default.

---

**4. The brick**

> Build src/observability/: the redactor, the sampler and the exporter, then the store and the per-company read path. Prove a reader from one company can't see another's trace, and that an operator's read is logged. It must never be able to fail a run.

*Rewritten:* my first exporter let a store error propagate. "Never in the way of the run" means catching everything, so it now returns an outcome with the error in it and the run continues.

---

**5. explainCase**

> Explain the 08:30 recompute, the 08:01 duplicate and a quiet day from their traces alone, time each answer, and note the times in NOTES.md.

*Rewritten:* the first version printed the raw spans. "Why did the worker do this?" is a sentence, so it now returns what woke it, what ran, the model and tool calls with cost, and where it stopped or why it stayed quiet - and I time that.

---

**6. The SLOs and the alerts**

> Implement the SLOs from spans and records, and show each alert firing once and then stopping: break the exporter, skip the 07:30 brief.

*Rewritten:* I first tried to show the alerts on the deployed dashboard. Nothing there is wired to my spans yet, so I rewrote it as a test that proves the evaluation itself - honest evidence, labelled as a test.

---

**7. The dashboard**

> Render dashboard.png from the eval results: runs and wakes, trials passing, latency p50/p95, cost per suite, pass rate per risk, failures by kind, and the SLOs. Anything the adapter didn't observe must be listed, not drawn as zero.

*Rewritten:* the first draft drew notifications as 0. They are not observed, and 0 would be a claim. They are now listed as "not observed".
