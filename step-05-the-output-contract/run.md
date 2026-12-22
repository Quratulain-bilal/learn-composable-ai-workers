# Step 05 run evidence

Run on 22 December 2026, Windows 11, Node v24.18.0.

## 1. The copy and the baseline

Copied from `step-04-the-role-manifest`, renamed to `bricks-step-05-<part>`, `compatibilityDate` today.

```
npm ci                    836 packages
npm run typecheck         PASS
npx vitest run --maxWorkers=2
     Test Files  131 passed | 3 skipped (134)
          Tests  1316 passed | 3 skipped (1319)
```

One transient hiccup on the way: the first full run hung for 30 minutes after `A request to the Cloudflare API (/accounts/.../workers/subdomain/edge-preview) failed`. The same config passed a subset immediately after, so it was the remote-binding session, not the code; the rerun finished in 365 s.

## 2. Deploy

```
bricks-step-05-worker    https://bricks-step-05-worker.umayaimanshah.workers.dev   (/healthz 200)
bricks-step-05-sources   https://bricks-step-05-sources.umayaimanshah.workers.dev
```

Cron Triggers were refused again (the Free account's 5 are used).

## 3. The brick

```
npx vitest run test/contract/run-result.test.ts     -> 10 passed
npx vitest run test/output/parse-result.test.ts     -> 12 passed
npx vitest run test/contract/authorize.test.ts test/manifest.test.ts -> 24 passed
npm run evals                                      -> 132 trials, 117 passed
npm run evals:gate                                 -> GATE PASSED
```

The `output` suite: 12 cases x 3 trials, all passing - valid structured output, plain JSON, JSON in prose, a refusal, a cut-off, free text, a wrong shape, the runtime's own structured-output failure, an amount as text, a model-computed balance, a missing citation, an amount that differs from the record, and one repaired answer.

## 4. The boundary rule, proved

```
node --experimental-strip-types scripts/check-architecture.ts
E. raw output read outside parseResult(): 0

# added  const leakedRawRead = raw.text;  to src/usage.ts on purpose
E. raw output read outside parseResult(): 1
   src/usage.ts:204:raw.text

# reverted
E. raw output read outside parseResult(): 0
```

## 5. Trace

```
node --experimental-strip-types scripts/make-trace.ts
wrote trace.png (workers-ai: workers-ai/@cf/openai/gpt-oss-120b, groq: groq/qwen/qwen3.8-27b, openai: openai/gpt-4o-mini)
```
