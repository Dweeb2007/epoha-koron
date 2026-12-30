-- A single cross-world contest lock protects event ledgers, not other worlds' authority wallets/fleet rows.
-- Every arrival, retreat, and shot settles elapsed uncontested intervals first.
create or replace function kv.s4_season_tick(t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare sn bigint;deadline bigint;site_rec record;at_ms bigint;stop_ms bigint;cut bigint;side text;sides int;gain bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended('kv_s4_season',0));
 for sn in select distinct n from (select season_no n from kv.s4_season_deploy union select kv.tech_season_no(t)) q order by n loop
  deadline:=1798588800000+sn*2419200000;stop_ms:=least(t,deadline);
  for site_rec in select * from kv.s4_season_sites order by id loop
   insert into kv.s4_season_clock values(sn,site_rec.id,stop_ms) on conflict do nothing;
   select last_ms into at_ms from kv.s4_season_clock where season_no=sn and kv.s4_season_clock.site=site_rec.id;
   while at_ms<stop_ms loop
    select least(stop_ms,coalesce(min(v),stop_ms)) into cut from (
      select arrival_ms v from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.arrival_ms>at_ms and d.arrival_ms<stop_ms
      union all select leave_ms from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.leave_ms>at_ms and d.leave_ms<stop_ms
    ) q;
    select count(distinct world_id),min(world_id) into sides,side from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.arrival_ms<=at_ms and coalesce(d.leave_ms,deadline)>at_ms and d.hp>0;
    if sides=1 then
      gain:=(cut-at_ms)*site_rec.weight;
      insert into kv.s4_season_scores as z values(sn,site_rec.id,side,gain) on conflict(season_no,site,world_id) do update set score=z.score+excluded.score;
      insert into kv.s4_season_personal as z(season_no,user_id,world_id,score)
       select distinct sn,d.user_id,d.world_id,gain from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.world_id=side and d.arrival_ms<=at_ms and coalesce(d.leave_ms,deadline)>at_ms and d.hp>0
       on conflict(season_no,user_id) do update set score=z.score+excluded.score;
    end if;
    at_ms:=cut;
   end loop;
   update kv.s4_season_clock set last_ms=greatest(last_ms,stop_ms) where season_no=sn and kv.s4_season_clock.site=site_rec.id and last_ms<stop_ms;
  end loop;
 end loop;
end $$;
create or replace function kv.s4_season_settle(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare d kv.s4_season_deploy;
begin
 -- Caller has home-world lock and user's authority lock. No enemy fleet row is touched.
 perform kv.s4_season_tick(t);
 for d in select * from kv.s4_season_deploy where user_id=p_user and (return_ms<=t or season_no<kv.tech_season_no(t)) for update loop
  update kv.map_fleets set status='idle',hp=d.hp,node_id=home,started=0,until_ms=0,path='[]',payload='{}' where user_id=p_user and fleet_no=d.fleet_no and status='season';
  delete from kv.s4_season_deploy where id=d.id;
 end loop;
end $$;
create or replace function kv.s4_season_command(p_user uuid,p_fleet int,t bigint,p_action text,p_args jsonb,s jsonb,f kv.map_fleets) returns jsonb language plpgsql security invoker set search_path='' as $$
declare sn bigint:=kv.tech_season_no(t);d kv.s4_season_deploy;op kv.s4_season_deploy;st kv.map_ship_stats;data kv.s4_season_personal;hit int;lost int;claim_no bigint;prize int;
begin
 perform kv.s4_season_tick(t);
 if p_action='front_claim' then
  if (p_args->>'cycle')!~'^[0-9]{1,7}$' then perform kv.map_fail('BAD_REQUEST');end if;
  claim_no:=(p_args->>'cycle')::bigint;
  if claim_no not between greatest(1,sn-1) and sn then perform kv.map_fail('FRONT_REWARD');end if;
  select * into data from kv.s4_season_personal where season_no=claim_no and user_id=p_user for update;
  if not found or data.claimed or (data.score<60000 and data.damage<100) then perform kv.map_fail('FRONT_REWARD');end if;
  prize:=least(500,20+floor(data.score/60000)::bigint+data.damage/100)::int;
  update kv.s4_season_personal set claimed=true where season_no=claim_no and user_id=p_user;
  perform kv.tech_earn(p_user,t,prize);perform kv.s4_credit(p_user,'wood',prize*5);perform kv.s4_credit(p_user,'metal',prize*3);
  return jsonb_build_object('ok',true,'code','FRONT_REWARDED','points',prize);
 end if;
 if p_action='front_deploy' then
  if (s->>'chapter')::int<6 or coalesce((s->'b'->>'command')::int,0)<1 then perform kv.map_fail('FRONT_LOCKED');end if;
  if f.node_id<>f.home or f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('AT_HOME_REQUIRED');end if;
  if not exists(select 1 from kv.s4_season_sites where id=p_args->>'site') then perform kv.map_fail('BAD_TARGET');end if;
  if t+80000>=kv.tech_season_end(t) then perform kv.map_fail('TECH_SEASON_END');end if;
  st:=kv.s4_ship(p_user,p_fleet,f.tier,s,kv.tech_extras(p_user,t));
  insert into kv.s4_season_deploy(user_id,fleet_no,season_no,site,world_id,arrival_ms,hp,max_hp,attack,armor)
   values(p_user,p_fleet,sn,p_args->>'site',f.world_id,t+30000,least(f.hp,st.hp),st.hp,st.attack,st.armor);
  update kv.map_fleets set status='season',started=t,until_ms=t+30000,path='[]',payload='{}' where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','FRONT_DEPLOYED','duration',30000);
 end if;
 select * into d from kv.s4_season_deploy where user_id=p_user and fleet_no=p_fleet and season_no=sn for update;
 if not found or d.leave_ms is not null or f.status<>'season' then perform kv.map_fail('FRONT_NOT_DEPLOYED');end if;
 if p_action='front_return' then
  update kv.s4_season_deploy set leave_ms=t,return_ms=t+30000 where id=d.id;
  update kv.map_fleets set until_ms=t+30000 where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','FRONT_RETURNING','duration',30000);
 end if;
 if p_action='front_attack' then
  if d.arrival_ms>t or d.hp<=0 or d.cooldown>t then perform kv.map_fail('FLEET_BUSY');end if;
  if (p_args->>'enemy')!~'^[0-9a-fA-F-]{36}$' then perform kv.map_fail('BAD_TARGET');end if;
  select * into op from kv.s4_season_deploy where id::text=p_args->>'enemy' and season_no=sn and site=d.site and world_id<>d.world_id and arrival_ms<=t and leave_ms is null and hp>0 and cooldown<=t for update;
  if not found then perform kv.map_fail('BAD_TARGET');end if;
  hit:=least(op.hp,5*kv.map_damage(d.attack,op.armor));lost:=least(d.hp,5*kv.map_damage(op.attack,d.armor));
  update kv.s4_season_deploy set hp=hp-lost,cooldown=t+12000,leave_ms=case when hp-lost=0 then t else leave_ms end,return_ms=case when hp-lost=0 then t+30000 else return_ms end where id=d.id;
  update kv.s4_season_deploy set hp=hp-hit,cooldown=t+12000,leave_ms=case when hp-hit=0 then t else leave_ms end,return_ms=case when hp-hit=0 then t+30000 else return_ms end where id=op.id;
  insert into kv.s4_season_personal as z(season_no,user_id,world_id,damage) values(sn,p_user,d.world_id,hit)
   on conflict(season_no,user_id) do update set damage=z.damage+excluded.damage;
  perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,hit/10));
  return jsonb_build_object('ok',true,'code','FRONT_SALVO','damage',hit,'lost',lost);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}'::jsonb;
