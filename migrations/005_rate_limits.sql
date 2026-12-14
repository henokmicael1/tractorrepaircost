create table if not exists rate_events (
  id bigserial primary key,
  bucket text not null,
  key_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_events_bucket_key on rate_events (bucket, key_hash, created_at);
create index if not exists rate_events_created_at on rate_events (created_at);
