create or replace function kv.s5_skill_level(p_user uuid,p_fleet int,cap text) returns int language sql stable security invoker set search_path='' as $$
 select coalesce((select kv.s4_caplevel(c.xp) from kv.map_fleets f join kv.s4_captains c on c.user_id=f.user_id and c.id=f.captain_id where f.user_id=p_user and f.fleet_no=p_fleet and c.id=cap),0)
$$;
create or replace function kv.s5_buff(p_user uuid,p_fleet int,sk text,t bigint) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from kv.s5_skill_state x join kv.s5_skill_catalog c on c.id=x.id where x.user_id=p_user and x.fleet_no=p_fleet and x.id=sk and x.active_until>t and kv.s5_skill_level(p_user,p_fleet,c.captain_id)>0)
$$;
create or replace function kv.s5_sight(p_user uuid,p_fleet int,t bigint) returns int language sql stable security invoker set search_path='' as $$
 select (case when kv.s5_skill_level(p_user,p_fleet,'nika')>=1 then 15 else 0 end+
 case when kv.s5_skill_level(p_user,p_fleet,'mira')>=1 then 15 else 0 end+
 case when kv.s5_buff(p_user,p_fleet,'nika_hidden_star',t) then 80 else 0 end+
 case when kv.s5_buff(p_user,p_fleet,'mira_signal',t) then 15 else 0 end+
 case when kv.s5_buff(p_user,p_fleet,'mira_echo',t) then 60 else 0 end)
$$;
create or replace function kv.s5_tow_factor(p_user uuid,p_fleet int) returns numeric language sql stable security invoker set search_path='' as $$
 select 1+case when kv.s5_skill_level(p_user,p_fleet,'bram')>=1 then .10 else 0 end+case when kv.s5_skill_level(p_user,p_fleet,'bram')>=18 then .20 else 0 end+case when kv.s5_skill_level(p_user,p_fleet,'klim')>=1 then .10 else 0 end
$$;
create or replace function kv.s5_shorten(f kv.map_fleets,t bigint,factor numeric) returns bigint language plpgsql security invoker set search_path='' as $$
declare elapsed bigint:=greatest(0,t-f.started);p jsonb;route jsonb;d bigint;
begin
 if f.until_ms<=t or jsonb_array_length(f.path)<2 then perform kv.map_fail('SKILL_CONTEXT');end if;
 -- Preserve current position and elapsed path. Only future legs become shorter.
 p:=kv.map_position(f,t);
 select coalesce(jsonb_agg(e.value order by e.nr),'[]')||jsonb_build_array(jsonb_build_object('x',p->'x','z',p->'z','node',f.node_id,'ms',elapsed)) into route from jsonb_array_elements(f.path) with ordinality e(value,nr) where (e.value->>'ms')::bigint<elapsed;
 select route||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb(elapsed+greatest(1,ceil(((e.value->>'ms')::bigint-elapsed)*factor)::bigint))) order by e.nr) into route from jsonb_array_elements(f.path) with ordinality e(value,nr) where (e.value->>'ms')::bigint>elapsed;
 d:=(route->-1->>'ms')::bigint+f.started;
 update kv.map_fleets set path=route,until_ms=d where user_id=f.user_id and fleet_no=f.fleet_no;
 if f.status='mission' then update kv.s5_missions set eta=d where id::text=f.payload->>'mission';end if;
 return d-t;
