# Checker report: step check of step-09-the-equipment-contracts

Made by the work-checker skill (scripts/check.py). No AI: the same files always give the same report. Saved unedited; to change it, run the check again.

**Read:** `step-09-the-equipment-contracts\README.md` (its Submission checklist); the files in `step-09-the-equipment-contracts`; git (tracked files, the design-call commit, tags, changes); `npm run typecheck`, `npm test`, `npm run evals` (recorded answers) and the architecture check; the deployed Workers, opened without signing in

## Exceptions to look into (15)

- [ ] Files and run evidence the step asks for: `NOTES.md` is missing
- [ ] Files and run evidence the step asks for: `PROMPTS.md` is missing
- [ ] Files and run evidence the step asks for: `run.md` is missing
- [ ] Files and run evidence the step asks for: `trace.png` is missing
- [ ] NOTES.md: NOTES.md is missing
- [ ] Git and the design call: no commit whose message names the design call (`step-09: design call`): it is committed, AI closed, before Claude challenges it
- [ ] Secrets: looks like a secret assigned in code or config: if it is real and was ever committed, rotate it, then remove it
- [ ] Secrets: looks like a secret assigned in code or config: if it is real and was ever committed, rotate it, then remove it
- [ ] The bootcamp's stack, tenancy and rails (AGENTS.md): still there: `step-09-the-equipment-contracts\wrangler.jsonc` (convert with cf migrate)
- [ ] The bootcamp's stack, tenancy and rails (AGENTS.md): wrangler is in `step-09-the-equipment-contracts\package.json`
- [ ] The bootcamp's stack, tenancy and rails (AGENTS.md): a module-level collection is written to: `step-09-the-equipment-contracts\privacy-filter\scripts\eval.mjs` line 131 (`cache`); `step-09-the-equipment-contracts\privacy-filter\src\cli.ts` line 5 (`chunks`); `step-09-the-equipment-contracts\src\search\embedder.ts` line 36 (`GROUP_OF`) (check it is a constant, not data: commitments live in the record)
- [ ] The bootcamp's stack, tenancy and rails (AGENTS.md): set_config isn't used in the code
- [ ] The bootcamp's stack, tenancy and rails (AGENTS.md): an address that could be real: `step-09-the-equipment-contracts\blind-sample\pairs-deployed\RESULTS.md` (`duet-run@v1.yaml`): use invented people on reserved domains only
- [ ] Typecheck, tests, evals and architecture (--run): `npm test` in `step-09-the-equipment-contracts` exited with code 1. What it said: Failed to fetch auth token: 400 Bad Request | Token refresh failed: [object Object] | Failed to fetch auth token: 429 Too Many Requests | <!DOCTYPE html><html lang="en-US"><head><title>Just a moment...</title><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"><meta http-equiv="X-UA-Compatible" content="IE=Edge"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="content-security-policy" content="defau
- [ ] The live Workers (--live): no https URL naming `bricks-step-09` in NOTES.md, so nothing was called

## What the code checked

**Files and run evidence the step asks for**

| Check | Result |
| --- | --- |
| `NOTES.md` | **no**: `NOTES.md` is missing |
| `PROMPTS.md` | **no**: `PROMPTS.md` is missing |
| `run.md` | **no**: `run.md` is missing |
| `trace.png` | **no**: `trace.png` is missing |
| `browser/` | yes |
| `src/browser/` | yes |
| `computer/` | yes |
| `src/computer/` | yes |
| `ARCHITECTURE.md` | yes |

**NOTES.md**

| Check | Result |
| --- | --- |
| NOTES.md is in the step | **no**: NOTES.md is missing |

**Git and the design call**

| Check | Result |
| --- | --- |
| `.dev.vars` (local secrets) is not committed | yes |
| `.env` (local secrets) is not committed | yes |
| `node_modules/` is not committed | yes |
| `.wrangler/` is not committed | yes |
| `.cloudflare/` is not committed | yes |
| `dist/` (build output) is not committed | yes |
| `traces/` (raw traces) is not committed | yes |
| A commit for the design call | **no**: no commit whose message names the design call (`step-09: design call`): it is committed, AI closed, before Claude challenges it |
| Tag step-09-done | not checked: not tagged yet: tag the commit in GitHub Desktop once the step is finished |
| Everything is committed | not checked: 26 changed or new file(s) not committed yet (review them in GitHub Desktop) |

**Secrets**

| Check | Result |
| --- | --- |
| `step-09-the-equipment-contracts\vitest.config.ts` line 30 | **no**: looks like a secret assigned in code or config: if it is real and was ever committed, rotate it, then remove it |
| `step-09-the-equipment-contracts\test\oauth\connector-identity.test.ts` line 19 | **no**: looks like a secret assigned in code or config: if it is real and was ever committed, rotate it, then remove it |
| `step-09-the-equipment-contracts\.dev.vars` holds a key, git-ignored and never committed, so it stays on your computer: the right place for it | yes |

**The bootcamp's stack, tenancy and rails (AGENTS.md)**

