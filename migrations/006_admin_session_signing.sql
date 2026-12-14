alter table admin_sessions add column if not exists token_hash text;
delete from admin_sessions;

create table if not exists session_signing_key (
  id integer primary key,
  secret text not null
);
