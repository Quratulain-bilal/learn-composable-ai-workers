-- Placeholder mapping (step 31): the real values behind masked placeholders.
-- It is itself personal data: one tenant key per row, RLS on the tenant
-- setting, read/written only by the privacy module, kept 7 days and then
-- deleted by the retention job. Deletion scripts erase it by company_id.

create table if not exists privacy_placeholders (
  id          bigserial primary key,
  company_id  text not null,
  placeholder text not null,
  value       text not null,
  created_at  timestamptz not null default now(),
  unique (company_id, placeholder)
);

create index if not exists privacy_placeholders_company_at
  on privacy_placeholders (company_id, created_at);

alter table privacy_placeholders enable row level security;

create policy privacy_placeholders_tenant_isolation on privacy_placeholders
  for select
  using (company_id = current_setting('app.current_company_id', true));

-- Inserts, upserts and deletes go through the app role with the company as
-- a parameter on every statement; the worker never takes company_id from
-- request input.
