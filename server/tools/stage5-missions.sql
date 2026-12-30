create or replace function kv.s5_mission_start(p_user uuid,p_fleet int,t bigint,s jsonb,f kv.map_fleets,a uuid,p_kind text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare n record;target text;route1 jsonb;route2 jsonb;route jsonb;d1 bigint;d bigint;st kv.map_ship_stats;speed numeric;j uuid;ch int:=(s->>'chapter')::int;cost int;
begin
 if p_kind not in ('rescue','scout','storm','auria','help') then perform kv.map_fail('BAD_TARGET');end if;
 if ch<4 or p_kind='storm' and ch<8 or p_kind='auria' and ch<10 or p_kind in ('scout','help') and a is null then perform kv.map_fail('MISSION_LOCKED');end if;
 if f.node_id<>f.home or f.status<>'idle' or f.hp<=0 or f.until_ms>t or kv.map_cargo_sum(f.cargo)>0 then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if (select count(*) from kv.s5_missions where user_id=p_user and day_no=t/86400000 and kv.s5_missions.kind=p_kind)>=4 then perform kv.map_fail('MISSION_LIMIT');end if;
 if p_kind='auria' and coalesce((s->'items'->>'mail_crate')::int,0)<1 then perform kv.map_fail('CONTRACT_ITEMS');end if;
 if p_kind='storm' and f.hp<150 then perform kv.map_fail('REPAIR_REQUIRED');end if;
 if p_kind='help' and (s->'w'->>'wood')::int<40 then perform kv.map_fail('NOT_ENOUGH_RESOURCES');end if;
 st:=kv.s4_ship(p_user,p_fleet,f.tier,s,kv.tech_extras(p_user,t));speed:=st.speed*(1+kv.tech_bonus(s,kv.tech_extras(p_user,t),'base_speed_bonus'));
 -- Existing graph, chapter locks and route restrictions; only a real reachable node is chosen.
 for n in select m.id from kv.map_nodes m cross join (select x,z from kv.map_nodes where id=f.home) h where m.id<>f.home and kv.map_allowed(m.id,ch)
  and (p_kind='rescue' and m.kind in ('story_station','starter_hub') or p_kind='scout' and exists(select 1 from kv.map_targets x where x.node_id=m.id and x.kind='pirate')
    or p_kind='storm' and m.id like '%_stop_storm_gate' or p_kind='auria' and m.id like '%:front_gate'
    or p_kind='help' and exists(select 1 from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=m.id and mm.alliance_id=a and cs.user_id<>p_user))
  order by (m.x-h.x)^2+(m.z-h.z)^2,m.id limit 12 loop
  route1:=kv.map_route(f.world_id,f.home,n.id,ch,speed,a);route2:=kv.map_route(f.world_id,n.id,f.home,ch,speed,a);
  if route1 is not null and route2 is not null then target:=n.id;exit;end if;
 end loop;
 if target is null then perform kv.map_fail('NO_ROUTE');end if;
 d1:=(route1->-1->>'ms')::bigint+case when p_kind='rescue' and kv.s5_skill_level(p_user,p_fleet,'tikhon')>=18 then 6800 else 8000 end;d:=d1+(route2->-1->>'ms')::bigint;
 select route1||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d1)) order by nr) into route from jsonb_array_elements(route2) with ordinality e(value,nr);
 if p_kind='auria' then update kv.authority_states set state=jsonb_set(s,'{items,mail_crate}',to_jsonb((s->'items'->>'mail_crate')::int-1)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
 elsif p_kind='help' then perform kv.s4_pay(p_user,s,40,0,0);end if;
 insert into kv.s5_missions(user_id,fleet_no,kind,alliance_id,target,day_no,eta) values(p_user,p_fleet,p_kind,a,target,t/86400000,t+d) returning id into j;
 update kv.map_fleets set status='mission',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('mission',j) where user_id=p_user and fleet_no=p_fleet;
 return jsonb_build_object('ok',true,'code','MISSION_STARTED','duration',d,'mission',j);
end $$;
create or replace function kv.s5_mission_finish(f kv.map_fleets,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare m kv.s5_missions;c record;ally uuid;hit int:=0;eid text;reward int:=30;data jsonb;
begin
 select * into m from kv.s5_missions where id::text=f.payload->>'mission' and user_id=f.user_id and fleet_no=f.fleet_no and completed is null for update;
 if found then
  eid:='mission:'||m.id;
  if m.kind='rescue' then perform kv.s5_add(f.user_id,t,'passenger_landed_repeatable','any',6,eid);reward:=40;
  elsif m.kind='storm' then hit:=least(f.hp-1,100);perform kv.s5_add(f.user_id,t,'storm_passed','any',1,eid);reward:=50;
  elsif m.kind='auria' then perform kv.s5_add(f.user_id,t,'auria_contract_delivered','any',1,eid);perform kv.s5_add(f.user_id,t,'contract_delivered','any',1,eid);perform kv.s5_add(f.user_id,t,'mail_delivered','any',1,eid);reward:=50;
  elsif m.kind='scout' then
   if m.alliance_id is not null and exists(select 1 from kv.map_members where user_id=f.user_id and alliance_id=m.alliance_id) then
    select jsonb_build_object('kind',x.kind,'remaining',coalesce(v.remaining,(x.config->>'hp')::int),'generation',coalesce(v.generation,1)) into data from kv.map_targets x left join kv.map_target_state v on v.node_id=x.node_id and v.world_id=f.world_id where x.node_id=m.target;
    insert into kv.s5_reports values(m.id,m.alliance_id,m.target,t,coalesce(data,'{}'));perform kv.s5_add(f.user_id,t,'intel_shared','any',1,eid);
   else reward:=0;end if;
  elsif m.kind='help' then
   select cs.user_id into ally from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=m.target and mm.alliance_id=m.alliance_id;
   if ally is not null then perform kv.s4_credit(ally,'wood',40);perform kv.s5_add(f.user_id,t,'alliance_help_applied','any',1,eid);
   else perform kv.s4_credit(f.user_id,'wood',40);reward:=0;end if;
  end if;
  if reward>0 then perform kv.s4_credit(f.user_id,'wood',reward);perform kv.s4_credit(f.user_id,'metal',reward/2);perform kv.s4_captain_xp(f.user_id,f.fleet_no,10);end if;
  update kv.s5_missions set completed=t where id=m.id;
 end if;
 update kv.map_fleets set status='idle',node_id=home,hp=greatest(0,hp-greatest(hit,0)),path='[]',started=0,until_ms=0,payload='{}' where user_id=f.user_id and fleet_no=f.fleet_no;
end $$;
create or replace function kv.s5_front_supply(p_user uuid,p_fleet int,t bigint,s jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare d kv.s4_season_deploy;n int;w int;gain int;
begin
 perform kv.s4_season_tick(t);
 select * into d from kv.s4_season_deploy where user_id=p_user and fleet_no=p_fleet and season_no=kv.tech_season_no(t) and arrival_ms<=t and hp>0 and leave_ms is null;
 if not found or (s->>'chapter')::int<9 then perform kv.map_fail('MISSION_LOCKED');end if;
 if exists(select 1 from kv.s4_season_deploy o where o.season_no=d.season_no and o.site=d.site and o.world_id<>d.world_id and o.hp>0 and o.arrival_ms<=t and o.leave_ms is null) then perform kv.map_fail('PORT_CONTESTED');end if;
 select coalesce(work,0) into w from kv.s5_port_work where season_no=d.season_no and site=d.site and world_id=d.world_id;
 if coalesce(w,0)>=300 then perform kv.map_fail('PORT_COMPLETE');end if;
 select coalesce(p.n,0) into n from kv.s5_port_daily p where user_id=p_user and day_no=t/86400000;
 if coalesce(n,0)>=3 then perform kv.map_fail('MISSION_LIMIT');end if;
 gain:=least(20,300-coalesce(w,0));perform kv.s4_pay(p_user,s,20,10,0);
 insert into kv.s5_port_daily as p values(p_user,t/86400000,1) on conflict(user_id,day_no) do update set n=p.n+1;
 insert into kv.s5_port_work as p values(d.season_no,d.site,d.world_id,gain) on conflict(season_no,site,world_id) do update set work=p.work+excluded.work;
 perform kv.s5_add(p_user,t,'shared_port_work_accepted','any',gain,null);
 -- Every completed 100-work stage contributes ten thousand ms-equivalent score, exactly once.
 if (coalesce(w,0)+gain)/100>coalesce(w,0)/100 then
  insert into kv.s4_season_scores as z values(d.season_no,d.site,d.world_id,10000) on conflict(season_no,site,world_id) do update set score=z.score+excluded.score;
 end if;
 return jsonb_build_object('ok',true,'code','PORT_WORK','work',gain);
end $$;
