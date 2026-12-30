create or replace function kv.s5_add(p_user uuid,t bigint,m text,p_target text,n bigint,event_id text default null) returns void language plpgsql security invoker set search_path='' as $$
begin
 if n<=0 or p_user is null then return;end if;
 if event_id is not null then
  insert into kv.s5_metric_events values(p_user,event_id,m,p_target) on conflict do nothing;
  if not found then return;end if;
 end if;
 insert into kv.s5_metrics as x values(p_user,case when t=0 then 0 else t/86400000 end,m,p_target,n) on conflict(user_id,day_no,metric,target) do update set count=x.count+excluded.count;
end $$;
create or replace function kv.s5_authority_events() returns trigger language plpgsql security invoker set search_path='' as $$
declare e jsonb; typ text; t bigint; p jsonb;eid text;k text;qty int; prevseq bigint;
begin
 if new.state=old.state then return new;end if;
 prevseq:=coalesce((old.state->>'seq')::bigint,0);
 if coalesce((new.state->>'seq')::bigint,0)<=prevseq then return new;end if;
 for e in select value from jsonb_array_elements(coalesce(new.state->'log','[]')) where (value->>'seq')::bigint>prevseq order by (value->>'seq')::bigint loop
  typ:=e->>'type';p:=coalesce(e->'p','{}');t:=least(kv.map_ms(),coalesce((e->>'t')::bigint,kv.map_ms()));eid:='city:'||(e->>'seq');
  if typ='chapter' then perform kv.s5_add(new.user_id,t,'chapter_completed','any',1,eid);
  elsif typ in ('build.done','shipyard.restored','academy.level') then perform kv.s5_add(new.user_id,t,'building_completed','any',1,eid);
  elsif typ='research.done' then perform kv.s5_add(new.user_id,t,'research_completed','any',1,eid);
  elsif typ='trip.arrived' then perform kv.s5_add(new.user_id,t,'flight_completed','any',1,eid);perform kv.s5_add(new.user_id,t,'route_completed','any',1,eid);
  elsif typ='market.done' then perform kv.s5_add(new.user_id,t,'contract_delivered','any',1,eid);if (p->>'id') like '%postal%' then perform kv.s5_add(new.user_id,t,'mail_delivered','any',1,eid);end if;
  elsif typ='run.landed' then perform kv.s5_add(new.user_id,0,'passenger_landed_repeatable','any',coalesce((p->>'rescued')::int,0),eid);
  elsif typ='engine.delivered' then perform kv.s5_add(new.user_id,t,'tow_completed','any',1,eid);
  elsif typ='cargo.unloaded' then null; -- Ordinary production is not expedition gathering.
  end if;
 end loop;
 return new;
end $$;
create trigger s5_authority_events after update of state on kv.authority_states for each row execute function kv.s5_authority_events();
-- Baseline: verifiable saved levels and chapter, no retroactive daily/weekly claims.
insert into kv.s5_metrics(user_id,day_no,metric,target,count)
select user_id,0,'chapter_completed','any',greatest(0,(state->>'chapter')::int-1) from kv.authority_states
union all select user_id,0,'building_completed','any',coalesce((select sum(greatest(0,value::int)) from jsonb_each_text(state->'b') where key not in ('hall','mast')),0)+greatest(0,(state->'b'->>'hall')::int-1) from kv.authority_states
union all select user_id,0,'research_completed','any',coalesce((select sum(value::int) from jsonb_each_text(coalesce(state->'tech','{}'))),0) from kv.authority_states
union all select user_id,0,'flight_completed','any',case when (state->>'chapter')::int>1 then 1 else 0 end from kv.authority_states
union all select user_id,0,'route_completed','any',case when (state->>'chapter')::int>1 then 1 else 0 end from kv.authority_states
union all select user_id,0,'passenger_landed_repeatable','any',coalesce((state->'run'->>'rescued')::int,0) from kv.authority_states;
create or replace function kv.s5_fleet_events() returns trigger language plpgsql security invoker set search_path='' as $$
declare q int;k text;t bigint;eid text;aid uuid;
begin
 t:=kv.map_ms();eid:='fleet:'||old.fleet_no||':'||old.started||':'||old.status;
 if old.status='gather' and new.status='idle' then
  for k in select unnest(array['wood','metal','crystal']) loop
   q:=coalesce((new.cargo->>k)::int,0)-coalesce((old.cargo->>k)::int,0);
   if q>0 then perform kv.s5_add(new.user_id,t,'resource_gathered',k,q,eid);if k='crystal' then perform kv.s5_add(new.user_id,t,'crystal_gathered','any',q,eid);end if;end if;
  end loop;
 elsif old.status in ('travel','tow','trade','contract','mission') and new.status='idle' then
  perform kv.s5_add(new.user_id,t,'flight_completed','any',1,eid);perform kv.s5_add(new.user_id,t,'route_completed','any',1,eid);
  if old.status='tow' then perform kv.s5_add(new.user_id,t,'tow_completed','any',1,eid);end if;
 elsif old.status='repair' and new.status='idle' then perform kv.s5_add(new.user_id,t,'ship_hp_repaired','any',greatest(0,new.hp-old.hp),eid);
 end if;
 if new.status='capture' and old.status<>'capture' and exists(select 1 from kv.map_targets x where x.node_id=new.node_id and x.kind='beacon') then
  perform kv.s5_add(new.user_id,t,'beacon_contested_or_won','any',1,'capture:'||new.node_id||':'||coalesce((select ends_ms::text from kv.map_capture where world_id=new.world_id and node_id=new.node_id),new.started::text));
 end if;
 return new;