| Check | Result |
| --- | --- |
| The step has its own package.json | yes |
| The step has a cloudflare.config.ts | yes |
| No wrangler config: Workers are configured in cloudflare.config.ts | **no**: still there: `step-09-the-equipment-contracts\wrangler.jsonc` (convert with cf migrate) |
| No wrangler dependency | **no**: wrangler is in `step-09-the-equipment-contracts\package.json` |
| `step-09-the-equipment-contracts\cloudflare.config.ts` sets compatibilityDate | yes |
| `step-09-the-equipment-contracts\cloudflare.config.ts` has no nodejs_compat flag | yes |
| `step-09-the-equipment-contracts\cloudflare.config.ts` names its Worker bricks-step-09-<part> | yes |
| `step-09-the-equipment-contracts\sources\cloudflare.config.ts` sets compatibilityDate | yes |
| `step-09-the-equipment-contracts\sources\cloudflare.config.ts` has no nodejs_compat flag | yes |
| `step-09-the-equipment-contracts\sources\cloudflare.config.ts` names its Worker bricks-step-09-<part> | yes |
| No earlier step's Worker name left in the config | yes |
| No Part II name left in the config (Workers, queues, Workflows) | yes |
| Zod 4 | yes |
| A `typecheck` script | yes |
| A `test` script | yes |
| A `deploy` script | yes |
| A `evals` script | yes |
| Only src/runtime/<adapter>/ imports a runtime or harness (rail 2) | not checked: a runtime or harness import outside src/runtime/: `step-09-the-equipment-contracts\src\pi-worker.ts` line 11 (imports `@earendil-works/pi-durable`); `step-09-the-equipment-contracts\src\pi-worker.ts` line 12 (imports `@earendil-works/pi-durable/storage/sqlite/cloudflare`); `step-09-the-equipment-contracts\src\sdk-worker.ts` line 10 (imports `@openai/agents`); `step-09-the-equipment-contracts\src\models\openai-compatible.ts` line 1 (imports `@openai/agents-openai`) (step 9 only reports these: they become failures in step 12, when the ports are built; your inventory should list each) |
| Only src/models/ calls a model (rail 2) | yes |
| The model port (src/models/) is in the step | yes |
| No data kept in a Worker's memory between requests (rail 1) | **no**: a module-level collection is written to: `step-09-the-equipment-contracts\privacy-filter\scripts\eval.mjs` line 131 (`cache`); `step-09-the-equipment-contracts\privacy-filter\src\cli.ts` line 5 (`chunks`); `step-09-the-equipment-contracts\src\search\embedder.ts` line 36 (`GROUP_OF`) (check it is a constant, not data: commitments live in the record) |
| A run budget in the code (rail 7) | yes |
| No tool input takes a company or user ID (rail 4) | yes |
| ARCHITECTURE.md is in the step | yes |
| scripts/check-architecture.sh is in the step | yes |
| A CI workflow runs the architecture check | yes |
| Migrations force row-level security | yes |
| No role is given BYPASSRLS | yes |
| The company is set per transaction with set_config | **no**: set_config isn't used in the code |
| A cross-tenant suite is in the step | yes |
| The `browser` suite has cases in evals/cases/browser/ | yes |
| The `computer` suite has cases in evals/cases/computer/ | yes |
| The frozen answer key is the same as in the step before | yes |
| Every email address in the fixtures and run evidence is on a reserved domain (example.com, example.org, .test) | **no**: an address that could be real: `step-09-the-equipment-contracts\blind-sample\pairs-deployed\RESULTS.md` (`duet-run@v1.yaml`): use invented people on reserved domains only |

**Typecheck, tests, evals and architecture (--run)**

| Check | Result |
| --- | --- |
| `step-09-the-equipment-contracts`: `npm run typecheck` passes | yes |
| `step-09-the-equipment-contracts`: `npm test` passes | **no**: `npm test` in `step-09-the-equipment-contracts` exited with code 1. What it said: Failed to fetch auth token: 400 Bad Request | Token refresh failed: [object Object] | Failed to fetch auth token: 429 Too Many Requests | <!DOCTYPE html><html lang="en-US"><head><title>Just a moment...</title><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"><meta http-equiv="X-UA-Compatible" content="IE=Edge"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="content-security-policy" content="defau |
| `step-09-the-equipment-contracts`: `npm run evals` passes | yes |
| `step-09-the-equipment-contracts`: `evals` summary | yes: Test Files  1 passed (1) / Tests  1 passed (1) / Duration  2.99s (transform 655ms, setup 0ms, import 1.40s, tests 1.10s, environment 1ms) |
| `step-09-the-equipment-contracts\privacy-filter`: typecheck, tests and evals | not checked: node_modules is missing: approve `npm install` there first (or run the check without --run) |
| Live model runs | not checked: not run: `npm run evals` reads recorded answers, and the checker never calls a model. Live runs on each provider are yours, inside the budget you approved |
| `step-09-the-equipment-contracts\scripts\check-architecture.sh` passes | yes |
| The architecture check's count of runtime imports outside src/runtime/ matches what the checker found (4) | yes |
| The architecture check's count of model calls outside src/models/ matches what the checker found (0) | yes |

**The live Workers (--live)**

| Check | Result |
| --- | --- |
| This step's Worker URLs to open | **no**: no https URL naming `bricks-step-09` in NOTES.md, so nothing was called |

**Exam rules**

| Check | Result |
| --- | --- |
| No mock question copied into a file you wrote | yes |


Seal (lets `stepcheck` confirm this report is unedited): 64aefb976be3f6cc
