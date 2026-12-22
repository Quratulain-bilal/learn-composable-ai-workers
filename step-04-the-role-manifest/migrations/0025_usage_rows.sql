-- Usage rows (step 25): one row per model/tool call for a job.
-- Forced row-level security: a company reads only its own rows.
-- MemoryUsageStore in src/usage.ts mirrors this shape until Neon is wired.

create table if not exists usage_rows (
  id              bigserial primary key,
  correlation_id  text not null,
  company_id      text not null,
  job_id          text,
  kind            text not null,
  name            text not null,
  model           text,
  tokens_in       integer not null default 0,
  tokens_out      integer not null default 0,
  cost_micro_usd  numeric(20,0) not null default 0,
  review_minutes  integer not null default 0,
  outcome         text not null default 'unknown',
  at              timestamptz not null default now()
);

create index if not exists usage_rows_company_at on usage_rows (company_id, at desc);
create index if not exists usage_rows_correlation on usage_rows (correlation_id);

alter table usage_rows enable row level security;

create policy usage_rows_tenant_isolation on usage_rows
  for select
  using (company_id = current_setting('app.current_company_id', true));

-- Inserts go through the app role with the company set per transaction:
--   set local app.current_company_id = '<company>';
-- The worker never takes company_id from request input.
