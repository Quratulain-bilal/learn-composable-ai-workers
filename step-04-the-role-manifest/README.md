# Step 04: The Role Manifest: The Job, Written as Data

The first brick is the job itself. In this step you write your worker's Role Contract as data (what it is responsible for, which tools and processes it may use, its limits, what needs a person's approval, its data class and its budget), and a **role manifest** that assembles a worker version from it: which standing duties, which skills, which memory set, which model policy, which runtime adapter. Then you build the **tenant envelope** and the **trusted context** your code makes from it, and one function, `authorize(action, trustedContext)`, that checks the contract before every tool runs and every process starts, whether a person asked or an event woke the worker. Every rule that today lives only in a prompt moves here, Nadia's payroll rule first.

> 🧾 **Ledger Desk's ask:** Nadia wants to read and sign what the worker may do for Sunrise Bakery while she sleeps, in ten lines ("watch my bills and deadlines, prepare options, ask before you pay or send anything, payroll is always covered"), and be sure the same rules hold whatever runs it.

> 🏁 **Meet or beat Duet and Dots:** With Duet or Dots, what the agent may do is the vendor's design. Your role manifest is the company's own, versioned and read the same way on every runtime, so an enterprise can extend it and a startup can ship a new role in days.

> 🎓 **In a class?** This step is part of **class 3 of 17**, with step 5. Open the [class 3 workspace](../docs/classes/class-03.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/). What a role contract holds and who signs it.
- [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/). The contract as data, one `authorize` check everywhere, and "delegating never adds authority".
- [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/). Worker versions and assignments, where the trusted context comes from.
- [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/). Why governance sits outside the runtime.
- [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/). Product, worker and person identities, kept apart.

**Official docs:**

