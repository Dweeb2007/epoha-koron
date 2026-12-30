begin;
alter table kv.wings add column aux text,add column px int,add column py int,add column maneuver bigint default 0;
create table kv.bastions(war uuid references kv.s5_wars on delete cascade,owner_id uuid references auth.users on delete cascade,health int not null,ready bigint not null,primary key(war,owner_id));
alter table kv.bastions enable row level security;
revoke all on kv.bastions from public,anon,authenticated;
grant select,insert,update on kv.bastions to service_role;
create function kv.bastion(u uuid,loc text,tm bigint) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('war',w.id,'hp',case when b.ready>tm then b.health else 3000 end,'until',b.ready,'own',m.alliance_id=d.alliance_id)
from kv.map_members m join kv.s5_wars w on m.alliance_id in(w.a,w.b) and w.status='active' and tm between w.begins and w.ends
join kv.map_fleets z on z.user_id=u and z.fleet_no=1
join kv.map_city_slots h on h.world_id=z.world_id and h.node_id=loc
join kv.map_members d on d.user_id=h.user_id and d.alliance_id in(w.a,w.b)
left join kv.bastions b on b.war=w.id and b.owner_id=d.user_id
where m.user_id=u and not kv.s7_friend(w.a,w.b,tm) limit 1
$$;
revoke all on function kv.bastion(uuid,text,bigint) from public,anon,authenticated;
grant execute on function kv.bastion(uuid,text,bigint) to service_role;
create or replace function kv.wing_info(u uuid,n int,s jsonb,tier int) returns jsonb language sql stable set search_path='' as $$
 with stats as (select coalesce((s->'b'->>'academy')::int,1) ac,coalesce((s->'b'->>'hall')::int,1) hall)
 select jsonb_build_object('aux',w.aux,'px',w.px,'py',w.py,'pilot',fl.captain_id,'maneuver',coalesce(w.maneuver,0),'kind',coalesce(w.kind,'guard'),'form',coalesce(w.formation,'ring'),'count',coalesce(w.strength,100),'damaged',coalesce(w.damaged,0),
 'cap',case when hall>=25 then 20000 when hall>=20 then 10000 when hall>=15 then 5000 when hall>=10 then 2000 when hall>=5 then 500 else 100 end,
 'tier',least(tier,case when ac>=25 then 5 when ac>=18 then 4 when ac>=10 then 3 when ac>=5 then 2 else 1 end),
 'ready',coalesce(w.ready,0),'shield',coalesce(w.shield_until,0),'boost',coalesce(w.boost_until,0),'shot',w.shot,'target',w.target,'loss',w.loss)
 from stats join kv.map_fleets fl on fl.user_id=u and fl.fleet_no=n left join kv.wings w on w.user_id=u and w.fleet_no=n
$$;
create or replace function kv.part_factor(m jsonb,e jsonb,t bigint) returns numeric language sql immutable set search_path='' as $$
 with x as (select m->>'kind' k,e->>'kind' foe,m->>'form' f,e->>'form' ef,
 least(1,(m->>'count')::numeric/100) * (1+ln(greatest(1,(m->>'count')::numeric/100))/5) * (1+.1*(coalesce((m->>'tier')::int,1)-1)) a,
 least(1,coalesce((e->>'count')::numeric,0)/100) b)
 select (1+a*(case k when 'gun' then .23 when 'jet' then .16 when 'bomb' then case when foe='boss' then .55 else .1 end when 'medic' then .04 else .08 end+
 case when (k,foe) in (('jet','gun'),('gun','guard'),('guard','jet')) and b>0 then .30 else 0 end+
 case f when 'wedge' then .15 when 'line' then .10 else 0 end))
 *case when (m->>'boost')::bigint>t then 1.35 else 1 end
 *case when (e->>'shield')::bigint>t then .6 else 1 end
 /(1+b*(case foe when 'guard' then .15 when 'medic' then .12 else 0 end+case ef when 'shield' then .2 when 'ring' then .12 else 0 end)) from x
$$;
create or replace function kv.wing_loss(u uuid,n int,d int,maxhp int,t bigint,enemy text) returns void language plpgsql set search_path='' as $$
declare w kv.wings;q int;
begin
 insert into kv.wings(user_id,fleet_no) values(u,n) on conflict do nothing;
 select * into w from kv.wings where user_id=u and fleet_no=n for update;
 q:=least(w.strength,ceil(w.strength::numeric*greatest(0,d)/greatest(1,maxhp)*case when w.formation='spread' then .55 else .8 end)::int);
 update kv.wings set strength=strength-q,damaged=damaged+floor(q*case when kind='medic' and aux is null then .95 when kind='medic' or aux='medic' then .875 else .8 end)::int,shot=t,target=enemy,loss=q where user_id=u and fleet_no=n;
