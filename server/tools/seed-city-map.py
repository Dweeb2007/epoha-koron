"""Generate migration 9 from the current atlas routines and the same authoritative research catalog."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[2]
tech=json.loads(re.search(r'^    TECH: (.*),$',(root/'docs/js/gd.js').read_text(),re.M)[1])
base=(root/'server/sql/karavan_7_expeditions.sql').read_text()
def extract(n):
    return re.search(r'create or replace function '+re.escape(n)+r'\(.*?end \$\$;',base,re.S|re.I)[0]
def rep(s,a,b):
    assert a in s,a[:100]
    return s.replace(a,b)
rows=',\n'.join("('%s','%s',%s)"%(id,d['effect'],d['value']) for id,d in tech.items())
sql=f"""-- City technology effects. Generated from docs/js/gd.js by server/tools/seed-city-map.py.
begin;
create or replace function kv.city_bonus(s jsonb,k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select coalesce(sum(v),0) from (values
{rows}
 ) as t(id,eff,v) where eff=k and s->'tech'->>id='1'
$$;
create or replace function kv.city_cap(s jsonb,r text) returns int language sql immutable security invoker set search_path='' as $$
 select floor((case r when 'wood' then case when w=0 then 1000 else 5000*w end when 'metal' then case when w=0 then 800 else 4000*w end else case when w=0 then 100 else 600*w end end)*(1+kv.city_bonus(s,'capacity_bonus')))::int from (select coalesce((s->'b'->>'warehouse')::int,0) w) t
$$;
create or replace function kv.city_ship(p_tier int,s jsonb) returns kv.map_ship_stats language sql stable security invoker set search_path='' as $$
 select a.tier,floor(a.hp*(1+kv.city_bonus(s,'hp_bonus')))::int,floor(a.attack*(1+kv.city_bonus(s,'attack_bonus')))::int,a.armor,a.speed,floor(a.cargo*(1+kv.city_bonus(s,'cargo_bonus')))::int,a.shot_ms from kv.map_ship_stats a where tier=p_tier
$$;
"""
# Rescue timer uses recovery and return research. Both duration and animation path agree.
x=extract('kv.map_rescue')
x=rep(x,'a record;b record;c jsonb;','a record;b record;c jsonb;s jsonb;d bigint;')
x=rep(x,' c:=jsonb_build_object',' select state into s from kv.authority_states where user_id=p_user;\n d:=ceil(30000*greatest(.25,1-kv.city_bonus(s,\'emergency_return_time_reduction\')-kv.city_bonus(s,\'crew_recovery_time_reduction\')-.04*coalesce((s->\'b\'->>\'infirmary\')::int,0)))::bigint;\n c:=jsonb_build_object')
x=rep(x,'t+30000','t+d');x=rep(x,"'ms',30000","'ms',d")
sql+=x+'\n'
x=extract('kv.map_settle')
x=rep(x,'select * into st from kv.map_ship_stats where tier=f.tier','select * into st from kv.city_ship(f.tier,(select state from kv.authority_states where user_id=p_user))')
sql+=x+'\n'
x=extract('kv.map_deposit')
x=rep(x,"cap:=case r when 'wood' then case when warehouse=0 then 1000 else 5000*warehouse end when 'metal' then case when warehouse=0 then 800 else 4000*warehouse end else case when warehouse=0 then 100 else 600*warehouse end end;","cap:=kv.city_cap(s,r);")
for r,c,m in [('wood',1000,5000),('metal',800,4000),('crystal',100,600)]:x=rep(x,f'(case when warehouse=0 then {c} else {m}*warehouse end)',f"kv.city_cap(s,'{r}')")
sql+=x+'\n'
x=extract('kv.map_live')
x=rep(x,'hx int; hz int;','hx int; hz int; sight numeric; home_sight numeric;')
x=rep(x,';select * into st from kv.map_ship_stats where tier=f.tier;', ';')
x=rep(x,"ch:=(s->>'chapter')::int;","ch:=(s->>'chapter')::int; select * into st from kv.city_ship(f.tier,s); sight:=60+kv.city_bonus(s,'sight_bonus_units');home_sight:=sight+5*coalesce((s->'b'->>'tower')::int,0);")
x=rep(x,"'capacity',st.cargo","'speed',st.speed*(1+kv.city_bonus(s,'base_speed_bonus')+kv.city_bonus(s,'peaceful_route_speed_bonus')),'capacity',st.cargo")
# All fog-of-war checks preserve own radius; tower adds only the home radius.
x=rep(x,"(n.z-(p->>'z')::numeric)^2<=3600","(n.z-(p->>'z')::numeric)^2<=sight^2")
x=rep(x,"(n.z-hz)::bigint^2<=3600","(n.z-hz)::bigint^2<=home_sight^2")
x=rep(x,"join kv.map_ship_stats ss on ss.tier=o.tier","cross join lateral kv.city_ship(o.tier,os.state) ss")
x=rep(x,"((pos.v->>'z')::numeric-(p->>'z')::numeric)^2<=3600","((pos.v->>'z')::numeric-(p->>'z')::numeric)^2<=sight^2")
x=rep(x,"((pos.v->>'z')::numeric-hz)^2<=3600","((pos.v->>'z')::numeric-hz)^2<=home_sight^2")
sql+=x+'\n'
x=extract('public.kv_map_play')
x=rep(x,"select * into st from kv.map_ship_stats where tier=(s->'ship'->>'tier')::int;","select * into st from kv.city_ship((s->'ship'->>'tier')::int,s);")
x=rep(x,"select * into ost from kv.map_ship_stats where tier=f.tier;","select * into ost from kv.city_ship(f.tier,s);")
x=rep(x,"select * into st from kv.map_ship_stats where tier=f.tier;","select * into st from kv.city_ship(f.tier,s);")
x=rep(x,"st.speed*case when p_action='beacon_tow' then .65 else 1 end","st.speed*(1+kv.city_bonus(s,'base_speed_bonus'))*case when p_action='beacon_tow' then .65*(1+kv.city_bonus(s,'tow_speed_bonus')) else 1+kv.city_bonus(s,'peaceful_route_speed_bonus') end")
x=rep(x,"cost:=blocks*5;metal:=","duration:=ceil(blocks*10000*greatest(.25,1-kv.city_bonus(s,'repair_time_reduction')))::bigint;cost:=blocks*5;metal:=")
x=rep(x,"until_ms=t+blocks*10000","until_ms=t+duration")
x=rep(x,"'duration',blocks*10000","'duration',duration")
x=rep(x,"select * into ost from kv.map_ship_stats where tier=other.tier;","select * into ost from kv.city_ship(other.tier,(select state from kv.authority_states where user_id=other.user_id));")
sql+=x+'\n'
sql+="""
revoke all on function kv.city_bonus(jsonb,text),kv.city_cap(jsonb,text),kv.city_ship(int,jsonb) from public,anon,authenticated;
grant execute on function kv.city_bonus(jsonb,text),kv.city_cap(jsonb,text),kv.city_ship(int,jsonb) to service_role;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
"""
(root/'server/sql/karavan_9_city.sql').write_text(sql)
