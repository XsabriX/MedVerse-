-- Optional additive revision sync. Existing questions and progress are untouched.
begin;
create table if not exists public.medverse_revision_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null check (length(event_id) between 1 and 180),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=4096),
  created_at timestamptz not null default now(),
  primary key(user_id,event_id)
);
alter table public.medverse_revision_events enable row level security;
revoke all on public.medverse_revision_events from public,anon,authenticated;
grant select,insert on public.medverse_revision_events to authenticated;
create policy "Read own revision events" on public.medverse_revision_events for select to authenticated
  using (user_id=(select auth.uid()));
create policy "Insert own revision events" on public.medverse_revision_events for insert to authenticated
  with check (user_id=(select auth.uid()) and payload->>'id'=event_id
    and payload->>'kind' in ('answer','queue','bookmark','flashcard','label')
    and jsonb_typeof(payload->'concepts')='array' and jsonb_array_length(payload->'concepts')<=5
    and length(payload->>'question') between 1 and 100);
commit;
