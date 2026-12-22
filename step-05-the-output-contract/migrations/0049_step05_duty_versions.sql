-- Step 5: a standing duty is versioned data.
-- `duties` becomes the head row with the full schema; `duty_versions` keeps
-- every immutable snapshot. Only src/duties/ writes them, every row carries
-- org_id, and the tenant is set per transaction as app.current_company_id
-- from identity (src/records/tenant-sql.ts).

alter table duties drop constraint if exists duties_status_check;
alter table duties add constraint duties_status_check
  check (status in ('draft', 'proposed', 'active', 'paused', 'cancelled'));

alter table duties add column if not exists target_level integer not null default 1;
alter table duties add column if not exists proposed_by text;
alter table duties add column if not exists evidence jsonb not null default '[]'::jsonb;
alter table duties add column if not exists declined_until timestamptz;

alter table duties drop constraint if exists duties_target_level_check;
alter table duties add constraint duties_target_level_check
  check (target_level between 0 and 5);

alter table duties drop constraint if exists duties_proposed_by_check;
alter table duties add constraint duties_proposed_by_check
  check (proposed_by is null or proposed_by in ('owner', 'worker', 'accountant'));

create table if not exists duty_versions (
  id          bigserial primary key,
  org_id      text not null,
  duty_id     text not null,
  version     integer not null check (version > 0),
  record      jsonb not null,
  created_at  timestamptz not null,
  unique (org_id, duty_id, version)
);

create index if not exists duty_versions_org_duty
  on duty_versions (org_id, duty_id, version desc);

alter table duty_versions enable row level security;
alter table duty_versions force row level security;
create policy duty_versions_tenant_isolation on duty_versions
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));
