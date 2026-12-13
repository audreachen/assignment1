create table public.rotation_runs (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 run_id uuid not null,
 entry jsonb not null,
 updated_at timestamptz not null default now(),
 primary key(user_id,run_id),
 constraint valid_run check (jsonb_typeof(entry)='object' and entry ?& array['id','title','minutes','route','rating','ids','likes','note','album','date'] and entry->>'id'=run_id::text and jsonb_typeof(entry->'ids')='array' and jsonb_typeof(entry->'likes')='array' and jsonb_typeof(entry->'title')='string' and (entry->>'rating')::int between 0 and 5 and (entry->>'route')::int between 0 and 4 and octet_length(entry::text)<65536)
);
alter table public.rotation_runs enable row level security;
revoke all on public.rotation_runs from anon,public,authenticated;
grant select,insert,update on public.rotation_runs to authenticated;
create policy own_runs on public.rotation_runs for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index rotation_runs_recent on public.rotation_runs(user_id,updated_at desc);