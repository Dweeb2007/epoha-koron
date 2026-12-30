-- M2b: authoritative shared-world expeditions. Campaign flagship/save remains intact.
begin;
alter table kv.map_edges add column if not exists length_units int;
alter table kv.map_edges add column if not exists wind numeric not null default 1;
alter table kv.map_edges add column if not exists condition_id text;
alter table kv.map_edges add column if not exists corridor boolean not null default false;

create table if not exists kv.map_ship_stats(tier int primary key check(tier between 1 and 5),hp int not null,attack int not null,armor int not null,speed int not null,cargo int not null,shot_ms int not null);
create table if not exists kv.map_targets(node_id text primary key references kv.map_nodes(id),kind text not null check(kind in ('resource','pirate','boss','claim','beacon')),config jsonb not null);
create table if not exists kv.map_beacon_catalog(id text primary key, initial_node text not null references kv.map_nodes(id), candidates text[] not null, chapter int not null, duration_s int not null,vote_s int not null,tow_s int not null);
create table if not exists kv.map_beacons(world_id text not null references kv.map_worlds(id),id text not null references kv.map_beacon_catalog(id),active_node text not null references kv.map_nodes(id),owner uuid,
 vote_until bigint, tow_until bigint, tow_target text references kv.map_nodes(id),towing uuid, primary key(world_id,id));
create table if not exists kv.map_alliances(id uuid primary key default gen_random_uuid(),world_id text not null references kv.map_worlds(id),tag text not null check(tag ~ '^[A-Z0-9]{3,5}$'),name text not null check(char_length(name) between 2 and 24),leader uuid not null references auth.users(id) on delete cascade,unique(world_id,tag));
create table if not exists kv.map_members(user_id uuid primary key references auth.users(id) on delete cascade,alliance_id uuid not null references kv.map_alliances(id) on delete cascade,role text not null check(role in ('leader','officer','member')),joined_at timestamptz not null default now());
-- Ownership is withdrawn if its alliance is removed; no stranded beacon identity.
do $$ begin
 if not exists(select 1 from pg_constraint where conname='map_beacon_owner_fk' and conrelid='kv.map_beacons'::regclass) then
  alter table kv.map_beacons add constraint map_beacon_owner_fk foreign key(owner) references kv.map_alliances(id) on delete set null;
 end if;
end $$;
create index if not exists map_members_a on kv.map_members(alliance_id);
create table if not exists kv.map_claims(world_id text not null references kv.map_worlds(id),node_id text not null references kv.map_nodes(id),owner uuid not null references kv.map_alliances(id) on delete cascade,primary key(world_id,node_id));
create index if not exists map_claims_owner on kv.map_claims(owner);

create table if not exists kv.map_fleets(
 user_id uuid primary key references auth.users(id) on delete cascade,world_id text not null references kv.map_worlds(id),home text not null references kv.map_nodes(id),
 node_id text not null references kv.map_nodes(id),tier int not null references kv.map_ship_stats(tier),hp int not null check(hp>=0),
 status text not null default 'idle' check(status in ('idle','travel','gather','combat','repair','rescued','capture','tow')),
 started bigint not null default 0,until_ms bigint not null default 0,path jsonb not null default '[]',
 cargo jsonb not null default '{"wood":0,"metal":0,"crystal":0}',payload jsonb not null default '{}',
 emergency_metal int not null default 30 check(emergency_metal between 0 and 30),updated_at timestamptz not null default now()
);
create index if not exists map_fleets_world on kv.map_fleets(world_id,node_id);
create index if not exists map_fleets_active on kv.map_fleets(world_id,status,until_ms);
create table if not exists kv.map_target_state(world_id text not null references kv.map_worlds(id),node_id text not null references kv.map_targets(node_id),remaining int not null check(remaining>=0),generation int not null default 1,respawn_ms bigint not null default 0,primary key(world_id,node_id));
create table if not exists kv.map_contrib(world_id text not null,node_id text not null,generation int not null,user_id uuid not null references auth.users(id) on delete cascade,damage int not null check(damage>0),primary key(world_id,node_id,generation,user_id));
create table if not exists kv.map_prizes(world_id text not null,node_id text not null,generation int not null,user_id uuid not null references auth.users(id) on delete cascade,
 wood int not null check(wood>=0),metal int not null check(metal>=0),crystal int not null check(crystal>=0),xp int not null check(xp>=0),primary key(world_id,node_id,generation,user_id));
create index if not exists map_prizes_user on kv.map_prizes(user_id) where wood+metal+crystal+xp>0;
create table if not exists kv.map_capture(world_id text not null references kv.map_worlds(id),node_id text not null references kv.map_nodes(id),beacon_id text,
 ends_ms bigint not null,last_ms bigint not null,scores jsonb not null default '{}',primary key(world_id,node_id));
create table if not exists kv.map_votes(world_id text not null,beacon_id text not null,user_id uuid not null references auth.users(id) on delete cascade,choice text not null references kv.map_nodes(id),primary key(world_id,beacon_id,user_id));
create table if not exists kv.map_receipts(user_id uuid not null references auth.users(id) on delete cascade,id text not null,request jsonb not null,result jsonb not null,at timestamptz not null default now(),primary key(user_id,id));
create index if not exists map_receipts_age on kv.map_receipts(user_id,at);
create table if not exists kv.map_play_rate(user_id uuid primary key references auth.users(id) on delete cascade,at timestamptz not null,n int not null);

-- No client-readable or client-writable state. All helpers are security invoker.
do $$ declare t text; begin
 foreach t in array array['map_ship_stats','map_targets','map_beacon_catalog','map_beacons','map_alliances','map_members','map_claims','map_fleets','map_target_state','map_contrib','map_prizes','map_capture','map_votes','map_receipts','map_play_rate'] loop
  execute format('alter table kv.%I enable row level security',t);
  execute format('revoke all on kv.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update,delete on kv.%I to service_role',t);
 end loop;