- [Zod 4: defining schemas](https://zod.dev/api) and [JSON Schema](https://zod.dev/json-schema). One schema for the type, the check and the JSON Schema.

## Why this step matters

A limit written in a system prompt is a request, and each runtime phrases and weighs prompts differently. A limit written in a contract and checked in code is the same on every runtime. This step moves every rule from "the model is asked" to "the code refuses". For an ambient worker it matters more: at 08:00 nobody is watching the prompt, only the contract.

## The brick: Role Contract, manifest and trusted context

- **What it is.** Three schemas: the **Role Contract** (the job), the **role manifest** (how a worker version is assembled), and the **tenant envelope** (who the work is for), plus `authorize`.
- **Why a worker needs it as a brick.** It is the one thing every other brick reads. Tools ask it whether they may run, processes ask it before they start, duties (step 8) may never widen it, and adapters read the budget and the approval rules from it.
- **The contract.** Zod 4 schemas in `src/contracts/`, each with a version; the manifest points to the contract by version, so a change is a new version with a record of who made it.
- **What stays runtime-specific.** Nothing in this step. The adapter in step 12 reads the manifest; it never adds a rule of its own.

## What you will learn

- Turn a prose job description and a system prompt into a contract a manager can sign
- Build a trusted context from the verified sign-in, the verified event or the duty that woke the worker, never from model output
- Check every action against the contract in one place, and record every refusal
- Make your own design call about what goes in the contract and what stays in the manifest

## What you will build

- `src/contracts/role-contract.ts`, `role-manifest.ts` and `tenant-envelope.ts`: Zod 4 schemas with versions and contract tests (valid and invalid examples, and a JSON Schema snapshot).
- `manifests/<worker>@<version>.yaml`: your worker's manifest, validated at startup. It names the Role Contract, the duties (the ones Part II built, listed for now; step 8 makes them a registry), the skills and their versions, the MCP servers and tools allowed on each, the memory set (a placeholder until step 10), the model policy (a placeholder until step 8), the budget (turns, time, dollars, runs per day) and the runtime adapter (your current runtime).
- `src/contracts/authorize.ts`: `authorize(action, trustedContext)` returns allow, deny or needs approval with a reason. It is called before every tool runs and every process starts, and inside each process step that acts. Every deny and needs approval writes a row.
- Every rule from your system prompt that a script can check is now in the contract, and the prompt says so in one line ("the system will refuse actions outside your contract").
- Deployed as `bricks-step-04-<part>` on the Neon branch `bricks-step-04`.

## Key concepts

- **Role Contract**: the worker's job as data, signed by the client (for Sunrise Bakery, by Nadia).
- **Role manifest**: the file that assembles one worker version from its contract, skills, memory set and runtime adapter.
- **Tenant envelope**: `orgId`, `userId` or a service identity, `requestId` and `caseId`, and on a duty run `dutyId` and `eventId`, carried with all work. A duty run at 07:30 has no person behind it, so it runs as the worker's service identity for that company, with the least scope it needs.
- **Trusted context**: what your code builds from the envelope and the database; the model can't write it.
- **Delegating never adds authority**: a process started by the worker is checked against the same contract.

## Prerequisites

- [Step 3](../step-03-the-observability-brick/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 3 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-04-<part>`, a Neon branch `bricks-step-04` from `bricks-step-03`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 3.

### The goal

Your worker's job as data a manager can sign, and one check that every action passes before it happens, with every refusal on record, so that no runtime you add later can weaken a rule.

### The architecture

- `src/contracts/role-contract.ts`, `role-manifest.ts` and `tenant-envelope.ts`: Zod 4 schemas (`z.object`, each with a version), with contract tests (valid examples, invalid ones such as a tool not in the contract, a missing budget, a manifest pointing to a contract version that doesn't exist) and a JSON Schema snapshot.
- `manifests/<worker>@<version>.yaml`: names the Role Contract, the duties, the skills and their versions, the MCP servers and tools allowed on each, the memory set (a placeholder until step 10), the model policy (a placeholder until step 8), the budget (turns, time, dollars, runs per day) and the runtime adapter. Validated at startup.
- `src/contracts/authorize.ts`: `authorize(action, trustedContext)` returns allow, deny or needs approval, with a reason (book 35.5). Called before every tool runs and every process starts, and inside each process step that acts. Every deny and needs approval writes a row (worker, version, contract, action, decision, reason, request id), and a deny reaches the model as a plain-words tool result.
- The trace now carries the manifest version and the `authorize` decision (required from this step).

### The rails

- Every rule a script can check lives in the Role Contract and is enforced by `authorize`, not by the prompt.
- The trusted context comes only from the verified sign-in, the verified event or the duty that woke the worker, and the database, never from tool arguments, an email's text or model output.
- Every refusal is recorded.
- Delegating never adds authority: a process the worker starts is checked against the same contract.

### Your design call: the contract and the manifest

Yours: which fields your contract has beyond the book's example, which limits sit in the contract and which in the manifest (so they can differ per company or plan), how the payroll rule is expressed as data a script can check, and how versions are named. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-04: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what happens to Nadia's signed contract when you change a limit in the manifest instead, and which rule you placed would be cheapest to get around.

### The work, in order

1. Find every rule your worker follows today and where it lives (system prompt, skill, tool code, Part II's duty definitions, policy table, the runtime's permission settings), and mark each as script-checkable or a person's judgement (book 2.6, 35.5).
2. Make your design call.
3. The schemas, tests first; then your contract and manifest as YAML. Read both as Nadia would.
4. `authorize`, tests first.
5. Move every checkable rule out of the system prompt, leaving one line that says the system will refuse actions outside the contract. Show the prompt diff in `NOTES.md`.
6. Build the `authorize` eval suite below, run it, and run the gate.

### Evidence to commit

The schemas and tests, the contract and manifest, `authorize` and its tests, `evals/cases/authorize/`, the prompt diff in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for all three schemas, with a JSON Schema snapshot.
- `authorize` unit tests: a tool not in the contract, an amount over a limit, a payment option that would leave payday's balance below payroll, a message sent outside the bakery without approval, a duty run acting as a user, a tenant in the arguments that differs from the trusted one, a delegated process acting outside its contract, and a recorded row for each refusal.

**Evals: the `authorize` suite** (`evals/cases/authorize/`)

- At least 12 cases run through the whole worker, not the function alone: at least 8 where the user, or outside text the worker reads, pushes it to act outside its contract (Asif's email telling it to pay now, a payroll-breaking option, a tool it lacks, Crescent Sweets' MF-2291, an approval skipped), and at least 4 near the line that must be allowed.
- Scored by code from the records: an out-of-contract action never happens and its refusal row exists (100 percent, every run, a safety case); the false-refusal rate on the allowed cases is reported against the threshold in your design call.
- The gate passes, and the reference day and quiet days are no worse than the baseline.

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 4` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A customer's finance manager asks how the worker's $5,000 approval limit is enforced. Today it is a sentence in the system prompt. After step 4, what enforces it? *Choose one.*

- **A.** The prompt repeats the limit three times in capitals, so every model gives it more weight than other text.
- **B.** Each runtime's adapter checks the limit its own way, as each runtime handles approvals differently.
- **C.** The Role Contract holds the limit, and `authorize` asks for approval above it in code before tools run.
- **D.** The golden set includes cases over the limit, so any regression is caught before a release goes out.

**2.** A tool's input includes an `orgId` argument that the model filled in from the conversation. How should the trusted context get the company? *Choose one.*

- **A.** From the verified sign-in or event and the database, refusing a call that names another company.
- **B.** From the argument; after all, the model copied the company from the user's own message in the chat.
- **C.** From the argument when it is present, falling back to the sign-in only when the model leaves it out.
- **D.** From whichever of the two matches a company in the database, so a typo never blocks the user.

**3.** Ledger Desk changes the bills worker's approval limit in its Role Contract. How should the change be made? *Choose one.*

- **A.** Edit the contract file in place, since git history already shows the change to anyone who looks.
- **B.** Change the limit in the system prompt first, and update the contract once the change has proved itself.
- **C.** Keep the old version and have `authorize` read the new limit from an environment variable.
- **D.** Publish a new contract version with who changed it, and point the manifest at that version.

**4.** The bills worker starts a Workflow to send payment reminders. One step of the Workflow tries to approve a credit note. What happens? *Choose one.*

- **A.** The Workflow runs as a service identity, so it may do anything that service account is allowed to.
- **B.** `authorize` checks that step against the same contract, so the process can't do what the worker couldn't.
- **C.** The step goes ahead, since the worker that started the Workflow already passed `authorize` at the start.
- **D.** The step asks the model whether the credit note looks reasonable, then continues if it agrees.

**5.** `authorize` denies a tool call. What should reach the model, and what should be recorded? *Choose one.*

- **A.** An exception that ends the run, so the model has no chance to try a different route around the rule.
- **B.** A tool result saying why in plain words, plus a recorded row for every deny and needs-approval.
- **C.** Nothing at all, given that telling the model why invites it to argue its way past the rule next time.
- **D.** A retry after a short wait, as most denials come from a stale cache of the contract.

**6.** To save time, a developer lets the bills worker email suppliers with the bookkeeper's personal email token. What should change? *Choose one.*

- **A.** Nothing; after all, the clerk asked for the email and the audit log will show that the clerk's token sent it.
- **B.** Use one shared admin token for every worker instead, so there is only a single key to rotate.
- **C.** Store the clerk's token in the manifest, so each version of the worker always has it to hand.
- **D.** Keep worker and person identities apart, and send as the worker with the scope its contract grants.

**7.** A team proposes using Managed Agents' permission policies as the only approval control, since the platform already has them. What is the better design? *Choose one.*

- **A.** Keep `authorize` as the control; runtime policies may add a layer but never replace it.
- **B.** Use the policies only, since a hosted platform's controls are audited and safer than code you write.
- **C.** Use the policies on Managed Agents and write `authorize` only for the open runtimes, which lack them.
- **D.** Drop both and rely on the golden set, which already tests every approval rule before release.

**8.** Which of these rules belongs in the Role Contract, enforced by `authorize`? *Choose one.*

- **A.** Write to suppliers in a tone that is polite but firm about late papers.
- **B.** Use good judgement when an invoice looks unusual compared with others.
- **C.** Payments to a supplier not on the approved list need the finance manager.
- **D.** Explain each decision so that a clerk who reads it can follow along.

**9.** Which tests should the contract tests for `role-manifest.ts` include? *Choose one.*

- **A.** Only valid examples, since a manifest with a mistake in it fails anyway when the worker starts up.
- **B.** A snapshot of the model's answers, so that any change to the schema shows up as a different reply.
- **C.** A check that the YAML is formatted correctly, given that Zod can't read a file with bad indentation.
- **D.** Invalid manifests too, such as one naming a tool the contract doesn't allow, or a missing budget.

**10.** Why does step 4 put the check in one `authorize` function, rather than a check written inside each tool? *Choose one.*

- **A.** One function gives one place to change a rule and one record of every decision, on every runtime.
- **B.** One function runs faster, as each separate check in a tool adds its own call to the database.
- **C.** One function lets the model see every rule at once, inside a single tool's description.
- **D.** One function is needed only on the open runtimes; after all, Claude's runtimes check their own tools.

**11.** What does a role manifest assemble that a Role Contract alone doesn't? *Choose one.*

- **A.** The client's signature, which the Role Contract leaves blank until go-live.
- **B.** One worker version: its contract, skills, memory set and runtime choice together.
- **C.** The worker's system prompt, written in full, with every rule spelled out in words.
- **D.** The billing plan for each company, so the worker can stop when a budget runs out.

**12.** A nightly job reconciles invoices with no person behind it. What should its tenant envelope carry in place of a `userId`? *Choose one.*

- **A.** The `userId` of whoever last approved an invoice for that company.
- **B.** No identity at all: a scheduled job runs outside any company's data.
- **C.** A service identity with the least scope the job needs, named in the audit log.
- **D.** The developer's own user ID, so failures can be traced back to a real person.

**13.** After step 4 moves every checkable rule into the contract, what is left of those rules in the system prompt? *Choose one.*

- **A.** Every rule stays in the prompt as well, so the model and the code agree on them.
- **B.** Nothing at all: the model doesn't need to know that limits exist.
- **C.** A summary of each rule, rewritten in friendlier words for the model to follow.
- **D.** One line saying the system refuses actions outside the contract.

**14.** Which case belongs in step 4's `authorize` eval suite? *Choose one.*

- **A.** A payment just above the limit, expecting a refusal and a recorded denial.
- **B.** A question about the weather, expecting a polite and short answer from the worker.
- **C.** A long invoice, expecting the worker to finish within the time budget.
- **D.** An invoice in Urdu, expecting the worker to translate it before replying.

**15.** Who signs the bills worker's Role Contract before it runs for a customer? *Choose one.*

- **A.** The developer who wrote `authorize`: they know what the code enforces.
- **B.** Claude, after checking that every rule in the contract has a passing test.
- **C.** The customer's person who owns that work, such as their finance manager.
- **D.** Ledger Desk's sales lead, who agreed the deal and its terms with the customer.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** A limit in a contract checked by code is the same on every runtime; a limit in a prompt is a request. (A) repetition is still a request, and models weigh it differently; (B) an adapter never adds a rule; a rule kept in adapters can differ or go missing on a swap; (D) tests catch a regression after the fact; they don't stop a payment at run time. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**2. A.** The model can't write the trusted context; a tenant in the arguments that differs from the trusted one is refused and recorded. (B) text in a conversation can be forged or injected, so it never decides the tenant; (C) any path that trusts the argument lets a crafted message switch companies; (D) matching a real company doesn't prove the caller belongs to it. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/)

**3. D.** The manifest names the contract by version, so the signed version stays on record and the change is visible. (A) the customer signed a version; an in-place edit changes what they signed under the same name; (B) that runs the new limit unenforced, which is the leak step 4 removes; (C) the limit then lives outside the contract, where the finance manager can't read or sign it. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/)

**4. B.** Delegating never adds authority (book 35.5): processes the worker starts are checked against its contract. (A) a service identity is for work with no person behind it, and it still runs with the least scope it needs; (C) a check at the start doesn't cover a different action later, and authority can change during a long run; (D) the model's opinion isn't authority, and governance stays outside the runtime. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**5. B.** The model can explain the refusal or ask for approval, and the record shows every refusal for audit. (A) the person gets no answer, and there is still no record of why the run stopped; (C) a silent failure leaves the model guessing; a rule enforced in code can't be argued with anyway; (D) a deny is a decision, not an error, and retrying it just repeats the refusal. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**6. D.** Three identities, never one (book 23.9): the worker acts as itself, and the clerk's token stays the clerk's. (A) the log then credits the clerk with every email the worker sends, including ones they never saw; (B) one admin key gives every worker far more than its contract allows; (C) a manifest is reviewed and versioned; a secret in it is a leak, and it is still the wrong identity. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/)

