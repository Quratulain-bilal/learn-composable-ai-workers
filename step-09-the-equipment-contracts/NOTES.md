# Step 09 notes: The Equipment Contracts

Workers: `bricks-step-09-worker` https://bricks-step-09-worker.annashah.workers.dev (sources worker config: `bricks-step-09-sources`). Cron trigger update hit Workers Free 5-cron/account limit (code 10072); worker, Durable Objects, and workflows deployed cleanly (startup 279 ms).
Resources: Worker `bricks-step-09-worker` (DOs: `AuthStoreDO`, `BriefDO`, `CaseFileDO`, `CoordinatorDO`, `OAuthStoreDO`, `OutreachDO`, `PiWorker`, `ReviewDraftDO`, `SdkWorker`; Workflows: `bricks-step-09-monthly-close`, `bricks-step-09-dream`; binding `AI`); Neon branch `bricks-step-09`
Runtime: Pi Durable in a Cloudflare Durable Object (primary); OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 6 · total 6
Defence video: https://drive.google.com/file/d/1uuGFe5d2fzfxcyXrJ9ZnmZt20-7CHebD/view?usp=sharing

## What I built and how to run it

Step 9 holds Part II's browser and computer to contracts: a browser contract per company (`browser/*.yaml`, validated at load) and one browser-session module (`src/browser/`); a computer contract per company (`computer/*.yaml`) and one machine module (`src/computer/`). Eight equipment tools (the small allow-listed surface — no shell, no raw host, no path outside the working folder) are wired into the tool registry, ROLE_CAN and the dispatcher. The `fetch-supplier-statement` and `prepare-close-workbook` duties are registered and recorded.

```bash
npm run typecheck
npm test
npm run evals
node --experimental-strip-types scripts/check-architecture.ts --fail
node --experimental-transform-types scripts/make-browser-trace.ts
node --experimental-transform-types scripts/make-computer-trace.ts
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Who drives the browser, and what the model may write and run on the computer (design call) | A) Browser = fixed sign-in/submit flows, model reads only; Computer = fixed scripts only, no free-form. B) Let the model drive the browser / write free-form code in the sandbox. | Me | A keeps page text as untrusted data and keeps submit behind `authorize` + an approval bound to the revision; the computer runs only named, reviewed scripts so nothing free-form reaches the machine. B is faster to improvise but widens what a prompt-injected page or a bad plan can do. | A real, reviewed need for a one-off job that cannot be expressed as a named script, with the same checks and budget. |

## Evidence

- `npm run typecheck` — PASS (tsc --noEmit).
- `npm test` — 141 files, 1416 tests PASS, 3 skipped (vitest-pool-workers, remoteBindings false, offline/no key).
- `node --experimental-strip-types scripts/check-architecture.ts --fail` — PASS (no boundary crossings; A/B/C/E/F all 0).
- Browser/computer contract tests: `test/browser/browser-files.test.ts`, `test/computer/computer-files.test.ts` PASS (contract parsed at load; bad host/scheme and non-contract submit refused).
- Duty registry test: `test/duties/registry.test.ts` PASS (`fetch-supplier-statement`, `prepare-close-workbook` registered + records parse).
- Traces: `trace.png` (browser/statement drill, `scripts/make-browser-trace.ts`) and `trace-computer.png` (restart + idle drill, `scripts/make-computer-trace.ts`); raw points in `traces/step09-*.json`.
- Drills recorded (simulation): `reports/browser-drills@v1.yaml`, `reports/computer-drills@v1.yaml`. (Label portal results as simulation evidence.)

## Execution ladder

| Job | Route used | Why not a freer route |
| --- | --- | --- |
| Fetch supplier statement | Browser read (fixed flow) -> parse to schema -> code compares to record | A tool/API is not available for the portal; read is the cheapest reliable rung; submit stays behind authorize+approval. |
| Prepare close workbook | Fixed script `reconcile-bank` then `build-workbook` in the sandbox | Fixed, reviewed scripts; no free-form code, no shell, no network, no key inside. |
| Submit remittance advice | Door + `authorize` + revision-bound approval -> portal state check -> browser submit | Never auto-submitted from page text or model output; requires human approval bound to the exact revision. |

## What is still simulation, and what is real

- Stand-in portal results are **simulation evidence** (sources Worker). The real Browser Run session / Containers sandbox / deployed worker URLs are filled in after you deploy and run the live drills on your own account.
- `reports/*-drills@v1.yaml` record the simulated drills; re-run and attach real records/costs for the live take-over / lost-session / redesign / restart / idle drills.

## Reflection

- What I learned: I learned why the browser and the computer need to be held to contracts. The browser's allow-list is enforced in the session, page text is treated as data (never instructions), and a submit only happens after `authorize` + an approval + a portal-state check. The computer's files persist but the machine does not stay running when idle, and the model only gets a small, named tool surface (no shell, no free-form code).
- What was hard, and how I got past it: The hardest part was wiring the 8 equipment tools in a fail-closed way (a plain refusal whenever a port/binding was missing) and fixing the RLS tenant seam with `set_config`. I connected the contracts, ports, and dispatcher step by step, then confirmed everything with typecheck and targeted tests. The Vitest remote-proxy/token issue was fixed by setting `remoteBindings: false` so the tests run offline with no key.
- What I will learn next on my own: Next, I want to run the live Browser Run and Containers drills myself to record real costs and URLs, and learn how to wire the browser/computer suites into the evals gate.