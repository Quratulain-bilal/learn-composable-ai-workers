-- The outbound request log (step 3, rail 8): every request that left for a
-- model provider, written by the port alone. One row per request ID: open
-- before the request leaves, completed in place when it returns, so a crash
-- still leaves a trace. The tenant is set per transaction with the rest of
-- the app role's RLS context; it comes from the verified envelope.

create table if not exists outbound_model_requests (
  id             bigserial primary key,
  request_id     text not null unique,
  tenant         text not null,
  duty           text not null,
  provider       text not null check (provider in ('workers-ai', 'groq')),
  model_id       text not null,
  status         text not null check (status in ('sent', 'completed', 'timeout', 'error', 'unqualified')),
  tokens_in      integer not null default 0,
  tokens_out     integer not null default 0,
  cost_micro_usd numeric(20, 0) not null default 0,
  started_at     timestamptz not null,
  finished_at    timestamptz,
  error          text
);

create index if not exists outbound_model_requests_tenant_started
  on outbound_model_requests (tenant, started_at);

alter table outbound_model_requests enable row level security;

create policy outbound_model_requests_tenant_isolation on outbound_model_requests
  for select
  using (tenant = current_setting('app.current_company_id', true));

-- Inserts and completions go through the app role with the tenant as a
-- parameter on every statement, same as the other tables.
