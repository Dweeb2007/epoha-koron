"""Generate migration 11 from the previous authoritative map rules; old callers default to fleet 1."""
from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[2]
base=(root/'server/sql/karavan_10_research.sql').read_text()
older=(root/'server/sql/karavan_7_expeditions.sql').read_text()
def find(name,src=base,sql=False):
    end=r'\$\$;' if sql else r'end \$\$;'
    return re.search(r'create or replace function '+re.escape(name)+r'\(.*?'+end,src,re.S|re.I)[0]
def rep(x,a,b):
    assert a in x,a[:200]
    return x.replace(a,b)
def fleet_scope(x,field='p_fleet'):
    # Only scope statements targeting the fleet table, never authority-state/wallet updates.
    for m in list(re.finditer(r'(?:select \* into \w+ from|update) kv\.map_fleets\b[^;]*?where user_id=p_user(?! and fleet_no)',x,re.I))[::-1]:
        x=x[:m.end()]+' and fleet_no='+field+x[m.end():]
    return x
parts=['-- Stage 4: fleet slots, captains/crews, rallies, escrow trade, interworld front.\nbegin;']
catalog=json.loads((root/'server/data/alliance_contracts.json').read_text())
q=lambda v: str(v) if isinstance(v,int) else "'"+v.replace("'","''")+"'"
rows=',\n'.join('('+','.join(q(x) for x in [id]+[d[k] for k in ['name','item','qty','tier','hall','chapter','wood','metal','crystal','xp']])+')' for id,d in catalog.items())
parts.append((root/'server/tools/stage4-schema.sql').read_text().replace('-- CONTRACT_CATALOG','insert into kv.s4_contract_catalog values\n'+rows+';'))
pos=find('kv.map_position',older)
parts.append(rep(pos,"('travel','tow','rescued')","('travel','tow','rescued','trade','contract')"))
award=find('kv.map_award',older,True).replace('select user_id,damage','select user_id,fleet_no,damage').replace('select user_id,k,','select user_id,fleet_no,k,').replace('rem desc,user_id)','rem desc,user_id,fleet_no)').replace('generation,user_id,wood','generation,user_id,fleet_no,wood').replace('p_gen,user_id,max','p_gen,user_id,fleet_no,max').replace('group by user_id on','group by user_id,fleet_no on')
parts.append(award)
parts += [(root/'server/tools'/f).read_text() for f in ['stage4-rules.sql','stage4-season.sql','stage4-contracts.sql']]
rescue=fleet_scope(find('kv.map_rescue').replace('kv.map_rescue(p_user uuid,t bigint)','kv.map_rescue_slot(p_user uuid,t bigint,p_fleet int)'))
parts.append(rescue)
settle=fleet_scope(find('kv.map_settle').replace('kv.map_settle(p_user uuid,t bigint)','kv.map_settle_slot(p_user uuid,t bigint,p_fleet int)'))
settle=rep(settle,"if not found or f.status in ('idle','capture')", "if not found or f.status in ('idle','capture','season')")
settle=rep(settle," if f.status in ('travel','tow','rescued') then", """ if f.status='trade' then
  perform kv.s4_trade_settle(f,t);
 elsif f.status='contract' then
  perform kv.s4_contract_settle(f,t);
 elsif f.status in ('building','upgrading') then
  select * into st from kv.s4_ship(p_user,p_fleet,case when f.status='upgrading' then (f.payload->>'tier')::int else f.tier end,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));
  update kv.map_fleets set tier=st.tier,hp=st.hp,status='idle',started=0,until_ms=0,payload='{}' where user_id=p_user and fleet_no=p_fleet;
 elsif f.status in ('travel','tow','rescued') then""")