end $$;
create or replace function kv.wing_factor(m jsonb,e jsonb,t bigint) returns numeric language sql immutable set search_path='' as $$
 select avg(kv.part_factor(m||jsonb_build_object('kind',i),e||jsonb_build_object('kind',j),t))
 * case when m->>'pilot'='klim' then 1.1 when m->>'pilot'='mira' and abs(coalesce((m->>'py')::int,50)-coalesce((e->>'py')::int,50))>20 then 1.18 else 1 end
 * case when e->>'pilot'='iva' then .9 else 1 end
 * (1+(coalesce((m->>'px')::int,30)-30)*.005-abs(coalesce((m->>'py')::int,50)-coalesce((e->>'py')::int,50))*.002)
 from unnest(array[m->>'kind',coalesce(m->>'aux',m->>'kind')]) i cross join unnest(array[e->>'kind',coalesce(e->>'aux',e->>'kind')]) j
$$;
revoke all on function kv.part_factor(jsonb,jsonb,bigint) from public,anon,authenticated;
grant execute on function kv.part_factor(jsonb,jsonb,bigint) to service_role;
revoke all on function kv.wing_info(uuid,int,jsonb,int),kv.wing_factor(jsonb,jsonb,bigint),kv.wing_loss(uuid,int,int,int,bigint,text) from public,anon,authenticated;
grant execute on function kv.wing_info(uuid,int,jsonb,int),kv.wing_factor(jsonb,jsonb,bigint),kv.wing_loss(uuid,int,int,int,bigint,text) to service_role;

CREATE OR REPLACE FUNCTION kv.s8_map_live_slot(p_user uuid, t bigint, p_fleet integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare f kv.map_fleets; st kv.map_ship_stats; s jsonb; ch int; a uuid; p jsonb; hx int; hz int; sight numeric; home_sight numeric;mods jsonb;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;
 select state into s from kv.authority_states where user_id=p_user;ch:=(s->>'chapter')::int; mods:=kv.tech_extras(p_user,t);select * into st from kv.s4_ship(p_user,p_fleet,f.tier,s,mods); sight:=60+kv.tech_bonus(s,mods,'sight_bonus_units')+kv.s5_sight(p_user,p_fleet,t);home_sight:=sight+5*coalesce((s->'b'->>'tower')::int,0);
 select alliance_id into a from kv.map_members where user_id=p_user;
 p:=kv.map_position(f,t);select x,z into hx,hz from kv.map_nodes where id=f.home;
 return jsonb_build_object('fort',kv.bastion(p_user,f.node_id,t),'serverTime',t,'chapter',ch,'world',f.world_id,'wallet',s->'w','research',kv.tech_status(p_user,t,s),'stage4',kv.s4_status(p_user,t,s,f,a),'stage7',kv.s7_status(p_user,f.world_id,a,t),'stage5',kv.s5_status(p_user,t,s,f,a),'fleets',(select jsonb_agg((kv.s4_fleet_json(fl,t,s,mods)||jsonb_build_object('wing',kv.wing_info(p_user,fl.fleet_no,s,fl.tier))) order by fl.fleet_no) from kv.map_fleets fl where fl.user_id=p_user),
 'fleet',(kv.s4_fleet_json(f,t,s,mods)||jsonb_build_object('wing',kv.wing_info(p_user,f.fleet_no,s,f.tier))),
 'prizes',coalesce((select jsonb_build_object('wood',coalesce(sum(wood),0),'metal',coalesce(sum(metal),0),'crystal',coalesce(sum(crystal),0),'xp',coalesce(sum(xp),0)) from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0),'{}'::jsonb),
 'targets',coalesce((select jsonb_agg(jsonb_build_object('node',n.id,'kind',m.kind,'config',m.config,
  'remaining',case when v.remaining is null or (v.remaining=0 and v.respawn_ms<=t) then coalesce((m.config->>'capacity')::int,(m.config->>'hp')::int) else v.remaining end,
  'respawn',case when v.respawn_ms>t then v.respawn_ms else 0 end))
  from kv.map_targets m join kv.map_nodes n on n.id=m.node_id join kv.map_regions r on r.id=n.region_id
  left join kv.map_target_state v on v.world_id=f.world_id and v.node_id=m.node_id
  where m.kind in ('resource','pirate','boss') and greatest(n.chapter,r.chapter,coalesce((m.config->>'chapter')::int,0))<=ch
   and (((n.x-(p->>'x')::numeric)^2+(n.z-(p->>'z')::numeric)^2<=sight^2) or ((n.x-hx)::bigint^2+(n.z-hz)::bigint^2<=home_sight^2))),'[]'::jsonb),
 'others',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('no',o.fleet_no,'home',o.home,'node',o.node_id,'wing',kv.wing_info(o.user_id,o.fleet_no,os.state,o.tier)-'target','name',os.state->>'name','school',os.state->>'school','hp',least(o.hp,ss.hp),'maxHp',ss.hp,'tier',o.tier,'status',o.status,'position',pos.v,'alliance',ga.tag,'hostile',a is not null and gm.alliance_id is not null and a<>gm.alliance_id and not kv.s7_friend(a,gm.alliance_id,t)) j
  from kv.map_fleets o join kv.authority_states os using(user_id) cross join lateral kv.s4_ship(o.user_id,o.fleet_no,o.tier,os.state,kv.tech_extras(o.user_id,t)) ss left join kv.map_members gm using(user_id) left join kv.map_alliances ga on ga.id=gm.alliance_id cross join lateral (select kv.map_position(o,t) v) pos
  where o.world_id=f.world_id and o.user_id<>p_user and o.status<>'season' and (o.node_id<>o.home or o.status in ('travel','tow','trade','contract','rescued','mission'))
  and (((pos.v->>'x')::numeric-(p->>'x')::numeric)^2+((pos.v->>'z')::numeric-(p->>'z')::numeric)^2<=sight^2
       or ((pos.v->>'x')::numeric-hx)^2+((pos.v->>'z')::numeric-hz)^2<=home_sight^2)
  order by o.home,o.fleet_no limit 60) x),'[]'::jsonb),
 'alliance', (select jsonb_build_object('tag',g.tag,'name',g.name,'role',m.role,'count',(select count(*) from kv.map_members mm where mm.alliance_id=g.id),
 'members',(select jsonb_agg(jsonb_build_object('home',cs.node_id,'name',st2.state->>'name','role',mm.role) order by mm.role,cs.node_id) from kv.map_members mm join kv.map_city_slots cs using(user_id) join kv.authority_states st2 using(user_id) where mm.alliance_id=g.id))
  from kv.map_members m join kv.map_alliances g on g.id=m.alliance_id where m.user_id=p_user),
 'alliances',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('tag',g.tag,'name',g.name,'count',(select count(*) from kv.map_members m where m.alliance_id=g.id)) j from kv.map_alliances g where g.world_id=f.world_id order by g.tag limit 100) x),'[]'::jsonb),
 'claims',coalesce((select jsonb_agg(jsonb_build_object('node',m.node_id,'radius',m.config->'radius','site',m.config->'site','owner',g.tag,'mine',c.owner=a)) from kv.map_targets m left join kv.map_claims c on c.world_id=f.world_id and c.node_id=m.node_id left join kv.map_alliances g on g.id=c.owner where m.kind='claim' and kv.map_allowed(m.node_id,ch)),'[]'::jsonb),
 'beacons',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'node',b.active_node,'owner',g.tag,'mine',b.owner=a,'candidates',bc.candidates,'voteUntil',b.vote_until,'towUntil',b.tow_until,'towTarget',b.tow_target,'voted',(select v.choice from kv.map_votes v where v.world_id=f.world_id and v.beacon_id=b.id and v.user_id=p_user))) from kv.map_beacons b join kv.map_beacon_catalog bc on bc.id=b.id left join kv.map_alliances g on g.id=b.owner where b.world_id=f.world_id and bc.chapter<=ch and kv.map_allowed(b.active_node,ch)),'[]'::jsonb),
 'capture',coalesce((select jsonb_agg(jsonb_build_object('node',c.node_id,'end',c.ends_ms,'scores',coalesce((select jsonb_object_agg(g.tag,(v.value)::bigint) from jsonb_each_text(c.scores) v join kv.map_alliances g on g.id=v.key::uuid),'{}'::jsonb))) from kv.map_capture c where c.world_id=f.world_id and kv.map_allowed(c.node_id,ch)),'[]'::jsonb),
 'shortcuts',coalesce((select jsonb_agg(jsonb_build_array(e.a,e.b,e.kind)) from kv.map_edges e join kv.map_beacons b on b.world_id=f.world_id and b.id||'|'||b.active_node=e.condition_id where e.condition='active_beacon_stop' and e.a<e.b and e.chapter<=ch and kv.map_allowed(e.a,ch) and kv.map_allowed(e.b,ch)),'[]'::jsonb)
 );
