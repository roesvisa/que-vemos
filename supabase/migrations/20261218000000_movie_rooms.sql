create table public.movie_rooms (
  id uuid primary key,
  version integer not null default 1,
  expires_at timestamptz not null default now() + interval '6 hours',
  data jsonb not null
);
alter table public.movie_rooms enable row level security;
revoke all on public.movie_rooms from public, anon, authenticated;
grant select, insert, update, delete on public.movie_rooms to service_role;
create index movie_rooms_expiry_idx on public.movie_rooms(expires_at);
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('en-comun-cleanup', '*/15 * * * *', $$delete from public.movie_rooms where expires_at <= now()$$);
