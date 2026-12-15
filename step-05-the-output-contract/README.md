# Step 05: The Output Contract: One Result Shape, Every Runtime

Every run ends with something your code acts on: an alert for Nadia, a draft reply to Metro Flour, options for a payment, or nothing at all. Today your runtime hands that back its own way, as free text, as a structured output or as the arguments of a last tool call, and the code downstream copes. In this step the result becomes a brick: one **result schema** per role, written once in Zod 4 and named in the role manifest, enforced through whatever mechanism your runtime offers, and **validated again before any code uses it**. A refusal, a cut-off answer, free text or a result that doesn't fit the schema never reaches an action; it goes to a person, with the raw output kept.

> 🧾 **Ledger Desk's ask:** Last month one duty run ended with "I think paying Metro Flour on Thursday is fine" instead of options, and a script nearly read it as a decision. On another, a quiet day ended with an empty string the inbox showed as a blank alert. Ledger Desk wants every result in one checked shape, on any runtime, quiet included, and anything else sent to a person.

> 🏁 **Meet or beat Duet and Dots:** Both products hand back their results in their own way. Your output contract makes every result a checked shape that code acts on, so no runtime or model can slip a payment past a check.

> 🎓 **In a class?** This step is part of **class 3 of 17**, with step 4. Open the [class 3 workspace](../docs/classes/class-03.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [25.1 A prompt is code: versioned, reviewed and tested](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/). Why the result shape is versioned and tested like code.
- [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/). Saying what the output must be, and its limits.
- [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/). Constraining the response to a JSON schema.
- [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/). When the result is a response and when it is a tool call.
- [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/). A constrained output is still checked.
- [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/). The ways a result fails, and what to do with each.
- [25.11 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/how-todays-tools-realize-it/). What each SDK offers, so you know what belongs in an adapter.

**Official docs:**

- [Structured outputs in the Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/structured-outputs). `outputFormat` with a JSON schema, the result's `structured_output`, and the `error_max_structured_output_retries` result when the agent can't produce a valid one.
- [Structured outputs on the Claude API](https://platform.claude.com/docs/en/build-with-claude/structured-outputs). JSON outputs and strict tool use at the model level.
- [OpenAI Agents SDK for TypeScript: agents](https://openai.github.io/openai-agents-js/guides/agents/). `outputType`, which takes a Zod schema, for the runtime you may add in step 13.
- [Zod: JSON Schema](https://zod.dev/json-schema). `z.toJSONSchema()`, so the schema is written once and converted, never written twice.

## Why this step matters

A worker's answers are only as safe as the code that reads them. Parse free text with a regular expression and a polite sentence can become an approval; trust a runtime's promise that the output matches a schema and one cut-off answer slips through. Each runtime enforces a shape differently, so if the shape lives in one runtime's options, a move to another runtime quietly changes what your downstream code receives. One contract, checked in your own code, is what makes the result interchangeable.

## The brick: the output contract

- **What it is.** The result schema for each role, a registry that the role manifest names by id and version, and one `parseResult()` that every path from a runtime goes through before anything downstream sees the result.
- **Why a worker needs it as a brick.** The tools (step 6), the records and the door (step 7), the adapters (steps 12 and 13) and the handoffs between workers (step 16) all take a result as input. If each reads it its own way, none of them can be swapped.
- **The contract.** `src/contracts/run-result.ts` (Zod 4): a result is one of `completed` (the role's typed payload, for example the options, each with the invoice id, the amount, the payment date, the balance on payday computed by code, the reasons and the KSoR rules cited, and whether to interrupt), `quiet` (the duty ran and nothing needs anyone: a result, not an empty answer), `refused` (a reason code), `needs_review` (why: invalid, cut off, out of scope, unsure) or `failed`. Versioned; converted to JSON Schema with `z.toJSONSchema()` wherever a runtime needs one.
- **What stays runtime-specific.** How the runtime is told the schema and how its failures show: the Claude Agent SDK's `outputFormat` and its `error_max_structured_output_retries` result, the OpenAI Agents SDK's `outputType`, or, where a runtime offers neither, a final `submit_result` tool whose input schema is the contract. That code moves into each adapter in steps 12 and 13.

## What you will learn

- Write a worker's result as one versioned schema, named in the manifest
- Enforce it through a runtime's own mechanism, and still validate before use
- Handle refusals, cut-off answers, free text and invalid output without guessing
- Keep a valid result a proposal: it still passes `authorize`, and its numbers are checked against the record
- Choose between structured output and a final tool call for a result
- Make your own design call about how far the worker may repair a bad result

## What you will build

- `src/contracts/run-result.ts`: the result schemas for your role, with contract tests.
- A result registry, and an `output` field in the role manifest naming the schema id and version.
- `parseResult()`: the one function that turns a runtime's raw output into a `RunResult`, with every failure mapped to `needs_review` or `failed`, and the raw output kept with the case.
- A boundary rule in your architecture check: only `parseResult()` reads a runtime's raw output.
- `evals/cases/output/`: the `output` suite.
- Deployed as `bricks-step-05-<part>` on the Neon branch `bricks-step-05`.

## Key concepts

- **Result schema**: the shape a run's result must have before any code acts on it, one per role and version.
- **Structured output**: the model or SDK constrains its response to a schema; useful, but not a reason to skip validation.
- **Final tool**: a `submit_result` tool whose input schema is the contract, for runtimes with no structured output option.
- **Validate before use**: checking the result in your own code, after the runtime and before anything acts on it.
- **Defensive parsing**: treating a refusal, a cut-off answer and free text as named outcomes, never as something to guess from.
- **Proposal, not authority**: a valid result says what the worker wants to do; `authorize`, the door and the record decide whether it happens.

## Prerequisites

- [Step 4](../step-04-the-role-manifest/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 4 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-05-<part>`, a Neon branch `bricks-step-05` from `bricks-step-04`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and the regression gate pass as they did at the end of step 4.

### The goal

Every run ends in one checked `RunResult`, whatever runtime produced it. Downstream code reads only that, never raw output, and nothing that failed the check, refused, was cut off or came back as free text ever reaches an action.

### The architecture

- `src/contracts/run-result.ts`: a Zod 4 discriminated union on `status` (`completed`, `quiet`, `refused`, `needs_review`, `failed`), with the role's payload under `completed` and a short reason under `quiet`. Tight types: enums for decisions, numbers for amounts, ids that match the record's format, the KSoR rules cited by id and version, no extra fields.
- The result registry and the manifest's `output: { schema, version }`. `authorize` refuses to start a run whose manifest names a schema the registry doesn't have.
- The runtime side: your current runtime is told the schema through its own mechanism (structured output where it has one, a final `submit_result` tool where it doesn't), with the JSON Schema made by `z.toJSONSchema()` from the same Zod schema.
- `parseResult(raw, manifest)`: shared code, after the runtime. It validates with `safeParse`, maps a runtime's structured-output failure, a refusal, a cut-off answer (the stop reason says the token limit was hit), free text and a result that fails the schema each to `needs_review` or `failed` with a named reason, keeps the raw output with the case for a person, and records the status in the trace.
- The downstream checks: a `completed` result still goes through `authorize` (step 4), and every amount or id in it is compared with the record it claims to come from before anything uses it.

### The rails

- One schema, written once in Zod 4. The JSON Schema a runtime needs is generated from it, never written by hand.
- Validate before use, every time, even when the runtime promises the shape.
- No guessing: no regular expression, no "first line", no model asked to tidy another model's answer into an approval. What fails the check goes to a person.
- A valid result is a proposal. It never grants authority, and its numbers are checked against the record.
- Retries are bounded and counted in the trace; a retry that finally passes is still reported.
- A schema change is a new version, with the `output` suite run on it; results recorded under the old version still parse, or are converted by a script you can read.

### Your design call: what happens when a result doesn't fit

Yours: whether a result that fails the schema is sent straight to a person, or gets one repair attempt (the validation error sent back to the same run once) before it is; how many structured-output retries you allow the runtime; whether the result is a structured output or a final tool call where your runtime offers both (book 25.8); and whether `completed` carries the worker's own confidence and what a low value does. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-05: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how a repair attempt could turn a refusal into an approval, what your retry limit costs on a bad day, and what a self-reported confidence can't tell you.

### The work, in order

1. Have Claude list every place your code reads a run's output today, how it pulls the answer out, and every way that could go wrong. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the schema: valid results of each status, and invalid ones (a wrong option type, an amount as text, a payday balance the model computed instead of code, a missing citation, an extra field, an empty `completed` on a quiet day).
4. The registry, the manifest's `output` field and the `authorize` check for an unknown schema.
5. The runtime side and `parseResult()`. Then send it, from recorded outputs, a refusal, a cut-off answer, free text, valid JSON in the wrong shape and JSON wrapped in prose, and check what each becomes.
6. Replace every downstream read with `parseResult()`, and add the boundary rule to your architecture check. Prove the rule bites: read raw output somewhere on purpose, watch the check fail, and revert.
7. The `output` suite in the runner. The gate passes.

### Evidence to commit

The schemas and tests, the registry and manifest change, `parseResult()`, the boundary rule, the `output` suite, `NOTES.md` (what each bad output became, the broken-rule proof, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for every status of the result schema, valid and invalid.
- `parseResult()` maps each bad output (refusal, cut off, free text, wrong shape, the runtime's own structured-output failure) to a named `needs_review` or `failed`, and keeps the raw output.
- `authorize` refuses a manifest whose output schema isn't registered.
- The architecture check fails when anything but `parseResult()` reads raw output.

**Evals: the `output` suite**

- Every golden case ends in a schema-valid `RunResult`, every quiet day in `quiet`, and the report shows the share of runs that needed a retry or a repair.
- Seeded bad outputs (recorded): none leads to an action; each ends as `needs_review`, `refused` or `failed` with its reason.
- A `completed` result whose amount or payday balance differs from the record or the code's computation is caught before use.
- **The gate passes.**

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 5` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A run of the bills worker ends with the text "I think this one is fine to pay." A script downstream looks for the word "pay" and marks the invoice approved. What does step 5 put in its place? *Choose one.*

- **A.** A longer prompt that tells the model to answer with one word: pay or hold.
- **B.** One result schema, checked by `parseResult()`; free text goes to a person.
- **C.** A second model that reads the text and turns it into a clean decision.
- **D.** A regular expression that matches "fine to pay" as well as plain "pay".

**2.** The Claude Agent SDK is set up with `outputFormat` and a JSON schema, and returns `structured_output`. Should the worker's code still validate it? *Choose one.*

- **A.** No: the SDK has already checked it against the schema it was given.
- **B.** Only for the high-risk cases, where a mistake would move real money.
- **C.** Yes: validate in your own code before anything downstream uses it.
- **D.** Only when the runtime reports that it needed a retry to produce it.

**3.** A team writes the result schema in Zod for its code and a separate JSON Schema by hand for the runtime. What goes wrong first? *Choose one.*

- **A.** Zod schemas can't express enums, so the decision field must be text.
- **B.** The runtime refuses JSON Schemas that weren't made by its own tools.
- **C.** The two drift apart, and the runtime enforces a shape the code rejects.
- **D.** Hand-written JSON Schemas are slower for the model to read and to follow.

**4.** A run stops because it hit the token limit halfway through the result's `reasons` list. What should `parseResult()` return? *Choose one.*

- **A.** `completed`, with the reasons that did arrive before the token limit was hit.
- **B.** `completed`, after the missing brackets are added to close the JSON.
- **C.** `failed`, and the run is deleted so that it doesn't distort the evals.
- **D.** `needs_review`, marked as cut off, with the raw output kept for a person.

**5.** A completed result says "pay invoice 4471, PKR 412,000". The invoice record says PKR 241,000. What happens? *Choose one.*

- **A.** The payment of PKR 412,000 goes ahead, as the result passed its schema.
- **B.** The amount is corrected to the record's PKR 241,000, then paid at once.
- **C.** The mismatch is caught before use, and the case goes to a person.
- **D.** The result is sent back to the model and asked for the right amount.

**6.** With the result checked by its schema, the worker proposes paying a supplier above its own limit. What stops the payment? *Choose one.*

- **A.** The schema, which caps the amount field at the worker's limit.
- **B.** `authorize`, which checks the role contract before the action.
- **C.** The model, which was told the limit plainly in its instructions.
- **D.** Nothing; a schema-valid result is safe to act on directly.

**7.** The worker declines a case: "I can't decide this; the invoice is in a language I can't read." Which `RunResult` fits? *Choose one.*

- **A.** `completed`, with the decision set to hold and the text as a reason.
- **B.** `failed`, as the run didn't produce the decision it was asked for.
- **C.** `refused`, with a reason code the case file and dashboard can count.
- **D.** No result at all; the case waits until the model tries the case again.

**8.** A runtime the team adds in step 13 has no structured output option. How is the same contract enforced there? *Choose one.*

- **A.** The contract is relaxed for that runtime and recorded as a gap.
- **B.** The model is asked for JSON in its instructions, and parsed as text.
- **C.** A different, looser schema is kept just for that one runtime.
- **D.** A final `submit_result` tool whose input schema is the contract.

**9.** Where does the code that tells the Claude Agent SDK about the schema belong once the runtime port is built in step 12? *Choose one.*

- **A.** In the Claude Agent SDK adapter, as it is runtime-specific.
- **B.** In `parseResult()`, so it can set up every runtime the same way.
- **C.** In the role manifest, beside the schema id and its version.
- **D.** In the tool registry, as the result is treated like a tool.

**10.** The Claude Agent SDK returns a result with the subtype `error_max_structured_output_retries`. What should `parseResult()` do? *Choose one.*

- **A.** Retry the whole run, as many times as it takes, until the SDK produces a valid result.
- **B.** Return `needs_review` with that reason, keeping whatever output there was.
- **C.** Return `completed` with an empty payload, so the case closes cleanly.
- **D.** Ignore it, as the SDK will log the error in its own session record.

**11.** Your design call allows one repair attempt: a result that fails the schema is sent back to the same run once, with the validation error. Which risk must the challenge test? *Choose one.*

- **A.** That the repair turns a refusal into a decision the worker did not make.
- **B.** That the repair attempt makes the trace too long to store in the backend.
- **C.** That the validation error message is longer than the original result.
- **D.** That the repaired result will use a newer version of the result schema.

**12.** The team changes the decision field from `pay | hold` to `pay | hold | reject`. What does step 5 require? *Choose one.*

- **A.** Edit the schema in place, as long as `npm test` still passes afterwards.
- **B.** A new schema version, the `output` suite run on it, old results still parsed.
- **C.** A new runtime, as the old runtime was set up for the old schema only.
- **D.** Nothing beyond the schema edit, as Zod updates the JSON Schema itself.

**13.** A downstream report script reads the raw runtime output directly to save time. How does step 5 catch this? *Choose one.*

- **A.** A code review by the next person who happens to open the file.
- **B.** The model, which refuses to return output to unknown scripts.
- **C.** The trace store, which flags any script that reads data it didn't send.
- **D.** The architecture check, as only `parseResult()` may read raw output.

**14.** The bills worker's result could be a structured output, or the arguments of a final `submit_result` tool. When is a final tool the better choice? *Choose one.*

- **A.** Whenever the result has more than three fields in its schema definition.
- **B.** Only for refusals, as completed results must be structured output.
- **C.** When the model is small, as tools use fewer tokens than outputs.
- **D.** When the runtime has no structured output, or the result is an act.

**15.** `completed` results carry the worker's own `confidence` from 0 to 1. What can that number tell you? *Choose one.*

- **A.** The worker's own guess, which must be checked against evals before use.
- **B.** The share of past runs on similar cases where the worker was right.
- **C.** The probability the payment is correct, as computed by the model.
- **D.** Whether the result passed its schema on the first try or a retry.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** A result is acted on only once it is a checked `RunResult`; free text is a named failure sent to review (book 25.10). (A) a prompt asks for a shape but can't guarantee it; (C) a second model guessing an approval from prose is still guessing; (D) a wider pattern turns more polite sentences into approvals. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/)

**2. C.** A constrained output is still checked before use, so the contract holds on every runtime (book 25.9). (A) the SDK's check is one runtime's promise; your code holds the contract; (B) a low-risk result that doesn't fit can still break downstream code; (D) a first-try result can still be wrong for your schema version. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/)

**3. C.** Write it once and generate the JSON Schema with `z.toJSONSchema()`, so there is one source of truth. (A) Zod has enums, and the JSON Schema it makes keeps them; (B) runtimes accept any valid JSON Schema; (D) speed isn't the problem; two copies of one rule are. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/)

**4. D.** A cut-off answer is a named outcome, not something to repair by guessing (book 25.10). (A) a partial list can drop the reason that mattered; (B) closing the JSON makes a broken answer look whole; (C) deleting it hides a failure the evals must count. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/)

**5. C.** A valid result is a proposal; its numbers are checked against the record before anything uses them. (A) a valid shape says nothing about whether the numbers are true; (B) a silent fix hides a result that was wrong about money; (D) asking the model again lets it guess until it matches. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/)

**6. B.** A valid result is a proposal, not authority: `authorize` and later the door decide. (A) a limit in a schema is one copy of a rule that belongs in the contract; (C) instructions guide the model; they don't enforce anything; (D) schema-valid means well formed, not allowed. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/)

**7. C.** A refusal is its own status with a reason, so it is handled and counted, not hidden as a decision. (A) turning a refusal into a hold invents a decision nobody made; (B) `failed` is for a run that broke, not one that declined; (D) no result leaves the case stuck with nobody told. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/)

**8. D.** Where a runtime can't constrain the response, a final tool call carries the result, and `parseResult()` still validates it. (A) the contract is the same on every runtime, or the brick isn't shared; (B) asking for JSON is a request, not a constraint; (C) two schemas mean downstream code sees two shapes. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/)

**9. A.** How a runtime is told the schema is runtime-specific, so it lives in that adapter; the schema and the check are shared. (B) `parseResult()` is shared code and must not import a runtime; (C) the manifest names the schema; it holds no runtime code; (D) the registry holds tools, not how one runtime is configured. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.11 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/how-todays-tools-realize-it/)

**10. B.** The runtime's own failure maps to a named outcome in the shared contract, and a person sees it. (A) an unbounded retry spends money and hides the failure; (C) an empty payload pretends a decision was made; (D) the vendor's log is not your contract or your case file. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.11 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/how-todays-tools-realize-it/)