end $$;
create or replace function kv.s4_season_status(p_user uuid,t bigint) returns jsonb language sql stable security invoker set search_path='' as $$
 with sn as (select kv.tech_season_no(t) n)
 select jsonb_build_object('cycle',(select n from sn),'end',kv.tech_season_end(t),
 'sites',(select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'weight',s.weight,
 'scores',coalesce((select jsonb_object_agg(world_id,score) from kv.s4_season_scores sc where sc.site=s.id and sc.season_no=(select n from sn)),'{}'::jsonb),
 'forces',coalesce((select jsonb_object_agg(world_id,cnt) from (select world_id,count(*) cnt from kv.s4_season_deploy d where d.site=s.id and d.season_no=(select n from sn) and d.hp>0 and d.arrival_ms<=t and d.leave_ms is null group by world_id) q),'{}'::jsonb),
 'enemies',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'world',d.world_id,'hp',d.hp,'maxHp',d.max_hp,'name',st.state->>'name','cooldown',d.cooldown) order by d.id) from kv.s4_season_deploy d join kv.authority_states st using(user_id) where d.site=s.id and d.season_no=(select n from sn) and d.hp>0 and d.arrival_ms<=t and d.leave_ms is null and exists(select 1 from kv.s4_season_deploy mine where mine.user_id=p_user and mine.site=d.site and mine.season_no=d.season_no and mine.world_id<>d.world_id and mine.arrival_ms<=t and mine.leave_ms is null)),'[]'::jsonb)) order by s.id) from kv.s4_season_sites s),
 'deployments',coalesce((select jsonb_agg(jsonb_build_object('fleet',fleet_no,'site',site,'hp',hp,'maxHp',max_hp,'arrival',arrival_ms,'return',return_ms,'cooldown',cooldown) order by fleet_no) from kv.s4_season_deploy where user_id=p_user),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(jsonb_build_object('world',w.id,'score',coalesce(q.score,0)) order by coalesce(q.score,0) desc,w.id) from kv.map_worlds w left join (select world_id,sum(score) score from kv.s4_season_scores where season_no=(select n from sn) group by world_id) q on w.id=q.world_id),'[]'::jsonb),
 'personal',coalesce((select jsonb_agg(jsonb_build_object('cycle',season_no,'score',score,'damage',damage,'claimed',claimed) order by season_no desc) from kv.s4_season_personal where user_id=p_user and season_no between (select n-1 from sn) and (select n from sn)),'[]'::jsonb))
$$;