end $$;
-- Explicitly only private backend helpers. Map data still chapter-gated.
create or replace function kv.map_allowed(p_node text,p_ch int) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from kv.map_nodes n join kv.map_regions r on r.id=n.region_id where n.id=p_node and greatest(n.chapter,r.chapter)<=p_ch)
$$;
create or replace function kv.map_fail(p_code text) returns void language plpgsql security invoker set search_path='' as $$begin raise exception using errcode='P0002',message=p_code;end$$;
create or replace function kv.map_ms() returns bigint language sql volatile security invoker set search_path='' as $$select floor(extract(epoch from clock_timestamp())*1000)::bigint$$;
create or replace function kv.map_cargo_sum(p jsonb) returns int language sql immutable security invoker set search_path='' as $$select coalesce((p->>'wood')::int,0)+coalesce((p->>'metal')::int,0)+coalesce((p->>'crystal')::int,0)$$;
create or replace function kv.map_damage(a int,b int) returns int language sql immutable security invoker set search_path='' as $$select greatest(1,(a*100)/(100+b))$$;
-- Directed deterministic Dijkstra, actual authored distances, wind. Exclude irrelevant city leaves.
-- All chapter-eligible always-open links and currently active beacon shortcuts, never weather/detour guesses.
create or replace function kv.map_connected_claims(p_world text,p_alliance uuid,p_ch int) returns text[] language sql stable security invoker set search_path='' as $$
 with recursive owned as (
  select c.node_id from kv.map_claims c where c.world_id=p_world and c.owner=p_alliance and kv.map_allowed(c.node_id,p_ch)
  union select b.active_node from kv.map_beacons b where b.world_id=p_world and b.owner=p_alliance and kv.map_allowed(b.active_node,p_ch)
 ), walk(node_id) as (
  select o.node_id from owned o join kv.map_targets t on t.node_id=o.node_id where t.kind='claim' and t.config->>'site'='fortress'
  union
  select e.b from walk w join kv.map_edges e on e.a=w.node_id join owned o on o.node_id=e.b
   where e.corridor and e.chapter<=p_ch and (e.condition='always' or (e.condition='active_beacon_stop' and exists(select 1 from kv.map_beacons b where b.world_id=p_world and b.id||'|'||b.active_node=e.condition_id)))
 )
 select coalesce(array_agg(node_id),'{}'::text[]) from walk
$$;
create or replace function kv.map_route(p_world text,p_from text,p_to text,p_ch int,p_speed numeric,p_alliance uuid default null) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare ds jsonb:=jsonb_build_object(p_from,0); ps jsonb:=jsonb_build_object(p_from,jsonb_build_array(p_from));
 done text[]:='{}'; cur text; d bigint; nd bigint; route jsonb; e record; item text; result jsonb:='[]'; n record; i int:=0; connected text[]:=kv.map_connected_claims(p_world,p_alliance,p_ch);
begin
 if p_speed<1 or not kv.map_allowed(p_from,p_ch) or not kv.map_allowed(p_to,p_ch) then return null;end if;
 loop
  select key,value::bigint into cur,d from jsonb_each_text(ds) where not(key=any(done)) order by value::bigint,(ps->key)::text limit 1;
  if cur is null then return null;end if;
  if cur=p_to then exit;end if;
  done:=array_append(done,cur);i:=i+1;if i>1200 then return null;end if;
  for e in select m.b,m.length_units,m.wind,
    case when p_alliance is not null and m.corridor and m.a=any(connected) and m.b=any(connected) then 1.15 else 1 end boost
   from kv.map_edges m join kv.map_nodes b on b.id=m.b join kv.map_regions r on r.id=b.region_id
   where m.a=cur and m.chapter<=p_ch and greatest(b.chapter,r.chapter)<=p_ch and (b.kind<>'city_slot' or b.id=p_to) and not(m.b=any(done))
    and m.length_units>0 and (m.condition='always' or (m.condition='active_beacon_stop' and exists(select 1 from kv.map_beacons mb where mb.world_id=p_world and mb.id||'|'||mb.active_node=m.condition_id)))
   order by m.b loop
    nd:=d+ceil(1000*e.length_units/greatest(1,p_speed*e.wind*e.boost))::bigint;
    route:=(ps->cur)||jsonb_build_array(e.b);
    if not(ds?e.b) or nd<(ds->>e.b)::bigint or (nd=(ds->>e.b)::bigint and route::text<(ps->e.b)::text) then
      ds:=ds||jsonb_build_object(e.b,nd);ps:=ps||jsonb_build_object(e.b,route);
    end if;
  end loop;
 end loop;
 for item in select jsonb_array_elements_text(ps->p_to) loop
  select x,z into n from kv.map_nodes where id=item;
  result:=result||jsonb_build_array(jsonb_build_object('node',item,'x',n.x,'z',n.z,'ms',(ds->>item)::bigint));
 end loop;
 return result;
end $$;
-- Position is derived from stored route and server clock, not client reports.
create or replace function kv.map_position(f kv.map_fleets,t bigint) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare a jsonb;b jsonb; i int; q numeric; n record;elapsed bigint:=greatest(0,t-f.started);
begin
 if f.status in ('travel','tow','rescued') and jsonb_array_length(f.path)>1 then
  for i in 1..jsonb_array_length(f.path)-1 loop
   a:=f.path->(i-1);b:=f.path->i;
   if elapsed<=(b->>'ms')::bigint or i=jsonb_array_length(f.path)-1 then
    q:=greatest(0,least(1,(elapsed-(a->>'ms')::bigint)::numeric/greatest(1,(b->>'ms')::bigint-(a->>'ms')::bigint)));
    return jsonb_build_object('x',(a->>'x')::numeric+q*((b->>'x')::numeric-(a->>'x')::numeric),'z',(a->>'z')::numeric+q*((b->>'z')::numeric-(a->>'z')::numeric));
   end if;
  end loop;
 end if;
 select x,z into n from kv.map_nodes where id=f.node_id;return jsonb_build_object('x',n.x,'z',n.z);
