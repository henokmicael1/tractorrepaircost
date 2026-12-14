create table if not exists submissions (
  id text primary key,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  stage text not null default 'production' check (stage in ('production', 'preview')),
  brand text not null,
  brand_slug text not null,
  model text,
  repair text not null,
  repair_slug text not null,
  price_usd integer not null check (price_usd >= 1 and price_usd <= 80000),
  job_year integer,
  provider text check (provider in ('dealer', 'independent', 'diy')),
  region text,
  invoice_mime text,
  invoice_bytes bytea
);

create index if not exists submissions_stage_status_idx on submissions (stage, status, created_at);
