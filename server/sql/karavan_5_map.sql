-- M2a: private atlas, persistent school-matched city placement. No economy/attack mutation.
begin;
create table if not exists kv.map_worlds (
 id text primary key, world_slot int not null unique check(world_slot between 1 and 4)
);
create table if not exists kv.map_regions (
 id text primary key, chapter int not null, data jsonb not null
);
create table if not exists kv.map_nodes (
 id text primary key, region_id text not null references kv.map_regions(id),
 chapter int not null, x int not null, z int not null, kind text not null, data jsonb not null
);
create table if not exists kv.map_edges (
 id text primary key, a text not null references kv.map_nodes(id), b text not null references kv.map_nodes(id),
 chapter int not null, condition text not null, known boolean not null, kind text not null
);
create table if not exists kv.map_city_slots (
 world_id text not null references kv.map_worlds(id), slot_id text not null,
 node_id text not null references kv.map_nodes(id), school text not null check(school in ('blue','green','red','amber')),
 ordinal int not null, user_id uuid unique references auth.users(id) on delete set null,
 assigned_at timestamptz, primary key(world_id,slot_id), unique(world_id,node_id)
);
create index if not exists map_free_slots on kv.map_city_slots(school,world_id,ordinal,slot_id) where user_id is null;
create index if not exists map_nodes_region on kv.map_nodes(region_id,chapter);
create index if not exists map_edges_a on kv.map_edges(a);
create index if not exists map_edges_b on kv.map_edges(b);
create index if not exists map_assigned_world on kv.map_city_slots(world_id,node_id) where user_id is not null;
create table if not exists kv.map_request_rate (user_id uuid primary key references auth.users(id) on delete cascade, at timestamptz not null, n int not null);
alter table kv.map_worlds enable row level security;
alter table kv.map_regions enable row level security;
alter table kv.map_nodes enable row level security;
alter table kv.map_edges enable row level security;
alter table kv.map_city_slots enable row level security;
alter table kv.map_request_rate enable row level security;
revoke all on kv.map_worlds,kv.map_regions,kv.map_nodes,kv.map_edges,kv.map_city_slots,kv.map_request_rate from public,anon,authenticated;
grant select on kv.map_worlds,kv.map_regions,kv.map_nodes,kv.map_edges,kv.map_city_slots,kv.map_request_rate to service_role;
grant update on kv.map_city_slots to service_role;
grant insert,update on kv.map_request_rate to service_role;

-- Identity is supplied by the authenticated Edge Function only; never trust client coordinates/school.
create or replace function public.kv_map_snapshot(p_user uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s jsonb; ch int; home kv.map_city_slots; mx int; mz int; count_req int;
 v_now timestamptz:=clock_timestamp();
begin
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||p_user::text,0));
 select state into s from kv.authority_states where user_id=p_user;
 if not found then return jsonb_build_object('ok',false,'code','NO_PORT'); end if;
 ch:=(s->>'chapter')::int;
 if ch<4 then return jsonb_build_object('ok',false,'code','MAP_LOCKED','chapterMin',4); end if;
 insert into kv.map_request_rate as mr(user_id,at,n) values(p_user,v_now,1)
 on conflict(user_id) do update set n=case when mr.at<v_now-interval '10 seconds' then 1 else mr.n+1 end,
 at=case when mr.at<v_now-interval '10 seconds' then v_now else mr.at end returning n into count_req;
 if count_req>8 then return jsonb_build_object('ok',false,'code','RATE_LIMIT'); end if;
 select * into home from kv.map_city_slots where user_id=p_user;
 if not found then
   select * into home from kv.map_city_slots where school=s->>'school' and user_id is null
    order by world_id,ordinal,slot_id for update skip locked limit 1;
   if not found then return jsonb_build_object('ok',false,'code','WORLD_FULL'); end if;
   update kv.map_city_slots set user_id=p_user,assigned_at=v_now where world_id=home.world_id and slot_id=home.slot_id;
 end if;
 select x,z into mx,mz from kv.map_nodes where id=home.node_id;
 -- Static published geography only; no actual resource quantities, live fleet coordinates,
 -- encounter state, hidden conditional routes or future chapter details.
 return jsonb_build_object('ok',true,'version','proposed_world_v1','world',home.world_id,
  'name','Верхние архипелаги','half',4800,'chapter',ch,'home',home.node_id,
  'regions',coalesce((select jsonb_agg(r.data order by r.id) from kv.map_regions r where r.chapter<=ch),'[]'::jsonb),
  'nodes',coalesce((select jsonb_agg(n.data order by n.id) from kv.map_nodes n join kv.map_regions r on r.id=n.region_id where n.chapter<=ch and r.chapter<=ch),'[]'::jsonb),
  'edges',coalesce((select jsonb_agg(jsonb_build_array(e.a,e.b,e.kind) order by e.id) from kv.map_edges e
    join kv.map_nodes a on a.id=e.a join kv.map_nodes b on b.id=e.b
    join kv.map_regions ar on ar.id=a.region_id join kv.map_regions br on br.id=b.region_id
    where e.chapter<=ch and e.condition='always' and e.known and e.a<e.b
    and a.chapter<=ch and b.chapter<=ch and ar.chapter<=ch and br.chapter<=ch),'[]'::jsonb),
  -- Own port and nearby public city profiles only (no auth IDs, wallets, private data).
  'cities',coalesce((select jsonb_agg(jsonb_build_object('node',c.node_id,'name',st.state->>'name','hall',(st.state->'b'->>'hall')::int,
       'tier',(st.state->'ship'->>'tier')::int,'school',c.school,'own',c.user_id=p_user) order by c.node_id)
      from kv.map_city_slots c join kv.map_nodes n on n.id=c.node_id join kv.authority_states st on st.user_id=c.user_id
      where c.world_id=home.world_id and (c.user_id=p_user or ((n.x-mx)::bigint^2+(n.z-mz)::bigint^2<=600^2))),'[]'::jsonb)
 );
end $$;
revoke all on function public.kv_map_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.kv_map_snapshot(uuid) to service_role;
notify pgrst,'reload schema';
commit;