end $$;
-- Lazily reset shared spawn only after its authored cooldown.
create or replace function kv.map_spawn(p_world text,p_node text,t bigint) returns kv.map_target_state language plpgsql security invoker set search_path='' as $$
declare v kv.map_target_state; maxleft int; cfg jsonb;
begin
 select config into cfg from kv.map_targets where node_id=p_node and kind in ('resource','pirate','boss');
 if cfg is null then perform kv.map_fail('BAD_TARGET');end if;
 maxleft:=coalesce((cfg->>'capacity')::int,(cfg->>'hp')::int);
 insert into kv.map_target_state(world_id,node_id,remaining) values(p_world,p_node,maxleft) on conflict do nothing;
 select * into v from kv.map_target_state where world_id=p_world and node_id=p_node for update;
 if v.remaining=0 and v.respawn_ms>0 and v.respawn_ms<=t then
  update kv.map_target_state set remaining=maxleft,generation=generation+1,respawn_ms=0 where world_id=p_world and node_id=p_node returning * into v;
 end if;return v;
end $$;
-- Pay the exact reward pool across contributors, conserving each resource and XP.
create or replace function kv.map_award(p_world text,p_node text,p_gen int,cfg jsonb) returns void language sql security invoker set search_path='' as $$
 with base as (select user_id,damage,sum(damage) over() total from kv.map_contrib where world_id=p_world and node_id=p_node and generation=p_gen),
 parts as (select user_id,k,((cfg->'reward'->>k)::bigint*damage/total)::int n,mod((cfg->'reward'->>k)::bigint*damage,total) rem,(cfg->'reward'->>k)::int pool from base cross join unnest(array['wood','metal','crystal','xp']) k),
 ranked as (select *,sum(n) over(partition by k) used,row_number() over(partition by k order by rem desc,user_id) rn from parts),
 values1 as (select user_id,k,n+case when rn<=pool-used then 1 else 0 end v from ranked)
 insert into kv.map_prizes(world_id,node_id,generation,user_id,wood,metal,crystal,xp)
 select p_world,p_node,p_gen,user_id,max(v) filter(where k='wood'),max(v) filter(where k='metal'),max(v) filter(where k='crystal'),max(v) filter(where k='xp') from values1 group by user_id on conflict do nothing
