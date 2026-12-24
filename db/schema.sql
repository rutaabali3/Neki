-- ---------------------------------------------------------------------------
-- Neki engine — Postgres / Supabase schema
--
-- Optional. The app runs fully in memory tonight (see src/lib/store.ts). Apply
-- this file to Supabase to persist real data and to move the dedupe recall
-- stage onto pgvector embeddings. Column names mirror src/lib/types.ts.
-- ---------------------------------------------------------------------------

-- pgvector powers the F2 recall stage (cosine similarity over embeddings).
create extension if not exists vector;

-- F1: structured beneficiary requests.
create table if not exists need_requests (
  id            text primary key,
  raw_text      text not null,
  need_type     text not null,
  locality      text not null,
  urgency       smallint not null check (urgency between 1 and 5),
  household     smallint not null check (household >= 1),
  lang          text not null,
  -- Store a hash, never the raw phone number.
  contact_hash  text,
  branch        text,
  created_at    timestamptz not null default now()
);

-- F2: one embedding row per request, indexed for cosine search.
create table if not exists request_embeddings (
  request_id  text primary key references need_requests (id) on delete cascade,
  embedding   vector(768) not null
);

-- Approximate nearest-neighbour index for the recall stage.
create index if not exists request_embeddings_ivfflat
  on request_embeddings using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- F3: donor surplus offers with the computed safe window.
create table if not exists donor_offers (
  id            text primary key,
  item          text not null,
  servings      integer not null check (servings > 0),
  locality      text not null,
  donor         text,
  ready_at      timestamptz not null,
  safe_until    timestamptz not null,
  status        text not null default 'available'
);

-- F4: inventory and demand per branch.
create table if not exists branch_stock (
  branch  text not null,
  item    text not null,
  qty     integer not null check (qty >= 0),
  primary key (branch, item)
);

create table if not exists branch_demand (
  branch  text not null,
  item    text not null,
  need    integer not null check (need >= 0),
  primary key (branch, item)
);

-- F5: allocation lines the fairness audit reads.
create table if not exists allocations (
  id          bigserial primary key,
  locality    text not null,
  population  bigint not null check (population >= 0),
  allocated   integer not null check (allocated >= 0),
  created_at  timestamptz not null default now()
);

-- F6: deliveries and their verification verdicts.
create table if not exists deliveries (
  id           text primary key,
  request_id   text references need_requests (id) on delete set null,
  item         text not null,
  quantity     integer not null,
  locality     text not null,
  photo_url    text,
  verified     boolean,
  confidence   real,
  reasons      jsonb,
  created_at   timestamptz not null default now()
);
