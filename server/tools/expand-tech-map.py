"""Generate migration 10: multi-rank research, shared research and effects in existing map rules."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[2];gd=(root/'docs/js/gd.js').read_text()
load=lambda k:json.loads(re.search(r'^    '+k+r': (.*),$',gd,re.M)[1])
tech=load('TECH');shared=load('SHARED_TECH');effects=load('EFFECTS')
base=(root/'server/sql/karavan_9_city.sql').read_text()
def extract(n):
 return re.search(r'create or replace function '+re.escape(n)+r'\(.*?end \$\$;',base,re.S|re.I)[0]
def rep(s,a,b):
 assert a in s,a[:200]
 return s.replace(a,b)
q=lambda v:'null' if v is None else str(v) if isinstance(v,(int,float)) else "'"+v.replace("'","''")+"'"
row=lambda a:'('+','.join(q(v) for v in a)+')'
rows=',\n'.join(row([id,d['scope'],d['branch'],d['n'],d['order'],d['pre'],d['effect'],d['value'],d['step'],d['max'],d['gate'],d['points'],d['sec']]) for id,d in shared.items())
sql="-- 120 permanent, 30 alliance, 40 seasonal technologies. Generated from docs/js/gd.js.\nbegin;\n"
sql+=(root/'server/tools/tech-group.sql').read_text().replace('-- CATALOG_INSERT',f'insert into kv.tech_shared_catalog values\n{rows}\non conflict(id) do update set scope=excluded.scope,branch=excluded.branch,name=excluded.name,ord=excluded.ord,prereq=excluded.prereq,effect=excluded.effect,value=excluded.value,step=excluded.step,max_level=excluded.max_level,academy_min=excluded.academy_min,points=excluded.points,seconds=excluded.seconds;')
caps='\n'.join(' when '+q(k)+' then '+str(d['cap']) for k,d in effects.items())
ranks=',\n'.join(row([id,d['effect'],d['value'],d['step'],d['max']]) for id,d in tech.items())
sql+=f"""
create or replace function kv.tech_effect_cap(k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select case k {caps} else 0 end
$$;
create or replace function kv.city_bonus(s jsonb,k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select least(kv.tech_effect_cap(k),coalesce(sum(case when lv>0 then v+(lv-1)*step else 0 end),0)) from (values
{ranks}
 ) as d(id,eff,v,step,mx) cross join lateral (select greatest(0,least(mx,coalesce((s->'tech'->>id)::int,0))) lv) x where eff=k
$$;
create or replace function kv.tech_bonus(s jsonb,x jsonb,k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select least(kv.tech_effect_cap(k),kv.city_bonus(s,k)+coalesce((x->>k)::numeric,0))
$$;
create or replace function kv.tech_ship(p_tier int,s jsonb,x jsonb) returns kv.map_ship_stats language sql stable security invoker set search_path='' as $$
 select a.tier,floor(a.hp*(1+kv.tech_bonus(s,x,'hp_bonus')))::int,floor(a.attack*(1+kv.tech_bonus(s,x,'attack_bonus')))::int,floor(a.armor*(1+kv.tech_bonus(s,x,'armor_bonus')))::int,a.speed,floor(a.cargo*(1+kv.tech_bonus(s,x,'cargo_bonus')))::int,a.shot_ms from kv.map_ship_stats a where tier=p_tier
$$;
create or replace function kv.city_ship(p_tier int,s jsonb) returns kv.map_ship_stats language sql stable security invoker set search_path='' as $$
 select * from kv.tech_ship(p_tier,s,'{{}}'::jsonb)
$$;
"""
# Each change is derived from production-verified v0.11 functions; wallet and lock ordering preserved.
x=extract('kv.map_rescue')
x=rep(x,'s jsonb;d bigint;','s jsonb;d bigint;mods jsonb;lost_fraction numeric;')
x=rep(x,' d:=ceil',' mods:=kv.tech_extras(p_user,t);lost_fraction:=.2*(1-kv.tech_bonus(s,mods,\'rescue_loss_reduction\'));\n d:=ceil')
x=rep(x,'kv.city_bonus(s,','kv.tech_bonus(s,mods,')
x=rep(x,"::int*.2","::int*lost_fraction")
sql+=x+'\n'
x=extract('kv.map_settle')
x=rep(x,"kv.city_ship(f.tier,(select state from kv.authority_states where user_id=p_user))","kv.tech_ship(f.tier,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t))")
x=rep(x,"  update kv.map_target_state set remaining=remaining-q","  perform kv.tech_earn(p_user,f.until_ms,q/20);\n  update kv.map_target_state set remaining=remaining-q")
sql+=x+'\n'
x=extract('kv.map_deposit')
x=rep(x,"   s:=jsonb_set(s,'{xp}'","   if dxp>0 then perform kv.tech_earn(p_user,kv.map_ms(),1+dxp/5);end if;\n   s:=jsonb_set(s,'{xp}'")
sql+=x+'\n'
x=extract('kv.map_live')
x=rep(x,'home_sight numeric;','home_sight numeric;mods jsonb;')
x=rep(x,"ch:=(s->>'chapter')::int; select * into st from kv.city_ship(f.tier,s);","ch:=(s->>'chapter')::int; mods:=kv.tech_extras(p_user,t);select * into st from kv.tech_ship(f.tier,s,mods);")
x=rep(x,'kv.city_bonus(s,','kv.tech_bonus(s,mods,')
x=rep(x,"'wallet',s->'w',","'wallet',s->'w','research',kv.tech_status(p_user,t,s),")
x=rep(x,"'hp',f.hp,'maxHp',st.hp","'hp',least(f.hp,st.hp),'maxHp',st.hp")
x=rep(x,"'hp',o.hp,'maxHp',ss.hp","'hp',least(o.hp,ss.hp),'maxHp',ss.hp")
x=rep(x,"kv.city_ship(o.tier,os.state) ss","kv.tech_ship(o.tier,os.state,kv.tech_extras(o.user_id,t)) ss")
sql+=x+'\n'
x=extract('public.kv_map_play')
x=rep(x,'title text;','title text; mods jsonb; othermods jsonb; others jsonb;')
x=rep(x," -- One dedicated expedition frigate"," perform kv.tech_tick(p_user,t);mods:=kv.tech_extras(p_user,t);\n -- One dedicated expedition frigate")
x=rep(x,"kv.city_ship((s->'ship'->>'tier')::int,s)","kv.tech_ship((s->'ship'->>'tier')::int,s,mods)")
x=rep(x,"kv.city_ship(f.tier,s)","kv.tech_ship(f.tier,s,mods)")
# Clamp lost alliance/season bonuses after expiry or leaving. Hull changes never heal actual damage.
x=rep(x," select * into member from kv.map_members"," if f.hp>st.hp then update kv.map_fleets set hp=st.hp where user_id=p_user returning * into f;end if;\n select * into member from kv.map_members")
x=rep(x,"when 'beacon_tow' then array['beacon'] else","when 'beacon_tow' then array['beacon'] when 'alliance_research' then array['tech'] when 'alliance_donate' then array['tech'] when 'season_research' then array['tech'] else")
x=rep(x,"  if p_action in ('move','return','beacon_tow') then","  if p_action in ('alliance_research','alliance_donate','season_research') then\n   res:=kv.tech_command(p_user,t,p_action,p_args->>'tech',s);\n  elsif p_action in ('move','return','beacon_tow') then")
x=rep(x,'kv.city_bonus(s,','kv.tech_bonus(s,mods,')
x=rep(x,"duration:=ceil(q::numeric/(cfg->>'batch')::int)::bigint*(cfg->>'tick')::int*1000;","duration:=ceil(ceil(q::numeric/(cfg->>'batch')::int)*(cfg->>'tick')::int*1000*greatest(.25,1-kv.tech_bonus(s,mods,'gather_time_reduction')-kv.tech_bonus(s,mods,'gather_'||(cfg->>'resource')||'_reduction')))::bigint;")
x=rep(x,"dmg:=least(ehp,kv.map_damage(st.attack,(cfg->>'armor')::int));ret:=kv.map_damage(enemy_attack,st.armor);","dmg:=least(ehp,kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,case when target.kind='boss' then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,(cfg->>'armor')::int));ret:=kv.map_damage(enemy_attack,floor(st.armor*(1+kv.tech_bonus(s,mods,'pve_armor_bonus')))::int);")
x=rep(x,"   insert into kv.map_contrib","   duration:=ceil(duration*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;\n   insert into kv.map_contrib")
x=rep(x,"cost:=blocks*5;metal:=","cost:=ceil(blocks*5*(1-kv.tech_bonus(s,mods,'repair_cost_reduction')))::int;metal:=")
x=rep(x,"select * into ost from kv.city_ship(other.tier,(select state from kv.authority_states where user_id=other.user_id));hp:=f.hp;ehp:=other.hp;rounds:=0;","select state into others from kv.authority_states where user_id=other.user_id;othermods:=kv.tech_extras(other.user_id,t);select * into ost from kv.tech_ship(other.tier,others,othermods);hp:=least(f.hp,st.hp);ehp:=least(other.hp,ost.hp);rounds:=0;")
x=rep(x,"hp-kv.map_damage(ost.attack,st.armor)","hp-kv.map_damage(floor(ost.attack*(1+kv.tech_bonus(others,othermods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(s,mods,'pvp_armor_bonus')))::int)")
x=rep(x,"ehp-kv.map_damage(st.attack,ost.armor)","ehp-kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,'pvp_attack_bonus')))::int,floor(ost.armor*(1+kv.tech_bonus(others,othermods,'pvp_armor_bonus')))::int)")
x=rep(x,"duration:=rounds*greatest(st.shot_ms,ost.shot_ms);","duration:=ceil(rounds*greatest(st.shot_ms,ost.shot_ms)*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;")
# repair cost when max hp reduction has happened is handled by current clamp; defender HP cannot stay above max.
sql+=x+'\n'
sql+="""
do $$ declare x record;begin
 for x in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='kv' and (p.proname like 'tech\\_%' escape '\\' or p.proname in ('city_bonus','city_ship')) loop
  execute 'revoke all on function '||x.sig||' from public,anon,authenticated';
  execute 'grant execute on function '||x.sig||' to service_role';
 end loop;
end $$;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
"""
(root/'server/sql/karavan_10_research.sql').write_text(sql)
print('migration bytes:',len(sql.encode()))
