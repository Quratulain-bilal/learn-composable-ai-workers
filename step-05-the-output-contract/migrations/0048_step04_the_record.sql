-- Step 4: the business record keeps the commitments.
-- Duties, event keys, tasks, task revisions and drafts live in Neon, every
-- row carrying org_id. The tenant is set per transaction as
-- app.current_company_id from identity (src/records/tenant-sql.ts); the
-- policies below are forced, so even the table owner is filtered.

create table if not exists duties (
  id          bigserial primary key,
  org_id      text not null,
  duty_id     text not null,
  name        text not null,
  version     integer not null check (version > 0),
  status      text not null check (status in ('active', 'paused', 'cancelled')),
  owner_id    text not null,
  created_at  timestamptz not null,
  updated_at  timestamptz not null,
  unique (org_id, duty_id, version)
);

create table if not exists event_keys (
  id               bigserial primary key,
  org_id           text not null,
  duty_id          text not null,
  source_event_id  text not null,
  task_id          text not null,
  claimed_at       timestamptz not null,
  unique (org_id, duty_id, source_event_id)
);

create table if not exists tasks (
  id            bigserial primary key,
  org_id        text not null,
  task_id       text not null,
  duty_id       text not null,
  duty_version  integer not null,
  event_key     text not null,
  status        text not null check (status in ('open', 'awaiting_decision', 'paused', 'done', 'cancelled')),
  summary       text not null,
  opened_at     timestamptz not null,
  updated_at    timestamptz not null,
  restarts      integer not null default 0 check (restarts >= 0),
  unique (org_id, task_id)
);

create table if not exists task_revisions (
  id           bigserial primary key,
  org_id       text not null,
  task_id      text not null,
  revision     integer not null check (revision > 0),
  options      jsonb not null default '[]'::jsonb,
  rejected     jsonb not null default '[]'::jsonb,
  draft_id     text,
  reason       text not null,
  stale_at     timestamptz,
  notified_at  timestamptz,
  created_at   timestamptz not null,
  unique (org_id, task_id, revision),
  foreign key (org_id, task_id) references tasks (org_id, task_id) on delete cascade
);

create table if not exists drafts (
  id          bigserial primary key,
  org_id      text not null,
  draft_id    text not null,
  task_id     text not null,
  revision    integer not null,
  recipient   text not null,
  body        text not null,
  status      text not null check (status in ('pending', 'approved', 'sent', 'discarded')),
  created_at  timestamptz not null,
  updated_at  timestamptz not null,
  unique (org_id, draft_id),
  unique (org_id, task_id, revision),
  foreign key (org_id, task_id) references tasks (org_id, task_id) on delete cascade
);

create index if not exists tasks_org_opened on tasks (org_id, opened_at);
create index if not exists task_revisions_org_task on task_revisions (org_id, task_id, revision desc);
create index if not exists drafts_org_task on drafts (org_id, task_id, revision);
create index if not exists event_keys_org_duty on event_keys (org_id, duty_id);

alter table duties enable row level security;
alter table duties force row level security;
create policy duties_tenant_isolation on duties
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));

alter table event_keys enable row level security;
alter table event_keys force row level security;
create policy event_keys_tenant_isolation on event_keys
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));

alter table tasks enable row level security;
alter table tasks force row level security;
create policy tasks_tenant_isolation on tasks
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));

alter table task_revisions enable row level security;
alter table task_revisions force row level security;
create policy task_revisions_tenant_isolation on task_revisions
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));

alter table drafts enable row level security;
alter table drafts force row level security;
create policy drafts_tenant_isolation on drafts
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));