end $function$
;
revoke all on function kv.s8_map_live_slot(uuid, bigint, integer) from public,anon,authenticated;
grant execute on function kv.s8_map_live_slot(uuid, bigint, integer) to service_role;
CREATE OR REPLACE FUNCTION public.kv_wing_play(p_user uuid, p_action text DEFAULT NULL::text, p_id text DEFAULT NULL::text, p_args jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
<<play>>
declare home kv.map_city_slots;f kv.map_fleets;other kv.map_fleets;s jsonb;ch int;t bigint;count_req int;st kv.map_ship_stats;ost kv.map_ship_stats;
 req jsonb; previous kv.map_receipts;res jsonb:=jsonb_build_object('ok',true);cfg jsonb;target kv.map_targets;spawn kv.map_target_state;
 a uuid;oa uuid;guild kv.map_alliances;member kv.map_members;node text;path jsonb;duration bigint;q int;cost int;blocks int;metal int;loss int;dmg int;ret int;rounds int;hp int;ehp int;hit int;enemy_attack int;phase jsonb;
 beacon kv.map_beacons;bc kv.map_beacon_catalog; c kv.map_capture;rec record;action_args text[];n text;tag text;title text; mods jsonb; othermods jsonb; others jsonb;p_fleet int:=1;orig_args jsonb;flagship kv.map_fleets;wing jsonb;opwing jsonb;fort jsonb;victim uuid;
begin
 if p_args is null or jsonb_typeof(p_args)<>'object' or pg_column_size(p_args)>2000 then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
 orig_args:=p_args;
 if p_args?'fleet' then
  if jsonb_typeof(p_args->'fleet')<>'string' or (p_args->>'fleet')!~'^[1-3]$' then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
  p_fleet:=(p_args->>'fleet')::int;p_args:=p_args-'fleet';
 end if;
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
 perform kv.tech_tick(p_user,t);perform kv.s4_story_captains(p_user,s);perform kv.s5_arena_tick_user(p_user,t);mods:=kv.tech_extras(p_user,t);
 -- One dedicated expedition frigate unlocked by campaign, mirrors paid ship tier only at home.
 select * into st from kv.s4_ship(p_user,1,(s->'ship'->>'tier')::int,s,mods);
 if not found then return jsonb_build_object('ok',false,'code','NO_SHIP');end if;
 insert into kv.map_fleets(user_id,world_id,home,node_id,tier,hp) values(p_user,home.world_id,home.node_id,home.node_id,st.tier,st.hp) on conflict do nothing;
 -- All fleet slots settle in world-wide completion order; only caller wallet changes.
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
 if not found then return jsonb_build_object('ok',false,'code','FLEET_MISSING','live',kv.s8_map_live_slot(p_user,t,1));end if;
 select * into st from kv.s4_ship(p_user,p_fleet,f.tier,s,mods);
 if f.hp>st.hp and f.status<>'season' then update kv.map_fleets set hp=st.hp where user_id=p_user and fleet_no=p_fleet returning * into f;end if;
 select * into member from kv.map_members where user_id=p_user;a:=member.alliance_id;
 if p_action is null then return jsonb_build_object('ok',true,'live',kv.s8_map_live_slot(p_user,t,p_fleet));end if;
 req:=jsonb_build_object('action',p_action,'args',orig_args);
 select * into previous from kv.map_receipts where user_id=p_user and id=p_id;
 if found then
  if previous.request<>req then return jsonb_build_object('ok',false,'code','ID_REUSED');end if;
  return previous.result||jsonb_build_object('repeat',true,'live',kv.s8_map_live_slot(p_user,t,p_fleet));
 end if;
 -- Game errors roll back only the requested action, not legitimate timed settlement.
 begin
  wing:=kv.wing_info(p_user,p_fleet,s,f.tier);
  action_args:=case p_action when 'maneuver' then array['x','y'] when 'wing_aux' then array['kind'] when 'wing_form' then array['form'] when 'wing_kind' then array['kind'] when 'wing_power' then array['power'] when 'pact_offer' then array['alliance'] when 'pact_accept' then array['alliance'] when 'pact_end' then array['alliance'] when 'move' then array['node'] when 'attack_player' then array['home','enemyFleet'] when 'alliance_create' then array['tag','name'] when 'alliance_join' then array['tag'] when 'alliance_promote' then array['home'] when 'alliance_transfer' then array['home'] when 'beacon_vote' then array['beacon','node'] when 'beacon_tow' then array['beacon'] when 'alliance_research' then array['tech'] when 'alliance_donate' then array['tech'] when 'season_research' then array['tech'] when 'fleet_build' then array[]::text[] when 'fleet_upgrade' then array[]::text[] when 'captain_hire' then array['captain'] when 'captain_assign' then array['captain'] when 'captain_unassign' then array[]::text[] when 'crew_train' then array['crew']
  when 'trade_offer' then array['scope','give','giveQty','ask','askQty'] when 'trade_accept' then array['offer'] when 'trade_cancel' then array['offer']
  when 'rally_create' then array['node'] when 'rally_join' then array['rally'] when 'rally_leave' then array['rally'] when 'rally_launch' then array['rally'] when 'rally_capture' then array['rally'] when 'rally_strike' then array['rally']
  when 'contract_start' then array['contract'] when 'front_deploy' then array['site'] when 'front_attack' then array['enemy'] when 'front_return' then array[]::text[] when 'front_claim' then array['cycle'] when 'goal_claim' then array['id'] when 'login_claim' then array[]::text[]
  when 'mission_start' then array['kind'] when 'port_supply' then array[]::text[] when 'captain_skill' then array['skill','target','targetFleet']
  when 'arena_queue' then array[]::text[] when 'arena_practice' then array[]::text[] when 'arena_cancel' then array[]::text[] when 'arena_leave' then array[]::text[] when 'arena_move' then array['station'] when 'arena_attack' then array['slot']
  when 'war_invite' then array['alliance'] when 'war_accept' then array['war'] when 'war_decline' then array['war'] when 'war_truce' then array['war'] when 'navigation_vote' then array['choice'] else array[]::text[] end;
  if p_action='attack_player' and not(p_args?'enemyFleet') then p_args:=p_args||jsonb_build_object('enemyFleet','1');end if;
  if (p_args-action_args)<>'{}'::jsonb or exists(select 1 from unnest(action_args) k where jsonb_typeof(p_args->k) is distinct from 'string') then perform kv.map_fail('BAD_REQUEST');end if;
  if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) and p_action in ('siege','move','return','gather','attack','repair','capture','capture_leave','beacon_tow','attack_player','fleet_upgrade','captain_assign','captain_unassign','crew_train','trade_accept','contract_start','front_deploy','mission_start') then perform kv.map_fail('RALLY_MEMBER');end if;
  if p_action in ('move','return','gather','attack','repair','capture','beacon_tow') and (f.status<>'idle' or f.until_ms>t) then perform kv.map_fail('FLEET_BUSY');end if;
  if p_action in ('move','gather','attack','capture','beacon_tow','attack_player') and f.hp<=0 then perform kv.map_fail('REPAIR_REQUIRED');end if;
  if p_action in ('maneuver','wing_aux','wing_build','wing_fix','wing_form','wing_power','wing_kind') then
   insert into kv.wings(user_id,fleet_no) values(p_user,p_fleet) on conflict do nothing;
   if p_action in ('wing_aux','wing_build','wing_fix','wing_kind') and (f.status<>'idle' or f.home<>f.node_id or f.until_ms>t) then perform kv.map_fail('AT_HOME_REQUIRED');end if;
   if p_action='maneuver' then
    if f.status not in ('idle','capture','combat') or f.hp<=0 or (wing->>'maneuver')::bigint>t or p_args->>'x' !~ '^(1[5-9]|[23][0-9]|4[0-5])$' or p_args->>'y' !~ '^([3-6][0-9]|70)$' then perform kv.map_fail('FLEET_BUSY');end if;
    update kv.wings set px=(p_args->>'x')::int,py=(p_args->>'y')::int,maneuver=t+case when f.captain_id='nika' then 1000 else 2000 end where user_id=p_user and fleet_no=p_fleet;
   elsif p_action='wing_aux' then
    if p_args->>'kind' not in ('none','guard','jet','gun','bomb','medic') or p_args->>'kind'=wing->>'kind' then perform kv.map_fail('BAD_REQUEST');end if;
    update kv.wings set aux=nullif(p_args->>'kind','none') where user_id=p_user and fleet_no=p_fleet;
   elsif p_action='wing_form' then
    if p_args->>'form' not in ('ring','line','wedge','arrow','spread','shield') or f.status not in ('idle','capture') or f.until_ms>t then perform kv.map_fail('BAD_REQUEST');end if;
    update kv.wings set formation=p_args->>'form' where user_id=p_user and fleet_no=p_fleet;
   elsif p_action='wing_kind' then
    if p_args->>'kind' not in ('guard','jet','gun','bomb','medic') then perform kv.map_fail('BAD_REQUEST');end if;
    update kv.wings set aux=null,kind=p_args->>'kind' where user_id=p_user and fleet_no=p_fleet;
   elsif p_action='wing_power' then
    if p_args->>'power' not in ('shield','boost') or f.status not in ('idle','capture','combat') or (wing->>'ready')::bigint>t or f.hp=0 then perform kv.map_fail('FLEET_BUSY');end if;
    update kv.wings set ready=t+case when f.captain_id='bram' then 35000 else 45000 end,shield_until=case when p_args->>'power'='shield' then t+15000 else 0 end,boost_until=case when p_args->>'power'='boost' then t+15000 else 0 end where user_id=p_user and fleet_no=p_fleet;
   else
    q:=least(100,case when p_action='wing_fix' then (wing->>'damaged')::int else (wing->>'cap')::int-(wing->>'count')::int-(wing->>'damaged')::int end);
    if q<=0 then perform kv.map_fail('FULL_HP');end if;
    perform kv.s4_pay(p_user,s,case when p_action='wing_fix' then 0 else q end,ceil(q*case when p_action='wing_fix' then case when f.captain_id='tikhon' then .1 else .15 end else .5 end)::int,0);
    update kv.wings set strength=strength+q,damaged=damaged-case when p_action='wing_fix' then q else 0 end where user_id=p_user and fleet_no=p_fleet;
   end if;
   res:=jsonb_build_object('ok',true,'code','WING_OK');
  elsif p_action in ('pact_offer','pact_accept','pact_end') then res:=kv.s7_pact(p_user,a,p_args->>'alliance',p_action,t); elsif p_action in ('goal_claim','login_claim') then res:=kv.s5_rewards(p_user,t,s,p_action,p_args);
  elsif p_action like 'arena_%' then res:=kv.s5_arena_command(p_user,t,s,p_action,p_args);
  elsif p_action='mission_start' then res:=kv.s5_mission_start(p_user,p_fleet,t,s,f,a,p_args->>'kind');
  elsif p_action='port_supply' then res:=kv.s5_front_supply(p_user,p_fleet,t,s);
  elsif p_action='captain_skill' then res:=kv.s5_skill(p_user,p_fleet,t,s,f,a,p_args);
  elsif p_action like 'war_%' then res:=kv.s7_s5_war_command(p_user,t,s,a,p_action,p_args);
  elsif p_action='navigation_vote' then res:=kv.s5_vote(p_user,t,s,f,p_args->>'choice');
  elsif p_action in ('fleet_build','fleet_upgrade','captain_hire','captain_assign','captain_unassign','crew_train','trade_offer','trade_accept','trade_cancel','rally_create','rally_join','rally_leave','rally_launch','rally_capture','rally_strike','contract_start','front_deploy','front_attack','front_return','front_claim') then
   res:=kv.s7_s4_command(p_user,p_fleet,t,p_action,p_args,s,f,a);
  elsif p_action in ('alliance_research','alliance_donate','season_research') then
   res:=kv.tech_command(p_user,t,p_action,p_args->>'tech',s);
  elsif p_action in ('move','return','beacon_tow') then
   node:=case when p_action='return' then f.home else p_args->>'node' end;
   if p_action='beacon_tow' then
    select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon' for update;
    if not found or a is null or beacon.owner is distinct from a or beacon.active_node<>f.node_id or beacon.tow_target is null or beacon.tow_until<t or beacon.towing is not null then perform kv.map_fail('NO_TOW');end if;
    node:=beacon.tow_target;
   end if;
   if node is null or length(node)>120 or not kv.map_allowed(node,ch) or node=f.node_id or exists(select 1 from kv.map_nodes where id=node and kind='city_slot' and id<>f.home and (ch<6 or kv.bastion(p_user,node,t) is null)) then perform kv.map_fail('BAD_TARGET');end if;
   path:=kv.map_route(f.world_id,f.node_id,node,ch,st.speed*(case when wing->>'form'='arrow' then 1.2 else 1 end)*(case when wing->>'kind'='jet' and (wing->>'count')::int>0 then 1.1 else 1 end)*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*case when p_action='beacon_tow' then .65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus'))*kv.s5_tow_factor(p_user,p_fleet) else 1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus') end,a);
   if path is null or jsonb_array_length(path)<2 then perform kv.map_fail('NO_ROUTE');end if;
   duration:=(path->-1->>'ms')::bigint;
   if p_action='beacon_tow' and t+duration>beacon.tow_until then perform kv.map_fail('TOW_TOO_LATE');end if;
   update kv.map_fleets set status=case when p_action='beacon_tow' then 'tow' else 'travel' end,started=t,until_ms=t+duration,path=play.path,payload=case when p_action='beacon_tow' then jsonb_build_object('beacon',beacon.id) else '{}' end,updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
   if p_action='beacon_tow' then update kv.map_beacons set towing=p_user where world_id=f.world_id and id=beacon.id;end if;
   res:=jsonb_build_object('ok',true,'code','DEPARTED','duration',duration);
  elsif p_action='gather' then
   select * into target from kv.map_targets where node_id=f.node_id and kind='resource';if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);q:=least(spawn.remaining,st.cargo-kv.map_cargo_sum(f.cargo));
   if q<=0 then perform kv.map_fail(case when spawn.remaining=0 then 'DEPLETED' else 'CARGO_FULL' end);end if;
   duration:=ceil(ceil(q::numeric/(cfg->>'batch')::int)*(cfg->>'tick')::int*1000*greatest(.25,1-kv.tech_bonus(s,mods,'gather_time_reduction')-kv.tech_bonus(s,mods,'gather_'||(cfg->>'resource')||'_reduction')))::bigint;
   update kv.map_fleets set status='gather',started=t,until_ms=t+duration,payload=jsonb_build_object('amount',q,'gen',spawn.generation),updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
   res:=jsonb_build_object('ok',true,'code','GATHERING','duration',duration,'amount',q);
  elsif p_action='attack' then
   select * into target from kv.map_targets where node_id=f.node_id and kind in ('pirate','boss');if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   if ch<(cfg->>'chapter')::int then perform kv.map_fail('MAP_LOCKED');end if;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);if spawn.remaining=0 then perform kv.map_fail('RESPAWNING');end if;
   opwing:=jsonb_build_object('kind',target.kind,'count',0);hp:=f.hp;ehp:=spawn.remaining;hit:=0;rounds:=0;duration:=0;
   for i in 1..5 loop
    exit when hp<=0 or ehp<=0;
    enemy_attack:=(cfg->>'attack')::int;
    if target.kind='boss' then select value into phase from jsonb_array_elements(cfg->'phases') where ehp::numeric/(cfg->>'hp')::int<=(value->>'hp')::numeric order by (value->>'hp')::numeric limit 1;enemy_attack:=coalesce((phase->>'attack')::int,enemy_attack);end if;
    dmg:=least(ehp,kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,case when target.kind='boss' then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,(cfg->>'armor')::int));ret:=kv.map_damage(enemy_attack,floor(st.armor*(1+kv.tech_bonus(s,mods,'pve_armor_bonus')))::int);
    dmg:=least(ehp,round(dmg*kv.wing_factor(wing,opwing,t))::int);ret:=greatest(1,round(ret*kv.wing_factor(opwing,wing,t))::int);
    hp:=greatest(0,hp-ret);ehp:=ehp-dmg;hit:=hit+dmg;rounds:=rounds+1;
    duration:=duration+case when target.kind='boss' then greatest(st.shot_ms,coalesce((phase->>'cooldown')::int*1000,(cfg->>'shot')::int)) else greatest(st.shot_ms,(cfg->>'shot')::int) end;
   end loop;
   duration:=ceil(duration*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage,fleet_no) values(f.world_id,f.node_id,spawn.generation,p_user,hit,p_fleet) on conflict(world_id,node_id,generation,user_id,fleet_no) do update set damage=mc.damage+excluded.damage;
   update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(cfg->>'respawn')::int*1000 else 0 end where world_id=f.world_id and node_id=f.node_id;
   if ehp=0 then perform kv.map_award(f.world_id,f.node_id,spawn.generation,cfg);end if;
   if hp=0 then perform kv.map_rescue_slot(p_user,t,p_fleet);else update kv.map_fleets set hp=play.hp,status='combat',started=t,until_ms=t+duration,payload='{}' where user_id=p_user and fleet_no=p_fleet;end if;
   perform kv.wing_loss(p_user,p_fleet,f.hp-hp,st.hp,t,f.node_id);perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,hit/10));
   res:=jsonb_build_object('ok',true,'code',case when ehp=0 then 'VICTORY' when hp=0 then 'DEFEAT' else 'SALVO' end,'damage',hit,'lost',f.hp-hp,'enemyHp',ehp,'rounds',rounds);
  elsif p_action='repair' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;
   blocks:=ceil((st.hp-f.hp)::numeric/100)::int;if blocks=0 then perform kv.map_fail('FULL_HP');end if;
   duration:=ceil(blocks*10000*greatest(.25,1-kv.tech_bonus(s,mods,'repair_time_reduction')-case when kv.s5_skill_level(p_user,p_fleet,'iva')>=1 then .15 else 0 end))::bigint;cost:=ceil(blocks*5*(1-kv.tech_bonus(s,mods,'repair_cost_reduction')))::int;metal:=(s->'w'->>'metal')::int;q:=greatest(0,cost-metal);
   if q>f.emergency_metal then perform kv.map_fail('NOT_ENOUGH_METAL');end if;
   update kv.authority_states set state=jsonb_set(s,'{w,metal}',to_jsonb(metal-(cost-q))),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
   update kv.map_fleets set emergency_metal=emergency_metal-q,status='repair',started=t,until_ms=t+duration,payload='{}' where user_id=p_user and fleet_no=p_fleet;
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
   if exists(select 1 from kv.map_fleets where user_id=p_user and status in ('capture','tow')) or exists(select 1 from kv.s4_rally_members where user_id=p_user) then perform kv.map_fail('FLEET_BUSY');end if;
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
   update kv.map_fleets set status='capture',started=t,until_ms=0,payload='{}' where user_id=p_user and fleet_no=p_fleet;
   res:=jsonb_build_object('ok',true,'code','CAPTURING');
  elsif p_action='capture_leave' then
   if f.status<>'capture' then perform kv.map_fail('BAD_STATE');end if;
   update kv.map_fleets set status='idle',started=0,payload='{}' where user_id=p_user and fleet_no=p_fleet;res:=jsonb_build_object('ok',true,'code','CAPTURE_LEFT');
  elsif p_action='siege' then
   fort:=kv.bastion(p_user,f.node_id,t);
   if ch<6 or fort is null or (fort->>'own')::boolean or (fort->>'hp')::int<=0 or f.status<>'idle' or f.until_ms>t or f.hp<=0 then perform kv.map_fail('PVP_LOCKED');end if;
   select h.user_id into victim from kv.map_city_slots h where h.world_id=f.world_id and h.node_id=f.node_id;
   dmg:=least((fort->>'hp')::int,greatest(1,round(st.attack*3*kv.wing_factor(wing,'{"kind":"boss","count":0}',t))::int));
   ehp:=(fort->>'hp')::int-dmg;
   insert into kv.bastions values((fort->>'war')::uuid,victim,ehp,t+case when ehp=0 then 3600000 else 600000 end) on conflict(war,owner_id) do update set health=excluded.health,ready=excluded.ready;
   hp:=greatest(0,f.hp-round(100*kv.wing_factor('{"kind":"gun","count":0}',wing,t))::int);
   perform kv.wing_loss(p_user,p_fleet,f.hp-hp,st.hp,t,f.node_id);
   if hp=0 then perform kv.map_rescue_slot(p_user,t,p_fleet);else update kv.map_fleets set hp=play.hp,status='combat',started=t,until_ms=t+6000 where user_id=p_user and fleet_no=p_fleet;end if;
   perform kv.s5_war_damage(p_user,victim,t,dmg,'siege:'||p_user||':'||p_id);
   res:=jsonb_build_object('ok',true,'code','PVP_SALVO','damage',dmg,'lost',f.hp-hp,'rounds',1);
  elsif p_action='attack_player' then
   if ch<6 or a is null or f.status not in ('idle','capture') or f.until_ms>t then perform kv.map_fail('PVP_LOCKED');end if;
   if kv.bastion(p_user,f.node_id,t) is null and not exists(select 1 from kv.map_capture where world_id=f.world_id and node_id=f.node_id) then perform kv.map_fail('SAFE_ZONE');end if;
   select o.* into other from kv.map_fleets o where o.world_id=f.world_id and o.home=p_args->>'home' and o.fleet_no::text=p_args->>'enemyFleet' and o.node_id=f.node_id and o.user_id<>p_user and o.hp>0 and o.status in ('idle','capture') and o.until_ms<=t for update;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
   select alliance_id into oa from kv.map_members where user_id=other.user_id;if oa is null or oa=a or kv.s7_friend(a,oa,t) then perform kv.map_fail('FRIENDLY');end if;
   if kv.bastion(p_user,f.node_id,t) is not null and not exists(select 1 from kv.s5_wars ww where ww.id=(kv.bastion(p_user,f.node_id,t)->>'war')::uuid and oa in(ww.a,ww.b)) then perform kv.map_fail('SAFE_ZONE');end if;
   select state into others from kv.authority_states where user_id=other.user_id;othermods:=kv.tech_extras(other.user_id,t);select * into ost from kv.s4_ship(other.user_id,other.fleet_no,other.tier,others,othermods);hp:=least(f.hp,st.hp);ehp:=least(other.hp,ost.hp);rounds:=0;
   opwing:=kv.wing_info(other.user_id,other.fleet_no,others,other.tier);
   ret:=greatest(1,round(kv.map_damage(floor(ost.attack*(1+kv.tech_bonus(others,othermods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(s,mods,'pvp_armor_bonus')))::int)*kv.wing_factor(opwing,wing,t))::int);
   dmg:=greatest(1,round(kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,'pvp_attack_bonus')))::int,floor(ost.armor*(1+kv.tech_bonus(others,othermods,'pvp_armor_bonus')))::int)*kv.wing_factor(wing,opwing,t))::int);
   for i in 1..5 loop exit when hp<=0 or ehp<=0;hp:=greatest(0,hp-ret);ehp:=greatest(0,ehp-dmg);rounds:=rounds+1;end loop;
   perform kv.wing_loss(p_user,p_fleet,f.hp-hp,st.hp,t,other.home);
   perform kv.wing_loss(other.user_id,other.fleet_no,other.hp-ehp,ost.hp,t,f.home);
   duration:=ceil(rounds*greatest(st.shot_ms,ost.shot_ms)*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;
   if hp=0 then perform kv.map_rescue_slot(p_user,t,p_fleet);else update kv.map_fleets set hp=play.hp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=p_user and fleet_no=p_fleet;end if;
   if ehp=0 then perform kv.map_rescue_slot(other.user_id,t,other.fleet_no);else update kv.map_fleets set hp=ehp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=other.user_id and fleet_no=other.fleet_no;end if;
   perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,(other.hp-ehp)/10));
   res:=jsonb_build_object('ok',true,'code','PVP_SALVO','damage',other.hp-ehp,'lost',f.hp-hp,'rounds',rounds);
  elsif p_action='beacon_vote' then
   select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon';
   if not found or beacon.owner is distinct from a or a is null or beacon.vote_until is null or beacon.vote_until<=t then perform kv.map_fail('NO_VOTE');end if;
   select * into bc from kv.map_beacon_catalog where id=beacon.id;
   if not(p_args->>'node'=any(bc.candidates)) or not kv.map_allowed(p_args->>'node',ch) then perform kv.map_fail('BAD_TARGET');end if;
   insert into kv.map_votes(world_id,beacon_id,user_id,choice) values(f.world_id,beacon.id,p_user,p_args->>'node') on conflict(world_id,beacon_id,user_id) do update set choice=excluded.choice;
   res:=jsonb_build_object('ok',true,'code','VOTED');
  elsif p_action='unload' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;perform kv.map_deposit_slot(p_user,p_fleet);
  else perform kv.map_fail('BAD_REQUEST');
  end if;
 exception when no_data_found then res:=jsonb_build_object('ok',false,'code',SQLERRM);
 end;
 if coalesce((res->>'ok')::boolean,false) then
  if p_action='attack_player' then perform kv.s5_war_damage(p_user,other.user_id,t,coalesce((res->>'damage')::int,0),'pvp:'||p_user||':'||p_id);
  elsif p_action='front_attack' then perform kv.s5_war_damage(p_user,(select user_id from kv.s4_season_deploy where id::text=p_args->>'enemy'),t,coalesce((res->>'damage')::int,0),'front:'||p_user||':'||p_id);end if;
 end if;
 perform kv.s4_credit_deposit(p_user);
 insert into kv.map_receipts(user_id,id,request,result) values(p_user,p_id,req,res);
 -- Durable map command receipts; no time-based replay window during early access.
 return res||jsonb_build_object('live',kv.s8_map_live_slot(p_user,t,p_fleet));
end $function$
;
revoke all on function public.kv_wing_play(uuid, text, text, jsonb) from public,anon,authenticated;
grant execute on function public.kv_wing_play(uuid, text, text, jsonb) to service_role;
commit;