end $$;
create or replace function kv.s5_skill(p_user uuid,p_fleet int,t bigint,s jsonb,f kv.map_fleets,a uuid,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare k kv.s5_skill_catalog;old kv.s5_skill_state;target kv.map_fleets;target_user uuid;slot int;d kv.s4_season_deploy;o kv.s4_season_deploy;st kv.map_ship_stats;ts jsonb;heal int:=0;span bigint:=0;effect_ms bigint:=0;cool int;lv int;
begin
 select * into k from kv.s5_skill_catalog c where c.id=args->>'skill' and c.slot='active';
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 lv:=kv.s5_skill_level(p_user,p_fleet,k.captain_id);
 if lv<k.unlock_captain_level then perform kv.map_fail('SKILL_LOCKED');end if;
 if f.status in ('building','upgrading','trade','contract','repair') or f.hp<=0 and f.status not in ('season','rescued') then perform kv.map_fail('SKILL_CONTEXT');end if;
 if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MEMBER');end if;
 if exists(select 1 from kv.s5_skill_state x where x.user_id=p_user and x.id=k.id and x.ready_at>t) then perform kv.map_fail('SKILL_COOLDOWN');end if;
 select * into old from kv.s5_skill_state where user_id=p_user and fleet_no=p_fleet and id=k.id;
 if k.id='nika_quiet_passage' and old.run_start=f.started and f.started>0 then perform kv.map_fail('SKILL_USED');end if;
 cool:=greatest(15,k.cooldown_s);effect_ms:=k.duration_s*1000;
 -- Target is an owned/consenting alliance fleet at the same location, never an arbitrary account.
 if args->>'targetFleet' not in ('1','2','3') then perform kv.map_fail('BAD_TARGET');end if;
 slot:=(args->>'targetFleet')::int;
 if coalesce(args->>'target','')='' or args->>'target'=f.home then target_user:=p_user;
 else select cs.user_id into target_user from kv.map_city_slots cs join kv.map_members mm using(user_id) where cs.world_id=f.world_id and cs.node_id=args->>'target' and mm.alliance_id=a and a is not null;end if;
 if target_user is null then perform kv.map_fail('BAD_TARGET');end if;
 select * into target from kv.map_fleets where user_id=target_user and fleet_no=slot;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 if k.id='nika_quiet_passage' then
  if f.status<>'travel' then perform kv.map_fail('SKILL_CONTEXT');end if;
  span:=kv.s5_shorten(f,t,.80);cool:=60;
 elsif k.id='bram_tow_boost' or k.id='bram_station_guard' then
  if f.status not in ('tow','rescued') then perform kv.map_fail('SKILL_CONTEXT');end if;
  span:=kv.s5_shorten(f,t,case when k.id='bram_tow_boost' then .80 else .90 end);
 elsif k.id='tikhon_rescue_launch' then
  if target.status not in ('rescued','mission') or target.status='mission' and not exists(select 1 from kv.s5_missions where id::text=target.payload->>'mission' and kind='rescue') then perform kv.map_fail('SKILL_CONTEXT');end if;
  if (target.user_id<>p_user or target.fleet_no<>p_fleet) and ((kv.map_position(target,t)->>'x')::numeric-(kv.map_position(f,t)->>'x')::numeric)^2+((kv.map_position(target,t)->>'z')::numeric-(kv.map_position(f,t)->>'z')::numeric)^2>24^2 then perform kv.map_fail('SKILL_CONTEXT');end if;
  span:=kv.s5_shorten(target,t,.75);
 elsif k.id in ('iva_field_repair','iva_hull_patch','tikhon_triage') then
  if k.id='iva_hull_patch' then target:=f;slot:=p_fleet;target_user:=p_user;end if;
  if f.status='season' then
   perform kv.s4_season_tick(t);
   select * into d from kv.s4_season_deploy where user_id=p_user and fleet_no=p_fleet and hp>0 and arrival_ms<=t and leave_ms is null;
   select * into o from kv.s4_season_deploy where user_id=target_user and fleet_no=slot and hp>0 and arrival_ms<=t and leave_ms is null;
   if d.id is null or o.id is null or d.site<>o.site or d.world_id<>o.world_id or d.season_no<>o.season_no then perform kv.map_fail('SKILL_CONTEXT');end if;
   heal:=least(o.max_hp-o.hp,ceil(o.max_hp*k.effect_value*(case when kv.s5_skill_level(target_user,slot,'iva')>=18 then 1.05 else 1 end))::int);
   if heal<=0 then perform kv.map_fail('FULL_HP');end if;
   update kv.s4_season_deploy set hp=hp+heal where id=o.id;
  else
   if f.status not in ('idle','combat','capture') or target.status not in ('idle','combat','capture') or target.hp<=0 or target.node_id<>f.node_id or target.node_id=target.home then perform kv.map_fail('SKILL_CONTEXT');end if;
   select state into ts from kv.authority_states where user_id=target_user;st:=kv.s4_ship(target_user,slot,target.tier,ts,kv.tech_extras(target_user,t));
   heal:=least(st.hp-target.hp,ceil(st.hp*k.effect_value*(case when kv.s5_skill_level(target_user,slot,'iva')>=18 then 1.05 else 1 end))::int);
   if heal<=0 then perform kv.map_fail('FULL_HP');end if;update kv.map_fleets set hp=hp+heal where user_id=target_user and fleet_no=slot;
  end if;
  perform kv.s5_add(p_user,t,'ship_hp_repaired','any',heal,'skill:'||p_fleet||':'||k.id||':'||t);
 elsif k.id='klim_intercept' then
  if f.status='travel' then span:=kv.s5_shorten(f,t,.90);elsif f.status not in ('idle','combat','capture') or f.node_id=f.home then perform kv.map_fail('SKILL_CONTEXT');end if;
 elsif k.id='klim_decoy' then
  if f.status not in ('idle','combat','capture') or f.node_id=f.home then perform kv.map_fail('SKILL_CONTEXT');end if;effect_ms:=10000;
 elsif k.id in ('nika_hidden_star','mira_signal','mira_echo') then
  if f.status='season' or f.node_id=f.home and f.status='idle' then perform kv.map_fail('SKILL_CONTEXT');end if;
  if k.id='mira_echo' then effect_ms:=60000;end if;
 else perform kv.map_fail('BAD_REQUEST');end if;
 insert into kv.s5_skill_state values(p_user,p_fleet,k.id,t,t+cool*1000,t+effect_ms,f.started) on conflict(user_id,fleet_no,id) do update set used_at=excluded.used_at,ready_at=excluded.ready_at,active_until=excluded.active_until,run_start=excluded.run_start;
 return jsonb_build_object('ok',true,'code','SKILL_USED_OK','healed',heal,'duration',span);
end $$;
