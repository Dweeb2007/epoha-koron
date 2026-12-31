begin;create schema test31;create table test31.authority_states as select * from kv.authority_states where false;create table test31.map_play_rate as select * from kv.map_play_rate where false;create table test31.authority_rate as select * from kv.authority_rate where false;create table test31.map_fleets as select * from kv.map_fleets where false;create table test31.map_capture as select * from kv.map_capture where false;create table test31.map_receipts as select * from kv.map_receipts where false;create table test31.authority_receipts as select * from kv.authority_receipts where false;create table test31.map_ship_stats as select * from kv.map_ship_stats;-- Stage 31. Internal only. Keep in sync with GD.TECH when changing level limits.
create schema guard31;
revoke all on schema guard31 from public,anon,authenticated,service_role;
create table guard31.incidents(
 id bigint generated always as identity primary key, player uuid, kind text not null,
 at_time timestamptz not null default clock_timestamp(), detail text, actor text default session_user,
 reviewed_at timestamptz, note text);
create index on guard31.incidents(player,at_time desc);
create table guard31.snapshots(
 id bigint generated always as identity primary key, player uuid not null, rev bigint not null,
 saved timestamptz not null default clock_timestamp(), reason text not null, body jsonb not null);
create index on guard31.snapshots(player,saved desc);
create table guard31.limits(code text primary key,top_level int not null);
insert into guard31.limits select key,value::int from jsonb_each_text('{"forestry":5,"ore_processing":5,"farm_yield":5,"warehouse_expansion":5,"crystal_cutting":5,"timber_sorting":1,"ore_washing":1,"cloud_gardens":5,"harvest_cranes":5,"wood_raiders":5,"ore_dredges":10,"crystal_sieves":10,"deep_lodes":10,"aether_furnaces":10,"stacked_stores":10,"masonry":5,"fast_builder":5,"academy_method":5,"joinery":1,"rivet_standards":1,"scaffold_rigs":5,"measuring_rods":5,"architect_college":5,"blueprint_archive":5,"laboratory_reuse":5,"prefab_beams":10,"modular_frames":10,"sky_cranes":10,"survey_school":10,"guild_methods":10,"airship_engine":5,"efficient_propeller":5,"reinforced_hull":5,"lightweight_frame":5,"cargo_racks":5,"shipwright_training":5,"flagship_design":5,"keel_truss":1,"brass_skin":1,"balloon_weave":5,"cargo_decks":10,"standard_engine_parts":10,"balanced_keel":10,"light_nacelles":10,"golden_bulkheads":10,"powder_calibration":5,"rangefinder":5,"formation_control":5,"barrel_rifling":1,"shell_forges":1,"braced_guns":5,"boarding_batteries":5,"shock_plates":5,"flak_shields":5,"duel_shields":5,"quick_reload":10,"powder_mixture":10,"weakpoint_charts":10,"pirate_tactics":10,"broadside_drill":10,"signal_rally":5,"alliance_help":5,"rescue_protocol":5,"tow_efficiency":5,"trade_lanes":5,"watch_rotations":1,"convoy_drill":1,"escort_signals":1,"line_defense":5,"cargo_evacuation":5,"emergency_command":10,"patrol_training":10,"squadron_tactics":10,"siege_plans":10,"fleet_readiness":10,"wind_map":5,"fog_detection":5,"weather_station":5,"route_planning":5,"encrypted_radio":5,"star_navigation":5,"advanced_rudder":5,"storm_stabilizer":10,"cloud_periscope":1,"compass_correction":1,"tailwind_charts":1,"beacon_geometry":10,"long_glass":10,"drift_prediction":10,"upper_currents":10,"market_contracts":1,"food_preservation":5,"fuel_efficiency":5,"courier_rosters":5,"premium_bills":10,"merchant_jetty":1,"bulk_packing":5,"food_routes":5,"fuel_routes":5,"warehouse_codes":5,"travelling_agents":10,"merchant_school":10,"express_mail":10,"trade_accounting":10,"market_guild":1,"fast_slipway":5,"aether_capacitor":5,"emergency_beacon":5,"beacon_lenses":5,"crew_training":5,"medical_supplies":5,"spare_rivets":1,"mobile_forge":1,"safety_harness":1,"reusable_molds":5,"wood_offcuts":10,"repair_crews":10,"field_medical":10,"lens_polishing":10,"aether_workbench":10}');
create function guard31.check_port(u uuid,s jsonb) returns void language plpgsql set search_path='' as $$
declare j jsonb;
begin
 if s->>'uid' is distinct from u::text or jsonb_typeof(s->'w') is distinct from 'object'
 or exists(select from unnest(array['wood','metal','crystal']) k where jsonb_typeof(s->'w'->k) is distinct from 'number'
 or (s->'w'->>k) !~ '^[0-9]{1,10}$' or (s->'w'->>k)::numeric>2147483647)
 then raise exception 'invalid port balance or owner' using errcode='23514';end if;
 if jsonb_typeof(s->'b') is distinct from 'object' or coalesce(s#>>'{b,hall}','0')::int not between 1 and 5
 or exists(select from jsonb_each_text(s->'b') where value is null or value !~ '^[0-5]$')
 or exists(select from jsonb_each_text(s#>'{city26,levels}') where value is null or value::int not between 0 and 25)
 or coalesce(s->>'academyLv','0')::int not between 0 and 25
 then raise exception 'invalid building level' using errcode='23514';end if;
 if exists(select from jsonb_each_text(s->'tech') t left join guard31.limits l on l.code=t.key
 where t.value is null or t.value::int not between 0 and coalesce(l.top_level,25))
 then raise exception 'invalid research level' using errcode='23514';end if;
 foreach j in array array[s->'job',s->'job2',s->'techJob'] loop
 if j is null or j='null' then continue;end if;
 if coalesce((j->>'end')::bigint,0)<=coalesce((j->>'t0')::bigint,0)
 or (j->>'to')::int not between 1 and 25 or (j->>'academyTo')::int not between 1 and 25
 then raise exception 'invalid queue' using errcode='23514';end if;
 end loop;
end$$;
create function guard31.port() returns trigger language plpgsql security definer set search_path='' as $$
declare u uuid:=new.user_id; k text; delta bigint;
begin
 if tg_op='UPDATE' and (old.user_id<>u or new.revision<old.revision) then raise exception 'stale port' using errcode='23514';end if;
 perform guard31.check_port(u,new.state);
 if tg_op='INSERT' then
 insert into guard31.snapshots(player,rev,reason,body) values(u,new.revision,'initial',new.state);
 else
 if not exists(select from guard31.snapshots where player=u and saved>clock_timestamp()-interval '6 hours') then
 insert into guard31.snapshots(player,rev,reason,body) values(u,old.revision,'automatic',old.state);
 delete from guard31.snapshots where player=u and id in (select id from guard31.snapshots where player=u order by saved desc offset 32);
 end if;
 foreach k in array array['wood','metal','crystal'] loop
 delta:=(new.state->'w'->>k)::bigint-(old.state->'w'->>k)::bigint;
 if delta>1000000 then insert into guard31.incidents(player,kind,detail) values(u,'review_gain',k||' +'||delta);end if;
 end loop;
 end if;
 return new;
end$$;
create function guard31.activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name in ('map_play_rate','authority_rate') then
 if new.n=(case when tg_table_name='map_play_rate' then 19 else 101 end) then
 insert into guard31.incidents(player,kind,detail) values(new.user_id,'rate_limit',tg_table_name);end if;
 elsif tg_table_name='map_fleets' then
 if new.hp<0 or not exists(select from test31.map_ship_stats where tier=new.tier and hp>=new.hp)
 then raise exception 'invalid fleet health' using errcode='23514';end if;
 elsif tg_table_name='map_capture' then
 if new.ends_ms<=0 or new.last_ms<0 or exists(select from jsonb_each_text(new.scores) where value::numeric<0)
 then raise exception 'invalid capture' using errcode='23514';end if;
 elsif tg_table_name in ('map_receipts','authority_receipts') then
 if new.result->>'code' in ('BAD_REQUEST','BAD_ARGS','FORBIDDEN','ID_REUSED') then
 insert into guard31.incidents(player,kind,detail) values(new.user_id,'rejected',new.result->>'code');end if;
 end if;
 return new;
end$$;
create function guard31.restore_port(u uuid,backup_id bigint,expected_rev bigint,reason text) returns bigint language plpgsql set search_path='' as $$
declare p test31.authority_states; b guard31.snapshots;
begin
 if length(trim(coalesce(reason,'')))<8 then raise exception 'supply ticket reason';end if;
 select * into strict p from test31.authority_states where user_id=u for update;
 if expected_rev is distinct from p.revision then raise exception 'progress changed';end if;
 select * into strict b from guard31.snapshots where player=u and id=backup_id;
 insert into guard31.snapshots(player,rev,reason,body) values(u,p.revision,'before_restore',p.state);
 update test31.authority_states set state=b.body,revision=p.revision+1,updated_at=clock_timestamp() where user_id=u;
 insert into guard31.incidents(player,kind,detail) values(u,'restore','snapshot '||backup_id||' '||left(reason,300));
 return p.revision+1;
end$$;
create function guard31.review(ticket bigint,comment_text text) returns void language plpgsql set search_path='' as $$
begin
 if length(trim(coalesce(comment_text,'')))<3 then raise exception 'note required';end if;
 update guard31.incidents set reviewed_at=clock_timestamp(),note=left(comment_text,500) where id=ticket and reviewed_at is null;
 if not found then raise exception 'unknown or reviewed';end if;
end$$;
revoke all on all tables in schema guard31 from public,anon,authenticated,service_role;
revoke all on all functions in schema guard31 from public,anon,authenticated,service_role;
do $$declare p record;begin
 for p in select user_id,state from test31.authority_states loop perform guard31.check_port(p.user_id,p.state);end loop;
end$$;
create trigger port31 before insert or update on test31.authority_states for each row execute function guard31.port();
create trigger activity31 before insert or update on test31.map_play_rate for each row execute function guard31.activity();
create trigger activity31 before insert or update on test31.authority_rate for each row execute function guard31.activity();
create trigger activity31 before insert or update on test31.map_fleets for each row execute function guard31.activity();
create trigger activity31 before insert or update on test31.map_capture for each row execute function guard31.activity();
create trigger activity31 before insert or update on test31.map_receipts for each row execute function guard31.activity();
create trigger activity31 before insert or update on test31.authority_receipts for each row execute function guard31.activity();
insert into guard31.snapshots(player,rev,reason,body) select user_id,revision,'baseline',state from test31.authority_states;
do $test$
declare u uuid:=gen_random_uuid();s jsonb; n bigint; k text; x jsonb;
begin
 s:=jsonb_build_object('uid',u,'w','{"wood":1,"metal":2,"crystal":3}'::jsonb,'b','{"hall":1}'::jsonb,'tech','{"forestry":1}'::jsonb);
 insert into test31.authority_states(user_id,revision,state) values(u,1,s);
 select id into strict n from guard31.snapshots where player=u;
 foreach x in array array[jsonb_set(s,'{w,wood}','-1'),jsonb_set(s,'{tech,forestry}','6'),jsonb_set(s,'{b,hall}','6'),jsonb_set(s,'{job}','{"t0":2,"end":1}')] loop
 begin update test31.authority_states set state=x where user_id=u;raise exception 'accepted invalid state';exception when check_violation then null;end;
 end loop;
 update test31.authority_states set state=jsonb_set(state,'{w,wood}','1000002'),revision=2 where user_id=u;
 perform guard31.review((select id from guard31.incidents where player=u),'test');
 perform guard31.restore_port(u,n,2,'fixture restore');
 if not exists(select from test31.authority_states where user_id=u and state=s and revision=3) then raise exception 'bad restore';end if;
 begin perform guard31.restore_port(u,n,2,'stale restore');raise exception 'bad version';exception when raise_exception then if sqlerrm<>'progress changed' then raise;end if;end;
 insert into test31.map_play_rate(user_id,n) values(u,19);
 insert into test31.map_receipts(user_id,result) values(u,'{"code":"BAD_ARGS"}');
 begin insert into test31.map_capture(ends_ms,last_ms,scores) values(100,1,'{"a":-1}');raise exception 'accepted capture';exception when check_violation then null;end;
 begin insert into test31.map_fleets(tier,hp) values(1,601);raise exception 'accepted hp';exception when check_violation then null;end;
 if (select count(*) from guard31.incidents where player=u)<>4 then raise exception 'missing incidents';end if;
end $test$;
select 'PASS' as checks;
rollback;