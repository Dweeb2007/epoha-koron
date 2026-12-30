begin;
create table kv.cap17(sn bigint primary key,holder text,contender text,held bigint default 0);
create table kv.pair17(sn bigint,a uuid references kv.map_alliances on delete cascade,b uuid references kv.map_alliances on delete cascade,active boolean default false,goal text references kv.s4_season_sites default 'crown',primary key(sn,a),check(a<>b));
create table kv.prize17(sn bigint,u uuid references auth.users on delete cascade,primary key(sn,u));
alter table kv.cap17 enable row level security;
alter table kv.pair17 enable row level security;
alter table kv.prize17 enable row level security;
revoke all on kv.cap17,kv.pair17,kv.prize17 from public,anon,authenticated;
grant select,insert,update,delete on kv.cap17,kv.pair17,kv.prize17 to service_role;
create function kv.power17(d kv.s4_season_deploy,t bigint) returns int language sql stable set search_path='' as $$
 select case when exists(select from kv.map_members m join kv.pair17 p on p.sn=d.season_no and p.active and p.goal=d.site and m.alliance_id in(p.a,p.b)
 join kv.map_members mate on mate.alliance_id=case when m.alliance_id=p.a then p.b else p.a end
 join kv.s4_season_deploy f on f.user_id=mate.user_id and f.season_no=p.sn and f.site=p.goal and f.arrival_ms<=t and f.leave_ms is null and f.hp>0
 where m.user_id=d.user_id) then 11 else 10 end
$$;
create function kv.reward17(me uuid,n bigint) returns int language sql stable set search_path='' as $$
 select coalesce((select 5+case when c.holder=s.world_id then 10 else 0 end from kv.s4_season_personal s left join kv.cap17 c on c.sn=s.season_no
 where s.user_id=me and s.season_no=n and (s.score>=60000 or s.damage>=100) and not exists(select from kv.prize17 where sn=n and u=me)),0)
$$;
create function kv.view17(me uuid,w text,t bigint) returns jsonb language sql stable set search_path='' as $$
 with season as(select kv.tech_season_no(t) n), team as(select g.id,g.leader from kv.map_alliances g join kv.map_members m on m.alliance_id=g.id where m.user_id=me and g.world_id=w)
 select jsonb_build_object('owner',c.holder,'side',c.contender,'ms',coalesce(c.held,0),'reward',kv.reward17(me,n-1),'last',(select holder from kv.cap17 where sn=n-1),
 'leader',team.leader=me,'pairs',coalesce((select jsonb_agg(jsonb_build_object('tag',g.tag,'incoming',p.b=team.id,'active',p.active,'goal',p.goal))
 from kv.pair17 p join kv.map_alliances g on g.id=case when p.a=team.id then p.b else p.a end where p.sn=n and team.id in(p.a,p.b)),'[]'),
 'boost',exists(select from kv.s4_season_deploy d where d.user_id=me and d.season_no=n and d.leave_ms is null and d.arrival_ms<=t and kv.power17(d,t)=11))
 from season left join kv.cap17 c on c.sn=n left join team on true
$$;
create function kv.cmd17(me uuid,w text,t bigint,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare n bigint:=kv.tech_season_no(t);src uuid;dst uuid;k text:=args->>'op';v text:=args->>'value';amt int;
begin
 perform kv.s4_season_tick(t);
 if k='prize' then
 amt:=kv.reward17(me,n-1);
 if amt=0 or v<>(n-1)::text then perform kv.map_fail('FRONT_REWARD');end if;
 insert into kv.prize17 values(n-1,me);perform kv.s4_credit(me,'crystal',amt);
 return jsonb_build_object('ok',true,'crystals',amt);
 end if;
 select id into src from kv.map_alliances where world_id=w and leader=me;
 select id into dst from kv.map_alliances where world_id=w and tag=args->>'tag';
 if src is null or dst is null or src=dst then perform kv.map_fail('BAD_TARGET');end if;
 if k='invite' then
 if exists(select from kv.pair17 where sn=n and (a=src or (a=dst and b=src) or (active and (b in(src,dst) or a=dst)))) then perform kv.map_fail('PAIR_BUSY');end if;
 insert into kv.pair17(sn,a,b) values(n,src,dst);
 elsif k='accept' then
 update kv.pair17 set active=true where sn=n and a=dst and b=src and not active;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 delete from kv.pair17 where sn=n and not active and (a in(src,dst) or b in(src,dst));
 elsif k='leave' then
 delete from kv.pair17 where sn=n and ((a=src and b=dst) or (b=src and a=dst));
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 elsif k='goal' and exists(select from kv.s4_season_sites where id=v) then
 update kv.pair17 set goal=v where sn=n and active and src in(a,b) and dst in(a,b);
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 else perform kv.map_fail('BAD_TARGET');end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function kv.power17(kv.s4_season_deploy,bigint),kv.reward17(uuid,bigint),kv.view17(uuid,text,bigint),kv.cmd17(uuid,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function kv.power17(kv.s4_season_deploy,bigint),kv.reward17(uuid,bigint),kv.view17(uuid,text,bigint),kv.cmd17(uuid,text,bigint,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s4_season_tick(bigint)'::regprocedure);
 src:=replace(src,'if sides=1 then',$a$
 if site_rec.id='crown' then
 insert into kv.cap17(sn) values(sn) on conflict do nothing;
 update kv.cap17 z set contender=case when sides=1 then side end,
 held=case when sides=1 then least(180000,cut-at_ms+case when z.contender=side then z.held else 0 end) else 0 end
 where z.sn=sn;
 update kv.cap17 z set holder=side where z.sn=sn and z.held>=180000 and z.holder is distinct from side;
 end if;
 if sides=1 then$a$);
 src:=replace(src,'z.sn=sn','z.sn=tick17.sn');
 src:=replace(src,'declare sn bigint','<<tick17>> declare sn bigint');
 if strpos(src,'<<tick17>>')=0 or strpos(src,'kv.cap17')=0 then raise exception 'clock';end if;execute src;
 src:=pg_get_functiondef('kv.s7_s4_season_command(uuid,int,bigint,text,jsonb,jsonb,kv.map_fleets)'::regprocedure);
 src:=replace(src,'5*kv.map_damage(d.attack,op.armor)','5*kv.map_damage(d.attack,op.armor)*kv.power17(d,t)/10');
 src:=replace(src,'5*kv.map_damage(op.attack,d.armor)','5*kv.map_damage(op.attack,d.armor)*kv.power17(op,t)/10');
 if strpos(src,'kv.power17(op,t)')=0 then raise exception 'combat';end if;execute src;
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''throne'',kv.throne_view','''kvk'',kv.view17(p_user,f.world_id,t),''throne'',kv.throne_view');
 if strpos(src,'kv.view17')=0 then raise exception 'view';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'kvk' then array['op','tag','value'] when$a$);
 src:=replace(src,'if p_action=''throne'' then','if p_action=''kvk'' then res:=kv.cmd17(p_user,f.world_id,t,p_args); elsif p_action=''throne'' then');
 src:=replace(src,'then perform kv.s4_season_settle(p_user,t);end if;', $a$then perform kv.s4_season_settle(p_user,t);
 elsif exists(select from kv.s4_season_deploy d join kv.s4_season_clock z on z.season_no=d.season_no and z.site=d.site where d.site='crown' and z.last_ms<least(t,1798588800000+d.season_no*2419200000) and z.last_ms<t-5000) then perform kv.s4_season_tick(t);end if;$a$);
 if strpos(src,'z.last_ms<t-5000')=0 or strpos(src,'kv.cmd17')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