end $$;
create trigger s5_fleet_events after update on kv.map_fleets for each row execute function kv.s5_fleet_events();
create or replace function kv.s5_prize_event() returns trigger language plpgsql security invoker set search_path='' as $$
declare k text;
begin
 select kind into k from kv.map_targets where node_id=new.node_id;
 if k in ('pirate','boss') then perform kv.s5_add(new.user_id,kv.map_ms(),case when k='pirate' then 'pirate_defeated' else 'boss_defeated' end,'any',1,'kill:'||new.world_id||':'||new.node_id||':'||new.generation);end if;
 return new;
end $$;
create trigger s5_prize_event after insert on kv.map_prizes for each row execute function kv.s5_prize_event();
create or replace function kv.s5_contract_event() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.status='transit' and new.status='complete' then
  perform kv.s5_add(new.user_id,kv.map_ms(),'contract_delivered','any',1,'contract:'||new.id);perform kv.s5_add(new.user_id,kv.map_ms(),'alliance_contract_delivered','any',1,'contract:'||new.id);
  if new.contract_id like '%postal%' then perform kv.s5_add(new.user_id,kv.map_ms(),'mail_delivered','any',1,'contract:'||new.id);end if;
 end if;return new;
end $$;
create trigger s5_contract_event after update on kv.s4_contract_jobs for each row execute function kv.s5_contract_event();
create or replace function kv.s5_trade_event() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.status='transit' and new.status='complete' then perform kv.s5_add(new.buyer,kv.map_ms(),'contract_delivered','any',1,'trade:'||new.id);perform kv.s5_add(new.seller,kv.map_ms(),'contract_delivered','any',1,'trade:'||new.id);end if;return new;
end $$;
create trigger s5_trade_event after update on kv.s4_trade for each row execute function kv.s5_trade_event();
create or replace function kv.s5_rally_event() returns trigger language plpgsql security invoker set search_path='' as $$
declare m record;
begin
 if new.status='battle' and old.status in ('forming','march') then for m in select user_id from kv.s4_rally_members where rally_id=new.id loop
  perform kv.s5_add(m.user_id,kv.map_ms(),'rally_completed','any',1,'rally:'||new.id);perform kv.s5_add(m.user_id,kv.map_ms(),'party_run_completed','any',1,'rally:'||new.id);
 end loop;end if;return new;
end $$;
create trigger s5_rally_event after update on kv.s4_rallies for each row execute function kv.s5_rally_event();
create or replace function kv.s5_beacon_event() returns trigger language plpgsql security invoker set search_path='' as $$
declare m record;
begin
 if new.owner is not null and new.vote_until is not null and new.vote_until is distinct from old.vote_until then
  for m in select distinct f.user_id from kv.map_fleets f join kv.map_members mm using(user_id) where f.world_id=new.world_id and f.node_id=new.active_node and f.status='capture' and f.hp>0 and mm.alliance_id=new.owner loop
   perform kv.s5_add(m.user_id,kv.map_ms(),'beacon_won','any',1,'beacon:'||new.id||':'||new.vote_until);perform kv.s5_add(m.user_id,kv.map_ms(),'beacon_contested_or_won','any',1,'beacon:'||new.id||':'||new.vote_until);
  end loop;
 end if;return new;
