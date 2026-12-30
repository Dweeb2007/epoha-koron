-- City technology effects. Generated from docs/js/gd.js by server/tools/seed-city-map.py.
begin;
create or replace function kv.city_bonus(s jsonb,k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select coalesce(sum(v),0) from (values
('fast_slipway','repair_time_reduction',0.1),
('airship_engine','base_speed_bonus',0.03),
('efficient_propeller','base_speed_bonus',0.03),
('reinforced_hull','hp_bonus',0.05),
('lightweight_frame','base_speed_bonus',0.04),
('cargo_racks','cargo_bonus',0.08),
('advanced_rudder','base_speed_bonus',0.03),
('shipwright_training','ship_upgrade_time_reduction',0.1),
('aether_capacitor','aether_cell_recipe_time_reduction',0.1),
('flagship_design','ship_upgrade_cost_wood_reduction',0.05),
('wind_map','sight_bonus_units',5),
('fog_detection','sight_bonus_units',5),
('weather_station','base_speed_bonus',0.02),
('route_planning','peaceful_route_speed_bonus',0.03),
('encrypted_radio','sight_bonus_units',5),
('star_navigation','sight_bonus_units',5),
('emergency_beacon','emergency_return_time_reduction',0.1),
('beacon_lenses','lens_recipe_time_reduction',0.15),
('fuel_efficiency','wind_fuel_recipe_time_reduction',0.1),
('storm_stabilizer','base_speed_bonus',0.03),
('signal_rally','peaceful_route_speed_bonus',0.03),
('crew_training','crew_recovery_time_reduction',0.05),
('formation_control','attack_bonus',0.02),
('powder_calibration','attack_bonus',0.05),
('rangefinder','attack_bonus',0.02),
('medical_supplies','crew_recovery_time_reduction',0.05),
('rescue_protocol','emergency_return_time_reduction',0.1),
('tow_efficiency','tow_speed_bonus',0.1),
('alliance_help','repair_time_reduction',0.05),
('trade_lanes','peaceful_route_speed_bonus',0.03),
('forestry','wood_production_bonus',0.1),
('ore_processing','metal_production_bonus',0.1),
('masonry','build_time_reduction',0.05),
('farm_yield','food_production_bonus',0.1),
('food_preservation','food_recipe_time_reduction',0.1),
('warehouse_expansion','capacity_bonus',0.1),
('crystal_cutting','crystal_production_bonus',0.1),
('market_contracts','market_slot_bonus',1),
('fast_builder','build_time_reduction',0.1),
('academy_method','research_time_reduction',0.1)
 ) as t(id,eff,v) where eff=k and s->'tech'->>id='1'
$$;
create or replace function kv.city_cap(s jsonb,r text) returns int language sql immutable security invoker set search_path='' as $$
 select floor((case r when 'wood' then case when w=0 then 1000 else 5000*w end when 'metal' then case when w=0 then 800 else 4000*w end else case when w=0 then 100 else 600*w end end)*(1+kv.city_bonus(s,'capacity_bonus')))::int from (select coalesce((s->'b'->>'warehouse')::int,0) w) t
$$;
create or replace function kv.city_ship(p_tier int,s jsonb) returns kv.map_ship_stats language sql stable security invoker set search_path='' as $$
 select a.tier,floor(a.hp*(1+kv.city_bonus(s,'hp_bonus')))::int,floor(a.attack*(1+kv.city_bonus(s,'attack_bonus')))::int,a.armor,a.speed,floor(a.cargo*(1+kv.city_bonus(s,'cargo_bonus')))::int,a.shot_ms from kv.map_ship_stats a where tier=p_tier
$$;
create or replace function kv.map_rescue(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets;a record;b record;c jsonb;s jsonb;d bigint;
begin
 select * into f from kv.map_fleets where user_id=p_user;select x,z into a from kv.map_nodes where id=f.node_id;select x,z into b from kv.map_nodes where id=f.home;
 select state into s from kv.authority_states where user_id=p_user;
 d:=ceil(30000*greatest(.25,1-kv.city_bonus(s,'emergency_return_time_reduction')-kv.city_bonus(s,'crew_recovery_time_reduction')-.04*coalesce((s->'b'->>'infirmary')::int,0)))::bigint;
 c:=jsonb_build_object('wood',(f.cargo->>'wood')::int-floor((f.cargo->>'wood')::int*.2)::int,'metal',(f.cargo->>'metal')::int-floor((f.cargo->>'metal')::int*.2)::int,'crystal',(f.cargo->>'crystal')::int-floor((f.cargo->>'crystal')::int*.2)::int);
 update kv.map_fleets set status='rescued',hp=0,started=t,until_ms=t+d,cargo=c,payload='{}',
 path=jsonb_build_array(jsonb_build_object('node',f.node_id,'x',a.x,'z',a.z,'ms',0),jsonb_build_object('node',f.home,'x',b.x,'z',b.z,'ms',d)),updated_at=clock_timestamp() where user_id=p_user;
end $$;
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
  select config into cfg from kv.map_targets where node_id=f.node_id and kind='resource';select * into st from kv.city_ship(f.tier,(select state from kv.authority_states where user_id=p_user));
  v:=kv.map_spawn(f.world_id,f.node_id,t);r:=cfg->>'resource';q:=least(v.remaining,st.cargo-kv.map_cargo_sum(f.cargo),(f.payload->>'amount')::int);
  -- Reservation generation: a fleet cannot reopen a respawned node with stale timer.
  if v.generation<>(f.payload->>'gen')::int then q:=0;end if;q:=greatest(0,q);
  update kv.map_target_state set remaining=remaining-q,respawn_ms=case when remaining-q=0 and remaining>0 then t+(cfg->>'respawn')::int*1000 else respawn_ms end where world_id=f.world_id and node_id=f.node_id;
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',cargo=jsonb_set(cargo,array[r],to_jsonb((cargo->>r)::int+q)),updated_at=clock_timestamp() where user_id=p_user;
 elsif f.status='repair' then
  select * into st from kv.city_ship(f.tier,(select state from kv.authority_states where user_id=p_user));update kv.map_fleets set status='idle',hp=st.hp,started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 else
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 end if;
end $$;
create or replace function kv.map_deposit(p_user uuid) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; s jsonb; w jsonb; cap int; r text; q int; prize record; dwood int;dmetal int;dcrystal int; dxp int; warehouse int; changed boolean:=false;
begin
 select * into f from kv.map_fleets where user_id=p_user;
 if f.node_id<>f.home or f.status not in ('idle','repair') then return;end if;
 select state into s from kv.authority_states where user_id=p_user for update;w:=s->'w';warehouse:=coalesce((s->'b'->>'warehouse')::int,0);
 foreach r in array array['wood','metal','crystal'] loop
  cap:=kv.city_cap(s,r);
  q:=greatest(0,least((f.cargo->>r)::int,cap-(w->>r)::int));
  if q>0 then w:=jsonb_set(w,array[r],to_jsonb((w->>r)::int+q));f.cargo:=jsonb_set(f.cargo,array[r],to_jsonb((f.cargo->>r)::int-q));changed:=true;end if;
 end loop;
 update kv.map_fleets set cargo=f.cargo where user_id=p_user and cargo is distinct from f.cargo;
 for prize in select * from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0 order by world_id,node_id,generation for update loop
  dwood:=greatest(0,least(prize.wood,kv.city_cap(s,'wood')-(w->>'wood')::int));
  dmetal:=greatest(0,least(prize.metal,kv.city_cap(s,'metal')-(w->>'metal')::int));
  dcrystal:=greatest(0,least(prize.crystal,kv.city_cap(s,'crystal')-(w->>'crystal')::int));dxp:=prize.xp;
  if dwood+dmetal+dcrystal+dxp>0 then
   w:=jsonb_build_object('wood',(w->>'wood')::int+dwood,'metal',(w->>'metal')::int+dmetal,'crystal',(w->>'crystal')::int+dcrystal);
   s:=jsonb_set(s,'{xp}',to_jsonb(coalesce((s->>'xp')::int,0)+dxp));changed:=true;
   update kv.map_prizes set wood=wood-dwood,metal=metal-dmetal,crystal=crystal-dcrystal,xp=0 where world_id=prize.world_id and node_id=prize.node_id and generation=prize.generation and user_id=p_user;
  end if;
 end loop;
 if changed then update kv.authority_states set state=jsonb_set(s,'{w}',w),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
create or replace function kv.map_live(p_user uuid,t bigint) returns jsonb language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; st kv.map_ship_stats; s jsonb; ch int; a uuid; p jsonb; hx int; hz int; sight numeric; home_sight numeric;
begin
 select * into f from kv.map_fleets where user_id=p_user;
 select state into s from kv.authority_states where user_id=p_user;ch:=(s->>'chapter')::int; select * into st from kv.city_ship(f.tier,s); sight:=60+kv.city_bonus(s,'sight_bonus_units');home_sight:=sight+5*coalesce((s->'b'->>'tower')::int,0);
 select alliance_id into a from kv.map_members where user_id=p_user;
 p:=kv.map_position(f,t);select x,z into hx,hz from kv.map_nodes where id=f.home;
 return jsonb_build_object('serverTime',t,'chapter',ch,'world',f.world_id,'wallet',s->'w',
 'fleet',jsonb_build_object('home',f.home,'node',f.node_id,'tier',f.tier,'hp',f.hp,'maxHp',st.hp,'attack',st.attack,'armor',st.armor,'speed',st.speed*(1+kv.city_bonus(s,'base_speed_bonus')+kv.city_bonus(s,'peaceful_route_speed_bonus')),'capacity',st.cargo,'cargo',f.cargo,'status',f.status,'start',f.started,'until',f.until_ms,'path',f.path,'position',p,'emergency',f.emergency_metal),
 'prizes',coalesce((select jsonb_build_object('wood',coalesce(sum(wood),0),'metal',coalesce(sum(metal),0),'crystal',coalesce(sum(crystal),0),'xp',coalesce(sum(xp),0)) from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0),'{}'::jsonb),
 'targets',coalesce((select jsonb_agg(jsonb_build_object('node',n.id,'kind',m.kind,'config',m.config,
  'remaining',case when v.remaining is null or (v.remaining=0 and v.respawn_ms<=t) then coalesce((m.config->>'capacity')::int,(m.config->>'hp')::int) else v.remaining end,
  'respawn',case when v.respawn_ms>t then v.respawn_ms else 0 end))
  from kv.map_targets m join kv.map_nodes n on n.id=m.node_id join kv.map_regions r on r.id=n.region_id
  left join kv.map_target_state v on v.world_id=f.world_id and v.node_id=m.node_id
  where m.kind in ('resource','pirate','boss') and greatest(n.chapter,r.chapter,coalesce((m.config->>'chapter')::int,0))<=ch
   and (((n.x-(p->>'x')::numeric)^2+(n.z-(p->>'z')::numeric)^2<=sight^2) or ((n.x-hx)::bigint^2+(n.z-hz)::bigint^2<=home_sight^2))),'[]'::jsonb),
 'others',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('home',o.home,'node',o.node_id,'name',os.state->>'name','school',os.state->>'school','hp',o.hp,'maxHp',ss.hp,'tier',o.tier,'status',o.status,'position',pos.v,'alliance',ga.tag,'hostile',a is not null and gm.alliance_id is not null and a<>gm.alliance_id) j
  from kv.map_fleets o join kv.authority_states os using(user_id) cross join lateral kv.city_ship(o.tier,os.state) ss left join kv.map_members gm using(user_id) left join kv.map_alliances ga on ga.id=gm.alliance_id cross join lateral (select kv.map_position(o,t) v) pos
  where o.world_id=f.world_id and o.user_id<>p_user and (o.node_id<>o.home or o.status in ('travel','tow'))
  and (((pos.v->>'x')::numeric-(p->>'x')::numeric)^2+((pos.v->>'z')::numeric-(p->>'z')::numeric)^2<=sight^2
       or ((pos.v->>'x')::numeric-hx)^2+((pos.v->>'z')::numeric-hz)^2<=home_sight^2)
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
 select * into st from kv.city_ship((s->'ship'->>'tier')::int,s);
 if not found then return jsonb_build_object('ok',false,'code','NO_SHIP');end if;
 insert into kv.map_fleets(user_id,world_id,home,node_id,tier,hp) values(p_user,home.world_id,home.node_id,home.node_id,st.tier,st.hp) on conflict do nothing;
 -- Process timed arrivals and harvests in server completion order, independent of who polls.
 for rec in select user_id from kv.map_fleets where world_id=home.world_id and status not in ('idle','capture') and until_ms<=t order by until_ms,user_id loop perform kv.map_settle(rec.user_id,t);end loop;
 perform kv.map_control_tick(home.world_id,t);
 perform kv.map_deposit(p_user);
 select * into f from kv.map_fleets where user_id=p_user for update;
 select state into s from kv.authority_states where user_id=p_user;
 if f.tier<st.tier and f.node_id=f.home and f.status='idle' and f.hp>0 then
  select * into ost from kv.city_ship(f.tier,s);
  update kv.map_fleets set tier=st.tier,hp=least(st.hp,f.hp+st.hp-ost.hp) where user_id=p_user returning * into f;
 end if;
 select * into st from kv.city_ship(f.tier,s);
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
   path:=kv.map_route(f.world_id,f.node_id,node,ch,st.speed*(1+kv.city_bonus(s,'base_speed_bonus'))*case when p_action='beacon_tow' then .65*(1+kv.city_bonus(s,'tow_speed_bonus')) else 1+kv.city_bonus(s,'peaceful_route_speed_bonus') end,a);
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
   duration:=ceil(blocks*10000*greatest(.25,1-kv.city_bonus(s,'repair_time_reduction')))::bigint;cost:=blocks*5;metal:=(s->'w'->>'metal')::int;q:=greatest(0,cost-metal);
   if q>f.emergency_metal then perform kv.map_fail('NOT_ENOUGH_METAL');end if;
   update kv.authority_states set state=jsonb_set(s,'{w,metal}',to_jsonb(metal-(cost-q))),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
   update kv.map_fleets set emergency_metal=emergency_metal-q,status='repair',started=t,until_ms=t+duration,payload='{}' where user_id=p_user;
   res:=jsonb_build_object('ok',true,'code','REPAIRING','cost',cost,'duration',duration);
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
   select * into ost from kv.city_ship(other.tier,(select state from kv.authority_states where user_id=other.user_id));hp:=f.hp;ehp:=other.hp;rounds:=0;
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

revoke all on function kv.city_bonus(jsonb,text),kv.city_cap(jsonb,text),kv.city_ship(int,jsonb) from public,anon,authenticated;
grant execute on function kv.city_bonus(jsonb,text),kv.city_cap(jsonb,text),kv.city_ship(int,jsonb) to service_role;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
