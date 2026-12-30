begin;
create table kv.s7_pacts(
 src uuid references kv.map_alliances on delete cascade,dst uuid references kv.map_alliances on delete cascade,
 active boolean not null default false,expires bigint not null,primary key(src,dst),check(src<>dst));
create unique index s7_pair on kv.s7_pacts(least(src,dst),greatest(src,dst));
alter table kv.s7_pacts enable row level security;
revoke all on kv.s7_pacts from public,anon,authenticated;
grant select,insert,update,delete on kv.s7_pacts to service_role;
create function kv.s7_friend(a uuid,b uuid,t bigint) returns boolean language sql stable set search_path='' as $$
select exists(select from kv.s7_pacts where active and expires>t and ((src=a and dst=b) or (src=b and dst=a)))
$$;
create function kv.s7_delay(w text,t bigint) returns bigint language sql stable set search_path='' as $$
select case when count(*) filter(where choice='dispatcher')>count(*) filter(where choice='direct')
then (60000-t%60000)%60000 else 0 end from kv.s5_navigation_vote where world_id=w and season_no=kv.tech_season_no(t)-1
$$;
create function kv.s7_pact(u uuid,p_alliance uuid,b text,act text,t bigint) returns jsonb language plpgsql set search_path='' as $$
declare other_id uuid;
begin
 select y.id into other_id from kv.map_alliances x join kv.map_alliances y on x.world_id=y.world_id and x.id<>y.id where x.id=p_alliance and x.leader=u and y.id::text=b;
 if other_id is null then perform kv.map_fail('LEADER_ONLY');end if;
 if act='pact_offer' then
  delete from kv.s7_pacts where expires<=t and p_alliance in(src,dst);
  if exists(select from kv.s5_wars z where z.status in ('invited','active') and (z.ends is null or z.ends>t) and p_alliance in(z.a,z.b) and other_id in(z.a,z.b)) then perform kv.map_fail('PACT_WAR');end if;
  insert into kv.s7_pacts values(p_alliance,other_id,false,t+86400000) on conflict do nothing;
 elsif act='pact_accept' then
  update kv.s7_pacts set active=true,expires=t+604800000 where src=other_id and dst=p_alliance and expires>t and not active;
 else delete from kv.s7_pacts where p_alliance in(src,dst) and other_id in(src,dst);
 end if;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 return '{"ok":true}'::jsonb;
end $$;
-- Five UTC qualification days, then two one-day knockout rounds. Higher seed wins ties.
create function kv.s7_cup(t bigint) returns jsonb language sql stable set search_path='' as $$
with epoch as (select (kv.s5_week(t)*7-3)*86400000 start_ms),
scores as (select p.user_id,least(2,((m.finished-start_ms)/86400000)::int-4) phase,
 sum(case when m.winner=p.team then 3 when m.winner=0 then 1 else 0 end) pts,sum(p.damage) dmg
 from kv.s5_arena m join kv.s5_arena_player p on p.match_id=m.id cross join epoch
 where m.finished between start_ms and t and not m.practice and p.user_id is not null group by 1,2),