end $$;
create trigger s5_beacon_event after update on kv.map_beacons for each row execute function kv.s5_beacon_event();
create or replace function kv.s5_week(t bigint) returns bigint language sql immutable security invoker set search_path='' as $$ select (t/86400000+3)/7 $$;
create or replace function kv.s5_period(k text,t bigint) returns bigint language sql immutable security invoker set search_path='' as $$ select case when k='daily' then t/86400000 when k in ('weekly','rotating') then kv.s5_week(t) else 0 end $$;
create or replace function kv.s5_catalog_visible(c kv.s5_catalog,s jsonb,t bigint) returns boolean language sql stable security invoker set search_path='' as $$
 select (s->>'chapter')::int>=c.chapter_min and coalesce((s->'b'->>'hall')::int,1)>=c.hall_min and
 case c.kind when 'daily' then c.band=least(5,greatest(1,coalesce((s->'b'->>'hall')::int,1)))
 when 'weekly' then c.band=least(3,ceil(coalesce((s->'b'->>'hall')::numeric,1)*3/5)::int)
 when 'rotating' then c.band=5+mod(kv.s5_week(t)-kv.s5_week(1798588800000)+110000,11)
 else true end
$$;
create or replace function kv.s5_progress(p_user uuid,c kv.s5_catalog,t bigint,s jsonb) returns bigint language sql stable security invoker set search_path='' as $$
 select case when c.kind='season' then greatest(0,least(c.target_count,(s->>'chapter')::int-c.chapter_min))
 else coalesce((select sum(m.count) from kv.s5_metrics m where m.user_id=p_user and m.metric=c.metric and (c.target_id='any' or m.target=c.target_id)
 and (c.kind='achievement' or c.kind='daily' and m.day_no=t/86400000 or c.kind in ('weekly','rotating') and m.day_no between kv.s5_week(t)*7-3 and kv.s5_week(t)*7+3)),0) end
$$;
create or replace function kv.s5_grant(p_user uuid,r jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare k text;n int;
begin
 foreach k in array array['wood','metal','crystal'] loop n:=coalesce((r->>k)::int,0);if n>0 then perform kv.s4_credit(p_user,k,n);end if;end loop;
 n:=coalesce((r->>'xp')::int,0);if n>0 then update kv.authority_states set state=jsonb_set(state,'{xp}',to_jsonb(coalesce((state->>'xp')::int,0)+n)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
create or replace function kv.s5_rewards(p_user uuid,t bigint,s jsonb,act text,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c kv.s5_catalog;k text;per bigint;g text;l kv.s5_login;r jsonb;d bigint:=t/86400000;next_n int;
begin
 if act='login_claim' then
  if (s->>'chapter')::int<4 then perform kv.map_fail('STAGE5_LOCKED');end if;
  select * into l from kv.s5_login where user_id=p_user for update;
  if found and l.last_day>=d then perform kv.map_fail('REWARD_CLAIMED');end if;
  next_n:=coalesce(l.streak,0)+1;
  select reward into r from kv.s5_login_catalog where day_index=1+mod(next_n-1,7);
  insert into kv.s5_login values(p_user,d,next_n) on conflict(user_id) do update set last_day=excluded.last_day,streak=excluded.streak;
  perform kv.s5_grant(p_user,r);return jsonb_build_object('ok',true,'code','LOGIN_REWARD');
 end if;
 select * into c from kv.s5_catalog where id=args->>'id';
 if not found or c.reward is null or not kv.s5_catalog_visible(c,s,t) then perform kv.map_fail('REWARD_LOCKED');end if;
 per:=kv.s5_period(c.kind,t);g:=case when c.kind in ('daily','weekly') then c.metric||':'||c.target_id else c.id end;
 if c.previous_id is not null and not exists(select 1 from kv.s5_claims where user_id=p_user and kind='achievement' and catalog_id=c.previous_id) then perform kv.map_fail('REWARD_PREVIOUS');end if;
 if kv.s5_progress(p_user,c,t,s)<c.target_count then perform kv.map_fail('REWARD_INCOMPLETE');end if;
 insert into kv.s5_claims values(p_user,c.kind,per,g,c.id,t) on conflict do nothing;
 if not found then perform kv.map_fail('REWARD_CLAIMED');end if;
 perform kv.s5_grant(p_user,c.reward);
 return jsonb_build_object('ok',true,'code','LIVEOPS_REWARD');
end $$;