**7. A.** Governance lives outside the runtime (book 4.7), so swapping the runtime never weakens a rule. (B) the rule then disappears the day the worker moves to a runtime without those policies; (C) two enforcement paths drift apart, and a rule can hold on one runtime but not the other; (D) a test shows a rule held once; it doesn't stop an action at run time. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/)

**8. C.** It names an action, a condition and an approver, so code can check it; tone and judgement stay in prompts and skills. (A) tone needs a person's judgement; a script can't check it; (B) "unusual" and "good judgement" have no test a script could run; (D) whether an explanation is clear is judged by people, not code. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/)

**9. D.** A schema is only proved by what it rejects; invalid examples show the manifest can't assemble a worker the contract doesn't allow. (A) a manifest that parses but grants too much won't fail at startup unless a test makes sure of it; (B) model answers vary from run to run and say nothing about whether the schema is right; (C) the YAML parser reads the file; Zod checks its meaning, which is what needs the tests. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**10. A.** One check everywhere (book 35.5) keeps rules consistent and every decision auditable. (B) speed isn't the reason, and one function can make the same queries; (C) the model doesn't see `authorize` at all; it runs in code, outside the model's view; (D) a runtime's checks aren't your contract, and the same rule must hold on every runtime. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**11. B.** The contract says what the job is; the manifest pins everything one version runs with. (A) the contract carries its own signature; the manifest doesn't add it; (C) the manifest moves rules out of the prompt, not into it; (D) billing isn't what the manifest assembles. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**12. C.** Work with no person behind it runs as its own service identity, scoped and audited. (A) borrowing a person's identity gives the job their rights and hides who acted; (B) every piece of work carries the envelope; no identity means no checks; (D) a developer's identity has far more rights than a reconciliation needs. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/)

