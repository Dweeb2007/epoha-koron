begin;
CREATE FUNCTION kv.s7_s4_season_command(p_user uuid, p_fleet integer, t bigint, p_action text, p_args jsonb, s jsonb, f kv.map_fleets)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
  if t+80000+kv.s7_delay(f.world_id,t)>=kv.tech_season_end(t) then perform kv.map_fail('TECH_SEASON_END');end if;
  st:=kv.s4_ship(p_user,p_fleet,f.tier,s,kv.tech_extras(p_user,t));
  insert into kv.s4_season_deploy(user_id,fleet_no,season_no,site,world_id,arrival_ms,hp,max_hp,attack,armor)
   values(p_user,p_fleet,sn,p_args->>'site',f.world_id,t+30000+kv.s7_delay(f.world_id,t),least(f.hp,st.hp),st.hp,st.attack,st.armor);
  update kv.map_fleets set status='season',started=t,until_ms=t+30000+kv.s7_delay(f.world_id,t),path='[]',payload='{}' where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','FRONT_DEPLOYED','duration',30000+kv.s7_delay(f.world_id,t));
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
end $function$
;
revoke all on function kv.s7_s4_season_command(uuid, integer, bigint, text, jsonb, jsonb, kv.map_fleets) from public,anon,authenticated;
grant execute on function kv.s7_s4_season_command(uuid, integer, bigint, text, jsonb, jsonb, kv.map_fleets) to service_role;
CREATE FUNCTION kv.s7_s4_rally_command(p_user uuid, p_fleet integer, t bigint, p_action text, p_args jsonb, s jsonb, f kv.map_fleets, a uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
<<rally>>
declare r kv.s4_rallies;m kv.s4_rally_members;ff kv.map_fleets;enemy kv.map_fleets;st kv.map_ship_stats;est kv.map_ship_stats;ss jsonb;es jsonb;mods jsonb;emods jsonb;trg kv.map_targets;sp kv.map_target_state;
 route jsonb;d bigint;slow bigint:=0;damage int;lost int;total int:=0;loss int:=0;ehp int;cnt int:=0;bk kv.map_beacons;own uuid;beacon_kind text;
begin
 if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 if (s->>'chapter')::int<6 or coalesce((s->'b'->>'command')::int,0)<1 then perform kv.map_fail('RALLY_LOCKED');end if;
 if p_action='rally_create' then
  if f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('FLEET_BUSY');end if;
  if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MEMBER');end if;
  if exists(select 1 from kv.s4_rallies where leader=p_user and status in ('forming','march','battle')) then perform kv.map_fail('RALLY_MEMBER');end if;
  if not exists(select 1 from kv.map_targets where node_id=p_args->>'node' and kind in ('pirate','boss','claim','beacon')) or not kv.map_allowed(p_args->>'node',(s->>'chapter')::int) then perform kv.map_fail('BAD_TARGET');end if;
  if exists(select 1 from kv.map_nodes where id=f.node_id and kind='city_slot') then perform kv.map_fail('RALLY_NEUTRAL');end if;
  insert into kv.s4_rallies(world_id,alliance_id,leader,leader_fleet,stage,target,created,deadline) values(f.world_id,a,p_user,p_fleet,f.node_id,p_args->>'node',t,t+600000) returning * into r;
  insert into kv.s4_rally_members values(r.id,p_user,p_fleet);
  return jsonb_build_object('ok',true,'code','RALLY_CREATED','rally',r.id);
 end if;
 select * into r from kv.s4_rallies where id::text=p_args->>'rally' and world_id=f.world_id and alliance_id=a and status in ('forming','march','battle') for update;
 if not found then perform kv.map_fail('RALLY_MISSING');end if;
 if p_action='rally_join' then
  if r.status<>'forming' or r.deadline<=t or f.node_id<>r.stage or f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('RALLY_STAGE');end if;
  if exists(select 1 from kv.s4_rally_members where (user_id=p_user and fleet_no=p_fleet) or (rally_id=r.id and user_id=p_user)) then perform kv.map_fail('RALLY_MEMBER');end if;
  if (select count(*) from kv.s4_rally_members where rally_id=r.id)>=least(8,3+coalesce((select (state->'b'->>'alliance')::int from kv.authority_states where user_id=r.leader),0)) then perform kv.map_fail('RALLY_FULL');end if;
  if not kv.map_allowed(r.target,(s->>'chapter')::int) then perform kv.map_fail('MAP_LOCKED');end if;
  insert into kv.s4_rally_members values(r.id,p_user,p_fleet);
  return jsonb_build_object('ok',true,'code','RALLY_JOINED');
 end if;
 if p_action='rally_leave' then
  if r.status='march' then perform kv.map_fail('FLEET_BUSY');end if;
  if not exists(select 1 from kv.s4_rally_members where rally_id=r.id and user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MISSING');end if;
  if r.leader=p_user then update kv.s4_rallies set status='cancelled' where id=r.id;delete from kv.s4_rally_members where rally_id=r.id;
  else delete from kv.s4_rally_members where rally_id=r.id and user_id=p_user and fleet_no=p_fleet;end if;
  return jsonb_build_object('ok',true,'code','RALLY_LEFT');
 end if;
 if r.leader<>p_user then perform kv.map_fail('LEADER_ONLY');end if;
 if p_action='rally_launch' then
  if r.status<>'forming' or (select count(*) from kv.s4_rally_members where rally_id=r.id)<2 then perform kv.map_fail('RALLY_NEED_TWO');end if;
  for m in select * from kv.s4_rally_members where rally_id=r.id order by user_id loop
   select * into ff from kv.map_fleets where user_id=m.user_id and fleet_no=m.fleet_no for update;
   select state into ss from kv.authority_states where user_id=ff.user_id;
   if ff.node_id<>r.stage or ff.status<>'idle' or ff.hp<=0 or ff.until_ms>t or not exists(select 1 from kv.map_members mm where mm.user_id=ff.user_id and mm.alliance_id=a) then perform kv.map_fail('RALLY_STAGE');end if;
   if not kv.map_allowed(r.target,(ss->>'chapter')::int) then perform kv.map_fail('MAP_LOCKED');end if;
   if r.target<>r.stage then
    mods:=kv.tech_extras(ff.user_id,t);st:=kv.s4_ship(ff.user_id,ff.fleet_no,ff.tier,ss,mods);
    route:=kv.map_route(ff.world_id,ff.node_id,r.target,(ss->>'chapter')::int,st.speed*(1+kv.tech_bonus(ss,mods,'base_speed_bonus'))*(1+kv.tech_bonus(ss,mods,'peaceful_route_speed_bonus')),a);
    if route is null or jsonb_array_length(route)<2 then perform kv.map_fail('NO_ROUTE');end if;
    d:=(route->-1->>'ms')::bigint;slow:=greatest(slow,d);
    update kv.map_fleets set status='travel',started=t,until_ms=t+d,path=route,payload='{}' where user_id=ff.user_id and fleet_no=ff.fleet_no;
   end if;
  end loop;
  -- Keep all group arrivals synchronized to the slowest route, preserving route shape.
  if slow>0 then
   update kv.map_fleets f2 set path=(select jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb(ceil((e.value->>'ms')::numeric*slow/greatest(1,f2.until_ms-t))::bigint)) order by e.nr) from jsonb_array_elements(f2.path) with ordinality as e(value,nr)),until_ms=t+slow
    from kv.s4_rally_members mm where mm.rally_id=r.id and f2.user_id=mm.user_id and f2.fleet_no=mm.fleet_no;
  end if;
  update kv.s4_rallies set status=case when slow=0 then 'battle' else 'march' end,deadline=t+slow+1800000 where id=r.id;
  return jsonb_build_object('ok',true,'code','RALLY_LAUNCHED','duration',slow);
 end if;
 if r.status<>'battle' then perform kv.map_fail('RALLY_STAGE');end if;
 select * into trg from kv.map_targets where node_id=r.target;
 if p_action='rally_capture' then
  if trg.kind not in ('claim','beacon') then perform kv.map_fail('BAD_TARGET');end if;
  if trg.kind='beacon' then
   select * into bk from kv.map_beacons where world_id=r.world_id and active_node=r.target and id=trg.config->>'id';
   if not found or bk.vote_until is not null or bk.tow_until is not null then perform kv.map_fail('BEACON_BUSY');end if;own:=bk.owner;beacon_kind:=bk.id;
  else select owner into own from kv.map_claims where world_id=r.world_id and node_id=r.target;end if;
  if not exists(select 1 from kv.map_capture where world_id=r.world_id and node_id=r.target) then
   if own=a then perform kv.map_fail('ALREADY_OWNED');end if;
   insert into kv.map_capture(world_id,node_id,beacon_id,ends_ms,last_ms) values(r.world_id,r.target,beacon_kind,t+180000,t);
  end if;
  update kv.map_fleets f2 set status='capture',started=t,until_ms=0,payload='{}' from kv.s4_rally_members mm where mm.rally_id=r.id and f2.user_id=mm.user_id and f2.fleet_no=mm.fleet_no and f2.node_id=r.target and f2.status='idle' and f2.hp>0 and f2.until_ms<=t;
  get diagnostics cnt=row_count;if cnt=0 then perform kv.map_fail('FLEET_BUSY');end if;
  return jsonb_build_object('ok',true,'code','RALLY_CAPTURING','ships',cnt);
 end if;
 if p_action<>'rally_strike' then perform kv.map_fail('BAD_REQUEST');end if;
 if trg.kind in ('pirate','boss') then
  sp:=kv.map_spawn(r.world_id,r.target,t);ehp:=sp.remaining;if ehp<=0 then perform kv.map_fail('RESPAWNING');end if;
 elsif not exists(select 1 from kv.map_capture where world_id=r.world_id and node_id=r.target) then perform kv.map_fail('SAFE_ZONE');end if;
 for m in select * from kv.s4_rally_members where rally_id=r.id order by user_id loop
  select * into ff from kv.map_fleets where user_id=m.user_id and fleet_no=m.fleet_no for update;
  if ff.status not in ('idle','capture') or ff.node_id<>r.target or ff.hp<=0 or ff.until_ms>t then continue;end if;
  select state into ss from kv.authority_states where user_id=ff.user_id;
  mods:=kv.tech_extras(ff.user_id,t);st:=kv.s4_ship(ff.user_id,ff.fleet_no,ff.tier,ss,mods);
  if trg.kind in ('pirate','boss') then
   exit when ehp<=0;
   damage:=least(ehp,5*kv.map_damage(floor(st.attack*(1+kv.tech_bonus(ss,mods,case when trg.kind='boss' then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,(trg.config->>'armor')::int));
   lost:=least(ff.hp,5*kv.map_damage((trg.config->>'attack')::int,floor(st.armor*(1+kv.tech_bonus(ss,mods,'pve_armor_bonus')))::int));
   d:=ceil(5*greatest(st.shot_ms,(trg.config->>'shot')::int)*greatest(.25,1-kv.tech_bonus(ss,mods,'combat_recovery_reduction')))::bigint;
   ehp:=ehp-damage;
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage,fleet_no) values(r.world_id,r.target,sp.generation,ff.user_id,damage,ff.fleet_no) on conflict(world_id,node_id,generation,user_id,fleet_no) do update set damage=mc.damage+excluded.damage;
  else
   select f2.* into enemy from kv.map_fleets f2 join kv.map_members mm using(user_id) where f2.world_id=r.world_id and f2.node_id=r.target and mm.alliance_id<>a and not kv.s7_friend(a,mm.alliance_id,t) and f2.hp>0 and f2.status in ('idle','capture','combat') and (f2.until_ms<=t or f2.started=t) order by f2.hp,f2.user_id,f2.fleet_no limit 1 for update of f2;
   if not found then continue;end if;
   select state into es from kv.authority_states where user_id=enemy.user_id;emods:=kv.tech_extras(enemy.user_id,t);est:=kv.s4_ship(enemy.user_id,enemy.fleet_no,enemy.tier,es,emods);
   damage:=least(enemy.hp,5*kv.map_damage(floor(st.attack*(1+kv.tech_bonus(ss,mods,'pvp_attack_bonus')))::int,floor(est.armor*(1+kv.tech_bonus(es,emods,'pvp_armor_bonus')))::int));
   lost:=least(ff.hp,5*kv.map_damage(floor(est.attack*(1+kv.tech_bonus(es,emods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(ss,mods,'pvp_armor_bonus')))::int));
   d:=ceil(5*greatest(st.shot_ms,est.shot_ms)*greatest(.25,1-kv.tech_bonus(ss,mods,'combat_recovery_reduction')))::bigint;
   perform kv.s5_war_damage(ff.user_id,enemy.user_id,t,damage,'rally:'||r.id||':'||t||':'||ff.user_id);
   if damage>=enemy.hp then perform kv.map_rescue_slot(enemy.user_id,t,enemy.fleet_no);
   else update kv.map_fleets set hp=hp-damage,status=case when status='capture' then 'capture' else 'combat' end,started=t,until_ms=t+d where user_id=enemy.user_id and fleet_no=enemy.fleet_no;end if;
  end if;
  if lost>=ff.hp then perform kv.map_rescue_slot(ff.user_id,t,ff.fleet_no);
  else update kv.map_fleets set hp=hp-lost,status=case when status='capture' then 'capture' else 'combat' end,started=t,until_ms=t+d where user_id=ff.user_id and fleet_no=ff.fleet_no;end if;
  perform kv.s4_captain_xp(ff.user_id,ff.fleet_no,greatest(1,damage/10));
  total:=total+damage;loss:=loss+lost;cnt:=cnt+1;
 end loop;
 if cnt=0 then perform kv.map_fail('RALLY_NO_TARGET');end if;
 if trg.kind in ('pirate','boss') then
  update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(trg.config->>'respawn')::int*1000 else 0 end where world_id=r.world_id and node_id=r.target;
  if ehp=0 then perform kv.map_award(r.world_id,r.target,sp.generation,trg.config);update kv.s4_rallies set status='finished' where id=r.id;delete from kv.s4_rally_members where rally_id=r.id;end if;
 end if;
 return jsonb_build_object('ok',true,'code',case when ehp=0 then 'RALLY_VICTORY' else 'RALLY_SALVO' end,'damage',total,'lost',loss,'ships',cnt,'enemyHp',ehp);
end $function$
;
revoke all on function kv.s7_s4_rally_command(uuid, integer, bigint, text, jsonb, jsonb, kv.map_fleets, uuid) from public,anon,authenticated;
grant execute on function kv.s7_s4_rally_command(uuid, integer, bigint, text, jsonb, jsonb, kv.map_fleets, uuid) to service_role;
CREATE FUNCTION kv.s7_s4_command(p_user uuid, p_fleet integer, t bigint, p_action text, p_args jsonb, s jsonb, f kv.map_fleets, a uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
<<s4>>
declare k int;lv int;st kv.map_ship_stats;cat kv.s4_captain_catalog;c kv.s4_captains;o kv.s4_trade;give_r text;ask_r text;give_q int;ask_q int;scope text;d bigint;d1 bigint;path1 jsonb;path2 jsonb;route jsonb;mods jsonb;price int;newcrew text;
begin
 mods:=kv.tech_extras(p_user,t);
 if p_action='contract_start' then return kv.s4_contract_start(p_user,p_fleet,t,p_args->>'contract',s,f,a);end if;
 if p_action like 'rally_%' then return kv.s7_s4_rally_command(p_user,p_fleet,t,p_action,p_args,s,f,a);end if;
 if p_action like 'front_%' then return kv.s7_s4_season_command(p_user,p_fleet,t,p_action,p_args,s,f);end if;
 if p_action in ('fleet_build','fleet_upgrade','captain_assign','captain_unassign','crew_train','trade_accept') and (f.node_id<>f.home or f.status<>'idle' or f.until_ms>t) then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if p_action='fleet_build' then
  select min(n) into k from generate_series(2,kv.s4_slots(s)) n where not exists(select 1 from kv.map_fleets where user_id=p_user and fleet_no=n);
  if k is null then perform kv.map_fail('FLEET_SLOT_LOCKED');end if;
  if exists(select 1 from kv.map_fleets where user_id=p_user and status in ('building','upgrading')) then perform kv.map_fail('SHIP_QUEUE');end if;
  perform kv.s4_pay(p_user,s,300*(k-1),200*(k-1),15*(k-1));d:=60000*(k-1);
  insert into kv.map_fleets(user_id,fleet_no,world_id,home,node_id,tier,hp,status,started,until_ms) values(p_user,k,f.world_id,f.home,f.home,1,0,'building',t,t+d);
  return jsonb_build_object('ok',true,'code','FLEET_BUILDING','fleet',k,'duration',d);
 elsif p_action='fleet_upgrade' then
  if p_fleet=1 or f.tier>=5 or f.tier>=coalesce((s->'b'->>'shipyard')::int,0) or f.tier>=(s->'ship'->>'tier')::int then perform kv.map_fail('FLEET_TIER_LOCKED');end if;
  if exists(select 1 from kv.map_fleets where user_id=p_user and status in ('building','upgrading')) then perform kv.map_fail('SHIP_QUEUE');end if;
  perform kv.s4_pay(p_user,s,250*f.tier,150*f.tier,12*f.tier);d:=90000*f.tier;
  update kv.map_fleets set status='upgrading',started=t,until_ms=t+d,payload=jsonb_build_object('tier',f.tier+1) where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','FLEET_UPGRADING','duration',d);
 elsif p_action='captain_hire' then
  select * into cat from kv.s4_captain_catalog where id=p_args->>'captain';
  if not found then perform kv.map_fail('BAD_TARGET');end if;
  if coalesce((s->'b'->>'tavern')::int,0)<1 or (s->>'chapter')::int<cat.chapter then perform kv.map_fail('CAPTAIN_LOCKED');end if;
  if exists(select 1 from kv.s4_captains where user_id=p_user and id=cat.id) then perform kv.map_fail('CAPTAIN_OWNED');end if;
  perform kv.s4_pay(p_user,s,cat.price,cat.price/2,10);
  insert into kv.s4_captains(user_id,id) values(p_user,cat.id);
  return jsonb_build_object('ok',true,'code','CAPTAIN_HIRED');
 elsif p_action='captain_assign' then
  select * into c from kv.s4_captains where user_id=p_user and id=p_args->>'captain';
  if not found then perform kv.map_fail('CAPTAIN_LOCKED');end if;
  if exists(select 1 from kv.map_fleets where user_id=p_user and captain_id=c.id and fleet_no<>p_fleet) then perform kv.map_fail('CAPTAIN_ASSIGNED');end if;
  update kv.map_fleets set captain_id=c.id where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','CAPTAIN_ASSIGNED');
 elsif p_action='captain_unassign' then
  update kv.map_fleets set captain_id=null where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','CAPTAIN_REMOVED');
 elsif p_action='crew_train' then
  newcrew:=p_args->>'crew';if newcrew not in ('marines','navigator','engineers','traders') then perform kv.map_fail('BAD_TARGET');end if;
  lv:=case when f.crew_kind=newcrew then f.crew_level+1 else 1 end;
  if coalesce((s->'b'->>'tavern')::int,0)<lv or lv>5 then perform kv.map_fail('CREW_LOCKED');end if;
  -- Training consumes resources, including switching specialization. No free stat reset.
  perform kv.s4_pay(p_user,s,60*lv,40*lv,4*lv);
  update kv.map_fleets set crew_kind=newcrew,crew_level=lv where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','CREW_TRAINED');
 elsif p_action='trade_offer' then
  if coalesce((s->'b'->>'market')::int,0)<1 then perform kv.map_fail('TRADE_LOCKED');end if;
  scope:=p_args->>'scope';give_r:=p_args->>'give';ask_r:=p_args->>'ask';
  if give_r not in ('wood','metal','crystal') or ask_r not in ('wood','metal','crystal') or give_r=ask_r or scope not in ('world','alliance') or (scope='alliance' and a is null) or (p_args->>'giveQty')!~'^[1-9][0-9]{0,3}$' or (p_args->>'askQty')!~'^[1-9][0-9]{0,3}$' then perform kv.map_fail('BAD_REQUEST');end if;
  give_q:=(p_args->>'giveQty')::int;ask_q:=(p_args->>'askQty')::int;
  if greatest(give_q,ask_q)>5000 then perform kv.map_fail('BAD_REQUEST');end if;
  if (select count(*) from kv.s4_trade where seller=p_user and status in ('open','transit'))>=least(10,2+coalesce((s->'b'->>'market')::int,0)) then perform kv.map_fail('TRADE_LIMIT');end if;
  perform kv.s4_pay(p_user,s,case when give_r='wood' then give_q else 0 end,case when give_r='metal' then give_q else 0 end,case when give_r='crystal' then give_q else 0 end);
  insert into kv.s4_trade(world_id,seller,seller_home,alliance_id,scope,give_res,give_qty,ask_res,ask_qty,created) values(f.world_id,p_user,f.home,case when scope='alliance' then a end,s4.scope,give_r,give_q,ask_r,ask_q,t) returning * into o;
  return jsonb_build_object('ok',true,'code','TRADE_POSTED','offer',o.id);
 elsif p_action in ('trade_accept','trade_cancel') then
  select * into o from kv.s4_trade where id::text=p_args->>'offer' and world_id=f.world_id and status='open' for update;
  if not found then perform kv.map_fail('TRADE_MISSING');end if;
  if p_action='trade_cancel' then
   if o.seller<>p_user then perform kv.map_fail('TRADE_MISSING');end if;
   perform kv.s4_credit(o.seller,o.give_res,o.give_qty);update kv.s4_trade set status='cancelled' where id=o.id;
   return jsonb_build_object('ok',true,'code','TRADE_CANCELLED');
  end if;
  if coalesce((s->'b'->>'market')::int,0)<1 then perform kv.map_fail('TRADE_LOCKED');end if;
  if o.seller=p_user or (o.scope='alliance' and (a is null or o.alliance_id is distinct from a)) then perform kv.map_fail('TRADE_MISSING');end if;
  if f.hp<=0 or kv.map_cargo_sum(f.cargo)>0 then perform kv.map_fail('TRADE_EMPTY_HOLD');end if;
  st:=kv.s4_ship(p_user,p_fleet,f.tier,s,mods);
  if greatest(o.give_qty,o.ask_qty)>st.cargo then perform kv.map_fail('CARGO_FULL');end if;
  -- Real route out to the seller and back. Both legs are calculated before taking buyer escrow.
  path1:=kv.map_route(f.world_id,f.home,o.seller_home,(s->>'chapter')::int,st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*(1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus')),a);
  path2:=kv.map_route(f.world_id,o.seller_home,f.home,(s->>'chapter')::int,st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*(1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus')),a);
  if path1 is null or path2 is null or jsonb_array_length(path1)<2 or jsonb_array_length(path2)<2 then perform kv.map_fail('NO_ROUTE');end if;
  d1:=(path1->-1->>'ms')::bigint;d:=d1+(path2->-1->>'ms')::bigint+1000;
  select path1||coalesce(jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d1+1000)) order by nr),'[]'::jsonb) into route from jsonb_array_elements(path2) with ordinality as e(value,nr);
  perform kv.s4_pay(p_user,s,case when o.ask_res='wood' then o.ask_qty else 0 end,case when o.ask_res='metal' then o.ask_qty else 0 end,case when o.ask_res='crystal' then o.ask_qty else 0 end);
  
 if kv.s7_friend(a,(select alliance_id from kv.map_members where user_id=o.seller),t) then
  select jsonb_agg(jsonb_set(v,'{ms}',to_jsonb((v->>'ms')::bigint*4/5)) order by i) into route from jsonb_array_elements(route) with ordinality z(v,i);
  d:=d*4/5;
 end if;
 update kv.s4_trade set buyer=p_user,buyer_fleet=p_fleet,status='transit',eta=t+d where id=o.id;
  update kv.map_fleets set status='trade',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('offer',o.id) where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','TRADE_DEPARTED','duration',d);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}'::jsonb;
end $function$
;
revoke all on function kv.s7_s4_command(uuid, integer, bigint, text, jsonb, jsonb, kv.map_fleets, uuid) from public,anon,authenticated;
grant execute on function kv.s7_s4_command(uuid, integer, bigint, text, jsonb, jsonb, kv.map_fleets, uuid) to service_role;
CREATE FUNCTION kv.s7_s5_war_command(p_user uuid, t bigint, s jsonb, p_a uuid, act text, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w kv.s5_wars;foe uuid;other_leader uuid;g kv.map_alliances;me kv.map_members;
begin
 if p_a is null or (s->>'chapter')::int<6 then perform kv.map_fail('WAR_LOCKED');end if;
 select * into me from kv.map_members where user_id=p_user;if me.role<>'leader' then perform kv.map_fail('LEADER_ONLY');end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_war',0));perform kv.s5_war_tick(t);
 if act='war_invite' then
  select id into foe from kv.map_alliances where id::text=args->>'alliance' and id<>p_a;
  if exists(select from kv.s7_pacts where p_a in(src,dst) and foe in(src,dst) and expires>t) then perform kv.map_fail('PACT_WAR');end if; if foe is null then perform kv.map_fail('BAD_TARGET');end if;
  if exists(select 1 from kv.s5_wars where status in ('active','invited') and (p_a=s5_wars.a or p_a=s5_wars.b or foe=s5_wars.a or foe=s5_wars.b)) then perform kv.map_fail('WAR_BUSY');end if;
  insert into kv.s5_wars(a,b,created,status) values(p_a,foe,t,'invited');
  return jsonb_build_object('ok',true,'code','WAR_INVITED');
 end if;
 select * into w from kv.s5_wars where id::text=args->>'war' and p_a in (s5_wars.a,s5_wars.b);
 if not found then perform kv.map_fail('WAR_MISSING');end if;
 if act='war_accept' and w.status='invited' and w.b=p_a then
  update kv.s5_wars set status='active',begins=t,ends=t+86400000 where id=w.id;
  return jsonb_build_object('ok',true,'code','WAR_STARTED');
 elsif act='war_decline' and w.status='invited' then update kv.s5_wars set status='declined' where id=w.id;return jsonb_build_object('ok',true,'code','WAR_DECLINED');
 elsif act='war_truce' and w.status='active' then
  update kv.s5_wars set truce_a=truce_a or w.a=p_a,truce_b=truce_b or w.b=p_a where id=w.id returning * into w;
  if w.truce_a and w.truce_b then
   update kv.s5_wars set status='finished',ends=t where id=w.id;
   -- Real mutually signed truce; only leaders who agreed receive the diplomacy counter.
   for g in select * from kv.map_alliances where id in(w.a,w.b) loop perform kv.s5_add(g.leader,t,'treaty_fulfilled','any',1,'truce:'||least(w.a::text,w.b::text)||':'||greatest(w.a::text,w.b::text)||':'||(t/86400000));end loop;
  end if;return jsonb_build_object('ok',true,'code','WAR_TRUCE');
 end if;
 perform kv.map_fail('WAR_MISSING');return '{}'::jsonb;
end $function$
;
revoke all on function kv.s7_s5_war_command(uuid, bigint, jsonb, uuid, text, jsonb) from public,anon,authenticated;
grant execute on function kv.s7_s5_war_command(uuid, bigint, jsonb, uuid, text, jsonb) to service_role;
commit;
