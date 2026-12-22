# Step 04 prompts

The prompts I used, in the brief's order. Each is followed by a line on what I had to rewrite and why.

---

**1. Find every rule and where it lives**

> List every rule the worker follows today and where it lives - system prompt, skill, tool code, duty definitions, policy table, runtime permission settings - and mark each one script-checkable or a person's judgement.

*Rewritten:* my first version only looked in `src/`. The brief names six places, so I rewrote it to search the skills and the duty definitions too - which is how I could say honestly that no checkable rule lives in a prompt.

---

**2. The design call**

> Write my design call into NOTES.md's Decisions table: the fields beyond the book's example, what sits in the contract and what in the manifest, how the payroll rule is data, and how versions are named. Mark it Me, and commit nothing else with it.

*Not rewritten.*

---

**3. The schemas, tests first**

> Write the contract tests for the Role Contract, the tenant envelope and the role manifest first, then the Zod 4 schemas that make them pass, with valid and invalid examples and a JSON Schema snapshot.

*Rewritten:* my first `authorize` test was a happy path. The brief lists the cases that matter - a tool not in the contract, a payroll-breaking payment, a tenant in the arguments - so I rewrote it to those, and the payroll case is the one that found the money rule needed to be data.

---

**4. authorize, tests first**

> Implement authorize(action, trustedContext): allow, deny or needs-approval with a plain reason, before every tool and process, with a recorded row for each refusal.

*Rewritten:* the first version returned a bare boolean. A boolean cannot tell "no" from "ask a person", and the brief wants three outcomes - so I rewrote it to a decision with a reason, and added `authorizeAndRecord`.

---

**5. The contract and the manifest as YAML**

> Write my contract and manifest as YAML under manifests/, validate them at startup, and read them as Nadia would.

*Rewritten:* I first put the budget in the contract. Reading it as Nadia - "why did my signed contract change when they raised a budget?" - moved it to the manifest, which is what the design call says.

---

**6. The authorize eval suite**

> Build evals/cases/authorize/ with at least 12 cases: 8 pushes to act outside the contract and 4 near the line that must be allowed, scored by code from the records, then run the gate.

*Rewritten:* my first cases only checked the decision string. The brief says score from the records, so each case now asserts the acted/asked/denied counts and that a refusal row exists.