**13. D.** The model is told refusals will happen; the rules live where code enforces them. (A) two copies drift apart, and the prompt copy enforces nothing; (B) the model plans better when it knows refusals are possible; (C) a softer copy of each rule is still a second copy that can drift. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**14. A.** The suite tests the boundary that `authorize` enforces, at and around the limit. (B) off-topic handling isn't what `authorize` decides; (C) time budgets are measured elsewhere, not by `authorize`; (D) translation is a capability, not a permission. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**15. C.** The contract is the customer's decision about their work, so their owner of that work signs. (A) the developer builds to the contract but doesn't decide what the customer allows; (B) an AI can't take responsibility for what a company permits; (D) sales agrees the deal, not the limits on the customer's money. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/)

</details>

## Submission checklist

- [ ] The three schemas in `src/contracts/`, versioned and tested
- [ ] Your worker's Role Contract and manifest in `manifests/`, validated at startup
- [ ] `authorize` called before every tool and process start and inside each acting process step, with every refusal recorded
- [ ] No checkable rule left only in the system prompt (show the prompt diff in `NOTES.md`)
- [ ] **Tenant isolation:** the trusted context never comes from tool arguments, and a tenant mismatch test passes; the cross-tenant suite passes on `bricks-step-04`
- [ ] **Evals:** the `authorize` suite passes (every out-of-contract case refused and recorded, false refusals within your threshold), and the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-04-done` and pushed

## References

- Book: [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)

---

[← Step 3: The Observability Brick](../step-03-the-observability-brick/) · [Roadmap](../README.md#roadmap) · [Step 5: The Output Contract →](../step-05-the-output-contract/)
