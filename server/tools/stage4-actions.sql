create or replace function kv.s4_trade_tick(p_world text,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare o kv.s4_trade;
begin
 for o in select * from kv.s4_trade where world_id=p_world and status='open' and (created<t-86400000 or (scope='alliance' and (alliance_id is null or not exists(select 1 from kv.map_members m where m.user_id=seller and m.alliance_id=kv.s4_trade.alliance_id)))) for update loop
  perform kv.s4_credit(o.seller,o.give_res,o.give_qty);
  update kv.s4_trade set status='cancelled' where id=o.id;
 end loop;
end $$;
create or replace function kv.s4_rally_command(p_user uuid,p_fleet int,t bigint,p_action text,p_args jsonb,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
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
   select f2.* into enemy from kv.map_fleets f2 join kv.map_members mm using(user_id) where f2.world_id=r.world_id and f2.node_id=r.target and mm.alliance_id<>a and f2.hp>0 and f2.status in ('idle','capture','combat') and (f2.until_ms<=t or f2.started=t) order by f2.hp,f2.user_id,f2.fleet_no limit 1 for update of f2;
   if not found then continue;end if;
   select state into es from kv.authority_states where user_id=enemy.user_id;emods:=kv.tech_extras(enemy.user_id,t);est:=kv.s4_ship(enemy.user_id,enemy.fleet_no,enemy.tier,es,emods);
   damage:=least(enemy.hp,5*kv.map_damage(floor(st.attack*(1+kv.tech_bonus(ss,mods,'pvp_attack_bonus')))::int,floor(est.armor*(1+kv.tech_bonus(es,emods,'pvp_armor_bonus')))::int));
   lost:=least(ff.hp,5*kv.map_damage(floor(est.attack*(1+kv.tech_bonus(es,emods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(ss,mods,'pvp_armor_bonus')))::int));
   d:=ceil(5*greatest(st.shot_ms,est.shot_ms)*greatest(.25,1-kv.tech_bonus(ss,mods,'combat_recovery_reduction')))::bigint;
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
end $$;
create or replace function kv.s4_command(p_user uuid,p_fleet int,t bigint,p_action text,p_args jsonb,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
<<s4>>
declare k int;lv int;st kv.map_ship_stats;cat kv.s4_captain_catalog;c kv.s4_captains;o kv.s4_trade;give_r text;ask_r text;give_q int;ask_q int;scope text;d bigint;d1 bigint;path1 jsonb;path2 jsonb;route jsonb;mods jsonb;price int;newcrew text;
begin
 mods:=kv.tech_extras(p_user,t);
 if p_action='contract_start' then return kv.s4_contract_start(p_user,p_fleet,t,p_args->>'contract',s,f,a);end if;
 if p_action like 'rally_%' then return kv.s4_rally_command(p_user,p_fleet,t,p_action,p_args,s,f,a);end if;
 if p_action like 'front_%' then return kv.s4_season_command(p_user,p_fleet,t,p_action,p_args,s,f);end if;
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
  update kv.s4_trade set buyer=p_user,buyer_fleet=p_fleet,status='transit',eta=t+d where id=o.id;
  update kv.map_fleets set status='trade',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('offer',o.id) where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','TRADE_DEPARTED','duration',d);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}'::jsonb;
end $$;
create or replace function kv.s4_status(p_user uuid,t bigint,s jsonb,f kv.map_fleets,a uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('slots',kv.s4_slots(s),'commandLevel',coalesce((s->'b'->>'command')::int,0),'tavernLevel',coalesce((s->'b'->>'tavern')::int,0),'marketLevel',coalesce((s->'b'->>'market')::int,0),'shipyardLevel',coalesce((s->'b'->>'shipyard')::int,0),'flagshipTier',(s->'ship'->>'tier')::int,'hall',coalesce((s->'b'->>'hall')::int,0),
 'captains',(select jsonb_agg(jsonb_build_object('id',cat.id,'name',cat.name,'role',cat.role,'bonus',cat.bonus,'chapter',cat.chapter,'price',cat.price,'owned',c.id is not null,'xp',coalesce(c.xp,0),'level',case when c.id is not null then kv.s4_caplevel(c.xp) else 0 end,'fleet',(select fleet_no from kv.map_fleets where user_id=p_user and captain_id=cat.id)) order by cat.chapter,cat.id) from kv.s4_captain_catalog cat left join kv.s4_captains c on c.id=cat.id and c.user_id=p_user),
 'rallies',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'stage',r.stage,'target',r.target,'status',r.status,'deadline',r.deadline,'leader',r.leader=p_user,'leaderName',st.state->>'name','capacity',least(8,3+coalesce((st.state->'b'->>'alliance')::int,0)),
 'members',(select jsonb_agg(jsonb_build_object('name',st2.state->>'name','fleet',m.fleet_no,'mine',m.user_id=p_user,'status',f2.status,'hp',f2.hp,'node',f2.node_id) order by m.user_id) from kv.s4_rally_members m join kv.map_fleets f2 using(user_id,fleet_no) join kv.authority_states st2 using(user_id) where m.rally_id=r.id)) order by r.created) from kv.s4_rallies r join kv.authority_states st on st.user_id=r.leader where r.world_id=f.world_id and r.alliance_id=a and r.status in ('forming','march','battle')),'[]'::jsonb),
 'trades',coalesce((select jsonb_agg(j) from (select jsonb_build_object('id',o.id,'seller',st.state->>'name','own',o.seller=p_user,'buyer',o.buyer=p_user,'home',o.seller_home,'scope',o.scope,'give',o.give_res,'giveQty',o.give_qty,'ask',o.ask_res,'askQty',o.ask_qty,'status',o.status,'eta',o.eta,'buyerFleet',case when o.buyer=p_user then o.buyer_fleet end) j from kv.s4_trade o join kv.authority_states st on st.user_id=o.seller where o.world_id=f.world_id and ((o.status='open' and (o.scope='world' or o.alliance_id=a)) or (o.seller=p_user or o.buyer=p_user)) order by case when o.status in ('open','transit') then 0 else 1 end,o.created desc limit 100) q),'[]'::jsonb),
 'credits',coalesce((select jsonb_object_agg(resource,amount) from kv.s4_trade_credit where user_id=p_user and amount>0),'{}'::jsonb),
 'contracts',kv.s4_contract_status(p_user,t,s,a),'front',kv.s4_season_status(p_user,t))
$$;
