-- Feedback intake (step 26): structured items, no personal details in Git.
-- Lives in production only. Anonymized weekly syntheses are what enter the repo.

create table if not exists feedback_items (
  id              bigserial primary key,
  company_id      text not null,
  kind            text not null check (kind in ('bug', 'request', 'praise', 'confusion')),
  correlation_id  text,
  description     text not null,
  source          text not null default 'pilot',
  created_at      timestamptz not null default now(),
  week_label      text
);

create index if not exists feedback_items_company on feedback_items (company_id, created_at desc);
create index if not exists feedback_items_week on feedback_items (week_label);

alter table feedback_items enable row level security;

create policy feedback_items_tenant_isolation on feedback_items
  for select
  using (company_id = current_setting('app.current_company_id', true));

-- Inserts: app role sets app.current_company_id per transaction from the
-- verified session — never from request body or model output.
-- description must not contain names, phones or emails (reviewed at intake).
