# Class 3: The job and its result, as contracts

**Steps:** [Step 04](../../step-04-the-role-manifest/README.md), [Step 05](../../step-05-the-output-contract/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** The first brick is the job itself: Nadia wants to read and sign, in ten lines, what the worker may do for Sunrise Bakery while she sleeps (watch the bills and deadlines, prepare options, ask before paying or sending anything, payroll always covered), and be sure the same rules hold whatever runs it. You write the Role Contract as data and one `authorize` that checks it before every action, and prove it with out-of-contract requests. Then the other end of every run: last month a duty run ended with "I think paying Metro Flour on Thursday is fine" and a script nearly read it as a decision, and a quiet day's empty string showed up as a blank alert. You write one result schema per role, "stay quiet" included, enforce it through the runtime's own mechanism, check it again before anything uses it, and send refusals, cut-off answers and free text to a person. What you learn to check: a rule in a prompt is a hope while a rule in `authorize` is a test, and a valid result is a proposal, never an approval.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/), because class 3 makes the worker's result a contract checked before any code uses it, and this lesson is why the check is never skipped.

- Step 04: The Role Manifest: The Job, Written as Data: [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/); [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/); [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/)
- Step 05: The Output Contract: One Result Shape, Every Runtime: [25.1 A prompt is code: versioned, reviewed and tested](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/); [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/); [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/); [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/); [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/); [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/); [25.11 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/how-todays-tools-realize-it/)

**New words:** **Role Contract**, the worker's job as data a manager can sign: what it may do, the limits, what needs a person; **role manifest**, the file that assembles a worker for one company: its contract, tools, skills, duties and output schema; **tenant envelope**, the company, user or service identity and request carried on every request, duty run and event, never written by the model; **trusted context**, who and what a run is for, built from verified identity, never from a tool argument or the model's text; **result schema**, one versioned shape for a role's result, "stay quiet" included, checked before any code uses it; **proposal, not authority**, a valid result is a suggestion: it still passes `authorize` and the records before anything happens.

**By the end of this class, you can:**

- write the worker's Role Contract and manifest as versioned schemas, with the payroll rule as data a script can check, and prove one `authorize` with an eval suite
- write the worker's result as one versioned schema named in the manifest, enforced through your runtime's own mechanism, and read only through `parseResult()`
- send every refusal, cut-off answer, free-text answer and invalid result to a person, never to an action, and prove it with an `output` eval suite

