begin;
insert into kv.s4_captain_catalog values
('sky7','Сэм Парус','Осадник',4,'attack',190),
('sky8','Элли Роса','Командор',4,'armor',195),
('sky9','Грета Штиль','Корсар',4,'speed',260),
('sky10','Рой Флинт','Купец',5,'cargo',265),
('sky11','Нора Таль','Канонир',5,'attack',270),
('sky12','Ян Мост','Защитник',5,'armor',275),
('sky13','Вера Риф','Спасатель',6,'hp',280),
('sky14','Томас Грей','Артиллерист',6,'attack',285),
('sky15','Кира Блик','Пилот',7,'speed',290),
('sky16','Леон Фарос','Добытчик',7,'cargo',295),
('sky17','Тая Ключ','Осадник',7,'attack',300),
('sky18','Макс Шквал','Командор',8,'armor',305),
('sky19','Ада Зорька','Корсар',8,'speed',370),
('sky20','Густав Гром','Купец',9,'cargo',375),
('sky21','Рита Маяк','Канонир',9,'attack',380),
('sky22','Эрик Сокол','Защитник',9,'armor',385),
('sky23','Соня Снег','Спасатель',10,'hp',390),
('sky24','Омар Ветер','Артиллерист',10,'attack',395),
('sky25','Лина Вольт','Пилот',11,'speed',400),
('sky26','Дан Кварц','Добытчик',11,'cargo',405),
('sky27','Эва Заря','Осадник',11,'attack',410),
('sky28','Сай Туман','Командор',12,'armor',415),
('sky29','Лора Фокс','Корсар',12,'speed',420),
('sky30','Марко Луч','Купец',13,'cargo',425),
('sky31','Кай Орлов','Канонир',13,'attack',490),
('sky32','Айша Лунная','Защитник',13,'armor',495),
('sky33','Виктор Сталь','Спасатель',14,'hp',500),
('sky34','Энни Искра','Артиллерист',14,'attack',505),
('sky35','Руна Белая','Пилот',15,'speed',510),
('sky36','Кассия Норд','Добытчик',15,'cargo',515),
('sky37','Феликс Крей','Осадник',15,'attack',520),
('sky38','Селена Вега','Командор',16,'armor',525),
('sky39','Рей Янтарь','Корсар',16,'speed',530),
('sky40','Нильс Ворон','Купец',17,'cargo',535),
('sky41','Лейла Пламя','Канонир',17,'attack',540),
('sky42','Дарио Лазурь','Защитник',17,'armor',545),
('maren','Ирма Марен','Спасатель',18,'hp',610),
('yara','Яра','Артиллерист',18,'attack',615),
('sky45','Астрид Рассвет','Пилот',19,'speed',620),
('sky46','Рагнар Буря','Добытчик',19,'cargo',625),
('sky47','Злата Солнце','Осадник',19,'attack',630),
('sky48','Адриан Небесный','Командор',20,'armor',635),
('sky49','Илана Бездна','Корсар',20,'speed',640),
('sky50','Орион','Купец',21,'cargo',645);
alter table kv.s4_captain_catalog add column rarity int,add column branches int[];
update kv.s4_captain_catalog c set rarity=v.r,branches=v.b from (values
('nika',1,array[4,6,1]),
('bram',1,array[9,1,6]),
('iva',1,array[1,3,8]),
('tikhon',1,array[2,4,9]),
('klim',1,array[0,2,7]),
('mira',1,array[8,0,5]),
('sky7',1,array[6,8,3]),
('sky8',1,array[7,9,4]),
('sky9',2,array[8,0,5]),
('sky10',2,array[9,1,6]),
('sky11',2,array[0,3,7]),
('sky12',2,array[1,4,8]),
('sky13',2,array[2,5,9]),
('sky14',2,array[3,6,0]),
('sky15',2,array[4,7,1]),
('sky16',2,array[5,8,2]),
('sky17',2,array[6,9,3]),
('sky18',2,array[7,0,4]),
('sky19',3,array[8,1,5]),
('sky20',3,array[9,2,6]),
('sky21',3,array[0,4,8]),
('sky22',3,array[1,5,9]),
('sky23',3,array[2,6,0]),
('sky24',3,array[3,7,1]),
('sky25',3,array[4,8,2]),
('sky26',3,array[5,9,3]),
('sky27',3,array[6,0,4]),
('sky28',3,array[7,1,5]),
('sky29',3,array[8,2,6]),
('sky30',3,array[9,3,7]),
('sky31',4,array[0,5,8]),
('sky32',4,array[1,6,9]),
('sky33',4,array[2,7,0]),
('sky34',4,array[3,8,1]),
('sky35',4,array[4,9,2]),
('sky36',4,array[5,0,3]),
('sky37',4,array[6,1,4]),
('sky38',4,array[7,2,5]),
('sky39',4,array[8,3,6]),
('sky40',4,array[9,4,7]),
('sky41',4,array[0,6,9]),
('sky42',4,array[1,7,0]),
('maren',5,array[2,8,1]),
('yara',5,array[3,9,2]),
('sky45',5,array[4,0,3]),
('sky46',5,array[5,1,4]),
('sky47',5,array[6,2,5]),
('sky48',5,array[7,3,6]),
('sky49',5,array[8,4,7]),
('sky50',5,array[9,5,8]))v(id,r,b) where c.id=v.id;
alter table kv.s4_captains drop constraint s4_captains_xp_check,
 add check(xp between 0 and 177000),
 add column stars int not null default 1 check(stars between 1 and 6),
 add column talents int[] not null default '{0,0,0}',
 add column gear int[] not null default '{0,0,0,0,0,0}',
 add column shards int not null default 0, add column books int not null default 1,
 add column plans int not null default 1,add column merit int not null default 0;
