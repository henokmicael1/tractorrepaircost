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
