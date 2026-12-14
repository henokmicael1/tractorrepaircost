alter table submissions add column if not exists covers text not null default 'total';
alter table submissions add column if not exists price_kind text not null default 'paid';
alter table submissions add column if not exists notes text;
alter table submissions add column if not exists job_month integer;

alter table submissions drop constraint if exists submissions_price_usd_check;
alter table submissions add constraint submissions_price_usd_range check (price_usd >= 50 and price_usd <= 100000);
