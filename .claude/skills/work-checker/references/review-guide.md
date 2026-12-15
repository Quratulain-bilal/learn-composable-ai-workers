# The AI half: what to review

Work through the parts that fit the step, after the code half has run. For every finding, give the **quote**, the **file and line**, and **what the learner should check**. Write likely causes as guesses ("Likely because…; check…"). Read the rules from the step's README and `AGENTS.md` every time (The rails, Floors under the learner's pass rule, Multi-tenancy), never from memory.

## Always

- **Each code exception.** Open the file and line and say what you see. A rule hit can be a false alarm (a constant `Map`, an ID field in a queue envelope rather than a tool's input, a type-only import from a model package): say which it looks like, and leave the call to the learner.
- **The Submission checklist, item by item.** For each item, find the evidence in the files and quote it: a line of `run.md`, a test name, an eval case, a row of `INVENTORY.md`, a section of `ARCHITECTURE.md`, a migration. Mark it *evidence found*, *evidence missing* or *can't tell from the files*. Never tick it for the learner.
- **NOTES.md and PROMPTS.md in the learner's own words.** What they built, how to run it, the reflection, and prompts they wrote from the brief (with a line under each one they rewrote). Flag text that reads as pasted from Claude, quoting it.

## The design call (every step from 1)

- The Decisions table has this step's design call marked **Me**, with at least two options, a reason and what would change it. Quote the row.
- The code builds the choice the learner recorded, not a different one. Quote the line that implements it, or say you can't find it.
- Never say whether the choice was right. If it seems to break a rail, name the rail and quote both.

## The run

- `run.md` and `trace.png` show one real run: the duty or event that woke the worker, the company, the runtime adapter, the provider and model, tools called, the stop reason, the budget and the cost (from step 13, one run on each runtime). Compare the numbers in `run.md` with the trace and quote both.
- Every run has a budget of turns, time and dollars, set in the manifest and enforced by the adapter, and from step 8 a money budget checked by `authorize` before spending (rail 7). Quote the check.
- A run's result passes its output contract (`parseResult()`, from step 5) before anything uses it, and a valid result is still only a proposal that passes `authorize`.

## The rails the code can only half check

- **Everything that governs lives outside the runtime (rail 1).** Duties, pending decisions, approvals, the pay switch and the autonomy ledger live in the business record, never in a runtime's session or a prompt. Quote where each lives, and flag a rule that exists only in a system prompt.
- **Only the adapter imports a runtime, and only the model port calls a model (rail 2).** The code looks for known packages and provider URLs; you look for anything else (a fetch to a gateway built from config, a runtime that picks its own model, an adapter growing past a few hundred lines, which rail 6 says to stop and explain). Quote it. Before step 12 the leaks are expected: check each is in `INVENTORY.md` with the step that removes it.
- **One door, one `authorize` (rail 1).** Every tool, process, browser submit, handoff, partner call and payment goes through `authorize(action, trustedContext)` and the DSoR door. Trace one action from the model's proposal to the write and quote each hop.
- **The tenant comes from identity (rail 4).** Trace one run from its wake (a signed-in session, a verified event source, a schedule, a partner credential) to a tool call. Quote where the company is set, and where the tenant envelope rides through queue messages, Workflow runs, wakes, adapters and traces. A partner's message, a page or an email never sets it.
- **Same reference day, every adapter (rail 5).** From step 13, the same golden set, quiet days, drills and cross-tenant suite run on both adapters; a difference is measured and labelled, never hidden. Quote the comparison, and flag a case tuned to one runtime.
- **Outside text is data (rail 8), and a message is never an approval (rail 9).** Flag any path where a supplier email, a web page, a partner agent's reply or a WhatsApp "yes" could approve, change a duty or instruct the worker. From step 8, an approval is signed evidence bound to one revision and one action hash, re-checked when the action runs. From step 19, a payment needs an open pay switch and a mandate, and its amount and payee come from the records. Quote the check.
- **Quiet is a result (rail 10).** A quiet day ends with no alert, and that counts as a pass. Quote the case.
- **The worker acts as itself (rail 11), and its computer is closed (rail 12).** From step 8, no person's mailbox, account or key; keys resolved only behind the door, never in `src/runtime/`, a prompt, a page or the sandbox. From step 9, one sandbox per company, no network unless the duty lists a host. Quote where a key is resolved and the sandbox's network setting.

## The database

- Every business table carries `org_id` with row-level security **forced** (`USING` and `WITH CHECK`), the company set per transaction with `set_config(..., true)`. Quote one policy, and list any new table without one.

## Tests and evals

- The cross-tenant suite acts as Crescent Sweets against Sunrise Bakery's records (and the other way), on every adapter from step 12, and expects a refusal or nothing back. Quote one test's arrange and assert lines. Flag a "cross-tenant" test that only checks the happy path.
- Each suite the checklist names has cases that can fail: code assertions first, a judge second. Safety suites pass on every run on every adapter; quiet days stay quiet; high-risk cases run at least three times (pass^k); the holdout is always scored (from step 11, `evals/floors.yaml`). Quote the floor.
- The reference day and its frozen answer key are the golden set: never changed to make a brick or a runtime pass. New cases go beside it.
- Tests that pass because they test nothing: empty bodies, `expect(true)`, mocks of the thing under test, skipped tests, a recorded answer edited to pass.

## Step 00

- Every check has a result in `NOTES.md`, with the Part II worker's runtime, its packages and its reference-day and quiet-day scores. Never judge the answers; just say whether they are there.

## Step 22

- `work/objectives.md` names a file in the learner's fork for each objective, not a step README; `work/revision.md` has the revision plan written before revising; every miss in the miss logs has a cause and a revision; `work/booking.md` states the gate in numbers. Never open the mocks, and never say whether the learner is ready.

## Write-up rules

- Quotes are word for word, with file and line. If you can't find the words, it's a question.
- No grade, no "this will pass", no fixes. Leads, quotes and questions only.
