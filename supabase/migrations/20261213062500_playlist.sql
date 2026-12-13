alter table public.ai_generated_media drop constraint ai_generated_media_kind_check, add constraint ai_generated_media_kind_check check (kind in ('energy_map','playlist'));
create function journey_private.label_playlist() returns trigger language plpgsql set search_path='' as $$
begin
 if new.output->>'kind'='playlist' then new.kind:='playlist'; end if;
 return new;
end $$;
create trigger label_playlist before insert on public.ai_generated_media for each row execute function journey_private.label_playlist();
alter table public.prompt_chains drop constraint prompt_chains_feature_check,add constraint prompt_chains_feature_check check(feature in ('studio','run_energy_map','run_playlist'));
do $$
declare cid uuid; f text; begin
foreach f in array array['studio','run_playlist'] loop
 insert into public.prompt_chains(name,description,feature) values(case when f='studio' then '01 · Build a running playlist' else 'In Rotation · Playlist v1' end,
 'Test with: 40 minutes at Riverside Park. I like Lorde and Japanese Breakfast. Start gently, build to a joyful push, finish calm. Past favorite: Be Sweet.',f) returning id into cid;
 insert into public.prompt_chain_steps(chain_id,model_id,position,name,prompt_template,temperature,output_kind)
 select cid,'5f6d6614-9cf3-4428-83f4-72c36fc0bc59'::uuid,n,label,body,0.45,'text' from (values
 (1,'Understand the runner','Summarize the runner’s desired emotional change, music preferences, location, and time in under 70 words. Use any supplied listening history only as secondary evidence. Do not invent preferences. Runner: {{input}}'),
 (2,'Plan the listening order','Turn this brief into a warm-up, main effort and finish. Describe the sound, timing and artist choices for each in under 90 words. Current wishes take priority over history. Brief: {{previous}}'),
 (3,'Choose and sequence songs','[PLAYLIST_V1] Build an ordered playlist from the supplied catalog for this plan: {{previous}}. Include requested artists when available, use a variety of artists, avoid repeated songs, and preserve the requested ending. Select enough tracks to cover the requested duration. Give it a short original title and a two-sentence explanation of the listening order.')) t(n,label,body);
 if f='run_playlist' then
 insert into public.prompt_chain_mixes(chain_id,name,weight,enabled) values(cid,'Personalized running playlists',100,true);
 end if;
end loop;
update public.prompt_chain_mixes set enabled=false,weight=0 where chain_id in (select id from public.prompt_chains where feature='run_energy_map');
end $$;
create function public.rotation_playlist_reviews() returns table(request_id uuid, playlist jsonb, rating int, edited boolean, reviewed_at timestamptz) language sql stable security definer set search_path='' as $$
 select distinct on (g.id) g.id,m.output,(r.entry->>'rating')::int,r.entry->'ids' is distinct from m.output->'ids',r.updated_at
 from public.generation_requests g join public.ai_generated_media m on m.request_id=g.id and m.kind='playlist'
 join public.rotation_runs r on r.user_id=g.user_id and r.entry->>'requestId'=g.id::text
 where public.is_fruit_stand_admin() and (r.entry->>'rating')::int between 1 and 5
 order by g.id,r.updated_at desc
$$;
revoke all on function public.rotation_playlist_reviews() from public,anon;
grant execute on function public.rotation_playlist_reviews() to authenticated;