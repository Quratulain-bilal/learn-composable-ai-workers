# Step 09 run evidence

Local verification (agent session, Windows, no live Cloudflare/Neon credentials in this shell).

## Typecheck
- `npm run typecheck` (`tsc --noEmit`) — PASS.

## Tests
- `npm test` (vitest-pool-workers, `remoteBindings: false`, offline/no key) — **141 test files passed, 1416 tests passed, 3 skipped**.

## Architecture
- `node --experimental-strip-types scripts/check-architecture.ts --fail` — PASS (A/B/C/E/F = 0).

## Step 9 contract/registry tests
- `test/browser/browser-files.test.ts` — PASS (browser contracts parse at load; bad host/scheme and non-contract submit refused).
- `test/computer/computer-files.test.ts` — PASS.
- `test/duties/registry.test.ts` — PASS (fetch-supplier-statement + prepare-close-workbook registered and recorded).
- `test/tools.test.ts` — PASS (30 tools, equipment tools exposed).

## Traces (generated locally)
- `node --experimental-transform-types scripts/make-browser-trace.ts` -> `trace.png` + `traces/step09-statement.json` (matching=quiet, closing-differs=item, redesign=layout_changed, injection-outside-region=quiet).
- `node --experimental-transform-types scripts/make-computer-trace.ts` -> `trace-computer.png` + `traces/step09-computer.json` (restart hash match 70c88d5ab9a3 == 70c88d5ab9a3, idle 10 min billed).

## Not run here (needs your terminal/accounts)
- Live Browser Run session / take-over-handback on a real page, live lost-session/resume, real redesign drill against the stand-in portal.
- Live Containers sandbox run + restart/idle on real infra, cost numbers from real runs.
- `npm run deploy` (bricks-step-09-worker / bricks-step-09-sources) and live URLs.
- `npm run evals` full recorded gate on the live/reference setup as you normally run it.