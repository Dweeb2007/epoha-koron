"""Generate additive stage 5 migration with existing RPC preserved."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[2]
base=(root/'server/sql/karavan_11_fleets.sql').read_text()
data=json.loads((root/'server/data/stage5.json').read_text())
def find(name,sql=False):
 return re.search(r'create or replace function '+re.escape(name)+r'\(.*?'+(r'\$\$;' if sql else r'end \$\$;'),base,re.S|re.I)[0]
def rep(x,a,b):
 assert a in x, a[:150];return x.replace(a,b)
def q(v):
 return 'null' if v is None else str(v) if isinstance(v,(int,float)) else "'"+(json.dumps(v,ensure_ascii=False,separators=(',',':')) if isinstance(v,dict) else v).replace("'","''")+"'"
def rows(seq,keys): return ',\n'.join('('+','.join(q(d[k]) for k in keys)+')' for d in seq)
schema=(root/'server/tools/stage5-schema.sql').read_text()
schema=schema.replace('-- CATALOG','insert into kv.s5_catalog values\n'+rows(data['catalog'],['id','kind','name_ru','metric','target_id','target_count','band','hall_min','chapter_min','previous_id','duration_s','reward'])+';')
schema=schema.replace('-- SKILLS','insert into kv.s5_skill_catalog values\n'+rows(data['skills'],['id','captain_id','name_ru','slot','effect_key','effect_value','duration_s','cooldown_s','range_units','context','unlock_captain_level','max_uses_per_run'])+';')
schema=schema.replace('-- LOGIN','insert into kv.s5_login_catalog values\n'+rows(data['login'],['day_index','reward'])+';')
parts=['-- Stage 5: authoritative matches, missions, LiveOps, skills, wars, world vote.\nbegin;',schema]
for f in ['stage5-metrics.sql','stage5-arena.sql','stage5-missions.sql','stage5-wars.sql','stage5-skills.sql','stage5-status.sql']:parts.append((root/'server/tools'/f).read_text())
# Integrate actual gameplay without duplicating the map API.
parts.append(rep(find('kv.map_position'),"('travel','tow','rescued','trade','contract')","('travel','tow','rescued','trade','contract','mission')"))
st=find('kv.s4_ship')
st=rep(st,' return st;\nend $$;',""" -- Helper skills and time-limited combat bonuses belong only to the assigned captain.
 if kv.s5_skill_level(p_user,p_fleet,'nika')>=18 then st.speed:=greatest(1,round(st.speed*1.05)::int);end if;
 if kv.s5_buff(p_user,p_fleet,'klim_intercept',kv.map_ms()) then st.speed:=greatest(1,round(st.speed*1.15)::int);end if;
 if kv.s5_buff(p_user,p_fleet,'klim_decoy',kv.map_ms()) then st.armor:=ceil(st.armor*1.25)::int;end if;
 if kv.s5_skill_level(p_user,p_fleet,'mira')>=18 then st.attack:=greatest(1,ceil(st.attack*1.02)::int);end if;
 return st;
