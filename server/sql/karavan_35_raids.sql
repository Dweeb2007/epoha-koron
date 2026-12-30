begin;
create table kv.sites23(id text primary key,node text unique references kv.map_nodes(id),title text,hp int,atk int,armor int);
insert into kv.sites23 values
('boss','home_01:storm_dragon','Грозовой дракон',18000,140,65),
('nw','home_01:nw_pirate_1','Форт Резчиков',2400,45,20),
('ne','home_01:ne_pirate_1','Чёрный бастион',2800,46,25),
('sw','home_01:sw_pirate_1','Башни тумана',2500,54,18),
('se','home_01:se_pirate_1','Цитадель Корсара',3200,50,30),
('ice','home_01:nw_pirate_2','Ледяные катакомбы',800,52,24),
('fire','home_01:se_pirate_2','Вулканический склеп',1100,65,32);
create table kv.run23(
 world text,dy int,site text references kv.sites23,room text,stage int default 1,hp int check(hp>=0),
 primary key(world,dy,site,room));
create table kv.party23(
 world text,dy int,site text,room text,u uuid references auth.users on delete cascade,
 damage int default 0,last_hit bigint default 0,taken boolean default false,
 primary key(u,dy,site),foreign key(world,dy,site,room) references kv.run23);
create index party23_room on kv.party23(world,dy,site,room);
alter table kv.sites23 enable row level security;
alter table kv.run23 enable row level security;
alter table kv.party23 enable row level security;
revoke all on kv.sites23,kv.run23,kv.party23 from public,anon,authenticated;
grant select on kv.sites23 to service_role;
grant select,insert,update on kv.run23,kv.party23 to service_role;

create function kv.raids23(me uuid,world23 text,t bigint) returns jsonb language sql stable set search_path='' as $$
 with entries as(
 select s.*,n.chapter,d.dy,p.damage,p.taken,coalesce(p.room,'') code,coalesce(r.stage,1) lvl,coalesce(r.hp,s.hp) left_hp
 from kv.sites23 s join kv.map_nodes n on n.id=s.node
 cross join generate_series((t/86400000)::int-1,(t/86400000)::int) d(dy)
 left join kv.party23 p on p.u=me and p.dy=d.dy and p.site=s.id and p.world=world23
 left join kv.run23 r on r.world=world23 and r.dy=d.dy and r.site=s.id and r.room=coalesce(p.room,'')
 where d.dy=t/86400000 or (r.hp=0 and p.damage>0 and not p.taken))
 select jsonb_agg(jsonb_build_object('id',id,'node',node,'chapter',chapter,'day',dy,'past',dy<t/86400000,
 'name',case when id='boss' then (array['Грозовой дракон','Левиафан облаков','Солнечный грифон'])[1+dy%3] else title end,
 'stage',lvl,'max',hp*lvl,'hp',left_hp,'room',code,'mine',coalesce(damage,0),'claimed',taken,
 'crew',case when code<>'' then (select jsonb_agg(jsonb_build_object('nick',left(a.state->>'name',24),'hit',p.damage) order by p.damage desc)
 from kv.party23 p join kv.authority_states a on a.user_id=p.u where p.world=world23 and p.dy=e.dy and p.site=e.id and p.room=e.code) end,
 'count',(select count(*) from kv.party23 p where p.world=world23 and p.dy=e.dy and p.site=e.id and p.room=e.code))
 order by dy,chapter,id) from entries e
