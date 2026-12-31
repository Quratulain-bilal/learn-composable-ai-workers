# Learning rules — written 2026-12-10, before the first dream

These rules are the contract between the dreaming loop and the expert. The
pass bar in section 5 was written before any candidate existed and must not
be changed after a candidate is seen. Mirrored as constants in
`src/learning/rules.ts`; if the two disagree, the file is wrong, not the code.

## 1. What counts as evidence for a lesson

- A lesson needs **at least 3 independent finished assignments**
  (`MIN_INDEPENDENT_ASSIGNMENTS` = 3): distinct assignment IDs, ideally from
  different periods, that show the same pattern.
- Each of those assignments must carry a **person's action** — accepted or
  corrected. One assignment is one observation, never a lesson.
- The dream proposes; it never decides. Every candidate cites the exact
  experience IDs it came from (provenance).

## 2. Sources that may never become a lesson alone

- Customer documents and supplier text (`kind: "customer-document"`).
- A single run's model output with no person attached.
- Another company's experience — ever.
- Text from a document with no assignment-run behind it.

A candidate whose evidence is all document text is **rejected before the
gate**. At least one `assignment-run` experience with a person's action is
required.

## 3. Scopes

- `company` (default): visible only to the company it came from.
- `shared`: visible to every company — **only after explicit approval**
  recorded with approver and timestamp. Nothing is shared by default.
- Search always filters by company (or shared-after-approval) **before**
  similarity scoring, so the closest lesson in the store can never be
  another company's.

## 4. Writing to memory

- The dream writes **candidates only** (`lesson_candidates` table). It has
  no path to memory; a test proves memory is byte-for-byte unchanged after
  a dream.
- A candidate that passes the gate becomes `gate-passed` — still not memory.
  Only the **expert's approval** (the approve token in `src/learning/memory.ts`)
  admits a lesson, with provenance and version kept.
- The worker never approves its own procedure. A way of working that recurs
  across case files may be proposed as a **DRAFT** in `venture/ksor/drafts/`
  with its matter IDs as evidence; only documents `ksor build` admitted after
  the expert's approval reach the worker.

## 5. The gate's pass bar (fixed 2026-12-10, before the first dream)

Code checks first — all must pass, or the judge is never called:

1. Lesson text non-empty and at most 500 characters.
2. At least 3 independent assignments in the evidence, all belonging to
   this company and all existing in the experience table.
3. No evidence case appears in the held-out set: the gate evaluates on
   **held-out cases only**.
4. At least one evidence row is `assignment-run` (never document-only).
5. Scope is `company` or `shared`; version is a positive integer.

Then the model check:

- The judge model must be **different from the proposer model**. If they are
  equal the gate refuses to run.
- The judge scores the candidate against each held-out case, 0 to 1.
- **Pass:** average score ≥ 0.80 **and** no single case below 0.60.

A failed gate records the reasons on the candidate. A passed candidate waits
for the expert. Nothing in this gate writes memory.

## 6. The dream's model

Weekly per company, on the **cheapest model that passes the qualifying
eval** (recorded in `evals/`). The model choice is a setting (`DREAM_MODEL`),
not a rewrite; switching it reruns the qualifying eval first.