end $$;""")
parts.append(st)
rescue=find('kv.map_rescue_slot')
# Helper effects: recovery and other movement factors (read rule's actual route formula).
print('rescue route:', next((l.strip() for l in rescue.splitlines() if 'kv.map_route' in l),''))
# Modify the repair/recovery routing with the original tech calculation, preserving old defaults.
rescue=rep(rescue,".65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus'))", ".65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus'))*kv.s5_tow_factor(p_user,p_fleet)") if ".65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus'))" in rescue else rescue
# Recovery helper is used in rescue duration.
rescue=rep(rescue,"-.04*coalesce((s->'b'->>'infirmary')::int,0)","-.04*coalesce((s->'b'->>'infirmary')::int,0)-case when kv.s5_skill_level(p_user,p_fleet,'tikhon')>=1 then .20 else 0 end")
parts.append(rescue)
settle=rep(find('kv.map_settle_slot')," if f.status='trade' then"," if f.status='mission' then\n  perform kv.s5_mission_finish(f,t);\n elsif f.status='trade' then")
parts.append(settle)
contract=find('kv.s4_contract_start')
if 'speed:=' in contract:
 contract=rep(contract,"speed:=st.speed*", "speed:=(case when kv.s5_skill_level(p_user,p_fleet,'klim')>=18 then 1.10 else 1 end)*st.speed*")
parts.append(contract)

live=find('kv.map_live_slot')
live=rep(live,"sight:=60+kv.tech_bonus(s,mods,'sight_bonus_units');","sight:=60+kv.tech_bonus(s,mods,'sight_bonus_units')+kv.s5_sight(p_user,p_fleet,t);")
live=rep(live,"'stage4',kv.s4_status(p_user,t,s,f,a),","'stage4',kv.s4_status(p_user,t,s,f,a),'stage5',kv.s5_status(p_user,t,s,f,a),")
live=rep(live,"('travel','tow','trade','contract','rescued')","('travel','tow','trade','contract','rescued','mission')")
parts.append(live)
rally=find('kv.s4_rally_command')
rally=rep(rally,'   if damage>=enemy.hp then',"""   perform kv.s5_war_damage(ff.user_id,enemy.user_id,t,damage,'rally:'||r.id||':'||t||':'||ff.user_id);
   if damage>=enemy.hp then""")
parts.append(rally)
x=find('public.kv_map_play')
x=rep(x,'perform kv.tech_tick(p_user,t);perform kv.s4_story_captains(p_user,s);','perform kv.tech_tick(p_user,t);perform kv.s4_story_captains(p_user,s);perform kv.s5_arena_tick_user(p_user,t);')
x=rep(x,"when 'front_claim' then array['cycle'] else","""when 'front_claim' then array['cycle'] when 'goal_claim' then array['id'] when 'login_claim' then array[]::text[]
  when 'mission_start' then array['kind'] when 'port_supply' then array[]::text[] when 'captain_skill' then array['skill','target','targetFleet']
  when 'arena_queue' then array[]::text[] when 'arena_practice' then array[]::text[] when 'arena_cancel' then array[]::text[] when 'arena_leave' then array[]::text[] when 'arena_move' then array['station'] when 'arena_attack' then array['slot']
  when 'war_invite' then array['alliance'] when 'war_accept' then array['war'] when 'war_decline' then array['war'] when 'war_truce' then array['war'] when 'navigation_vote' then array['choice'] else""")
x=rep(x,"'trade_accept','contract_start','front_deploy') then perform kv.map_fail('RALLY_MEMBER')","'trade_accept','contract_start','front_deploy','mission_start') then perform kv.map_fail('RALLY_MEMBER')")
x=rep(x,"  if p_action in ('fleet_build','fleet_upgrade',", """  if p_action in ('goal_claim','login_claim') then res:=kv.s5_rewards(p_user,t,s,p_action,p_args);
  elsif p_action like 'arena_%' then res:=kv.s5_arena_command(p_user,t,s,p_action,p_args);
  elsif p_action='mission_start' then res:=kv.s5_mission_start(p_user,p_fleet,t,s,f,a,p_args->>'kind');
  elsif p_action='port_supply' then res:=kv.s5_front_supply(p_user,p_fleet,t,s);
  elsif p_action='captain_skill' then res:=kv.s5_skill(p_user,p_fleet,t,s,f,a,p_args);
  elsif p_action like 'war_%' then res:=kv.s5_war_command(p_user,t,s,a,p_action,p_args);
  elsif p_action='navigation_vote' then res:=kv.s5_vote(p_user,t,s,f,p_args->>'choice');
  elsif p_action in ('fleet_build','fleet_upgrade',""")
x=rep(x,".65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus')) else", ".65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus'))*kv.s5_tow_factor(p_user,p_fleet) else")
x=rep(x,"greatest(.25,1-kv.tech_bonus(s,mods,'repair_time_reduction')))","greatest(.25,1-kv.tech_bonus(s,mods,'repair_time_reduction')-case when kv.s5_skill_level(p_user,p_fleet,'iva')>=1 then .15 else 0 end))")
x=rep(x," perform kv.s4_credit_deposit(p_user);\n insert into kv.map_receipts", """ if coalesce((res->>'ok')::boolean,false) then
  if p_action='attack_player' then perform kv.s5_war_damage(p_user,other.user_id,t,coalesce((res->>'damage')::int,0),'pvp:'||p_user||':'||p_id);
  elsif p_action='front_attack' then perform kv.s5_war_damage(p_user,(select user_id from kv.s4_season_deploy where id::text=p_args->>'enemy'),t,coalesce((res->>'damage')::int,0),'front:'||p_user||':'||p_id);end if;
 end if;
 perform kv.s4_credit_deposit(p_user);
 insert into kv.map_receipts""")
parts.append(x)
parts.append("""do $$ declare x record;begin
 for x in select c.relname n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='kv' and left(c.relname,3)='s5_' and c.relkind='r' loop
  execute format('alter table kv.%I enable row level security',x.n);
  execute format('revoke all on table kv.%I from public,anon,authenticated',x.n);
  execute format('grant all on table kv.%I to service_role',x.n);
 end loop;
 for x in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='kv' and left(p.proname,3)='s5_' loop
  execute 'revoke all on function '||x.sig||' from public,anon,authenticated';
  execute 'grant execute on function '||x.sig||' to service_role';
 end loop;
end $$;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;""")
(root/'server/sql/karavan_12_liveops.sql').write_text('\n'.join(parts)+'\n')