$$;
create function kv.raid23(me uuid,fl kv.map_fleets,t bigint,s jsonb,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare
 d int:=t/86400000;op text:=args->>'op';key23 text:=args->>'site';code text:=args->>'room';
 site23 kv.sites23; rr kv.run23; p kv.party23; cave boolean; boss boolean;st kv.map_ship_stats;wing jsonb;foe jsonb;mods jsonb;
 hit int;lost int;power int;def int;friends int;rank23 int;kind23 int;phase int;delay23 int;
begin
 select * into site23 from kv.sites23 where id=key23;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 cave:=key23 in ('ice','fire');boss:=key23='boss';
 if op='claim' and args->>'day'=(d-1)::text then d:=d-1;end if;
 if args->>'day' is distinct from d::text then perform kv.map_fail('EXPIRED22');end if;
 if not kv.map_allowed(site23.node,(s->>'chapter')::int) then perform kv.map_fail('MAP_LOCKED');end if;
 if cave and op='create' then code:=upper(left(replace(gen_random_uuid()::text,'-',''),10));
 elsif cave and code!~'^[A-F0-9]{10}$' or not cave and code<>'' then perform kv.map_fail('ROOM23');end if;
 if (cave and op='create') or (not cave and op='hit') then
 insert into kv.run23(world,dy,site,room,hp) values(fl.world_id,d,key23,code,site23.hp) on conflict do nothing;
 end if;
 select * into rr from kv.run23 where world=fl.world_id and dy=d and site=key23 and room=code for update;
 if not found then perform kv.map_fail('ROOM23');end if;
 select * into p from kv.party23 where u=me and dy=d and site=key23 for update;
 if p.u is not null and (p.room<>code or p.world<>fl.world_id) then perform kv.map_fail('ROOM23');end if;
 if op='claim' then
 if rr.hp<>0 or p.u is null or p.damage<1 or p.taken then perform kv.map_fail('PRIZE23');end if;
 rank23:=case when boss or cave then 5 else 3 end;kind23:=case when cave then 6 else 7 end;
 insert into kv.bag21 as bag(u,stock) values(me,kv.put21('{}',kind23,rank23,1))
 on conflict(u) do update set stock=kv.put21(bag.stock,kind23,rank23,1);
 update kv.party23 set taken=true where u=me and dy=d and site=key23;
 return jsonb_build_object('ok',true,'prize',kind23||'.'||rank23);
 end if;
 if rr.hp=0 then perform kv.map_fail('CLEARED23');end if;
 if cave and op in ('create','join') then
 if p.u is not null or (select count(*) from kv.party23 where world=fl.world_id and dy=d and site=key23 and room=code)>=5 then perform kv.map_fail('ROOM23');end if;
 insert into kv.party23(world,dy,site,room,u) values(fl.world_id,d,key23,code,me);
 return jsonb_build_object('ok',true,'room',code);
 end if;
 if op<>'hit' or (cave and p.u is null) then perform kv.map_fail('BAD_REQUEST');end if;
 if fl.node_id<>site23.node or fl.status<>'idle' or fl.until_ms>t or fl.hp<=0 or exists(select from kv.s4_rally_members where user_id=me and fleet_no=fl.fleet_no) then perform kv.map_fail('FLEET_BUSY');end if;
 if p.u is null then insert into kv.party23(world,dy,site,room,u) values(fl.world_id,d,key23,code,me);end if;
 select least(4,count(*)) into friends from kv.party23 where world=fl.world_id and dy=d and site=key23 and room=code and u<>me and last_hit>t-30000;
 mods:=kv.tech_extras(me,t);st:=kv.s4_ship(me,fl.fleet_no,fl.tier,s,mods);wing:=kv.wing_info(me,fl.fleet_no,s,fl.tier);
 foe:=jsonb_build_object('kind',case when boss or cave then 'boss' else 'pirate' end,'count',0);
 phase:=case when boss then (site23.hp-rr.hp)*3/site23.hp when cave then rr.stage-1 when rr.hp*2<=site23.hp then 1 else 0 end;
 power:=site23.atk+phase*18+case when boss and d%3=2 then 25 else 0 end;
 def:=site23.armor+phase*8+case when boss and d%3=1 then 40 when key23='ice' then 15 else 0 end;
 hit:=least(rr.hp,greatest(1,round(kv.map_damage(round(st.attack*(1+kv.tech_bonus(s,mods,case when boss or cave then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,def)*kv.wing_factor(wing,foe,t)*(1+friends*.12))::int));
 lost:=least(fl.hp,greatest(1,round(kv.map_damage(power,round(st.armor*(1+kv.tech_bonus(s,mods,'pve_armor_bonus')))::int)*kv.wing_factor(foe,wing,t))::int));
 delay23:=greatest(3000,st.shot_ms);
 rr.hp:=rr.hp-hit;
 if rr.hp=0 and cave and rr.stage<3 then rr.stage:=rr.stage+1;rr.hp:=site23.hp*rr.stage;end if;
 update kv.run23 set hp=rr.hp,stage=rr.stage where world=fl.world_id and dy=d and site=key23 and room=code;
 update kv.party23 set damage=damage+hit,last_hit=t where u=me and dy=d and site=key23;
 if fl.hp=lost then perform kv.map_rescue_slot(me,t,fl.fleet_no);
 else update kv.map_fleets set hp=fl.hp-lost,status='combat',started=t,until_ms=t+delay23,payload='{}' where user_id=me and fleet_no=fl.fleet_no;end if;
 perform kv.wing_loss(me,fl.fleet_no,lost,st.hp,t,fl.node_id);
 perform kv.s4_captain_xp(me,fl.fleet_no,greatest(1,hit/10));
 return jsonb_build_object('ok',true,'damage',hit,'lost',lost,'bonus',friends*12,'cleared',rr.hp=0);
end $$;
revoke all on function kv.raids23(uuid,text,bigint),kv.raid23(uuid,kv.map_fleets,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function kv.raids23(uuid,text,bigint),kv.raid23(uuid,kv.map_fleets,bigint,jsonb,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''festival'',kv.today22','''raids'',kv.raids23(p_user,f.world_id,t),''festival'',kv.today22');
 if strpos(src,'kv.raids23')=0 then raise exception 'live';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when','action_args:=case p_action when ''raid'' then array[''op'',''day'',''site'',''room''] when');
 src:=replace(src,'if p_action=''festival'' then','if p_action=''raid'' then res:=kv.raid23(p_user,f,t,s,p_args); elsif p_action=''festival'' then');
 if strpos(src,'kv.raid23')=0 then raise exception 'gateway';end if;execute src;
 src:=pg_get_functiondef('kv.score22()'::regprocedure);
 src:=replace(src,'''siege'',''broadside''','''siege'',''broadside'',''raid''');
 if strpos(src,'''raid''')=0 then raise exception 'score';end if;execute src;
end $patch$;
commit;
