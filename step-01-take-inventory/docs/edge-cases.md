# Edge cases: the map of the moat

An edge case is a real situation your expert has seen that generic software gets wrong and your expert gets right. The suite in `test/edge-cases/` is what a copycat does not have: it grows every time a new case appears, and each failed case is a hole in the moat to fix.

## Where cases come from

1. **The expert**, in sessions: a supplier's credit note that reverses last month's invoice, a market stall's cash takings that need a different close, a bank feed that duplicates refunds. Rough notes are taken **outside the repo**.
2. **The work itself**: a reviewer correction, an owner's complaint, a close that went wrong. Every one is a candidate.

Notes never carry a real person's name, phone, email or a customer's records. Anonymize before anything touches the repo (`docs/privacy-and-evidence.md` in the academy).

## How to add one

1. Copy the shape from `test/edge-cases/harness.ts` (`EdgeCase`) into `test/edge-cases/cases.ts`.
2. Write:
   - `id`: short and stable, `ec-<topic>-<n>`.
   - `scenario`: one or two sentences, anonymized, with synthetic data only.
   - `input`: the synthetic input the worker sees.
   - `expected`: **the expert's answer**, verbatim in meaning. Never the model's answer, never your own guess.
   - `whyGenericFails`: one line: why a generic competitor would get it wrong.
   - `source`: where it came from (the expert, the date, the step or evidence file - no personal details).
3. Have the expert confirm `expected`. An unconfirmed case is not in the suite.
4. Run `node --experimental-strip-types evals/edge-cases/record.ts` (needs `GROQ_API_KEY` in `.dev.vars`, never printed or committed). It runs the worker and a plain model on every case, has a judge model (different from the worker's) decide pass/fail against the expert's answer, and writes `test/edge-cases/recorded.ts`. CI never needs a key: it replays that file.
5. Run `npx vitest run test/edge-cases`. A failed case is either a bug to fix or a rule to add to the KSoR - never a case to weaken. `KNOWN_WORKER_FAILURES` in the runner lists today's open failures: a fix removes one, a regression adds one, and either way the test says so.

## What counts as done

- At least twenty confirmed cases, all in CI.
- A real bookkeeper has reviewed the cases (not the expert who wrote them): the first review is recorded in `venture/docs/munshi-review-2026-12-10.md`.
- The comparison table (`worker` vs `plain model`) printed on every run: the plain model should fail the cases the worker passes. If both pass, the case is not an edge case yet; if both fail, it is a gap.
- Every case the worker failed has a KSoR document or skill addition (approved by the expert) naming the document and version it encodes.

## Growth

Each new real case is one entry; nothing is deleted. When a case stops being hard (the worker and a plain model both pass it), keep it and mark `hardened: true` - it is a record that the moat moved.
