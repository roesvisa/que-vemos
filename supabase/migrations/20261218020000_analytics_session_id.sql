alter table public.analytics_events add column if not exists session_id uuid;
create index if not exists analytics_events_session_idx on public.analytics_events(session_id, created_at);
