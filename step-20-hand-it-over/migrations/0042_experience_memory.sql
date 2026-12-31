-- Step 42: experience, memory and candidates, under forced row-level security.
-- MemoryExperienceStore / MemoryLessonStore / CandidateStore in src/learning/
-- mirror these shapes until the Neon wiring lands. Tenant key: company_id,
-- set per transaction as app.current_company_id. Memory is read by meaning
-- through pgvector; search filters by company BEFORE similarity (the app
-- enforces it, RLS enforces it, and a test enforces it).

create extension if not exists vector;

-- One row per finished assignment: what came in, what the worker did, what
-- a person accepted or corrected, cost and correlation ID.
create table if not exists experience (
  id             text primary key,
  company_id     text not null,
  assignment_id  text not null,
  correlation_id text not null,
  kind           text not null check (kind in ('assignment-run', 'customer-document')),
  input          text not null,
  output         text not null,
  person_action  jsonb,
  cost_micro_usd numeric(20, 0),
  case_id        text,
  at             timestamptz not null,
  unique (company_id, assignment_id)
);

alter table experience enable row level security;
alter table experience force row level security;
create policy experience_tenant on experience
  using (company_id = current_setting('app.current_company_id', true))
  with check (company_id = current_setting('app.current_company_id', true));

-- Approved lessons only. scope='shared' rows are readable by every company
-- (explicit approval recorded in approved_by/approved_at); company rows are
-- readable by their own company alone.
create table if not exists lesson_memory (
  id          text primary key,
  company_id  text not null,
  text        text not null,
  embedding   vector(1024),
  scope       text not null default 'company' check (scope in ('company', 'shared')),
  provenance  text[] not null default '{}',
  version     integer not null default 1,
  status      text not null default 'active' check (status in ('active', 'retired')),
  approved_by text not null,
  approved_at timestamptz not null default now()
);

alter table lesson_memory enable row level security;
alter table lesson_memory force row level security;
create policy lesson_memory_tenant on lesson_memory
  using (
    company_id = current_setting('app.current_company_id', true)
    or scope = 'shared'
  )
  with check (company_id = current_setting('app.current_company_id', true));

-- What dreaming writes. The dream has no grant on lesson_memory; only the
-- expert's approval path (outside this table's INSERT) admits a lesson.
create table if not exists lesson_candidates (
  id             text primary key,
  company_id     text not null,
  text           text not null,
  evidence       text[] not null default '{}',
  proposer_model text not null,
  status         text not null default 'pending'
                 check (status in ('pending', 'gate-passed', 'gate-failed')),
  created_at     timestamptz not null default now(),
  gate_reasons   jsonb
);

alter table lesson_candidates enable row level security;
alter table lesson_candidates force row level security;
create policy lesson_candidates_tenant on lesson_candidates
  using (company_id = current_setting('app.current_company_id', true))
  with check (company_id = current_setting('app.current_company_id', true));
