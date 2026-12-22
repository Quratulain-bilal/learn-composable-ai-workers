-- Step 34: keep usage_rows in sync with src/usage.ts, which gained
-- durationMs for the service levels (docs/service-levels.md).

alter table usage_rows
  add column if not exists duration_ms integer;
