-- Step 38: company skills and connection rules, under forced row-level security.
-- MemorySkillStore / ConnectionRulesStore in src/skills/index.ts mirror these
-- shapes until the Neon wiring lands. Tenant key: company_id, set per
-- transaction as app.current_company_id.

create table if not exists company_skills (
  company_id   text not null,
  skill_name   text not null,
  version      integer not null default 1,
  status       text not null default 'draft' check (status in ('draft', 'approved')),
  files        jsonb not null default '[]'::jsonb,
  approved_by  text,
  approved_at  timestamptz,
  primary key (company_id, skill_name, version)
);

alter table company_skills enable row level security;
alter table company_skills force row level security;
create policy company_skills_tenant on company_skills
  using (company_id = current_setting('app.current_company_id', true))
  with check (company_id = current_setting('app.current_company_id', true));

create table if not exists connection_rules (
  company_id     text primary key,
  allowed_roles  text[] not null default '{}'::text[],
  updated_at     timestamptz not null default now()
);

alter table connection_rules enable row level security;
alter table connection_rules force row level security;
create policy connection_rules_tenant on connection_rules
  using (company_id = current_setting('app.current_company_id', true))
  with check (company_id = current_setting('app.current_company_id', true));
