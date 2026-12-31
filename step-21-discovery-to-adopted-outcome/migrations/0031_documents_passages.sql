-- Step 31: documents and passages with pgvector, under forced row-level security.
-- Tenant key: org_id, set per transaction as app.current_company_id.

create extension if not exists vector;

create table if not exists documents (
  id text primary key,
  org_id text not null,
  name text not null,
  content_hash text not null,
  ingested_at timestamptz not null default now(),
  unique (org_id, name)
);

create table if not exists passages (
  id text primary key,
  org_id text not null,
  document_id text not null references documents(id) on delete cascade,
  start_line int not null,
  end_line int not null,
  text text not null,
  embedding vector(1024) not null
);

create index if not exists passages_org_idx on passages (org_id);
create index if not exists passages_embedding_idx on passages using hnsw (embedding vector_cosine_ops);
create index if not exists passages_text_idx on passages using gin (to_tsvector('simple', text));

alter table documents enable row level security;
alter table documents force row level security;
create policy documents_company on documents
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));

alter table passages enable row level security;
alter table passages force row level security;
create policy passages_company on passages
  using (org_id = current_setting('app.current_company_id', true))
  with check (org_id = current_setting('app.current_company_id', true));

-- The expert's approved knowledge: the same for every company, and read-only.
-- Only the publish job (as the database owner) writes it; the app role has SELECT only.
create table if not exists knowledge_passages (
  id text primary key,
  document text not null,
  version text not null,
  text text not null,
  embedding vector(1024) not null
);

create index if not exists knowledge_embedding_idx on knowledge_passages using hnsw (embedding vector_cosine_ops);
grant select on knowledge_passages to public;
