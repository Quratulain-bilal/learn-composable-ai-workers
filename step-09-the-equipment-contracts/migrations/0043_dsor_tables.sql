-- The DSoR persistence tables the NeonLedgerAdapter queries (src/dsor/adapters/native-neon.ts).
-- Until now the adapter was only exercised with a fake query; this is the real schema.
-- Forced row-level security on every company table, the same pattern as 0025.
-- Tenant key: company_id, set per transaction as app.current_company_id.

create table if not exists memberships (
  company_id text not null,
  user_id    text not null,
  role       text not null default 'viewer',
  primary key (company_id, user_id)
);

create table if not exists idempotency_claims (
  company_id      text not null,
  idempotency_key text not null,
  command         text not null,
  intent_id       text not null default gen_random_uuid()::text,
  outcome         text,
  primary key (company_id, idempotency_key)
);

create table if not exists dsor_decisions (
  id         bigserial primary key,
  company_id text not null,
  command    text not null,
  rule_ref   text,
  outcome    text not null,
  reason     text,
  at         timestamptz not null default now()
);

create table if not exists dsor_intents (
  id              bigserial primary key,
  company_id      text not null,
  command         text not null,
  idempotency_key text not null,
  at              timestamptz not null,
  outcome         text,
  settled_at      timestamptz
);

create table if not exists accounts (
  id         text primary key,
  company_id text not null,
  name       text not null,
  type       text not null
);

create table if not exists transactions (
  id         text primary key,
  company_id text not null,
  date       text not null,
  vendor     text not null,
  amount     numeric(14,2) not null,
  currency   text not null,
  category   text
);

create index if not exists transactions_company_date on transactions (company_id, date);

create table if not exists journal_entries (
  id              bigserial primary key,
  company_id      text not null,
  period          text not null,
  entries         jsonb not null,
  idempotency_key text not null,
  unique (company_id, idempotency_key)
);

-- Named dsor_documents because a `documents` table already exists (0031, KSoR passages).
create table if not exists dsor_documents (
  document_id  text primary key default gen_random_uuid()::text,
  company_id   text not null,
  expense_id   text not null,
  content_hash text not null,
  content_type text not null,
  bytes        integer not null,
  unique (company_id, content_hash)
);

create table if not exists closed_periods (
  company_id      text not null,
  period          text not null,
  idempotency_key text not null,
  unique (company_id, period)
);

-- Forced tenant isolation on every company table.
alter table memberships        enable row level security;
alter table idempotency_claims enable row level security;
alter table dsor_decisions     enable row level security;
alter table dsor_intents       enable row level security;
alter table accounts           enable row level security;
alter table transactions       enable row level security;
alter table journal_entries    enable row level security;
alter table dsor_documents     enable row level security;
alter table closed_periods     enable row level security;

create policy memberships_tenant        on memberships        for select using (company_id = current_setting('app.current_company_id', true));
create policy idempotency_tenant        on idempotency_claims for select using (company_id = current_setting('app.current_company_id', true));
create policy dsor_decisions_tenant     on dsor_decisions     for select using (company_id = current_setting('app.current_company_id', true));
create policy dsor_intents_tenant       on dsor_intents       for select using (company_id = current_setting('app.current_company_id', true));
create policy accounts_tenant           on accounts           for select using (company_id = current_setting('app.current_company_id', true));
create policy transactions_tenant       on transactions       for select using (company_id = current_setting('app.current_company_id', true));
create policy journal_entries_tenant    on journal_entries    for select using (company_id = current_setting('app.current_company_id', true));
create policy dsor_documents_tenant     on dsor_documents     for select using (company_id = current_setting('app.current_company_id', true));
create policy closed_periods_tenant     on closed_periods     for select using (company_id = current_setting('app.current_company_id', true));
