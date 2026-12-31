# Deploy checklist — Ledger Desk

**When:** before every production or staging deploy (step 26, book 33.7).
**Rule:** staging first, then production. Ask before each deploy. Secrets are set with `cf workers secrets update` — never committed. The project deploys with the Cloudflare CLI (`cf`), configured in `cloudflare.config.ts`; there is no wrangler config (the Vitest pool takes its Miniflare options from `vitest.config.ts`).

## Names

| Thing | Name |
| --- | --- |
| Production Worker | `ledger-desk-prod` |
| Staging Worker | `ledger-desk-staging` |
| Neon production branch | `production` |
| Neon dev branch | `dev` (staging uses this) |
| Live URL (current) | `https://ledger-desk-product.learn-mcp-step-01.workers.dev` (rename to `-prod` on cutover) |

## 0. Before any deploy

- [ ] `cd venture/product`
- [ ] `npx vitest run` — full suite green (including `test/tenant/cross-tenant.test.ts`)
- [ ] `npx tsc --noEmit` — clean
- [ ] No secrets in the diff (`git status`, read the whole diff)
- [ ] Migrations for this change are in `migrations/` and listed below

## 1. Staging (dev Neon branch)

```text
# In venture/product — I run these with your permission
cf deploy --mode staging
cf workers secrets update NEON_DATABASE_URL      # dev-branch connection string
cf workers secrets update GROQ_API_KEY
cf workers secrets update WEBHOOK_SECRET
cf workers secrets update ALLOW_TEST_BEARER      # only if still needed for tests
```

- [ ] Staging URL responds (`/health` or `/mcp` initialize)
- [ ] Cross-tenant suite still green against staging if pointed there

## 2. Production (production Neon branch)

```text
cf deploy
cf workers secrets update NEON_DATABASE_URL      # production-branch connection string
cf workers secrets update GROQ_API_KEY
cf workers secrets update WEBHOOK_SECRET
cf workers secrets update CLOSE_COMPANIES
cf workers secrets update CLOSE_BUDGET_MICRO_USD
```

- [ ] Migrations run on the `production` branch (psql or Neon console), in order:
  - [ ] `0025_usage_rows.sql`
- [ ] Production URL responds
- [ ] No `ALLOW_TEST_BEARER` on production (fail closed)

## 3. After deploy

- [ ] Smoke: owner session can `list_transactions`; stranger still denied
- [ ] Weekly report script still runs locally (`npm run report:weekly`)
- [ ] Note the deploy date and Worker version in this step's `NOTES.md`

## Migrations log

| Date | File | Branch |
| --- | --- | --- |
| 2026-12-08 | `0025_usage_rows.sql` | ready for `production` when prod cutover happens |
| 2026-12-12 | `0044_dsor_intents_intent_id.sql` | applied to `dev` (staging), together with `0043_dsor_tables.sql`; run both on `production` before the first write through the Neon door |

## What never goes in Git

- Connection strings, API keys, webhook secrets
- Pilot customers' data (stays in Neon under RLS)
- Signed originals of contracts (redacted copies only in `evidence/pilots/`)

## Before each release

Check whether the change affects the security page, the subprocessor list or the questionnaire (venture/docs/security/), and update them if it does (step 33).
