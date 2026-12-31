-- Step 32: audit log and retention support.
-- The door's decision/intent/evidence records (step 18) stay the audit of
-- book actions; this table adds sign-ins, role changes, approvals, exports,
-- deletions and administrator actions.

create table if not exists audit_log (
  id text primary key,
  company_id text not null,
  actor_id text not null,
  action text not null,
  detail text not null,
  at timestamptz not null default now()
);

create index if not exists audit_log_company_idx on audit_log (company_id, at);

alter table audit_log enable row level security;
alter table audit_log force row level security;
create policy audit_log_company on audit_log
  using (company_id = current_setting('app.current_company_id', true))
  with check (company_id = current_setting('app.current_company_id', true));

-- Append-only: the app role may insert and select, never update or delete.
revoke update, delete on audit_log from public;
grant select, insert on audit_log to public;

-- Retention: one row per data class with the days kept, so the sweep reads
-- its policy from the database rather than from code only.
create table if not exists retention_policy (
  data_class text primary key,
  keep_days int not null,
  reason text not null
);
