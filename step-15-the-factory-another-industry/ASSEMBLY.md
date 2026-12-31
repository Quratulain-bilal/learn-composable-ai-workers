# ASSEMBLY: Shifa Physio Billing Desk

Status: Step A done. Build not started; waiting for answers to the questions below.
Submitted by: Zeeshan Shah

## 1. Where I started
- Listed the zip. `AGENTS.md` was not in it.
- Read `NOTES.md` and `CHOICE.md`, then the step `README.md`.
- The README links to files outside the zip. I read `AGENTS.md`, `docs/factory-case-pack.md` and parts of `docs/worker-bricks.md` from the public repo `panaversity/learn-composable-ai-workers` (commit 852ad3a). I first cloned `learn-ambient-ai-workers` by mistake and used nothing from it.
- Read `ARCHITECTURE.md`, then source, tests and existing YAML files, because the docs did not show enough about formats or how a worker is loaded.

## 2. What was built

| Item | State |
|---|---|
| Manifest | Not built |
| Role contract | Not built |
| Duties | Not built |
| Skills | Not built |
| Tools | Not built |
| Reference day and evals | Not built |
| This file | Written |

Reuse: nothing reused, changed or added yet. The intent is to reuse authorize, approvals and tenant isolation unchanged.

Check results: no typecheck, test or eval was run.

## 3. Where I got stuck (brick findings, from reading code, not yet proved by a run)

| # | Finding | Where |
|---|---|---|
| B1 | Contract and manifest are hardcoded to ledger-desk | `src/policy/contract.ts:22,41`; `src/tools/execute.ts:15` |
| B2 | Only the ledger-desk.result output schema is registered | `src/contracts/run-result.ts:18,123`; `src/contracts/authorize.ts:77` |
| B3 | The eval runner has a fixed suite list | `evals/run.eval.ts:49-52` |
| B4 | No data class for clinical notes | `src/contracts/role-contract.ts:17` |
| B5 | A duty test expects only the two Sunrise files in duties/ | `test/duties/registry.test.ts`, about lines 25-30 |
| B6 | The record door covers accounting, not claims or remittances | `src/dsor/port.ts:96` |

## 4. Where I was confused, and what I asked

All answers: pending.

- Shared code: Mujhe lag raha hai sirf nayi files banane se clinic worker nahi chalega, kuch purana code bhi badalna parega (B1–B6). Badal doon, ya pehle sirf likh kar bataun ke kahan masla hai? (README.md:91)
- Approval: Contract aur duties par sign kaun karega? Kya main draft bana doon aur aap Dr Ayesha ki jagah check kar lein? (README.md:93-94)
- Data: Mujhe restart wala event, sessions ki detail aur safety cases ke sahi jawab kahin nahi mile. Aap dein ge, ya main farzi data bana kar us par "not approved" likh doon? (README.md:51, factory-case-pack.md:27-36)
- Quiet day: Ek jagah likha hai kisi ko message nahi jana, doosri jagah hai roz 08:00 par brief. Us din brief bhejni hai ya nahi? (factory-case-pack.md:15,38)
- Dates: Ye 45 aur 60 din kis tareekh se ginne hain: session se, mahine ke end se, ya claim bhejne se? (factory-case-pack.md:11,18)
- Claim bhejna: Approve hone ke baad claim kaun bhejta hai? Kya koi banda khud bhej dega? (factory-case-pack.md:16)
- Kitna karna hai: README mein live eval, screen aur REUSE.md bhi hain. Deploy to nahi karna, lekin baaqi cheezein karni hain?
- Cases: Ek jagah 15 golden cases aur holdout likha hai, acceptance wale hisse mein nahi. Kis ko follow karun? (README.md:193 vs 119-131)
- Files: Zip mein jo docs nahi thin, woh maine public repo se parhi hain. Ye theek hai?

## 5. What was missing or unclear in the docs
- The step folder lacks AGENTS.md, the case pack and worker-bricks.md.
- No single guide shows the file formats or the order to create them in.
- `docs/worker-bricks.md:80` says assembling a worker means writing the manifest, but the code reads constants in `src/policy/contract.ts`.
- There are two duty formats: `src/contracts/duty.ts` and `src/duties/types.ts`.
- Manifest version naming differs: `README.md:49` shows `@1`, existing files use `@0.1.0`.
- The zip's `evals/report.md` shows 3 failing reference-day cases, while `README.md:73` requires a passing start.
- `package.json` needs Node 24 or later; this environment has Node 22.
- Case pack gaps and contradictions: see questions 3 to 6 in section 4.

## 6. Time taken

Left blank (Zeeshan did not report minutes).

## 8. Step B update (reported by Zeeshan Shah, integrated by agent)

Zeeshan reported these draft artifacts created:
- `manifests/shifa-physio-billing@1.yaml`, `manifests/contracts/shifa-physio-billing@1.0.0.yaml`
- `duties/submit-panel-claims@v1.yaml`, `duties/match-remittances@v1.yaml`
- `skills/clinic-claims-triage/SKILL.md`
- eval cases: `evals/cases/shifa-physio-reference-day.yaml`, `evals/cases/shifa-physio-quiet-day.yaml`, `evals/cases/shifa-physio-look-alike.yaml`, `evals/cases/shifa-physio-answer-key.yaml` (names reported by Zeeshan)
- ASSEMBLY updated

Confirmations (Zeeshan): Dr Ayesha stand-in signoff owner can approve draft = YES; no real clinic data used = YES; worker will not send claim/write-off = YES.

Integration note (this workspace): equivalent draft files were created/updated in this repo by the agent based on Zeeshan's summary (`evals/cases/shifa-physio/*`, manifest memorySet normalized). Shared code B1-B6 not changed. Evals not wired into runner and not run as passing Shifa suite yet (would require B3/B5/shared-code touch + fixture/adapter wiring). All Shifa artifacts remain DRAFT / not approved.

## 7. What to improve before doing this for another industry
- Ship one self-contained handover: AGENTS.md, the case pack and every linked doc inside the folder.
- Add an "Add a new worker" guide: which files, in what order, one example of each, and the command that proves each step.
- Make contract, manifest, output schema and eval suites load from data, or say plainly which code must change.
- Give a case pack template with session-level data, restart event, safety cases, date rules, send and write-off ownership, and an approved skill source.
- Name the work owner and freeze the contract and answer key before handover.
- Record a clean baseline and the required Node version.