alter table kv.map_fleets add column deputy text,add foreign key(user_id,deputy) references kv.s4_captains(user_id,id),
 add check(deputy is null or (captain_id is not null and deputy<>captain_id));
create unique index deputy_slot on kv.map_fleets(user_id,deputy) where deputy is not null;
create or replace function kv.s4_caplevel(x int) returns int language sql immutable set search_path='' as $$
 select least(60,floor((1+sqrt(1+8*greatest(0,x)::numeric/100))/2)::int)
$$;
create or replace function kv.s4_captain_xp(p_user uuid,p_fleet int,n int) returns void language sql set search_path='' as $$
 update kv.s4_captains c set xp=least(177000,c.xp+d),shards=shards+(merit+d)/100-merit/100,
 books=books+(merit+d)/500-merit/500,plans=plans+(merit+d)/250-merit/250,merit=merit+d
 from (select captain_id,deputy,greatest(n,0) d from kv.map_fleets where user_id=p_user and fleet_no=p_fleet) f
 where c.user_id=p_user and c.id in (f.captain_id,f.deputy)
$$;
-- attack, armor, hp, speed, cargo. Five active thresholds include awakening.
create function kv.cap_bonus(c kv.s4_captains,k kv.s4_captain_catalog) returns int[] language plpgsql immutable set search_path='' as $$
declare b int[]:='{0,0,0,0,0}'; idx int; i int; lv int:=kv.s4_caplevel(c.xp); m int;
begin
 for i in 1..3 loop
  idx:=(array[1,2,3,1,4,5,1,2,4,5])[k.branches[i]+1];
  b[idx]:=b[idx]+c.talents[i]*3;
  if c.stars>=i+1 then b[idx]:=b[idx]+10+k.rarity*2;end if;
 end loop;
 idx:=array_position(array['attack','armor','hp','speed','cargo'],k.bonus);
 b[idx]:=b[idx]+25+4*lv+3*k.rarity+5*(c.stars-1);
 if c.stars>=5 then b[3]:=b[3]+30;end if;
 if c.stars=6 and lv=60 then b[idx]:=b[idx]+60;end if;
 for i in 1..6 loop
 idx:=(array[2,3,1,5,4,1])[i]; b[idx]:=b[idx]+c.gear[i]*6;
 end loop;
 select min(v) into m from unnest(c.gear) v;
 return array(select v+m*4 from unnest(b) v);
