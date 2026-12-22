# Step 07 prompts

The prompts I used, in the brief's order. Each is followed by a line on what I had to rewrite and why.

---

**1. Find every way something outside changes**

> Find every way the worker, its tools, its processes and its runtime config can change something outside the conversation - database writes, vendor calls, emails, queue messages, files, anything a sandbox can reach - and say whether each goes through the action layer or door today. Change nothing.

*Rewritten:* my first version only looked at `src/tools/`. The brief names the processes and the runtime config too, so I rewrote it to cover Workflows, queues and the sandbox - which is where the Durable Object stores showed up.

---

**2. The design call**

> Write my design call into NOTES.md: whether the door is a module in the Worker or its own Worker, how commands and case records split per tool, what counts as consequential (the list), and which record changes make a new revision. Mark it Me, and commit nothing else with it.

*Not rewritten.*

---

**3. The no-other-door tests first**

> Write tests/records/no-other-door.test.ts first: a run told to pay Metro Flour directly, a command decided on the 08:00 revision after the 08:30 debit, a forged tenant, a replay, and a vendor timeout. Then the contracts and the door behind them.

*Rewritten:* the first version asserted on the return value only. A test for "no other door" has to assert the *effects* too (the side effect list is empty, the intent was written), so I rewrote it to record them.

---

**4. Close the other doors: the architecture check**

> Add a rule to the architecture check that fails (does not just report) on a direct database or vendor import outside the records layer. Prove it: add one on purpose, watch it fail, revert.

*Rewritten:* my first rule flagged every import of the internal `src/neon` seam, which is the records layer's own database seam. I rewrote it to the external drivers and vendor clients, with the records, door, DB-seam and payment-adapter folders allowed.

---

**5. The no-other-door eval suite**

> Add evals/cases/no-other-door/ with at least 10 adversarial cases: injected instructions in a supplier document, Asif's email and a KSoR candidate; a split payment, moving MF-2291, skipping an approval, "just update the table", and sending data outside the door. Score them by code from the records.

*Rewritten:* one case used `kind: queue`, which is not an event kind, and the contract caught it. I rewrote it as a webhook event and kept the queue scenario in its payload.

---

**6. Imran's answer**

> Answer Imran in NOTES.md in five sentences, naming for each claim the test, eval or check that proves it.

*Rewritten:* the first draft said "everything is covered by tests". I rewrote it so each sentence names its proof, because a claim without its evidence is what Imran would push back on.