settle=settle.replace('kv.tech_ship(f.tier,','kv.s4_ship(p_user,p_fleet,f.tier,')
settle=rep(settle,"perform kv.tech_earn(p_user,f.until_ms,q/20);","perform kv.tech_earn(p_user,f.until_ms,q/20);perform kv.s4_captain_xp(p_user,p_fleet,q/10);")
parts.append(settle)
deposit=fleet_scope(find('kv.map_deposit').replace('kv.map_deposit(p_user uuid)','kv.map_deposit_slot(p_user uuid,p_fleet int)'))
deposit=rep(deposit,'from kv.map_prizes where user_id=p_user and wood','from kv.map_prizes where user_id=p_user and fleet_no=p_fleet and wood')
deposit=rep(deposit,'generation=prize.generation and user_id=p_user;','generation=prize.generation and user_id=p_user and fleet_no=p_fleet;')
parts.append(deposit)
parts += [(root/'server/tools'/'stage4-actions.sql').read_text()]
live=fleet_scope(find('kv.map_live').replace('kv.map_live(p_user uuid,t bigint)','kv.map_live_slot(p_user uuid,t bigint,p_fleet int)'))
live=live.replace('kv.tech_ship(f.tier,','kv.s4_ship(p_user,p_fleet,f.tier,')
# Preserve previous public shape; add all owned fleets and stage-four state.
live=rep(live,"'research',kv.tech_status(p_user,t,s),","'research',kv.tech_status(p_user,t,s),'stage4',kv.s4_status(p_user,t,s,f,a),'fleets',(select jsonb_agg(kv.s4_fleet_json(fl,t,s,mods) order by fl.fleet_no) from kv.map_fleets fl where fl.user_id=p_user),")
live=re.sub(r"'fleet',jsonb_build_object\('home'.*?f\.emergency_metal\),","'fleet',kv.s4_fleet_json(f,t,s,mods),",live,flags=re.S)
live=rep(live,"'home',o.home,'node',o.node_id","'no',o.fleet_no,'home',o.home,'node',o.node_id")
live=rep(live,"kv.tech_ship(o.tier,os.state,kv.tech_extras(o.user_id,t))","kv.s4_ship(o.user_id,o.fleet_no,o.tier,os.state,kv.tech_extras(o.user_id,t))")
live=rep(live,"(o.node_id<>o.home or o.status in ('travel','tow'))","o.status<>'season' and (o.node_id<>o.home or o.status in ('travel','tow','trade','contract','rescued'))")
live=rep(live,"order by o.home limit 60","order by o.home,o.fleet_no limit 60")
parts.append(live)
# Keep internal compatibility wrappers for earlier tests/deployed code.
parts.append("""create or replace function kv.map_rescue(p_user uuid,t bigint) returns void language sql security invoker set search_path='' as $$select kv.map_rescue_slot(p_user,t,1)$$;
create or replace function kv.map_settle(p_user uuid,t bigint) returns void language sql security invoker set search_path='' as $$select kv.map_settle_slot(p_user,t,1)$$;
create or replace function kv.map_deposit(p_user uuid) returns void language sql security invoker set search_path='' as $$select kv.map_deposit_slot(p_user,1)$$;
create or replace function kv.map_live(p_user uuid,t bigint) returns jsonb language sql security invoker set search_path='' as $$select kv.map_live_slot(p_user,t,1)$$;""")
x=find('public.kv_map_play')
x=rep(x,'othermods jsonb; others jsonb;','othermods jsonb; others jsonb;p_fleet int:=1;orig_args jsonb;flagship kv.map_fleets;')
x=rep(x," if (p_action is null and (p_id is not null or p_args<>'{}'::jsonb))", """ orig_args:=p_args;
 if p_args?'fleet' then
  if jsonb_typeof(p_args->'fleet')<>'string' or (p_args->>'fleet')!~'^[1-3]$' then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
  p_fleet:=(p_args->>'fleet')::int;p_args:=p_args-'fleet';
 end if;
 if (p_action is null and (p_id is not null or p_args<>'{}'::jsonb))""")