end $$;
create function kv.cap_change(u uuid,f kv.map_fleets,s jsonb,t bigint,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare c kv.s4_captains; op text:=args->>'kind'; i int; n int;lv int;
begin
 select * into c from kv.s4_captains where user_id=u and id=args->>'captain' for update;
 if not found then perform kv.map_fail('CAPTAIN_LOCKED');end if;
 if f.status<>'idle' or f.node_id<>f.home or f.until_ms>t or exists(select 1 from kv.s4_rally_members where user_id=u and fleet_no=f.fleet_no) then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if exists(select 1 from kv.map_fleets where user_id=u and fleet_no<>f.fleet_no and c.id in (captain_id,deputy)) then perform kv.map_fail('PAIR_BUSY');end if;
 lv:=kv.s4_caplevel(c.xp);
 if (args->>'slot')!~'^[0-6]$' then perform kv.map_fail('BAD_REQUEST');end if;
 i:=(args->>'slot')::int;
 if op='assist' and f.captain_id is not null and c.id<>f.captain_id then
  update kv.map_fleets set deputy=c.id where user_id=u and fleet_no=f.fleet_no;
 elsif op='remove' and f.deputy=c.id then
  update kv.map_fleets set deputy=null where user_id=u and fleet_no=f.fleet_no;
 elsif op='read' and c.books>0 and lv<60 then
  update kv.s4_captains set books=books-1,xp=least(177000,xp+500) where user_id=u and id=c.id;
 elsif op='study' and lv<60 then
  perform kv.s4_pay(u,s,120,60,2);
  update kv.s4_captains set books=books+1 where user_id=u and id=c.id;
 elsif op='shard' and c.stars<6 then
  perform kv.s4_pay(u,s,60,30,3);
  update kv.s4_captains set shards=shards+5 where user_id=u and id=c.id;
 elsif op='star' and c.stars<6 and c.shards>=5*c.stars and lv>=10*c.stars then
  update kv.s4_captains set shards=shards-5*stars,stars=stars+1 where user_id=u and id=c.id;
 elsif op='talent' and i between 1 and 3 and c.talents[i]<30 and lv>(select sum(v) from unnest(c.talents) v) then
  update kv.s4_captains set talents[i]=talents[i]+1 where user_id=u and id=c.id;
 elsif op='reset' then
  update kv.s4_captains set talents='{0,0,0}' where user_id=u and id=c.id;
 elsif op='plan' then
  perform kv.s4_pay(u,s,40,80,2);
  update kv.s4_captains set plans=plans+1 where user_id=u and id=c.id;
 elsif op='forge' and i between 1 and 6 and c.gear[i]<5 and c.plans>0 and c.gear[i]<c.stars then
  n:=c.gear[i]+1;perform kv.s4_pay(u,s,30*n,50*n,0);
  update kv.s4_captains set plans=plans-1,gear[i]=n where user_id=u and id=c.id;
 else perform kv.map_fail('CAP_LIMIT');end if;
 return jsonb_build_object('ok',true,'code','CAP_UPDATED');
end $$;
revoke all on function kv.cap_change(uuid,kv.map_fleets,jsonb,bigint,jsonb),kv.cap_bonus(kv.s4_captains,kv.s4_captain_catalog) from public,anon,authenticated;
grant execute on function kv.cap_change(uuid,kv.map_fleets,jsonb,bigint,jsonb),kv.cap_bonus(kv.s4_captains,kv.s4_captain_catalog) to service_role;
-- Patch the active version only, preserving prior combat and routing changes.
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s4_ship(uuid,integer,integer,jsonb,jsonb)'::regprocedure);
 src:=replace(src,'declare st kv.map_ship_stats;', 'declare b int[]; extra int[]; st kv.map_ship_stats;');
 src:=overlay(src placing $bonus$
 select kv.cap_bonus(c,k) into b from kv.s4_captains c join kv.s4_captain_catalog k using(id) where c.user_id=p_user and c.id=f.captain_id;
 if f.deputy is not null then
  select kv.cap_bonus(c,k) into extra from kv.s4_captains c join kv.s4_captain_catalog k using(id) where c.user_id=p_user and c.id=f.deputy;
  for j in 1..5 loop b[j]:=b[j]+extra[j]/2;end loop;
 end if;
 crew:=.025*f.crew_level;
 st.attack:=round(st.attack*(1+coalesce(b[1],0)/1000.0+case when f.crew_kind='marines' then crew else 0 end));
 st.armor:=round(st.armor*(1+coalesce(b[2],0)/1000.0+case when f.crew_kind='engineers' then crew else 0 end));
 st.hp:=round(st.hp*(1+coalesce(b[3],0)/1000.0+case when f.crew_kind='engineers' then crew else 0 end));
 st.speed:=round(st.speed*(1+coalesce(b[4],0)/1000.0+case when f.crew_kind='navigator' then crew else 0 end));
 st.cargo:=round(st.cargo*(1+coalesce(b[5],0)/1000.0+case when f.crew_kind='traders' then crew else 0 end));
 $bonus$ from strpos(src,'select cat.bonus') for strpos(src,'-- Helper skills')-strpos(src,'select cat.bonus'));
 execute src;
 src:=pg_get_functiondef('kv.s4_status(uuid,bigint,jsonb,kv.map_fleets,uuid)'::regprocedure);
 src:=replace(src,$a$'role',cat.role,$a$,$b$'role',cat.role,'rarity',cat.rarity,'branches',cat.branches,
 'growth',case when c.id is not null then (to_jsonb(c)-'user_id')||jsonb_build_object('stats',kv.cap_bonus(c,cat)) end,
 'assistant',(select fleet_no from kv.map_fleets where user_id=p_user and deputy=cat.id),$b$);
 if strpos(src,'cap_bonus')=0 then raise exception 'catalog mismatch';end if;
 execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'captain_train' then array['kind','captain','slot'] when$a$);
 src:=replace(src,$x$if p_action in ('course','intercept','fortify','relocate') then$x$,$y$
 if p_action='captain_assign' and exists(select 1 from kv.map_fleets where user_id=p_user and deputy=p_args->>'captain') then perform kv.map_fail('PAIR_BUSY');end if;
 if p_action='captain_unassign' then update kv.map_fleets set deputy=null where user_id=p_user and fleet_no=p_fleet;end if;
 if p_action='captain_train' then
  res:=kv.cap_change(p_user,f,s,t,p_args);
 elsif p_action in ('course','intercept','fortify','relocate') then$y$);
 if strpos(src,'kv.cap_change')=0 or strpos(src,'when ''captain_train''')=0 then raise exception 'gateway mismatch';end if;
 execute src;
end $patch$;
commit;
