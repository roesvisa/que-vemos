create table if not exists public.analytics_events (
  id bigserial primary key,
  event_type text not null,
  mode text,
  duration text,
  people_count integer,
  want text[],
  avoid text[],
  year_min integer,
  round_num integer,
  matches_count integer,
  draw_kind text,
  created_at timestamptz not null default now()
);
alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from public, anon, authenticated;
grant select, insert on public.analytics_events to service_role;
grant usage, select on sequence public.analytics_events_id_seq to service_role;
create index if not exists analytics_events_type_created_idx on public.analytics_events(event_type, created_at desc);
