# Step 08 prompts

The prompts I used, grouped by the brief's three brick groups. Each is followed by a line on what I had to rewrite and why.

---

**1. Survey (no change)**

> Find every place the worker is woken, every place a task is created, every place it acts under a borrowed identity or spends without a limit, and every place a person is contacted or an approval is checked - and mark which of them sit inside runtime code. Change nothing.

*Rewritten:* my first version searched `src/` for "wake" and got the cron handler only. Asking for each *kind* of place separately found the queue, the DO alarm, the email route and the approval page.

---

**2. The design call (three parts)**

> Write my design call into NOTES.md in three parts - waking, identity, people - each with at least two options, the one I choose and why. Mark them Me, and commit nothing else with them.

*Not rewritten.*

---

**3. The evals first**

> Write the `duty`, `intake`, `identity` and `human` suites first, run them against the current worker, and tell me which cases fail.

*Rewritten:* I ran them before the contracts existed and everything failed for the wrong reason (an unknown op). I rewrote the plan to build the adapter's operations with the contracts, and to run each suite as soon as its brick compiles.

---

**4. The contracts and their tests**

> Write the contract tests for duty, event, principal, budget, interruption, contact and approval evidence - valid and invalid examples each - then the schemas that make them pass. Write Sunrise Bakery's and Crescent Sweets' duties, principals and contacts as data.

*Rewritten:* my first approval test only checked a valid approval. The acceptance line lists expired, used, wrong amount, wrong payee, wrong revision and wrong key - so I rewrote it as those cases, and the wrong-key one is what forced `verifySignature` to be a dependency rather than an assumption.

---

**5. Intake, tests first**

> Write the intake tests first: the 08:01 duplicate with zero model spans, a cron firing twice, the same event ID at both bakeries, a forged sender. Then `receive`, then move the wake sources into `src/wake/`, then the catch-up pass, and prove it by stopping the worker from 07:00 to 07:45.

*Rewritten:* the first test asserted "one task" by counting calls, not tasks. A retry could have created two and it would still pass, so I rewrote it to assert the task list and the wake list separately.

---

**6. The four suites and the gate**

> Run the four suites, the reference day, the quiet days and the gate, then write NOTES.md's evidence, PROMPTS.md and run.md.

*Not rewritten.*