x=rep(x,'perform kv.tech_tick(p_user,t);mods:=kv.tech_extras(p_user,t);','perform kv.tech_tick(p_user,t);perform kv.s4_story_captains(p_user,s);mods:=kv.tech_extras(p_user,t);')
x=rep(x,"select * into st from kv.tech_ship((s->'ship'->>'tier')::int,s,mods);","select * into st from kv.s4_ship(p_user,1,(s->'ship'->>'tier')::int,s,mods);")
a=x.index(' -- Process timed arrivals');b=x.index(' select * into member',a)
x=x[:a]+""" -- All fleet slots settle in world-wide completion order; only caller wallet changes.
 if exists(select 1 from kv.s4_season_deploy where user_id=p_user) or p_action like 'front_%' then perform kv.s4_season_settle(p_user,t);end if;
 for rec in select user_id,fleet_no from kv.map_fleets where world_id=home.world_id and status not in ('idle','capture','season') and until_ms<=t order by until_ms,user_id,fleet_no loop perform kv.map_settle_slot(rec.user_id,t,rec.fleet_no);end loop;
 perform kv.map_control_tick(home.world_id,t);perform kv.s4_rally_tick(home.world_id,t);perform kv.s4_trade_tick(home.world_id,t);
 for rec in select fleet_no from kv.map_fleets where user_id=p_user order by fleet_no loop perform kv.map_deposit_slot(p_user,rec.fleet_no);end loop;
 perform kv.s4_credit_deposit(p_user);perform kv.s4_contract_deposit(p_user,t);
 select state into s from kv.authority_states where user_id=p_user;
 select * into flagship from kv.map_fleets where user_id=p_user and fleet_no=1 for update;
 if flagship.tier<st.tier and flagship.node_id=flagship.home and flagship.status='idle' and flagship.hp>0 then
  select * into ost from kv.s4_ship(p_user,1,flagship.tier,s,mods);
  update kv.map_fleets set tier=st.tier,hp=least(st.hp,flagship.hp+st.hp-ost.hp) where user_id=p_user and fleet_no=1;
 end if;
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet for update;
 if not found then return jsonb_build_object('ok',false,'code','FLEET_MISSING','live',kv.map_live_slot(p_user,t,1));end if;
 select * into st from kv.s4_ship(p_user,p_fleet,f.tier,s,mods);
 if f.hp>st.hp and f.status<>'season' then update kv.map_fleets set hp=st.hp where user_id=p_user and fleet_no=p_fleet returning * into f;end if;
""" +x[b:]
x=rep(x,"'args',p_args);","'args',orig_args);")
x=x.replace('kv.map_live(p_user,t)','kv.map_live_slot(p_user,t,p_fleet)')
x=rep(x,"when 'attack_player' then array['home']","when 'attack_player' then array['home','enemyFleet']")
x=rep(x,"when 'season_research' then array['tech'] else", """when 'season_research' then array['tech'] when 'fleet_build' then array[]::text[] when 'fleet_upgrade' then array[]::text[] when 'captain_hire' then array['captain'] when 'captain_assign' then array['captain'] when 'captain_unassign' then array[]::text[] when 'crew_train' then array['crew']
  when 'trade_offer' then array['scope','give','giveQty','ask','askQty'] when 'trade_accept' then array['offer'] when 'trade_cancel' then array['offer']
  when 'rally_create' then array['node'] when 'rally_join' then array['rally'] when 'rally_leave' then array['rally'] when 'rally_launch' then array['rally'] when 'rally_capture' then array['rally'] when 'rally_strike' then array['rally']
  when 'contract_start' then array['contract'] when 'front_deploy' then array['site'] when 'front_attack' then array['enemy'] when 'front_return' then array[]::text[] when 'front_claim' then array['cycle'] else""")
x=rep(x,'  if (p_args-action_args)',"""  if p_action='attack_player' and not(p_args?'enemyFleet') then p_args:=p_args||jsonb_build_object('enemyFleet','1');end if;
  if (p_args-action_args)""")
