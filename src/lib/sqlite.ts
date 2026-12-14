/** Turn the Postgres statements this app uses into D1 (SQLite) statements. Placeholders stay in order. */
export function toSqlite(text: string): string {
  let query = text;
  query = query.replace(/now\(\)\s*-\s*interval\s+'1 day'/gi, "datetime('now', '-1 day')");
  query = query.replace(/now\(\)\s*-\s*interval\s+'30 days'/gi, "datetime('now', '-30 days')");
  query = query.replace(/now\(\)\s*-\s*interval\s+'2 hours'/gi, "datetime('now', '-2 hours')");
  query = query.replace(/now\(\)\s*-\s*\(\$(\d+)::int\s*\*\s*interval\s+'1 millisecond'\)/gi, (_, index: string) => {
    return `datetime('now', printf('-%d seconds', $${index} / 1000))`;
  });
  query = query.replace(/\bnow\(\)/gi, "datetime('now')");
  query = query.replace(/count\(\*\)::int/gi, "count(*)");
  query = query.replace(/\$(\d+)/g, "?");
  return query;
}

export const d1Schema = `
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
create table if not exists events (
  id integer primary key autoincrement,
  created_at text not null default (datetime('now')),
  name text not null,
  repair text,
  brand text,
  query text,
  found integer,
  bucket text
);
create index if not exists events_name_time on events (name, created_at);
create table if not exists seed_prices (
  id text primary key,
  brand text not null,
  brand_slug text not null,
  repair text not null,
  repair_slug text not null,
  model text,
  price_usd integer not null,
  price_high integer,
  price_type text not null,
  kind text not null,
  provider text,
  job_year integer,
  job_month integer,
  region text,
  source_name text not null,
  source_url text,
  verified integer not null default 0
);
`;
