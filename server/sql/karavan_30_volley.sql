begin;
create index if not exists s18_recent on kv.s9_log(world,tm desc) where kind in ('intercept','attack_player');
create function kv.flank18(team uuid,me uuid,w text,p jsonb,q jsonb,t bigint) returns boolean language sql stable set search_path='' as $$
 select exists(select from kv.map_members m join kv.map_fleets f using(user_id)
 cross join lateral (select kv.map_position(f,t) r) b
 where m.alliance_id=team and m.user_id<>me and f.world_id=w and f.status='travel' and f.hp>0
 and greatest(abs((r->>'x')::numeric),abs((r->>'z')::numeric))<4000
 and kv.s10_range(p,q)>=5 and kv.s10_range(r,q) between 5 and 60
 and ((p->>'x')::numeric-(q->>'x')::numeric)*((r->>'x')::numeric-(q->>'x')::numeric)
 +((p->>'z')::numeric-(q->>'z')::numeric)*((r->>'z')::numeric-(q->>'z')::numeric)
 <=-.5*kv.s10_range(p,q)*kv.s10_range(r,q))
$$;
create function kv.salvos18(w text,p jsonb,sight numeric,t bigint) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(x),'[]') from (
 select jsonb_build_object('id',id,'a',detail->'origin18','b',detail->'end18','hit',detail->'damage','flank',detail->'flank18') x
 from kv.s9_log where world=w and kind in ('intercept','attack_player') and tm between t-12000 and t and detail?'origin18'
 and kv.s10_range(p,detail->'origin18')<=sight and kv.s10_range(p,detail->'end18')<=sight order by tm desc limit 48) q
$$;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s10_cmd(uuid,kv.map_fleets,uuid,bigint,jsonb,text,jsonb)'::regprocedure);
 src:=replace(src,$a$if cmd='course' then$a$,$a$if cmd='course' then
 if kv.wing_info(me,fl.fleet_no,s,fl.tier)->>'form'='arrow' then ship.speed:=round(ship.speed*1.2);end if;$a$);
 src:=replace(src,'declare dest text','declare flank18 boolean;aim18 jsonb;dest text');
 src:=replace(src,'((u=me and n=fl.fleet_no) or (u=enemy.user_id and n=enemy.fleet_no))','u=me and n=fl.fleet_no and cmd<>''extra18''');
 src:=replace(src,'hit:=least(enemy.hp,',$a$aim18:=kv.map_position(enemy,tm);
 flank18:=kv.flank18(team,me,fl.world_id,here,aim18,tm);
 hit:=least(enemy.hp,$a$);
 src:=replace(src,'round(kv.map_damage(ship.attack::int','round((case when flank18 then 1.25 else 1 end)*(case when cmd in (''fan18'',''extra18'') then .65 else 1 end)*kv.map_damage(ship.attack::int');
 src:=replace(src,'insert into kv.s10_cool values(me,fl.fleet_no,tm+6000),(enemy.user_id,enemy.fleet_no,tm+6000) on conflict(u,n) do update set ready=excluded.ready;', $a$
 insert into kv.s10_cool values(me,fl.fleet_no,tm+6000) on conflict(u,n) do update set ready=excluded.ready;
 insert into kv.s10_cool values(enemy.user_id,enemy.fleet_no,tm+6000) on conflict(u,n) do update set ready=excluded.ready where kv.s10_cool.ready<=tm;$a$);
 src:=replace(src,'me,enemy.user_id,cmd,fl.node_id,tm,outcome','me,enemy.user_id,''intercept'',fl.node_id,tm,outcome');
 src:=replace(src,'''code'',''INTERCEPTED''','''code'',''INTERCEPTED'',''origin18'',here,''end18'',aim18,''flank18'',flank18');
 if strpos(src,'cmd<>''extra18''')=0 or strpos(src,'1.25')=0 or strpos(src,'origin18')=0 or strpos(src,'kv.s10_cool.ready')=0 then raise exception 'intercept';end if;execute src;
end $patch$;
create function kv.fan18(me uuid,f kv.map_fleets,team uuid,t bigint,s jsonb,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare r jsonb;sub jsonb;target record;count18 int:=1;
begin
 r:=kv.s10_cmd(me,f,team,t,s,'fan18',args);
 for target in select e.home,e.fleet_no from kv.map_fleets e join kv.map_members m using(user_id)
 where e.world_id=f.world_id and e.status='travel' and e.hp>0 and m.alliance_id<>team and e.user_id<>me
 and (e.home<>args->>'node' or e.fleet_no::text<>args->>'enemyFleet')
 and kv.s10_range(kv.map_position(e,t),r->'end18')<=35 and kv.s10_range(kv.map_position(e,t),r->'origin18')<=60
 and exists(select from kv.s5_wars where team in(a,b) and m.alliance_id in(a,b) and status='active' and t between begins and ends)
 order by kv.s10_range(kv.map_position(e,t),r->'end18'),e.home,e.fleet_no limit 16 loop
 exit when count18>=3 or (r->>'left')::int<=0;
 select * into f from kv.map_fleets where user_id=me and fleet_no=f.fleet_no;
 begin
 sub:=kv.s10_cmd(me,f,team,t,s,'extra18',jsonb_build_object('node',target.home,'enemyFleet',target.fleet_no::text));
 count18:=count18+1;
 r:=r||jsonb_build_object('damage',(r->>'damage')::int+(sub->>'damage')::int,'lost',(r->>'lost')::int+(sub->>'lost')::int,'left',sub->'left');
 exception when no_data_found then null;end;
 end loop;
 return r||jsonb_build_object('targets18',count18);
end $$;
revoke all on function kv.fan18(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb),kv.flank18(uuid,uuid,text,jsonb,jsonb,bigint),kv.salvos18(text,jsonb,numeric,bigint) from public,anon,authenticated;
grant execute on function kv.fan18(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb),kv.flank18(uuid,uuid,text,jsonb,jsonb,bigint),kv.salvos18(text,jsonb,numeric,bigint) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''kvk'',kv.view17','''shots18'',kv.salvos18(f.world_id,p,sight,t),''reload18'',coalesce((select ready from kv.s10_cool where u=p_user and n=f.fleet_no),0),''kvk'',kv.view17');
 if strpos(src,'shots18')=0 then raise exception 'live';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'broadside' then array['node','enemyFleet'] when$a$);
 src:=replace(src,'if p_action=''kvk'' then','if p_action=''broadside'' then res:=kv.fan18(p_user,f,a,t,s,p_args); elsif p_action=''kvk'' then');
 src:=replace(src,$a$'spread','shield') or f.status not in ('idle','capture') or f.until_ms>t$a$,$a$'spread','shield') or f.status not in ('idle','capture','travel') or (f.status<>'travel' and f.until_ms>t)$a$);
 src:=replace(src,$a$'enemyFleet',other.fleet_no$a$,$a$'enemyFleet',other.fleet_no,'origin18',kv.map_position(f,t),'end18',kv.map_position(other,t)$a$);
 if strpos(src,'kv.fan18')=0 or strpos(src,'origin18')=0 or strpos(src,'''spread'',''shield'') or f.status not in (''idle'',''capture'',''travel'')')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