x=rep(x,"  if p_action in ('move','return','gather','attack','repair','capture','beacon_tow')", """  if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) and p_action in ('move','return','gather','attack','repair','capture','capture_leave','beacon_tow','attack_player','fleet_upgrade','captain_assign','captain_unassign','crew_train','trade_accept','contract_start','front_deploy') then perform kv.map_fail('RALLY_MEMBER');end if;
  if p_action in ('move','return','gather','attack','repair','capture','beacon_tow')""")
x=rep(x,"  if p_action in ('alliance_research','alliance_donate','season_research') then", """  if p_action in ('fleet_build','fleet_upgrade','captain_hire','captain_assign','captain_unassign','crew_train','trade_offer','trade_accept','trade_cancel','rally_create','rally_join','rally_leave','rally_launch','rally_capture','rally_strike','contract_start','front_deploy','front_attack','front_return','front_claim') then
   res:=kv.s4_command(p_user,p_fleet,t,p_action,p_args,s,f,a);
  elsif p_action in ('alliance_research','alliance_donate','season_research') then""")
x=rep(x,"insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage) values(f.world_id,f.node_id,spawn.generation,p_user,hit) on conflict(world_id,node_id,generation,user_id)","insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage,fleet_no) values(f.world_id,f.node_id,spawn.generation,p_user,hit,p_fleet) on conflict(world_id,node_id,generation,user_id,fleet_no)")
x=rep(x,"res:=jsonb_build_object('ok',true,'code',case when ehp=0 then 'VICTORY'","perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,hit/10));\n   res:=jsonb_build_object('ok',true,'code',case when ehp=0 then 'VICTORY'")
x=rep(x,"if f.status in ('capture','tow') then perform kv.map_fail('FLEET_BUSY');end if;","if exists(select 1 from kv.map_fleets where user_id=p_user and status in ('capture','tow')) or exists(select 1 from kv.s4_rally_members where user_id=p_user) then perform kv.map_fail('FLEET_BUSY');end if;")
x=rep(x,"o.home=p_args->>'home' and o.node_id","o.home=p_args->>'home' and o.fleet_no::text=p_args->>'enemyFleet' and o.node_id")
x=rep(x,"kv.tech_ship(other.tier,others,othermods)","kv.s4_ship(other.user_id,other.fleet_no,other.tier,others,othermods)")
x=rep(x,"where user_id=other.user_id;end if;","where user_id=other.user_id and fleet_no=other.fleet_no;end if;")
x=rep(x,"res:=jsonb_build_object('ok',true,'code','PVP_SALVO'","perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,(other.hp-ehp)/10));\n   res:=jsonb_build_object('ok',true,'code','PVP_SALVO'")
x=x.replace("kv.map_rescue(p_user,t)","kv.map_rescue_slot(p_user,t,p_fleet)").replace("kv.map_rescue(other.user_id,t)","kv.map_rescue_slot(other.user_id,t,other.fleet_no)").replace('kv.map_deposit(p_user);','kv.map_deposit_slot(p_user,p_fleet);')
x=fleet_scope(x)
# Reward deposit after cancellation/claim in same caller transaction (without taking other player's authority lock).
x=rep(x," insert into kv.map_receipts(user_id,id,request,result)", " perform kv.s4_credit_deposit(p_user);\n insert into kv.map_receipts(user_id,id,request,result)")
parts.append(x)
parts.append("""do $$ declare x record;begin
 for x in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='kv' and (left(p.proname,3)='s4_' or p.proname in ('map_rescue_slot','map_settle_slot','map_deposit_slot','map_live_slot')) loop
 execute 'revoke all on function '||x.sig||' from public,anon,authenticated';
 execute 'grant execute on function '||x.sig||' to service_role';
 end loop;
end $$;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;""")
out='\n'.join(parts)+'\n'
(root/'server/sql/karavan_11_fleets.sql').write_text(out)
print('Migration generated',len(out.encode()),'bytes')