$$;
-- Safe emergency return; 20% cargo lost, no destruction of port/story ship.
create or replace function kv.map_rescue(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets;a record;b record;c jsonb;
begin
 select * into f from kv.map_fleets where user_id=p_user;select x,z into a from kv.map_nodes where id=f.node_id;select x,z into b from kv.map_nodes where id=f.home;
 c:=jsonb_build_object('wood',(f.cargo->>'wood')::int-floor((f.cargo->>'wood')::int*.2)::int,'metal',(f.cargo->>'metal')::int-floor((f.cargo->>'metal')::int*.2)::int,'crystal',(f.cargo->>'crystal')::int-floor((f.cargo->>'crystal')::int*.2)::int);
 update kv.map_fleets set status='rescued',hp=0,started=t,until_ms=t+30000,cargo=c,payload='{}',
 path=jsonb_build_array(jsonb_build_object('node',f.node_id,'x',a.x,'z',a.z,'ms',0),jsonb_build_object('node',f.home,'x',b.x,'z',b.z,'ms',30000)),updated_at=clock_timestamp() where user_id=p_user;
end $$;
-- Settle resource collection, travel/towing, repair, combat. Lazy by server timestamps.
create or replace function kv.map_settle(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; cfg jsonb; v kv.map_target_state; q int; r text; dest text; st kv.map_ship_stats; beacon text;
begin
 select * into f from kv.map_fleets where user_id=p_user for update;
 if not found or f.status in ('idle','capture') or f.until_ms>t then return;end if;
 if f.status in ('travel','tow','rescued') then
  dest:=f.path->-1->>'node';
  if f.status='tow' then
   beacon:=f.payload->>'beacon';
   update kv.map_beacons set active_node=dest,tow_target=null,tow_until=null,towing=null where world_id=f.world_id and id=beacon and towing=f.user_id and tow_target=dest and tow_until>=f.until_ms;
  end if;
  update kv.map_fleets set status='idle',node_id=dest,path='[]',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 elsif f.status='gather' then
  select config into cfg from kv.map_targets where node_id=f.node_id and kind='resource';select * into st from kv.map_ship_stats where tier=f.tier;
  v:=kv.map_spawn(f.world_id,f.node_id,t);r:=cfg->>'resource';q:=least(v.remaining,st.cargo-kv.map_cargo_sum(f.cargo),(f.payload->>'amount')::int);
  -- Reservation generation: a fleet cannot reopen a respawned node with stale timer.
  if v.generation<>(f.payload->>'gen')::int then q:=0;end if;q:=greatest(0,q);
  update kv.map_target_state set remaining=remaining-q,respawn_ms=case when remaining-q=0 and remaining>0 then t+(cfg->>'respawn')::int*1000 else respawn_ms end where world_id=f.world_id and node_id=f.node_id;
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',cargo=jsonb_set(cargo,array[r],to_jsonb((cargo->>r)::int+q)),updated_at=clock_timestamp() where user_id=p_user;
 elsif f.status='repair' then
  select * into st from kv.map_ship_stats where tier=f.tier;update kv.map_fleets set status='idle',hp=st.hp,started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 else
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 end if;
end $$;
-- Deposit cargo/prizes into the same authoritative wallet. Preserve overflow in cargo/prize ledger.
-- Existing core uses identical user advisory lock and revision CAS. No campaign fields overwritten.
create or replace function kv.map_deposit(p_user uuid) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; s jsonb; w jsonb; cap int; r text; q int; prize record; dwood int;dmetal int;dcrystal int; dxp int; warehouse int; changed boolean:=false;
begin
 select * into f from kv.map_fleets where user_id=p_user;
 if f.node_id<>f.home or f.status not in ('idle','repair') then return;end if;
 select state into s from kv.authority_states where user_id=p_user for update;w:=s->'w';warehouse:=coalesce((s->'b'->>'warehouse')::int,0);
 foreach r in array array['wood','metal','crystal'] loop
  cap:=case r when 'wood' then case when warehouse=0 then 1000 else 5000*warehouse end when 'metal' then case when warehouse=0 then 800 else 4000*warehouse end else case when warehouse=0 then 100 else 600*warehouse end end;
  q:=greatest(0,least((f.cargo->>r)::int,cap-(w->>r)::int));
  if q>0 then w:=jsonb_set(w,array[r],to_jsonb((w->>r)::int+q));f.cargo:=jsonb_set(f.cargo,array[r],to_jsonb((f.cargo->>r)::int-q));changed:=true;end if;
 end loop;
 update kv.map_fleets set cargo=f.cargo where user_id=p_user and cargo is distinct from f.cargo;
 for prize in select * from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0 order by world_id,node_id,generation for update loop
  dwood:=greatest(0,least(prize.wood,(case when warehouse=0 then 1000 else 5000*warehouse end)-(w->>'wood')::int));
  dmetal:=greatest(0,least(prize.metal,(case when warehouse=0 then 800 else 4000*warehouse end)-(w->>'metal')::int));
  dcrystal:=greatest(0,least(prize.crystal,(case when warehouse=0 then 100 else 600*warehouse end)-(w->>'crystal')::int));dxp:=prize.xp;
  if dwood+dmetal+dcrystal+dxp>0 then
   w:=jsonb_build_object('wood',(w->>'wood')::int+dwood,'metal',(w->>'metal')::int+dmetal,'crystal',(w->>'crystal')::int+dcrystal);
   s:=jsonb_set(s,'{xp}',to_jsonb(coalesce((s->>'xp')::int,0)+dxp));changed:=true;
   update kv.map_prizes set wood=wood-dwood,metal=metal-dmetal,crystal=crystal-dcrystal,xp=0 where world_id=prize.world_id and node_id=prize.node_id and generation=prize.generation and user_id=p_user;
  end if;
 end loop;
 if changed then update kv.authority_states set state=jsonb_set(s,'{w}',w),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
-- Capture windows are published when an eligible alliance starts contesting a site.
-- Time accrues only to a single eligible alliance present at the site; ties keep owner.
create or replace function kv.map_control_tick(p_world text,t bigint) returns void language plpgsql security invoker set search_path='' as $$
<<control>>
declare c kv.map_capture; side uuid; sides int; elapsed bigint; scores jsonb; winner uuid; top_score bigint; tie_count int; b kv.map_beacons; choice text; cnt int;
begin
 for c in select * from kv.map_capture where world_id=p_world order by node_id for update loop
  elapsed:=greatest(0,least(t,c.ends_ms)-c.last_ms);scores:=c.scores;
  select count(distinct m.alliance_id),min(m.alliance_id::text)::uuid into sides,side from kv.map_fleets f join kv.map_members m using(user_id) join kv.map_alliances a on a.id=m.alliance_id
    where f.world_id=p_world and a.world_id=p_world and f.node_id=c.node_id and f.status='capture' and f.hp>0;
  if elapsed>0 and sides=1 then scores:=scores||jsonb_build_object(side::text,coalesce((scores->>side::text)::bigint,0)+elapsed);end if;
  if t<c.ends_ms then update kv.map_capture set scores=control.scores,last_ms=least(t,c.ends_ms) where world_id=p_world and node_id=c.node_id;
  else
   select max(value::bigint) into top_score from jsonb_each_text(scores);
   select count(*),min(key)::uuid into tie_count,winner from jsonb_each_text(scores) where value::bigint=top_score and top_score>0 and exists(select 1 from kv.map_alliances a where a.id=key::uuid and a.world_id=p_world);
   if tie_count=1 then
    if c.beacon_id is not null then
     update kv.map_beacons set owner=winner,vote_until=c.ends_ms+bc.vote_s*1000,tow_until=null,tow_target=null,towing=null from kv.map_beacon_catalog bc where world_id=p_world and kv.map_beacons.id=c.beacon_id and bc.id=c.beacon_id;
     delete from kv.map_votes where world_id=p_world and beacon_id=c.beacon_id;
    else
     insert into kv.map_claims(world_id,node_id,owner) values(p_world,c.node_id,winner) on conflict(world_id,node_id) do update set owner=excluded.owner;
    end if;
   end if;
   update kv.map_fleets set status='idle',started=0,until_ms=greatest(0,until_ms),payload='{}' where world_id=p_world and node_id=c.node_id and status='capture';
   delete from kv.map_capture where world_id=p_world and node_id=c.node_id;
  end if;
 end loop;
 for b in select * from kv.map_beacons where world_id=p_world and vote_until is not null and vote_until<=t order by id for update loop
  select max(n) into top_score from (select count(*) n from kv.map_votes v join kv.map_members m using(user_id) where v.world_id=p_world and v.beacon_id=b.id and m.alliance_id=b.owner group by v.choice) q;
  select count(*),min(q.choice) into cnt,choice from (select v.choice,count(*) n from kv.map_votes v join kv.map_members m using(user_id) where v.world_id=p_world and v.beacon_id=b.id and m.alliance_id=b.owner group by v.choice) q where q.n=top_score;
  if cnt=1 and choice<>b.active_node and b.owner is not null then
   update kv.map_beacons set vote_until=null,tow_target=choice,tow_until=b.vote_until+bc.tow_s*1000,towing=null from kv.map_beacon_catalog bc where world_id=p_world and kv.map_beacons.id=b.id and bc.id=b.id;
  else update kv.map_beacons set vote_until=null,tow_target=null,tow_until=null,towing=null where world_id=p_world and id=b.id;end if;
  delete from kv.map_votes where world_id=p_world and beacon_id=b.id;
 end loop;
 -- A completed tow is settled before this function, so expired undelivered proposals revert.
 update kv.map_beacons set tow_target=null,tow_until=null,towing=null where world_id=p_world and tow_until is not null and tow_until<t;
end $$;

-- Shared state snapshot: only resource/enemy amounts and other fleets inside actual 60-unit sight.
-- Territory ownership and active control windows are public objectives, not hidden fleet positions.
create or replace function kv.map_live(p_user uuid,t bigint) returns jsonb language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; st kv.map_ship_stats; s jsonb; ch int; a uuid; p jsonb; hx int; hz int;
begin
 select * into f from kv.map_fleets where user_id=p_user;select * into st from kv.map_ship_stats where tier=f.tier;
 select state into s from kv.authority_states where user_id=p_user;ch:=(s->>'chapter')::int;
 select alliance_id into a from kv.map_members where user_id=p_user;
 p:=kv.map_position(f,t);select x,z into hx,hz from kv.map_nodes where id=f.home;
 return jsonb_build_object('serverTime',t,'chapter',ch,'world',f.world_id,'wallet',s->'w',
 'fleet',jsonb_build_object('home',f.home,'node',f.node_id,'tier',f.tier,'hp',f.hp,'maxHp',st.hp,'attack',st.attack,'armor',st.armor,'capacity',st.cargo,'cargo',f.cargo,'status',f.status,'start',f.started,'until',f.until_ms,'path',f.path,'position',p,'emergency',f.emergency_metal),
 'prizes',coalesce((select jsonb_build_object('wood',coalesce(sum(wood),0),'metal',coalesce(sum(metal),0),'crystal',coalesce(sum(crystal),0),'xp',coalesce(sum(xp),0)) from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0),'{}'::jsonb),
 'targets',coalesce((select jsonb_agg(jsonb_build_object('node',n.id,'kind',m.kind,'config',m.config,
  'remaining',case when v.remaining is null or (v.remaining=0 and v.respawn_ms<=t) then coalesce((m.config->>'capacity')::int,(m.config->>'hp')::int) else v.remaining end,
  'respawn',case when v.respawn_ms>t then v.respawn_ms else 0 end))
  from kv.map_targets m join kv.map_nodes n on n.id=m.node_id join kv.map_regions r on r.id=n.region_id
  left join kv.map_target_state v on v.world_id=f.world_id and v.node_id=m.node_id
  where m.kind in ('resource','pirate','boss') and greatest(n.chapter,r.chapter,coalesce((m.config->>'chapter')::int,0))<=ch
   and (((n.x-(p->>'x')::numeric)^2+(n.z-(p->>'z')::numeric)^2<=3600) or ((n.x-hx)::bigint^2+(n.z-hz)::bigint^2<=3600))),'[]'::jsonb),
 'others',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('home',o.home,'node',o.node_id,'name',os.state->>'name','school',os.state->>'school','hp',o.hp,'maxHp',ss.hp,'tier',o.tier,'status',o.status,'position',pos.v,'alliance',ga.tag,'hostile',a is not null and gm.alliance_id is not null and a<>gm.alliance_id) j
  from kv.map_fleets o join kv.authority_states os using(user_id) join kv.map_ship_stats ss on ss.tier=o.tier left join kv.map_members gm using(user_id) left join kv.map_alliances ga on ga.id=gm.alliance_id cross join lateral (select kv.map_position(o,t) v) pos
  where o.world_id=f.world_id and o.user_id<>p_user and (o.node_id<>o.home or o.status in ('travel','tow'))
  and (((pos.v->>'x')::numeric-(p->>'x')::numeric)^2+((pos.v->>'z')::numeric-(p->>'z')::numeric)^2<=3600
       or ((pos.v->>'x')::numeric-hx)^2+((pos.v->>'z')::numeric-hz)^2<=3600)
  order by o.home limit 60) x),'[]'::jsonb),
 'alliance', (select jsonb_build_object('tag',g.tag,'name',g.name,'role',m.role,'count',(select count(*) from kv.map_members mm where mm.alliance_id=g.id),
 'members',(select jsonb_agg(jsonb_build_object('home',cs.node_id,'name',st2.state->>'name','role',mm.role) order by mm.role,cs.node_id) from kv.map_members mm join kv.map_city_slots cs using(user_id) join kv.authority_states st2 using(user_id) where mm.alliance_id=g.id))
  from kv.map_members m join kv.map_alliances g on g.id=m.alliance_id where m.user_id=p_user),
 'alliances',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('tag',g.tag,'name',g.name,'count',(select count(*) from kv.map_members m where m.alliance_id=g.id)) j from kv.map_alliances g where g.world_id=f.world_id order by g.tag limit 100) x),'[]'::jsonb),
 'claims',coalesce((select jsonb_agg(jsonb_build_object('node',m.node_id,'radius',m.config->'radius','site',m.config->'site','owner',g.tag,'mine',c.owner=a)) from kv.map_targets m left join kv.map_claims c on c.world_id=f.world_id and c.node_id=m.node_id left join kv.map_alliances g on g.id=c.owner where m.kind='claim' and kv.map_allowed(m.node_id,ch)),'[]'::jsonb),
 'beacons',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'node',b.active_node,'owner',g.tag,'mine',b.owner=a,'candidates',bc.candidates,'voteUntil',b.vote_until,'towUntil',b.tow_until,'towTarget',b.tow_target,'voted',(select v.choice from kv.map_votes v where v.world_id=f.world_id and v.beacon_id=b.id and v.user_id=p_user))) from kv.map_beacons b join kv.map_beacon_catalog bc on bc.id=b.id left join kv.map_alliances g on g.id=b.owner where b.world_id=f.world_id and bc.chapter<=ch and kv.map_allowed(b.active_node,ch)),'[]'::jsonb),
 'capture',coalesce((select jsonb_agg(jsonb_build_object('node',c.node_id,'end',c.ends_ms,'scores',coalesce((select jsonb_object_agg(g.tag,(v.value)::bigint) from jsonb_each_text(c.scores) v join kv.map_alliances g on g.id=v.key::uuid),'{}'::jsonb))) from kv.map_capture c where c.world_id=f.world_id and kv.map_allowed(c.node_id,ch)),'[]'::jsonb),
 'shortcuts',coalesce((select jsonb_agg(jsonb_build_array(e.a,e.b,e.kind)) from kv.map_edges e join kv.map_beacons b on b.world_id=f.world_id and b.id||'|'||b.active_node=e.condition_id where e.condition='active_beacon_stop' and e.a<e.b and e.chapter<=ch and kv.map_allowed(e.a,ch) and kv.map_allowed(e.b,ch)),'[]'::jsonb)
 );