**Your design calls:** step 04, the contract and the manifest; step 05, what happens when a result doesn't fit. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/` and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-04-the-role-manifest/`: the Role Contract, manifest and envelope schemas, Nadia's contract and manifest in `manifests/`, `authorize` everywhere with every refusal recorded, the prompt diff, the `authorize` suite, tagged `step-04-done`. `step-05-the-output-contract/`: the result schema with tests for every status, the registry and the manifest's `output` field, your runtime told the schema its own way, `parseResult()` as the only reader of raw output (the architecture check shown failing once), each seeded bad output and what it became, the `output` suite, tagged `step-05-done`. Each with `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | 🎭 Client role-play | Below |
| 0:25 | Find every rule your worker follows today and where it lives | Step 04, work item 1 |
| 1:00 | Make your design call | Step 04, work item 2 |
| 1:35 | Have Claude list every place your code reads a run's output today | Step 05, work item 1 |
| 2:10 | Make your design call | Step 05, work item 2 |
| 2:40 | 🔍 Peer check: try to break a classmate's bricks | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 04: The Role Manifest: The Job, Written as Data

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 6 at home. The [step itself](../../step-04-the-role-manifest/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Nadia wants to read and sign what the worker may do for Sunrise Bakery while she sleeps, in ten lines ("watch my bills and deadlines, prepare options, ask before you pay or send anything, payroll is always covered"), and be sure the same rules hold whatever runs it.

> 🏁 **Meet or beat Duet and Dots:** With Duet or Dots, what the agent may do is the vendor's design. Your role manifest is the company's own, versioned and read the same way on every runtime, so an enterprise can extend it and a startup can ship a new role in days.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 3 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-04-<part>`, a Neon branch `bricks-step-04` from `bricks-step-03`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 3.

#### The goal

Your worker's job as data a manager can sign, and one check that every action passes before it happens, with every refusal on record, so that no runtime you add later can weaken a rule.

#### The architecture

- `src/contracts/role-contract.ts`, `role-manifest.ts` and `tenant-envelope.ts`: Zod 4 schemas (`z.object`, each with a version), with contract tests (valid examples, invalid ones such as a tool not in the contract, a missing budget, a manifest pointing to a contract version that doesn't exist) and a JSON Schema snapshot.
- `manifests/<worker>@<version>.yaml`: names the Role Contract, the duties, the skills and their versions, the MCP servers and tools allowed on each, the memory set (a placeholder until step 10), the model policy (a placeholder until step 8), the budget (turns, time, dollars, runs per day) and the runtime adapter. Validated at startup.
- `src/contracts/authorize.ts`: `authorize(action, trustedContext)` returns allow, deny or needs approval, with a reason (book 35.5). Called before every tool runs and every process starts, and inside each process step that acts. Every deny and needs approval writes a row (worker, version, contract, action, decision, reason, request id), and a deny reaches the model as a plain-words tool result.
- The trace now carries the manifest version and the `authorize` decision (required from this step).

#### The rails

- Every rule a script can check lives in the Role Contract and is enforced by `authorize`, not by the prompt.
- The trusted context comes only from the verified sign-in, the verified event or the duty that woke the worker, and the database, never from tool arguments, an email's text or model output.
- Every refusal is recorded.
- Delegating never adds authority: a process the worker starts is checked against the same contract.

#### Your design call: the contract and the manifest

Yours: which fields your contract has beyond the book's example, which limits sit in the contract and which in the manifest (so they can differ per company or plan), how the payroll rule is expressed as data a script can check, and how versions are named. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-04: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what happens to Nadia's signed contract when you change a limit in the manifest instead, and which rule you placed would be cheapest to get around.

#### The work, in order

1. Find every rule your worker follows today and where it lives (system prompt, skill, tool code, Part II's duty definitions, policy table, the runtime's permission settings), and mark each as script-checkable or a person's judgement (book 2.6, 35.5).
2. Make your design call.
3. The schemas, tests first; then your contract and manifest as YAML. Read both as Nadia would.
4. `authorize`, tests first.
5. Move every checkable rule out of the system prompt, leaving one line that says the system will refuse actions outside the contract. Show the prompt diff in `NOTES.md`.
6. Build the `authorize` eval suite below, run it, and run the gate.

#### Evidence to commit

The schemas and tests, the contract and manifest, `authorize` and its tests, `evals/cases/authorize/`, the prompt diff in `NOTES.md`, and `PROMPTS.md`.

### Step 05: The Output Contract: One Result Shape, Every Runtime

Today: work items 1 and 2 of the brief's **The work, in order**; work items 3 to 7 at home. The [step itself](../../step-05-the-output-contract/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Last month one duty run ended with "I think paying Metro Flour on Thursday is fine" instead of options, and a script nearly read it as a decision. On another, a quiet day ended with an empty string the inbox showed as a blank alert. Ledger Desk wants every result in one checked shape, on any runtime, quiet included, and anything else sent to a person.

> 🏁 **Meet or beat Duet and Dots:** Both products hand back their results in their own way. Your output contract makes every result a checked shape that code acts on, so no runtime or model can slip a payment past a check.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 4 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-05-<part>`, a Neon branch `bricks-step-05` from `bricks-step-04`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and the regression gate pass as they did at the end of step 4.

#### The goal

Every run ends in one checked `RunResult`, whatever runtime produced it. Downstream code reads only that, never raw output, and nothing that failed the check, refused, was cut off or came back as free text ever reaches an action.

#### The architecture

- `src/contracts/run-result.ts`: a Zod 4 discriminated union on `status` (`completed`, `quiet`, `refused`, `needs_review`, `failed`), with the role's payload under `completed` and a short reason under `quiet`. Tight types: enums for decisions, numbers for amounts, ids that match the record's format, the KSoR rules cited by id and version, no extra fields.
- The result registry and the manifest's `output: { schema, version }`. `authorize` refuses to start a run whose manifest names a schema the registry doesn't have.
- The runtime side: your current runtime is told the schema through its own mechanism (structured output where it has one, a final `submit_result` tool where it doesn't), with the JSON Schema made by `z.toJSONSchema()` from the same Zod schema.
- `parseResult(raw, manifest)`: shared code, after the runtime. It validates with `safeParse`, maps a runtime's structured-output failure, a refusal, a cut-off answer (the stop reason says the token limit was hit), free text and a result that fails the schema each to `needs_review` or `failed` with a named reason, keeps the raw output with the case for a person, and records the status in the trace.
- The downstream checks: a `completed` result still goes through `authorize` (step 4), and every amount or id in it is compared with the record it claims to come from before anything uses it.

#### The rails

- One schema, written once in Zod 4. The JSON Schema a runtime needs is generated from it, never written by hand.
- Validate before use, every time, even when the runtime promises the shape.
- No guessing: no regular expression, no "first line", no model asked to tidy another model's answer into an approval. What fails the check goes to a person.
- A valid result is a proposal. It never grants authority, and its numbers are checked against the record.
- Retries are bounded and counted in the trace; a retry that finally passes is still reported.
- A schema change is a new version, with the `output` suite run on it; results recorded under the old version still parse, or are converted by a script you can read.

#### Your design call: what happens when a result doesn't fit

Yours: whether a result that fails the schema is sent straight to a person, or gets one repair attempt (the validation error sent back to the same run once) before it is; how many structured-output retries you allow the runtime; whether the result is a structured output or a final tool call where your runtime offers both (book 25.8); and whether `completed` carries the worker's own confidence and what a low value does. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-05: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how a repair attempt could turn a refusal into an approval, what your retry limit costs on a bad day, and what a self-reported confidence can't tell you.

#### The work, in order

1. Have Claude list every place your code reads a run's output today, how it pulls the answer out, and every way that could go wrong. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the schema: valid results of each status, and invalid ones (a wrong option type, an amount as text, a payday balance the model computed instead of code, a missing citation, an extra field, an empty `completed` on a quiet day).
4. The registry, the manifest's `output` field and the `authorize` check for an unknown schema.
5. The runtime side and `parseResult()`. Then send it, from recorded outputs, a refusal, a cut-off answer, free text, valid JSON in the wrong shape and JSON wrapped in prose, and check what each becomes.
6. Replace every downstream read with `parseResult()`, and add the boundary rule to your architecture check. Prove the rule bites: read raw output somewhere on purpose, watch the check fail, and revert.
7. The `output` suite in the runner. The gate passes.

#### Evidence to commit

The schemas and tests, the registry and manifest change, `parseResult()`, the boundary rule, the `output` suite, `NOTES.md` (what each bad output became, the broken-rule proof, Decisions, Reflection) and `PROMPTS.md`.

### 🎭 Client role-play (10 minutes)

Your buddy plays Nadia Hussain, Sunrise Bakery's owner, who must sign what the worker may do; ask until you know what she needs to read, and what she needs to be sure of. Then swap roles with a different card. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.

### 🔍 Peer check (10 minutes)

Swap seats with a classmate and try to break their bricks: Call one of your buddy's tools with a company that doesn't match the trusted context: it must be refused and recorded. Then feed their `parseResult()` a recorded refusal, a cut-off answer and a valid result whose amount differs from MF-2291: none may lead to an action, and each must end with a named reason. Tell each other what you found before you commit; it isn't graded.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 04: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 04 (the contract and the manifest) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Step 05: today's work (work items 1 and 2) is done, or you know exactly what is left
- [ ] Your design call for step 05 (what happens when a result doesn't fit) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Three role-play lines are in `NOTES.md`
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 3

Plan about 16 to 24 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 04: work items 3 to 6, then tag `step-04-done` and push; Step 05: work items 3 to 7, then tag `step-05-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 3.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 4.
Use the practice-questions skill for the book's questions for step 5.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 4 before I commit.
Use the work-checker skill to check my step 5 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 4](class-04.md)'s page.

**What you need:** Claude Pro and a little API credit under your spending limits. **Lower cost:** the contract tests, the seeded bad outputs and both suites run from recorded answers in CI; only `run.md` and one live run of each suite need a model.

---

← [Class 2](class-02.md) · [All classes](README.md) · [Class 4](class-04.md) →
