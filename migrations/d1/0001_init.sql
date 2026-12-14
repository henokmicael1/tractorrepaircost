create table if not exists submissions (
  id text primary key,
  created_at text not null default (datetime('now')),
  reviewed_at text,
  status text not null default 'pending',
  stage text not null,
  brand text not null,
  brand_slug text not null,
  model text,
  repair text not null,
  repair_slug text not null,
  price_usd integer not null,
  job_year integer,
  job_month integer,
  provider text,
  region text,
  invoice_mime text,
  invoice_bytes blob,
  has_invoice integer not null default 0,
  covers text not null default 'total',
  price_kind text not null default 'paid',
  notes text
);

create table if not exists admin_sessions (
  id text primary key,
  created_at text not null default (datetime('now')),
  expires_at text not null,
  token_hash text
);

create table if not exists session_signing_key (
  id integer primary key,
  secret text not null
);

create table if not exists rate_events (
  id integer primary key autoincrement,
  bucket text not null,
  key_hash text not null,
  created_at text not null default (datetime('now'))
);

create index if not exists rate_events_bucket_key on rate_events (bucket, key_hash, created_at);
