-- Step 6: the queue's work tracking and the draft's inbox entry.
-- event_leases carries the event key from processing to done, with a lease
-- timed on the worker's own clock, so a crash after the claim is retryable
-- and a redelivery while the lease is live does nothing.

create table if not exists inbox_entries (
  id          bigserial primary key,
  org_id      text not null,
  entry_id    text not null,
  task_id     text not null,
  revision    integer not null,
  created_at  timestamptz not null,
  unique (org_id, entry_id),
  unique (org_id, task_id, revision),
  foreign key (org_id, task_id) references tasks (org_id, task_id) on delete cascade
);

create table if not exists event_leases (
  id               bigserial primary key,
  org_id           text not null,
  duty_id          text not null,
  source_event_id  text not null,
  task_id          text not null default '',
  state            text not null check (state in ('processing', 'done')),
  claimed_at       timestamptz not null,
  lease_until      timestamptz not null,
  done_at          timestamptz,
  unique (org_id, duty_id, source_event_id)
);

create index if not exists event_leases_org_duty on event_leases (org_id, duty_id);
create index if not exists inbox_entries_org_task on inbox_entries (org_id, task_id);

alter table inbox_entries enable row level security;
alter table inbox_entries force row level security;
create policy inbox_entries_tenant_isolation on inbox_entries
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));

alter table event_leases enable row level security;
alter table event_leases force row level security;
create policy event_leases_tenant_isolation on event_leases
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));
