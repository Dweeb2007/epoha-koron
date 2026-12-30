begin;
create table kv.realms19(id int primary key check(id between 1 and 8),name text,ship text,city text,hero text,wartech text,trade text,atk int,def int,spd int,hold int,wood int,iron int);
insert into kv.realms19 values
(1,'Солнечная Лига','Гелиос','Золотые купола','Элиан Вос','Солнечная батарея','Янтарные караваны',6,1,2,4,90,30),
(2,'Северные фьорды','Ледокол','Северный чертог','Сигне Фрост','Ледяной панцирь','Северные лесопилки',1,6,1,5,120,15),
(3,'Нефритовый двор','Изумрудный змей','Нефритовая пагода','Линь Шао','Драконий залп','Шёлковый путь',4,3,4,2,60,45),
(4,'Лазурные острова','Альбатрос','Маяк приливов','Тайра Марис','Ветровые гарпуны','Попутные течения',5,2,6,0,70,40),
(5,'Медная кузня','Бастион','Литейная цитадель','Оррик Брасс','Клёпаная броня','Доменная печь',2,5,0,6,30,60),
(6,'Сады Эфира','Сильфида','Живые шпили','Айла Вереск','Лоза стражей','Парящие сады',3,4,3,3,100,25),
(7,'Багряный султанат','Самум','Дворец ветров','Зара Надир','Пламенные ядра','Рынок специй',5,2,1,5,50,50),
(8,'Звёздная Арка','Орион','Астральный замок','Кассиан Нокс','Призма ночи','Звёздная навигация',2,5,5,1,40,55);
create table kv.citizen19(u uuid primary key references auth.users on delete cascade,r int not null references kv.realms19,war int not null default 0 check(war between 0 and 3),eco int not null default 0 check(eco between 0 and 3),day bigint default -1);
alter table kv.citizen19 enable row level security;
alter table kv.realms19 enable row level security;
revoke all on kv.citizen19,kv.realms19 from public,anon,authenticated;
grant select on kv.realms19 to service_role;
grant select,insert,update on kv.citizen19 to service_role;
insert into kv.s4_captain_catalog(id,name,role,chapter,bonus,price,rarity,branches)
select 'realm'||id,hero,'Адмирал · '||name,999,case when atk>def then 'attack' else 'armor' end,0,4,array[case when atk>def then 0 else 1 end,case when spd>hold then 4 else 5 end,id+1] from kv.realms19;
create function kv.realm19(me uuid,t bigint) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('options',(select jsonb_agg(to_jsonb(cat.*) order by cat.id) from kv.realms19 cat where c.r is null or cat.id=c.r),'id',c.r,'war',c.war,'eco',c.eco,'taken',c.day=t/86400000)
 from (values(me)) v(id) left join kv.citizen19 c on c.u=v.id
$$;
create function kv.civ19(me uuid,t bigint,s jsonb,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare c kv.citizen19;r kv.realms19;k text:=args->>'op';v text:=args->>'value';n int;
begin
 select * into c from kv.citizen19 where u=me for update;
 if k='join' then
 if found or v!~'^[1-8]$' then perform kv.map_fail('BAD_TARGET');end if;
 if exists(select from kv.map_fleets where user_id=me and (status<>'idle' or node_id<>home or until_ms>t)) then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 insert into kv.citizen19(u,r) values(me,v::int);
 insert into kv.s4_captains(user_id,id) values(me,'realm'||v);
 elsif not found then perform kv.map_fail('BAD_TARGET');
 elsif k='income' then
 if c.day>=t/86400000 then perform kv.map_fail('SKY_USED');end if;
 select * into r from kv.realms19 where id=c.r;
 perform kv.s4_credit(me,'wood',r.wood*(1+c.eco));perform kv.s4_credit(me,'metal',r.iron*(1+c.eco));
 update kv.citizen19 set day=t/86400000 where u=me;
 elsif k in ('war','eco') then
 n:=1+case when k='war' then c.war else c.eco end;
 if v<>n::text or n>3 or coalesce((s->'b'->>'academy')::int,0)<n then perform kv.map_fail('ACADEMY19');end if;
 perform kv.s4_pay(me,s,200*n,120*n,0);
 update kv.citizen19 set war=war+(k='war')::int,eco=eco+(k='eco')::int where u=me;
 else perform kv.map_fail('BAD_REQUEST');end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function kv.realm19(uuid,bigint),kv.civ19(uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function kv.realm19(uuid,bigint),kv.civ19(uuid,bigint,jsonb,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s4_ship(uuid,int,int,jsonb,jsonb)'::regprocedure);
 src:=replace(src,'declare esc kv.wings;', 'declare realm record;esc kv.wings;');
 src:=replace(src,'-- Helper skills',$a$
 select r.*,c.war,c.eco into realm from kv.citizen19 c join kv.realms19 r on r.id=c.r where c.u=p_user;
 if found then
 st.attack:=round(st.attack*(100+realm.atk+realm.war*2)/100.0);
 st.armor:=round(st.armor*(100+realm.def+realm.war*2)/100.0);
 st.speed:=round(st.speed*(100+realm.spd+realm.eco)/100.0);
 st.cargo:=round(st.cargo*(100+realm.hold+realm.eco*3)/100.0);
 end if;
 -- Helper skills$a$);
 if strpos(src,'realm record')=0 or strpos(src,'realm.atk')=0 then raise exception 'ship';end if;execute src;
 src:=pg_get_functiondef('kv.s4_status(uuid,bigint,jsonb,kv.map_fleets,uuid)'::regprocedure);
 src:=replace(src,'c.id=cat.id and c.user_id=p_user),','c.id=cat.id and c.user_id=p_user where cat.chapter<999 or c.id is not null),');
 if strpos(src,'cat.chapter<999')=0 then raise exception 'captains';end if;execute src;
 src:=pg_get_functiondef('kv.s9_view(uuid,bigint)'::regprocedure);
 src:=replace(src,'h.user_id uid,sp.token','h.user_id uid,(select r from kv.citizen19 where u=h.user_id) realm19,sp.token');
 if strpos(src,'realm19')=0 then raise exception 'cities';end if;execute src;
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''kvk'',kv.view17','''realm'',kv.realm19(p_user,t),''kvk'',kv.view17');
 src:=replace(src,'''no'',o.fleet_no,''home''','''realm19'',(select r from kv.citizen19 where u=o.user_id),''no'',o.fleet_no,''home''');
 if strpos(src,'kv.realm19')=0 or strpos(src,'o.user_id),''no''')=0 then raise exception 'live';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'realm' then array['op','value'] when$a$);
 src:=replace(src,'if p_action=''broadside'' then','if p_action=''realm'' then res:=kv.civ19(p_user,t,s,p_args); elsif p_action=''broadside'' then');
 if strpos(src,'kv.civ19')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
