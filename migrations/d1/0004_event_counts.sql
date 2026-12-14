-- Daily action counts (analytics-v10). Aggregates only: no visitor id, no IP, no cookie, no personal data.
create table if not exists event_counts (
  day text not null,
  event text not null,
  source text not null,
  count integer not null default 0,
  primary key (day, event, source)
);
