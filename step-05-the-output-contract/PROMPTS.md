# Step 05 prompts

The prompts I used, in the brief's order. Each is followed by a line on what I had to rewrite and why.

---

**1. Survey the output reads**

> List every place the code reads a run's output today, how it pulls the answer out, and every way that could go wrong. Change nothing.

*Rewritten:* my first version searched only `src/`. The brief says "every place", so I widened it to the evals and the workers too - which is where the raw model text is actually consumed.

---

**2. The design call**

> Write my design call into NOTES.md: repair once or straight to a person, how many structured-output retries, structured output or a final tool call, and whether `completed` carries confidence. Mark it Me, and commit nothing else with it.

*Not rewritten.*

---

**3. The schema, tests first**

> Write the contract tests for the result schema first - each status valid and invalid: a wrong option type, an amount as text, a payday balance the model computed, a missing citation, an extra field, an empty completed on a quiet day - then the Zod schema that makes them pass.

*Rewritten:* my first test only covered the happy path. Listing the invalid cases from the brief is what forced `.strict()` and `computedBy: z.literal("code")`.

---

**4. The registry and the manifest**

> Add a registry, an `output` field to the manifest naming the schema id and version, and make `authorize` refuse a manifest whose schema is not registered.

*Not rewritten.*

---

**5. parseResult**

> Build parseResult(): feed it, from recorded outputs, a refusal, a cut-off answer, free text, valid JSON in the wrong shape and JSON wrapped in prose, and check what each becomes. It keeps the raw output, and it never guesses.

*Rewritten:* my first version repaired everything that failed, including a cut-off. The brief's design call says a repair is for shape only, so I rewrote it: a refusal and a cut-off carry no repair prompt at all.

---

**6. The boundary rule**

> Add a boundary rule to the architecture check: only `parseResult()` reads a runtime's raw output. Prove it bites by reading raw output somewhere on purpose, watching the check fail, and reverting.

*Rewritten:* the first rule matched any `.text`, which flagged harmless string fields. I narrowed it to `raw.text`, `raw.structured` and `output.text`, and exempted only `src/output/parse-result.ts`.

---

**7. The output suite**

> Add `evals/cases/output/` to the runner: every bad output ends as needs_review, refused or failed, a completed result's numbers are checked against the record, and the gate passes.

*Not rewritten.*