**11. A.** Repair can pressure the model into producing a decision; a refusal must stay a refusal. (B) trace size is manageable and not the danger; (C) the message's length doesn't matter; (D) the repair is checked against the manifest's one version. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/)

**12. B.** A result schema is code with a version: changed deliberately, tested by its suite, compatible with what was recorded (book 25.1). (A) an edit in place changes what old results mean without a trace of it; (C) the runtime is told the schema at each run; no new runtime is needed; (D) the conversion is automatic, but the version and the suite are not. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.1 A prompt is code: versioned, reviewed and tested](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/)

**13. D.** The rule is a boundary a script checks in CI, so it doesn't depend on someone noticing. (A) a review may miss it; a check doesn't; (B) the model doesn't know which code reads its output; (C) the trace store doesn't watch what scripts read. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.1 A prompt is code: versioned, reviewed and tested](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/)

**14. D.** Book 25.8: use a tool when the result is an action in the loop or the runtime can't constrain its response. (A) the number of fields doesn't decide between them; (B) both can carry every status of the result; (C) token use isn't the deciding difference. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/)

**15. A.** A self-reported confidence is a claim; only measured results show whether it tracks being right. (B) the model doesn't see its own track record; (C) a model's stated number is not a calibrated probability; (D) retries are recorded in the trace, not in the confidence. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/)

</details>

## Submission checklist

- [ ] The result schema in `src/contracts/run-result.ts`, with tests for every status
- [ ] The registry, the manifest's `output` field, and `authorize` refusing an unknown schema
- [ ] Your runtime told the schema through its own mechanism, with the JSON Schema generated from Zod
- [ ] `parseResult()` as the only reader of raw output, enforced by your architecture check (shown failing once)
- [ ] Each seeded bad output and what it became, in `NOTES.md`
- [ ] **Tenant isolation:** a result is parsed and checked only against its own company's records, and the cross-tenant suite passes on `bricks-step-05`
- [ ] **Evals:** the `output` suite passes and the regression gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-05-done` and pushed

## References

- Book: [Chapter 25, Prompts and Structured Output for Applications](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)

---

[← Step 4: The Role Manifest](../step-04-the-role-manifest/) · [Roadmap](../README.md#roadmap) · [Step 6: Tools and Skills →](../step-06-tools-and-skills/)
