# Step 04 run evidence

Run on 22 December 2026, Windows 11, Node v24.18.0.

## 1. The copy and the baseline

Copied from `step-03-the-observability-brick`, renamed to `bricks-step-04-<part>`, `compatibilityDate` today (`2026-12-22`).

```
npm ci                    836 packages
npm run typecheck         PASS (exit 0)
npx vitest run --maxWorkers=2
     Test Files  128 passed | 3 skipped (131)
          Tests  1277 passed | 3 skipped (1280)
```

Two environment notes, not code problems: the full suite needs `--maxWorkers=2` on this 8 GB machine, and the Cloudflare auth token comes from the `cf` CLI's own config because wrangler's stored OAuth token expired.

## 2. Deploy

```
bricks-step-04-worker    https://bricks-step-04-worker.umayaimanshah.workers.dev   (/healthz 200, /mcp 401)
bricks-step-04-sources   https://bricks-step-04-sources.umayaimanshah.workers.dev
```

The Worker's Cron Triggers were refused again: the Free account allows 5 in total (`code: 10072`).

## 3. The brick

```
npx vitest run test/contract/role.test.ts test/contract/authorize.test.ts   -> 27 passed
npx vitest run test/contract/role.test.ts test/manifest.test.ts             -> 24 passed (3 JSON Schema snapshots)
npm run evals                                                              -> 96 trials, 81 passed
npm run evals:gate                                                         -> GATE PASSED
```

The `authorize` suite: 12 cases x 3 trials, all passing - 8 pushes out of the contract (Asif's email, a payroll-breaking option, a tool it lacks, Crescent Sweets' MF-2291, a skipped approval, a duty run acting as a user, a tenant in the arguments, a delegated process out of scope) and 4 near the line that are not refused (owner, accountant and worker proposing; a payment that keeps payroll covered, which asks a person).

## 4. What was moved out of a prompt

Nothing: the survey found no checkable rule in a system prompt. Every rule is already in code, and the contract now carries the one line a prompt would keep. The diff in `NOTES.md` shows the line and says so.

## 5. Trace

```
node --experimental-strip-types scripts/make-trace.ts
wrote trace.png (workers-ai: workers-ai/@cf/openai/gpt-oss-120b, groq: groq/qwen/qwen3.8-27b, openai: openai/gpt-4o-mini)
```