q as (select user_id,sum(pts) pts,sum(dmg) dmg from scores where phase<=0 group by 1),
seeds as(select q.*,row_number() over(order by pts desc,dmg desc,user_id) seed from q order by seed limit 4),
semi as(select s.seed,h.state->>'name' player,s.pts,coalesce(x.pts,0) sf,coalesce(y.pts,0) final,
row_number() over(partition by least(seed,5-seed) order by coalesce(x.pts,0) desc,seed) r
from seeds s join kv.authority_states h using(user_id) left join scores x on x.user_id=s.user_id and x.phase=1 left join scores y on y.user_id=s.user_id and y.phase=2),
bracket as(select *,row_number() over(order by r,final desc,seed) place from semi)
select coalesce(jsonb_agg(to_jsonb(bracket) order by seed),'[]') from bracket
$$;
create function kv.s7_status(u uuid,w text,a uuid,t bigint) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('cup',kv.s7_cup(t),'previous',kv.s7_cup((kv.s5_week(t)*7-3)*86400000-1),
'day',(t/86400000+3)%7,'end',kv.tech_season_end(t),'delay',kv.s7_delay(w,t),
'leader',exists(select from kv.map_alliances where id=a and leader=u),
'partners',coalesce((select jsonb_agg(jsonb_build_object('id',z.id,'name',z.name,'active',p.active,'incoming',p.dst=a,'expires',p.expires) order by z.name)
from kv.map_alliances z left join kv.s7_pacts p on a in(p.src,p.dst) and z.id in(p.src,p.dst) and p.expires>t
where z.world_id=w and z.id<>a),'[]'),
'worlds',(select jsonb_agg(to_jsonb(z) order by z.points desc,z.world) from
(select m.id world,coalesce(sum(sc.score),0) points from kv.map_worlds m left join kv.s4_season_scores sc on m.id=sc.world_id and sc.season_no=kv.tech_season_no(t) group by m.id)z))
$$;
do $patch$
declare d text;
begin
 select pg_get_functiondef('kv.map_live_slot(uuid,bigint,integer)'::regprocedure) into d;
 d:=replace(d,'''stage5'',kv.s5_status','''stage7'',kv.s7_status(p_user,f.world_id,a,t),''stage5'',kv.s5_status');
 if position('kv.s7_status' in d)=0 then raise exception 'snapshot mismatch';end if;execute d;
 select pg_get_functiondef('public.kv_map_play(uuid,text,text,jsonb)'::regprocedure) into d;
 d:=replace(d,'case p_action when ''move''','case p_action when ''pact_offer'' then array[''alliance''] when ''pact_accept'' then array[''alliance''] when ''pact_end'' then array[''alliance''] when ''move''');
 d:=replace(d,'if p_action in (''goal_claim'',''login_claim'') then res:=','if p_action in (''pact_offer'',''pact_accept'',''pact_end'') then res:=kv.s7_pact(p_user,a,p_args->>''alliance'',p_action,t); elsif p_action in (''goal_claim'',''login_claim'') then res:=');
 d:=replace(d,'oa is null or oa=a then','oa is null or oa=a or kv.s7_friend(a,oa,t) then');
 if position('kv.s7_pact' in d)=0 or position('kv.s7_friend' in d)=0 then raise exception 'action mismatch';end if;execute d;
 select pg_get_functiondef('kv.s4_command(uuid,integer,bigint,text,jsonb,jsonb,kv.map_fleets,uuid)'::regprocedure) into d;
 d:=replace(d,'update kv.s4_trade set buyer=p_user',$code$
 if kv.s7_friend(a,(select alliance_id from kv.map_members where user_id=o.seller),t) then
  select jsonb_agg(jsonb_set(v,'{ms}',to_jsonb((v->>'ms')::bigint*4/5)) order by i) into route from jsonb_array_elements(route) with ordinality z(v,i);
  d:=d*4/5;
 end if;
 update kv.s4_trade set buyer=p_user$code$);
 if position('kv.s7_friend' in d)=0 then raise exception 'trade mismatch';end if;execute d;
 select pg_get_functiondef('kv.s4_season_command(uuid,integer,bigint,text,jsonb,jsonb,kv.map_fleets)'::regprocedure) into d;
 d:=replace(d,'t+80000','t+80000+kv.s7_delay(f.world_id,t)');
 d:=replace(d,'t+30000,least(f.hp','t+30000+kv.s7_delay(f.world_id,t),least(f.hp');
 d:=replace(d,'status=''season'',started=t,until_ms=t+30000','status=''season'',started=t,until_ms=t+30000+kv.s7_delay(f.world_id,t)');
 d:=replace(d,'''FRONT_DEPLOYED'',''duration'',30000','''FRONT_DEPLOYED'',''duration'',30000+kv.s7_delay(f.world_id,t)');
 if position('kv.s7_delay' in d)=0 then raise exception 'schedule mismatch';end if;execute d;
select pg_get_functiondef('kv.s4_rally_command(uuid,integer,bigint,text,jsonb,jsonb,kv.map_fleets,uuid)'::regprocedure) into d;
 d:=replace(d,'mm.alliance_id<>a and f2.hp','mm.alliance_id<>a and not kv.s7_friend(a,mm.alliance_id,t) and f2.hp');if position('kv.s7_friend' in d)=0 then raise exception 'rally mismatch';end if;execute d;
 select pg_get_functiondef('kv.s5_war_command(uuid,bigint,jsonb,uuid,text,jsonb)'::regprocedure) into d;
 d:=replace(d,'if foe is null then','if exists(select from kv.s7_pacts where p_a in(src,dst) and foe in(src,dst) and expires>t) then perform kv.map_fail(''PACT_WAR'');end if; if foe is null then');if position('PACT_WAR' in d)=0 then raise exception 'war mismatch';end if;execute d;
end $patch$;
do $$ declare f regprocedure;begin for f in select oid::regprocedure from pg_proc where pronamespace='kv'::regnamespace and proname like 's7\_%' loop
execute format('revoke all on function %s from public,anon,authenticated',f);
execute format('grant execute on function %s to service_role',f);end loop;end $$;
commit;