end $$;
-- The only new public RPC; service role exclusively. All game commands are serialized by world
-- during early-access M2, then by player for the campaign wallet CAS. No cross-world access.
create or replace function public.kv_map_play(p_user uuid,p_action text default null,p_id text default null,p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
<<play>>
declare home kv.map_city_slots;f kv.map_fleets;other kv.map_fleets;s jsonb;ch int;t bigint;count_req int;st kv.map_ship_stats;ost kv.map_ship_stats;
 req jsonb; previous kv.map_receipts;res jsonb:=jsonb_build_object('ok',true);cfg jsonb;target kv.map_targets;spawn kv.map_target_state;
 a uuid;oa uuid;guild kv.map_alliances;member kv.map_members;node text;path jsonb;duration bigint;q int;cost int;blocks int;metal int;loss int;dmg int;ret int;rounds int;hp int;ehp int;hit int;enemy_attack int;phase jsonb;
 beacon kv.map_beacons;bc kv.map_beacon_catalog; c kv.map_capture;rec record;action_args text[];n text;tag text;title text;
begin
 if p_args is null or jsonb_typeof(p_args)<>'object' or pg_column_size(p_args)>2000 then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
 if (p_action is null and (p_id is not null or p_args<>'{}'::jsonb)) or (p_action is not null and (p_id is null or p_id!~'^[A-Za-z0-9_-]{8,80}$')) then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
 select * into home from kv.map_city_slots where user_id=p_user;
 if not found then return jsonb_build_object('ok',false,'code','OPEN_MAP_FIRST');end if;
 -- Fixed lock order: world then own player. Never take another player's authority lock.
 perform pg_advisory_xact_lock(hashtextextended('kv_map_play:'||home.world_id,0));
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||p_user::text,0));
 t:=kv.map_ms();select state into s from kv.authority_states where user_id=p_user;
 if not found then return jsonb_build_object('ok',false,'code','NO_PORT');end if;
 ch:=(s->>'chapter')::int;if ch<4 then return jsonb_build_object('ok',false,'code','MAP_LOCKED');end if;
 insert into kv.map_play_rate as mr(user_id,at,n) values(p_user,clock_timestamp(),1) on conflict(user_id) do update set n=case when mr.at<clock_timestamp()-interval '10 seconds' then 1 else mr.n+1 end,at=case when mr.at<clock_timestamp()-interval '10 seconds' then clock_timestamp() else mr.at end returning mr.n into count_req;
 if count_req>18 then return jsonb_build_object('ok',false,'code','RATE_LIMIT');end if;
 -- One dedicated expedition frigate unlocked by campaign, mirrors paid ship tier only at home.
 select * into st from kv.map_ship_stats where tier=(s->'ship'->>'tier')::int;
 if not found then return jsonb_build_object('ok',false,'code','NO_SHIP');end if;
 insert into kv.map_fleets(user_id,world_id,home,node_id,tier,hp) values(p_user,home.world_id,home.node_id,home.node_id,st.tier,st.hp) on conflict do nothing;
 -- Process timed arrivals and harvests in server completion order, independent of who polls.
 for rec in select user_id from kv.map_fleets where world_id=home.world_id and status not in ('idle','capture') and until_ms<=t order by until_ms,user_id loop perform kv.map_settle(rec.user_id,t);end loop;
 perform kv.map_control_tick(home.world_id,t);
 perform kv.map_deposit(p_user);
 select * into f from kv.map_fleets where user_id=p_user for update;
 select state into s from kv.authority_states where user_id=p_user;
 if f.tier<st.tier and f.node_id=f.home and f.status='idle' and f.hp>0 then
  select * into ost from kv.map_ship_stats where tier=f.tier;
  update kv.map_fleets set tier=st.tier,hp=least(st.hp,f.hp+st.hp-ost.hp) where user_id=p_user returning * into f;
 end if;
 select * into st from kv.map_ship_stats where tier=f.tier;
 select * into member from kv.map_members where user_id=p_user;a:=member.alliance_id;
 if p_action is null then return jsonb_build_object('ok',true,'live',kv.map_live(p_user,t));end if;
 req:=jsonb_build_object('action',p_action,'args',p_args);
 select * into previous from kv.map_receipts where user_id=p_user and id=p_id;
 if found then
  if previous.request<>req then return jsonb_build_object('ok',false,'code','ID_REUSED');end if;
  return previous.result||jsonb_build_object('repeat',true,'live',kv.map_live(p_user,t));
 end if;
 -- Game errors roll back only the requested action, not legitimate timed settlement.
 begin
  action_args:=case p_action when 'move' then array['node'] when 'attack_player' then array['home'] when 'alliance_create' then array['tag','name'] when 'alliance_join' then array['tag'] when 'alliance_promote' then array['home'] when 'alliance_transfer' then array['home'] when 'beacon_vote' then array['beacon','node'] when 'beacon_tow' then array['beacon'] else array[]::text[] end;
  if (p_args-action_args)<>'{}'::jsonb or exists(select 1 from unnest(action_args) k where jsonb_typeof(p_args->k) is distinct from 'string') then perform kv.map_fail('BAD_REQUEST');end if;
  if p_action in ('move','return','gather','attack','repair','capture','beacon_tow') and (f.status<>'idle' or f.until_ms>t) then perform kv.map_fail('FLEET_BUSY');end if;
  if p_action in ('move','gather','attack','capture','beacon_tow','attack_player') and f.hp<=0 then perform kv.map_fail('REPAIR_REQUIRED');end if;
  if p_action in ('move','return','beacon_tow') then
   node:=case when p_action='return' then f.home else p_args->>'node' end;
   if p_action='beacon_tow' then
    select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon' for update;
    if not found or a is null or beacon.owner is distinct from a or beacon.active_node<>f.node_id or beacon.tow_target is null or beacon.tow_until<t or beacon.towing is not null then perform kv.map_fail('NO_TOW');end if;
    node:=beacon.tow_target;
   end if;
   if node is null or length(node)>120 or not kv.map_allowed(node,ch) or node=f.node_id or exists(select 1 from kv.map_nodes where id=node and kind='city_slot' and id<>f.home) then perform kv.map_fail('BAD_TARGET');end if;
   path:=kv.map_route(f.world_id,f.node_id,node,ch,st.speed*case when p_action='beacon_tow' then .65 else 1 end,a);
   if path is null or jsonb_array_length(path)<2 then perform kv.map_fail('NO_ROUTE');end if;
   duration:=(path->-1->>'ms')::bigint;
   if p_action='beacon_tow' and t+duration>beacon.tow_until then perform kv.map_fail('TOW_TOO_LATE');end if;
   update kv.map_fleets set status=case when p_action='beacon_tow' then 'tow' else 'travel' end,started=t,until_ms=t+duration,path=play.path,payload=case when p_action='beacon_tow' then jsonb_build_object('beacon',beacon.id) else '{}' end,updated_at=clock_timestamp() where user_id=p_user;
   if p_action='beacon_tow' then update kv.map_beacons set towing=p_user where world_id=f.world_id and id=beacon.id;end if;
   res:=jsonb_build_object('ok',true,'code','DEPARTED','duration',duration);
  elsif p_action='gather' then
   select * into target from kv.map_targets where node_id=f.node_id and kind='resource';if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);q:=least(spawn.remaining,st.cargo-kv.map_cargo_sum(f.cargo));
   if q<=0 then perform kv.map_fail(case when spawn.remaining=0 then 'DEPLETED' else 'CARGO_FULL' end);end if;
   duration:=ceil(q::numeric/(cfg->>'batch')::int)::bigint*(cfg->>'tick')::int*1000;
   update kv.map_fleets set status='gather',started=t,until_ms=t+duration,payload=jsonb_build_object('amount',q,'gen',spawn.generation),updated_at=clock_timestamp() where user_id=p_user;
   res:=jsonb_build_object('ok',true,'code','GATHERING','duration',duration,'amount',q);
  elsif p_action='attack' then
   select * into target from kv.map_targets where node_id=f.node_id and kind in ('pirate','boss');if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   if ch<(cfg->>'chapter')::int then perform kv.map_fail('MAP_LOCKED');end if;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);if spawn.remaining=0 then perform kv.map_fail('RESPAWNING');end if;
   hp:=f.hp;ehp:=spawn.remaining;hit:=0;rounds:=0;duration:=0;
   for i in 1..5 loop
    exit when hp<=0 or ehp<=0;
    enemy_attack:=(cfg->>'attack')::int;
    if target.kind='boss' then select value into phase from jsonb_array_elements(cfg->'phases') where ehp::numeric/(cfg->>'hp')::int<=(value->>'hp')::numeric order by (value->>'hp')::numeric limit 1;enemy_attack:=coalesce((phase->>'attack')::int,enemy_attack);end if;
    dmg:=least(ehp,kv.map_damage(st.attack,(cfg->>'armor')::int));ret:=kv.map_damage(enemy_attack,st.armor);
    hp:=greatest(0,hp-ret);ehp:=ehp-dmg;hit:=hit+dmg;rounds:=rounds+1;
    duration:=duration+case when target.kind='boss' then greatest(st.shot_ms,coalesce((phase->>'cooldown')::int*1000,(cfg->>'shot')::int)) else greatest(st.shot_ms,(cfg->>'shot')::int) end;
   end loop;
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage) values(f.world_id,f.node_id,spawn.generation,p_user,hit) on conflict(world_id,node_id,generation,user_id) do update set damage=mc.damage+excluded.damage;
   update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(cfg->>'respawn')::int*1000 else 0 end where world_id=f.world_id and node_id=f.node_id;
   if ehp=0 then perform kv.map_award(f.world_id,f.node_id,spawn.generation,cfg);end if;
   if hp=0 then perform kv.map_rescue(p_user,t);else update kv.map_fleets set hp=play.hp,status='combat',started=t,until_ms=t+duration,payload='{}' where user_id=p_user;end if;
   res:=jsonb_build_object('ok',true,'code',case when ehp=0 then 'VICTORY' when hp=0 then 'DEFEAT' else 'SALVO' end,'damage',hit,'lost',f.hp-hp,'enemyHp',ehp,'rounds',rounds);
  elsif p_action='repair' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;
   blocks:=ceil((st.hp-f.hp)::numeric/100)::int;if blocks=0 then perform kv.map_fail('FULL_HP');end if;
   cost:=blocks*5;metal:=(s->'w'->>'metal')::int;q:=greatest(0,cost-metal);
   if q>f.emergency_metal then perform kv.map_fail('NOT_ENOUGH_METAL');end if;
   update kv.authority_states set state=jsonb_set(s,'{w,metal}',to_jsonb(metal-(cost-q))),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
   update kv.map_fleets set emergency_metal=emergency_metal-q,status='repair',started=t,until_ms=t+blocks*10000,payload='{}' where user_id=p_user;
   res:=jsonb_build_object('ok',true,'code','REPAIRING','cost',cost,'duration',blocks*10000);
  elsif p_action='alliance_create' then
   if a is not null then perform kv.map_fail('ALREADY_MEMBER');end if;
   tag:=upper(trim(p_args->>'tag'));title:=trim(p_args->>'name');
   if tag!~'^[A-Z0-9]{3,5}$' or char_length(title) not between 2 and 24 or title~'[[:cntrl:]]' then perform kv.map_fail('BAD_NAME');end if;
   if exists(select 1 from kv.map_alliances g where g.world_id=f.world_id and g.tag=play.tag) then perform kv.map_fail('TAG_TAKEN');end if;
   insert into kv.map_alliances(world_id,tag,name,leader) values(f.world_id,play.tag,play.title,p_user) returning * into guild;
   insert into kv.map_members(user_id,alliance_id,role) values(p_user,guild.id,'leader');res:=jsonb_build_object('ok',true,'code','ALLIANCE_CREATED');
  elsif p_action='alliance_join' then
   if a is not null then perform kv.map_fail('ALREADY_MEMBER');end if;
   select * into guild from kv.map_alliances g where g.world_id=f.world_id and g.tag=upper(trim(p_args->>'tag')) for update;
   if not found then perform kv.map_fail('NO_ALLIANCE');end if;
   if (select count(*) from kv.map_members where alliance_id=guild.id)>=30 then perform kv.map_fail('ALLIANCE_FULL');end if;
   insert into kv.map_members(user_id,alliance_id,role) values(p_user,guild.id,'member');res:=jsonb_build_object('ok',true,'code','ALLIANCE_JOINED');
  elsif p_action='alliance_leave' then
   if a is null then perform kv.map_fail('NO_ALLIANCE');end if;
   if f.status in ('capture','tow') then perform kv.map_fail('FLEET_BUSY');end if;
   if member.role='leader' and (select count(*) from kv.map_members where alliance_id=a)>1 then perform kv.map_fail('TRANSFER_LEADERSHIP');end if;
   delete from kv.map_members where user_id=p_user;
   if member.role='leader' then
    update kv.map_beacons set owner=null,vote_until=null,tow_until=null,tow_target=null,towing=null where world_id=f.world_id and owner=a;
    delete from kv.map_alliances where id=a;
   end if;res:=jsonb_build_object('ok',true,'code','ALLIANCE_LEFT');
  elsif p_action in ('alliance_promote','alliance_transfer') then
   if member.role is distinct from 'leader' then perform kv.map_fail('LEADER_ONLY');end if;
   select cs.user_id into rec from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=p_args->>'home' and mm.alliance_id=a and cs.user_id<>p_user;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
   update kv.map_members set role=case when p_action='alliance_transfer' then 'leader' else 'officer' end where user_id=rec.user_id;
   if p_action='alliance_transfer' then update kv.map_members set role='officer' where user_id=p_user;update kv.map_alliances set leader=rec.user_id where id=a;end if;
  elsif p_action='capture' then
   if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;if ch<6 then perform kv.map_fail('MAP_LOCKED');end if;
   select * into target from kv.map_targets where node_id=f.node_id and kind in ('claim','beacon');if not found then perform kv.map_fail('BAD_TARGET');end if;
   n:=null;
   if target.kind='beacon' then
    select * into beacon from kv.map_beacons where world_id=f.world_id and active_node=f.node_id and id=target.config->>'id';
    if not found then perform kv.map_fail('INACTIVE_BEACON');end if;
    if beacon.vote_until is not null or beacon.tow_until is not null then perform kv.map_fail('BEACON_BUSY');end if;
    n:=beacon.id;oa:=beacon.owner;
   else select owner into oa from kv.map_claims where world_id=f.world_id and node_id=f.node_id;end if;
   select * into c from kv.map_capture where world_id=f.world_id and node_id=f.node_id;
   if not found then
    if oa=a then perform kv.map_fail('ALREADY_OWNED');end if;
    insert into kv.map_capture(world_id,node_id,beacon_id,ends_ms,last_ms) values(f.world_id,f.node_id,n,t+180000,t);
   end if;
   update kv.map_fleets set status='capture',started=t,until_ms=0,payload='{}' where user_id=p_user;
   res:=jsonb_build_object('ok',true,'code','CAPTURING');
  elsif p_action='capture_leave' then
   if f.status<>'capture' then perform kv.map_fail('BAD_STATE');end if;
   update kv.map_fleets set status='idle',started=0,payload='{}' where user_id=p_user;res:=jsonb_build_object('ok',true,'code','CAPTURE_LEFT');
  elsif p_action='attack_player' then
   if ch<6 or a is null or f.status not in ('idle','capture') or f.until_ms>t then perform kv.map_fail('PVP_LOCKED');end if;
   if not exists(select 1 from kv.map_capture where world_id=f.world_id and node_id=f.node_id) then perform kv.map_fail('SAFE_ZONE');end if;
   select o.* into other from kv.map_fleets o where o.world_id=f.world_id and o.home=p_args->>'home' and o.node_id=f.node_id and o.user_id<>p_user and o.hp>0 and o.status in ('idle','capture') and o.until_ms<=t for update;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
   select alliance_id into oa from kv.map_members where user_id=other.user_id;if oa is null or oa=a then perform kv.map_fail('FRIENDLY');end if;
   select * into ost from kv.map_ship_stats where tier=other.tier;hp:=f.hp;ehp:=other.hp;rounds:=0;
   for i in 1..5 loop exit when hp<=0 or ehp<=0;hp:=greatest(0,hp-kv.map_damage(ost.attack,st.armor));ehp:=greatest(0,ehp-kv.map_damage(st.attack,ost.armor));rounds:=rounds+1;end loop;
   duration:=rounds*greatest(st.shot_ms,ost.shot_ms);
   if hp=0 then perform kv.map_rescue(p_user,t);else update kv.map_fleets set hp=play.hp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=p_user;end if;
   if ehp=0 then perform kv.map_rescue(other.user_id,t);else update kv.map_fleets set hp=ehp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=other.user_id;end if;
   res:=jsonb_build_object('ok',true,'code','PVP_SALVO','damage',other.hp-ehp,'lost',f.hp-hp,'rounds',rounds);
  elsif p_action='beacon_vote' then
   select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon';
   if not found or beacon.owner is distinct from a or a is null or beacon.vote_until is null or beacon.vote_until<=t then perform kv.map_fail('NO_VOTE');end if;
   select * into bc from kv.map_beacon_catalog where id=beacon.id;
   if not(p_args->>'node'=any(bc.candidates)) or not kv.map_allowed(p_args->>'node',ch) then perform kv.map_fail('BAD_TARGET');end if;
   insert into kv.map_votes(world_id,beacon_id,user_id,choice) values(f.world_id,beacon.id,p_user,p_args->>'node') on conflict(world_id,beacon_id,user_id) do update set choice=excluded.choice;
   res:=jsonb_build_object('ok',true,'code','VOTED');
  elsif p_action='unload' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;perform kv.map_deposit(p_user);
  else perform kv.map_fail('BAD_REQUEST');
  end if;
 exception when no_data_found then res:=jsonb_build_object('ok',false,'code',SQLERRM);
 end;
 insert into kv.map_receipts(user_id,id,request,result) values(p_user,p_id,req,res);
 -- Durable map command receipts; no time-based replay window during early access.
 return res||jsonb_build_object('live',kv.map_live(p_user,t));
end $$;
-- Helpers only service role; no public executing authority.
do $$ declare x record;begin
 for x in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='kv' and p.proname in ('map_allowed','map_fail','map_ms','map_cargo_sum','map_damage','map_connected_claims','map_route','map_position','map_spawn','map_award','map_rescue','map_settle','map_deposit','map_control_tick','map_live') loop
  execute 'revoke all on function '||x.sig||' from public,anon,authenticated';
  execute 'grant execute on function '||x.sig||' to service_role';
 end loop;
end $$;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
