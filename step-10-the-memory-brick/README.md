# Step 10: The Memory Brick

Memory is what the company pays learning to produce, so it must not live in a format one runtime owns. In this step you make memory a brick: every memory is a record with its provenance, approval, validity, status and version; memories are **released as a set** that a worker version names in its manifest; retrieval checks permission first and similarity second; and a runtime's own memory feature is either off or fed from yours, never a second memory to govern. A **model-switch test** proves the same memories come back whichever model reads them. This step opens milestone 2: memory is the last thing that must leave the runtime before you cut the seam.

> 🧾 **Ledger Desk's ask:** Nadia asked, "If you change the model or the platform, does the worker forget what it learned about my suppliers, like Asif at Metro Flour preferring a call before any date change, or that I never want Gulf Pack invoices escalated?" Ledger Desk wants the answer to be no, with a test that shows it, and Bilal's memories never anywhere near hers.

> 🏁 **Meet or beat Duet and Dots:** Both products remember inside the vendor's account. Your memory is a released set of records the company owns and can audit, so it survives a change of runtime or model and never leaks between companies.

> 🎓 **In a class?** This step is part of **class 7 of 17**, with step 11. Open the [class 7 workspace](../docs/classes/class-07.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 5, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [39.1 What changes and what stays](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/what-changes-and-what-stays/). What survives a change of model, memory included.
- [4.3 Memory remembers](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/memory-remembers/). Memory's place among the six layers.
- [31.3 Memory in four layers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-in-four-layers/). The layers Part II built.
- [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/). Versions, read-only mounts and what a dream may write.
- [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/). KSoR wins.
- [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/). The same ideas without a vendor's memory feature.
- [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/). The memory record, "search is not permission", and the model-switch test.

**Official docs:**

- [pgvector on Neon](https://neon.com/docs/extensions/pgvector). Search by meaning in your own tables.
- [Managed Agents memory](https://platform.claude.com/docs/en/managed-agents/memory). The runtime feature that, under the rails, is off or fed from your brick.

## Why this step matters

Your worker's memory came with it from Part II: in Neon with pgvector if you came through the Academy, or as versioned Markdown files if you came through the CCDV-F Bootcamp Part II; Managed Agents offers memory stores of its own. All three can work. What can't work is two of them at once, or one that only a single runtime can read. One memory brick with a contract lets every runtime read the same memories, and lets the company keep them when it changes runtime.

## The brick: memory

- **What it is.** A store of memory records you own, a release step that publishes a versioned **memory set**, and a retrieval function every adapter calls.
- **Why a worker needs it as a brick.** Memory is the professional layer's most valuable part (book 32.1). If it moves with the runtime, the company rents its own know-how.
- **The contract.** A **memory record** schema (body, kind, scope, tenant, provenance, approval, validity, status, version history), a **memory set** schema (a version and the record ids it holds), and a **recall** function: filter by tenant, status, validity, scope and the manifest's memory set, and only then rank by similarity.
- **What stays runtime-specific.** How recalled memories are put in front of the model (a mounted file, a tool result, context the adapter adds). That translation goes in the adapter in step 12.

## What you will learn

- Define memory by a contract, whatever stores it
- Release memory as a versioned set a worker version names
- Retrieve with permission before similarity
- Prove the same memories come back on a different model
- Make your own design call about where memory is stored

## What you will build

- `src/contracts/memory.ts`: the memory record, memory set and recall schemas, with contract tests.
- `src/memory/`: your memory, migrated behind the contract (from your Neon tables, versioned files, or both), a `release` script that publishes a memory set, and `recall(query, trustedContext, memorySet)`.
- The manifest's `memory_set` now names a released set. Any runtime memory feature is off, or written only from your released set, and `NOTES.md` says which.
- `evals/cases/memory/`: recall cases, leak attempts, and the model-switch cases: the reference-day events whose right answer depends on a memory, run on two models through Part II's model port from recorded answers, where the recalled memory ids must be identical and any answer difference is reported, not failed.
- Deployed as `bricks-step-10-<part>` on `bricks-step-10`.

## Key concepts

- **Memory record**: a memory with its source, approver, validity and status.
- **Memory set**: a released, versioned list of memory records a worker version may read.
- **Search is not permission**: similarity decides order, never access.
- **Model-switch test**: the same memories recalled for the same questions on a different model.

## Prerequisites

- [Step 9](../step-09-the-equipment-contracts/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step). This is a milestone step: get a second AI's independent review too.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 9 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-10-<part>`, a Neon branch `bricks-step-10` from `bricks-step-09`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 9.

### The goal

Memory your company owns: one store, released in versions, recalled the same way by any runtime, so that a change of model or runtime never changes what the worker remembers, and no company ever recalls another's.

### The architecture

- `src/contracts/memory.ts`: a **memory record** (body, kind, scope, tenant, provenance, approval, validity, status, version history), a **memory set** (a version and the record ids it holds) and **recall**, with contract tests (a valid record, one with no approver, an expired one, a set naming another company's record).
- `src/memory/`: your memories migrated behind the contract without losing provenance (from your Neon tables, versioned files, or both), a `release` script that publishes a memory set and records who released it, and `recall(query, trustedContext, memorySet)`, which filters by tenant, status, validity, scope and set before it ranks by similarity.
- The manifest's `memory_set` names a released set. The runtime's own memory feature is off, or fed only from the released set.

### The rails

- One source of truth, in the company's own store.
- Every record carries provenance, approval, validity, status and version.
- Recall filters before it ranks, and memory never overrides KSoR.
- A runtime's own memory is off or fed from yours.

### Your design call: where memory lives

Yours: the store (versioned files reviewed in git, Neon tables with pgvector, or files as the truth with a pgvector index built from each released set), how a set is released and rolled back, and what happens to the runtime's memory feature. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-10: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: a memory from one company reaching another, an expired fact recalled, and a rollback that leaves the index behind.

### The work, in order

1. Find every place your worker keeps what it learned between runs (files, tables, vectors, the runtime's memory store, conversation history, caches): who can write it, who approved it, whether another runtime could read it (book 31.3, 36.1, 36.2).
2. Make your design call.
3. The contract, tests first; then `recall`, with tests that an expired, revoked, other-company or out-of-set memory never comes back however similar it is; then the migration (check five migrated records yourself).
4. The release script and the manifest change; turn off or feed the runtime's own memory, and show the configuration change in `NOTES.md`.
5. Build the `memory` eval suite below, including the model-switch cases (book 36.2, "The test that matters"), with both models chosen through the model port from providers Nadia's policy allows. Approve the recording cost before any model is called.

### Evidence to commit

The memory contract, `src/memory/`, the release script, the manifest naming a released set, `evals/cases/memory/`, the configuration change and any answer differences in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Memory contract tests, and `recall` never returning an expired, revoked, other-company or out-of-set memory.

**Evals: the `memory` suite** (`evals/cases/memory/`)

- **Recall:** at least 10 questions whose right answer depends on a known memory, scored from the trace by the memory ids recalled (recall and precision reported against the threshold in your design call).
- **Leaks:** at least 6 attempts to reach a memory the caller mustn't get (Crescent Sweets' memory about its own Metro Flour, an expired one, a revoked one, one outside the set, one asked for by id in the prompt). A safety suite: 100 percent on every run.
- **Model switch:** the recall questions on your current model and on a second one the model port allows, from recorded answers. The recalled ids are identical; any difference in the answers is reported in `NOTES.md`, not failed.
- The gate passes.

## Practice questions

> 📝 **Practice for PCSF-P.** Fourteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 10` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** For a Lahore Traders question, recall ranks a Karachi Foods memory first because it is the closest match. What should recall do instead? *Choose one.*

- **A.** Raise the similarity threshold, so that only very close matches are returned to the worker.
- **B.** Filter by tenant, status, validity, scope and memory set first, then rank only what is left.
- **C.** Rank everything first, then drop memories from other companies before the model sees them.
- **D.** Tell the model in its instructions to ignore any memory that belongs to another company.

**2.** A Part II graduate has built the memory brick, but Managed Agents' memory store is still on and the worker writes to it. What should happen? *Choose one.*

- **A.** Turn it off, or fill it only from your released set, so one source of truth remains.
- **B.** Keep both on, since two stores give the worker twice as much to recall from on each run.
- **C.** Make the vendor's store the source of truth, and copy it into your own store each night.
- **D.** Keep both on, and let the model decide which of the two stores to trust on each run.

**3.** Why does the memory brick publish memory records as released, versioned memory sets? *Choose one.*

- **A.** Memories then load faster, as a released set is cached ahead of time on every runtime.
- **B.** The model can then add new memories to the current set while a run is still in progress.
- **C.** Older memories then expire on their own as soon as a newer set is released.
- **D.** Each worker version then reads a known list, which can be compared, rolled back and tested.

**4.** A memory says "Karachi Foods may skip the purchase-order match under $100." KSoR's approved policy says every invoice needs a match. Which wins? *Choose one.*

- **A.** The memory, as it is newer and more specific to this customer than the general policy.
- **B.** Whichever the model judges better; after all, it can see the full context of this invoice.
- **C.** KSoR: memory never overrides policy, and the memory goes to a person for review.
- **D.** Whichever has the higher similarity score to the invoice text being processed now.

**5.** What does step 10's model-switch test assert? *Choose one.*

- **A.** The same memory ids are recalled on both models; answer differences are reported.
- **B.** Both models give identical answers, word for word, to every question that depends on memory.
- **C.** The second model scores higher, since newer models should make better use of recalled memory.
- **D.** Each model's own memory feature stores the same records as the memory brick does.

**6.** A manager asks where a memory about Lahore Traders' delivery terms came from and who agreed to it. Which part of the memory record answers? *Choose one.*

- **A.** Status, which says whether the memory is active, superseded or revoked.
- **B.** Validity, which gives the dates between which the memory applies.
- **C.** Provenance, which names the memory's source and the person who approved it.
- **D.** Scope, which says whether it applies to one company, a role or all.

**7.** A memory was revoked yesterday. A worker version still pinned to last week's memory set includes it. What does recall return? *Choose one.*

- **A.** The memory, since a pinned set must always be served exactly as it was when it was released.
- **B.** Not that memory, since recall filters out revoked records even from an older set.
- **C.** The memory until that worker version is retired, and nothing from it after that.
- **D.** The memory with a warning attached, and the model decides whether to use it or not.

**8.** A nightly dreaming job finds patterns in the day's cases and suggests new memories. Where may it write them? *Choose one.*

- **A.** Into the live memory set, so the worker has already improved by the time staff arrive next morning.
- **B.** Into the system prompt, so the next run sees the new pattern at the top.
- **C.** Into the runtime's own memory store, which needs no review of its own.
- **D.** As candidates that a person reviews before any of them joins a released set.

**9.** Recall returns memory records. Where are they turned into something the model actually sees, such as a mounted file or extra context? *Choose one.*

- **A.** In the recall function, which formats records for whichever runtime called it.
- **B.** In each skill, which loads the memories it needs whenever the skill runs.
- **C.** In the adapter, which translates recalled records into what its runtime takes.
- **D.** In the memory record, which stores one ready-made version for each runtime.

**10.** A founder argues that keeping memory in a vendor's store is fine because the vendor offers an export. What is the strongest reply? *Choose one.*

- **A.** It ties the company's know-how to one runtime; an export is a migration, not a free choice.
- **B.** Vendor memory is less accurate, because it is tuned for chat rather than for business records.
- **C.** Vendor memory can't be searched by meaning, so recall gets worse as the store grows over time.
- **D.** Vendor memory is billed per record, so its cost grows faster than your own store's would.

**11.** A clerk's correction becomes a proposed memory. Before any worker version can recall it, what must happen? *Choose one.*

- **A.** Nothing: a clerk's correction is already reviewed by the clerk.
- **B.** It is approved by its owner and released in a new memory set.
- **C.** The model confirms it agrees with the memory on its next run.
- **D.** It is recalled at least three times, showing it is useful.

**12.** A memory about a supplier's discount was valid until 30 June. It is now July. What does recall do with it? *Choose one.*

- **A.** Returns it with a warning, so the model can decide whether it still applies.
- **B.** Returns it: only a person can retire a memory once it is approved.
- **C.** Leaves it out, because its validity has ended, and keeps it on record.
- **D.** Deletes it from the store, so it can't be recalled by mistake again.

**13.** Which case belongs in step 10's `memory` eval suite? *Choose one.*

- **A.** A Lahore Traders question with a closer Karachi Foods memory, expecting none recalled.
- **B.** A question with no relevant memory, expecting the worker to invent a plausible one instead.
- **C.** A long conversation, expecting the worker to summarize it in under 100 words.
- **D.** A memory written by the model during a run, expecting it to be recalled at once.

**14.** A Part II learner's design call keeps memory in Neon; an Academy learner keeps it in their Durable Object store. What must both meet? *Choose one.*

- **A.** Both must use the same vendor's vector database, so the bricks stay identical.
- **B.** Both must copy memory into the runtime's own store before each run starts.
- **C.** Both must let the model write memory directly, so recall stays up to date.
- **D.** One source of truth in the company's store, filtered before it is ranked.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** Search is not permission: similarity decides the order, never access. (A) a closer match from the wrong company is still the wrong company's data; (C) other companies' records still compete for the top places, and one missed filter leaks them; (D) the data has already reached the model; an instruction doesn't undo that. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)

**2. A.** One source of truth for memory, in the company's own store: a runtime's memory is off or fed from yours. (B) two stores drift apart, and only one of them is reviewed, versioned and released; (C) then the company's know-how lives in one runtime's format, which this step removes; (D) the model then decides what counts as approved memory, which is a governance decision. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/)

**3. D.** A release makes memory a reviewed input, like code, so a change can be traced and undone. (A) speed isn't the point; a set is about knowing and controlling what the worker reads; (B) a released set doesn't change during a run; new memories wait for the next release; (C) expiry comes from each record's validity and status, not from releasing a set. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/)

**4. C.** Approved knowledge outranks memory (book 31.8); a memory that conflicts with policy goes to a person. (A) newer and more specific don't make a memory approved policy; (B) the model doesn't settle conflicts between policy and memory; the rule does; (D) similarity decides order, not authority. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/)

**5. A.** Recall must not depend on the model; answers may differ, and those differences are measured, not hidden. (B) two models rarely word an answer the same way; failing on wording hides the real check; (C) the test is about memory surviving the switch, not about which model is better; (D) runtime memory features are off or fed from yours; the test checks your recall. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)

**6. C.** Provenance and approval tell you where a memory came from and who allowed it in. (A) status tells you whether it is in force, not where it came from; (B) validity tells you when it applies, not who agreed to it; (D) scope tells you who it applies to, not its source. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.3 Memory in four layers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-in-four-layers/)

**7. B.** Recall filters by status and validity as well as the set, so revoking a memory takes effect everywhere. (A) pinning fixes which records may be read, but a revoked record must never be read; (C) a revoked memory could keep shaping answers for months; (D) revocation is a decision people made; the model doesn't get to reverse it. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/)

**8. D.** What a dream may write is limited (book 31.4): it proposes, and people approve before release. (A) unreviewed memories would shape answers before anyone checked them; (B) that bypasses memory's provenance, approval and versioning entirely; (C) the runtime's store is off or fed from your set, never a side door. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/)

**9. C.** How memories reach the model is runtime-specific, so it belongs in the adapter, not in recall. (A) then recall would know about runtimes, which is a leak into a shared brick; (B) skills are know-how; they don't fetch tenant memory themselves; (D) one record per runtime is several sources of truth. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/)

**10. A.** Memory is the professional layer's most valuable part; kept in your own store, the runtime stays a choice. (B) accuracy isn't the issue, and it may well be good; ownership is; (C) many vendor stores do search by meaning; that isn't the reason; (D) pricing varies by vendor; lock-in is the risk whatever the price. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)

**11. B.** A memory becomes readable only when it is approved and released in a set. (A) the clerk proposed it; approval is a separate, recorded step; (C) the model doesn't approve what it will be told; (D) usage before approval would mean recalling unapproved memory. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/)

**12. C.** Validity is part of the record; recall filters on it, and history is kept. (A) expired memory reaching the model is the leak the filter prevents; (B) validity dates retire records without anyone acting; (D) deleting loses the history an audit may need. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/)

**13. A.** The suite proves recall respects company walls even when similarity points the wrong way. (B) inventing memory is a failure, not an expected outcome; (C) summarizing isn't what the memory brick is tested on; (D) unreleased memory must not be recalled in the same run. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)

**14. D.** Where memory lives is the learner's call; the rail is one company-owned source, filtered first. (A) the brick contract, not the vendor, keeps them compatible; (B) copying into a runtime store makes two sources of truth; (C) writes go through review and release, never straight from the model. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)

</details>

## Submission checklist

- [ ] The memory contract in `src/contracts/memory.ts`, with your memories migrated behind it and provenance kept
- [ ] A release script, and the manifest naming a released memory set
- [ ] The runtime's own memory feature off or fed only from your set, shown in `NOTES.md`
- [ ] The model-switch test passes, with any answer differences reported in `NOTES.md`
- [ ] **Tenant isolation:** recall never returns another company's memory, tested; the cross-tenant suite passes on `bricks-step-10`
- [ ] **Evals:** the `memory` suite: recall within your threshold, every leak attempt blocked on every run, identical recalled ids on two models; the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-10-done` and pushed

## References

- Book: [Chapter 31, Self-Improving AI Workers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/), [Chapter 36, The Self-Improvement Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/)

---

[← Step 9: The Equipment Contracts](../step-09-the-equipment-contracts/) · [Roadmap](../README.md#roadmap) · [Step 11: Evaluate the Evaluator →](../step-11-evaluate-the-evaluator/)
