-- 120 permanent, 30 alliance, 40 seasonal technologies. Generated from docs/js/gd.js.
begin;
-- Private shared technology state. All mutations are invoked from the existing world-locked RPC.
create table if not exists kv.tech_shared_catalog(
 id text primary key,scope text not null check(scope in ('alliance','season')),branch text not null,name text not null,ord int not null,prereq text,
 effect text not null,value numeric not null,step numeric not null,max_level int not null check(max_level=5),academy_min int not null,points int not null,seconds int not null
);
insert into kv.tech_shared_catalog values
('alliance_supply_1','alliance','supply','Союзные грузовые стропы',1,null,'cargo_bonus',0.012,0.012,5,1,4,95),
('alliance_supply_2','alliance','supply','Общий атлас лесов',2,'alliance_supply_1','gather_wood_reduction',0.012,0.012,5,1,5,130),
('alliance_supply_3','alliance','supply','Союзные рудные краны',3,'alliance_supply_2','gather_metal_reduction',0.012,0.012,5,1,6,165),
('alliance_supply_4','alliance','supply','Линзовые артели',4,'alliance_supply_3','gather_crystal_reduction',0.012,0.012,5,1,7,200),
('alliance_supply_5','alliance','supply','Погрузочные артели',5,'alliance_supply_4','gather_time_reduction',0.012,0.012,5,1,8,235),
('alliance_supply_6','alliance','supply','Караванные конвои',6,'alliance_supply_5','peaceful_route_speed_bonus',0.0087,0.0087,5,1,9,270),
('alliance_fleet_1','alliance','fleet','Броневые стандарты',1,null,'armor_bonus',0.012,0.012,5,1,4,95),
('alliance_fleet_2','alliance','fleet','Союзные переборки',2,'alliance_fleet_1','hp_bonus',0.012,0.012,5,1,5,130),
('alliance_fleet_3','alliance','fleet','Школа канониров',3,'alliance_fleet_2','attack_bonus',0.012,0.012,5,1,6,165),
('alliance_fleet_4','alliance','fleet','Артиллерийская вахта',4,'alliance_fleet_3','combat_recovery_reduction',0.0094,0.0094,5,1,7,200),
('alliance_fleet_5','alliance','fleet','Совместные двигатели',5,'alliance_fleet_4','base_speed_bonus',0.0086,0.0086,5,1,8,235),
('alliance_fleet_6','alliance','fleet','Спасательные лебёдки',6,'alliance_fleet_5','rescue_loss_reduction',0.012,0.012,5,1,9,270),
('alliance_war_1','alliance','war','Перехват пиратов',1,null,'pirate_attack_bonus',0.012,0.012,5,1,4,95),
('alliance_war_2','alliance','war','Тактика охоты на титанов',2,'alliance_war_1','boss_attack_bonus',0.012,0.012,5,1,5,130),
('alliance_war_3','alliance','war','Союзный клин',3,'alliance_war_2','pvp_attack_bonus',0.0108,0.0108,5,1,6,165),
('alliance_war_4','alliance','war','Полевые экираны',4,'alliance_war_3','pve_armor_bonus',0.012,0.012,5,1,7,200),
('alliance_war_5','alliance','war','Защита строя',5,'alliance_war_4','pvp_armor_bonus',0.012,0.012,5,1,8,235),
('alliance_war_6','alliance','war','Сигналы дозора',6,'alliance_war_5','sight_bonus_units',0.7875,0.7875,5,1,9,270),
('alliance_support_1','alliance','support','Мобильный док',1,null,'repair_time_reduction',0.012,0.012,5,1,4,95),
('alliance_support_2','alliance','support','Общие металлорезервы',2,'alliance_support_1','repair_cost_reduction',0.012,0.012,5,1,5,130),
('alliance_support_3','alliance','support','Эскадра спасателей',3,'alliance_support_2','emergency_return_time_reduction',0.0083,0.0083,5,1,6,165),
('alliance_support_4','alliance','support','Медицинский дозор',4,'alliance_support_3','crew_recovery_time_reduction',0.01,0.01,5,1,7,200),
('alliance_support_5','alliance','support','Союзные буксиры',5,'alliance_support_4','tow_speed_bonus',0.0116,0.0116,5,1,8,235),
('alliance_support_6','alliance','support','Запасные ремни',6,'alliance_support_5','rescue_loss_reduction',0.012,0.012,5,1,9,270),
('alliance_explore_1','alliance','explore','Звёздные таблицы',1,null,'sight_bonus_units',0.7875,0.7875,5,1,4,95),
('alliance_explore_2','alliance','explore','Маячные маршруты',2,'alliance_explore_1','tow_speed_bonus',0.0116,0.0116,5,1,5,130),
('alliance_explore_3','alliance','explore','Карта воздушных потоков',3,'alliance_explore_2','peaceful_route_speed_bonus',0.0087,0.0087,5,1,6,165),
('alliance_explore_4','alliance','explore','Согласованная добыча',4,'alliance_explore_3','gather_time_reduction',0.012,0.012,5,1,7,200),
('alliance_explore_5','alliance','explore','Усиленные грузовые палубы',5,'alliance_explore_4','cargo_bonus',0.012,0.012,5,1,8,235),
('alliance_explore_6','alliance','explore','Ночные вахты',6,'alliance_explore_5','combat_recovery_reduction',0.0094,0.0094,5,1,9,270),
('season_supply_1','season','supply','Добыча в верхнем небе',1,null,'gather_time_reduction',0.015,0.015,5,1,12,95),
('season_supply_2','season','supply','Дозор лесных островов',2,'season_supply_1','gather_wood_reduction',0.015,0.015,5,5,16,130),
('season_supply_3','season','supply','Горная экспедиция',3,'season_supply_2','gather_metal_reduction',0.015,0.015,5,9,20,165),
('season_supply_4','season','supply','Кристальный след',4,'season_supply_3','gather_crystal_reduction',0.015,0.015,5,13,24,200),
('season_supply_5','season','supply','Небесные хранилища',5,'season_supply_4','cargo_bonus',0.015,0.015,5,17,28,235),
('season_hull_1','season','hull','Пластины рассвета',1,null,'armor_bonus',0.015,0.015,5,1,12,95),
('season_hull_2','season','hull','Обшивка из светокамня',2,'season_hull_1','hp_bonus',0.015,0.015,5,5,16,130),
('season_hull_3','season','hull','Эфирный каркас',3,'season_hull_2','hp_bonus',0.015,0.015,5,9,20,165),
('season_hull_4','season','hull','Сопротивление осколкам',4,'season_hull_3','pve_armor_bonus',0.015,0.015,5,13,24,200),
('season_hull_5','season','hull','Штормовая броня',5,'season_hull_4','pvp_armor_bonus',0.015,0.015,5,17,28,235),
('season_arms_1','season','arms','Световые зарядники',1,null,'attack_bonus',0.015,0.015,5,1,12,95),
('season_arms_2','season','arms','Точный залп',2,'season_arms_1','pvp_attack_bonus',0.0135,0.0135,5,5,16,130),
('season_arms_3','season','arms','Охота на драконов',3,'season_arms_2','boss_attack_bonus',0.015,0.015,5,9,20,165),
('season_arms_4','season','arms','Огневой патруль',4,'season_arms_3','pirate_attack_bonus',0.015,0.015,5,13,24,200),
('season_arms_5','season','arms','Быстрая зарядка',5,'season_arms_4','combat_recovery_reduction',0.0117,0.0117,5,17,28,235),
('season_wind_1','season','wind','Паруса зари',1,null,'base_speed_bonus',0.0107,0.0107,5,1,12,95),
('season_wind_2','season','wind','Ветровая трасса',2,'season_wind_1','peaceful_route_speed_bonus',0.0108,0.0108,5,5,16,130),
('season_wind_3','season','wind','Штормовой винт',3,'season_wind_2','base_speed_bonus',0.0107,0.0107,5,9,20,165),
('season_wind_4','season','wind','Коридоры рассвета',4,'season_wind_3','peaceful_route_speed_bonus',0.0108,0.0108,5,13,24,200),
('season_wind_5','season','wind','Воздушная разведка',5,'season_wind_4','sight_bonus_units',0.7875,0.7875,5,17,28,235),
('season_rescue_1','season','rescue','Светящийся трос',1,null,'tow_speed_bonus',0.0145,0.0145,5,1,12,95),
('season_rescue_2','season','rescue','Мягкая посадка',2,'season_rescue_1','rescue_loss_reduction',0.015,0.015,5,5,16,130),
('season_rescue_3','season','rescue','Аварийный маяк зари',3,'season_rescue_2','emergency_return_time_reduction',0.0104,0.0104,5,9,20,165),
('season_rescue_4','season','rescue','Медики рассвета',4,'season_rescue_3','crew_recovery_time_reduction',0.0125,0.0125,5,13,24,200),
('season_rescue_5','season','rescue','Палубные спасатели',5,'season_rescue_4','rescue_loss_reduction',0.015,0.015,5,17,28,235),
('season_repair_1','season','repair','Небесная кузница',1,null,'repair_time_reduction',0.015,0.015,5,1,12,95),
('season_repair_2','season','repair','Эфирный припой',2,'season_repair_1','repair_cost_reduction',0.015,0.015,5,5,16,130),
('season_repair_3','season','repair','Быстрый стапель зари',3,'season_repair_2','repair_time_reduction',0.015,0.015,5,9,20,165),
('season_repair_4','season','repair','Саморегулируемые заклёпки',4,'season_repair_3','repair_cost_reduction',0.015,0.015,5,13,24,200),
('season_repair_5','season','repair','Крепкие пластины',5,'season_repair_4','armor_bonus',0.015,0.015,5,17,28,235),
('season_hunt_1','season','hunt','Клыки шторма',1,null,'boss_attack_bonus',0.015,0.015,5,1,12,95),
('season_hunt_2','season','hunt','Пиратская засада',2,'season_hunt_1','pirate_attack_bonus',0.015,0.015,5,5,16,130),
('season_hunt_3','season','hunt','Штурмовое звено',3,'season_hunt_2','attack_bonus',0.015,0.015,5,9,20,165),
('season_hunt_4','season','hunt','Защита охотников',4,'season_hunt_3','pve_armor_bonus',0.015,0.015,5,13,24,200),
('season_hunt_5','season','hunt','Полевой дозор',5,'season_hunt_4','sight_bonus_units',0.7875,0.7875,5,17,28,235),
('season_beacon_1','season','beacon','Сверхлёгкая буксировка',1,null,'tow_speed_bonus',0.0145,0.0145,5,1,12,95),
('season_beacon_2','season','beacon','Маячный компас',2,'season_beacon_1','sight_bonus_units',0.7875,0.7875,5,5,16,130),
('season_beacon_3','season','beacon','Облачный заслон',3,'season_beacon_2','pvp_armor_bonus',0.015,0.015,5,9,20,165),
('season_beacon_4','season','beacon','Сигнал передовой',4,'season_beacon_3','pvp_attack_bonus',0.0135,0.0135,5,13,24,200),
('season_beacon_5','season','beacon','Вахта маяка',5,'season_beacon_4','combat_recovery_reduction',0.0117,0.0117,5,17,28,235)
on conflict(id) do update set scope=excluded.scope,branch=excluded.branch,name=excluded.name,ord=excluded.ord,prereq=excluded.prereq,effect=excluded.effect,value=excluded.value,step=excluded.step,max_level=excluded.max_level,academy_min=excluded.academy_min,points=excluded.points,seconds=excluded.seconds;
create table if not exists kv.tech_alliance_levels(
 alliance_id uuid not null references kv.map_alliances(id) on delete cascade,tech_id text not null references kv.tech_shared_catalog(id),level int not null check(level between 1 and 5),primary key(alliance_id,tech_id)
);
create table if not exists kv.tech_alliance_job(
 alliance_id uuid primary key references kv.map_alliances(id) on delete cascade,tech_id text not null references kv.tech_shared_catalog(id),target int not null check(target between 1 and 5),funded int not null default 0,required int not null check(required>0),due_ms bigint not null default 0,check(funded>=0 and funded<=required)
);
create table if not exists kv.tech_donation_day(
 user_id uuid not null references auth.users(id) on delete cascade,day_no bigint not null,count int not null check(count between 1 and 10),primary key(user_id,day_no)
);
create table if not exists kv.tech_season_wallet(
 user_id uuid not null references auth.users(id) on delete cascade,season_no bigint not null,points int not null default 0 check(points>=0),primary key(user_id,season_no)
);
create table if not exists kv.tech_season_levels(
 user_id uuid not null references auth.users(id) on delete cascade,season_no bigint not null,tech_id text not null references kv.tech_shared_catalog(id),level int not null check(level between 1 and 5),primary key(user_id,season_no,tech_id)
);
create table if not exists kv.tech_season_job(
 user_id uuid not null references auth.users(id) on delete cascade,season_no bigint not null,tech_id text not null references kv.tech_shared_catalog(id),target int not null check(target between 1 and 5),due_ms bigint not null,primary key(user_id,season_no)
);
do $$ declare x text;begin
 foreach x in array array['tech_shared_catalog','tech_alliance_levels','tech_alliance_job','tech_donation_day','tech_season_wallet','tech_season_levels','tech_season_job'] loop
 execute format('alter table kv.%I enable row level security',x);
 execute format('revoke all on table kv.%I from public,anon,authenticated',x);
 execute format('grant select,insert,update,delete on table kv.%I to service_role',x);
 end loop;
end $$;
-- Season 1 begins on 2026-12-30 UTC; cycle is 28 days. Same home worlds, not a new seasonal map.
create or replace function kv.tech_season_no(t bigint) returns bigint language sql immutable security invoker set search_path='' as $$
 select greatest(1,1+floor((t-1798588800000)::numeric/2419200000)::bigint)
$$;
create or replace function kv.tech_season_end(t bigint) returns bigint language sql immutable security invoker set search_path='' as $$
 select 1798588800000+kv.tech_season_no(t)*2419200000
$$;
create or replace function kv.tech_academy(s jsonb) returns int language sql immutable security invoker set search_path='' as $$
 select least(25,greatest(coalesce((s->>'academyLv')::int,0),case when coalesce((s->'b'->>'academy')::int,0)>0 then ((s->'b'->>'academy')::int-1)*5+1 else 0 end))
$$;
create or replace function kv.tech_earn(p_user uuid,t bigint,n int) returns void language sql security invoker set search_path='' as $$
 insert into kv.tech_season_wallet as w(user_id,season_no,points) select p_user,kv.tech_season_no(t),n where n>0
 on conflict(user_id,season_no) do update set points=w.points+excluded.points
$$;
create or replace function kv.tech_tick(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare a uuid;aj kv.tech_alliance_job;sj kv.tech_season_job;
begin
 select alliance_id into a from kv.map_members where user_id=p_user;
 if a is not null then
   select * into aj from kv.tech_alliance_job where alliance_id=a and due_ms>0 and due_ms<=t for update;
   if found then
     insert into kv.tech_alliance_levels as l values(a,aj.tech_id,aj.target) on conflict(alliance_id,tech_id) do update set level=greatest(l.level,excluded.level);
     delete from kv.tech_alliance_job where alliance_id=a;
   end if;
 end if;
 select * into sj from kv.tech_season_job where user_id=p_user and season_no=kv.tech_season_no(t) and due_ms<=t for update;
 if found then
   insert into kv.tech_season_levels as l values(p_user,sj.season_no,sj.tech_id,sj.target) on conflict(user_id,season_no,tech_id) do update set level=greatest(l.level,excluded.level);
   delete from kv.tech_season_job where user_id=p_user and season_no=sj.season_no;
 end if;
end $$;
-- Benefits of a completed but not yet polled timer also apply in combat.
create or replace function kv.tech_extras(p_user uuid,t bigint) returns jsonb language sql stable security invoker set search_path='' as $$
 with a as (select alliance_id from kv.map_members where user_id=p_user),
 ranks as (
 select tech_id,level from kv.tech_alliance_levels where alliance_id=(select alliance_id from a)
 union all select tech_id,target from kv.tech_alliance_job where alliance_id=(select alliance_id from a) and due_ms>0 and due_ms<=t
 union all select tech_id,level from kv.tech_season_levels where user_id=p_user and season_no=kv.tech_season_no(t)
 union all select tech_id,target from kv.tech_season_job where user_id=p_user and season_no=kv.tech_season_no(t) and due_ms<=t
 ), maxr as (select tech_id,max(level) lv from ranks group by tech_id),
 totals as (select d.effect,sum(d.value+(maxr.lv-1)*d.step) v from maxr join kv.tech_shared_catalog d on d.id=maxr.tech_id group by d.effect)
 select coalesce(jsonb_object_agg(effect,v),'{}'::jsonb) from totals
$$;
create or replace function kv.tech_status(p_user uuid,t bigint,s jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
 with a as (select alliance_id,role from kv.map_members where user_id=p_user),sn as (select kv.tech_season_no(t) n),day as (select t/86400000 d)
 select jsonb_build_object('academyLevel',kv.tech_academy(s),
 'alliance',case when exists(select 1 from a) then jsonb_build_object('role',(select role from a),
 'levels',coalesce((select jsonb_object_agg(tech_id,level) from kv.tech_alliance_levels where alliance_id=(select alliance_id from a)),'{}'::jsonb),
 'job',(select jsonb_build_object('id',tech_id,'to',target,'funded',funded,'required',required,'end',due_ms) from kv.tech_alliance_job where alliance_id=(select alliance_id from a)),
 'donatedToday',coalesce((select count from kv.tech_donation_day where user_id=p_user and day_no=(select d from day)),0)) else null end,
 'season',jsonb_build_object('number',(select n from sn),'end',kv.tech_season_end(t),'points',coalesce((select points from kv.tech_season_wallet where user_id=p_user and season_no=(select n from sn)),0),
 'levels',coalesce((select jsonb_object_agg(tech_id,level) from kv.tech_season_levels where user_id=p_user and season_no=(select n from sn)),'{}'::jsonb),
 'job',(select jsonb_build_object('id',tech_id,'to',target,'end',due_ms) from kv.tech_season_job where user_id=p_user and season_no=(select n from sn))))
$$;
create or replace function kv.tech_command(p_user uuid,t bigint,p_action text,p_tech text,s jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare a uuid; role_name text;d kv.tech_shared_catalog;aj kv.tech_alliance_job;lv int;pr int;sn bigint;cost int;duration bigint;donated int;have int;w jsonb;
begin
 select alliance_id,role into a,role_name from kv.map_members where user_id=p_user;
 select * into d from kv.tech_shared_catalog where id=p_tech;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 if (s->>'chapter')::int<4 then perform kv.map_fail('MAP_LOCKED');end if;
 if p_action in ('alliance_research','alliance_donate') then
   if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
   if d.scope<>'alliance' then perform kv.map_fail('BAD_TARGET');end if;
   select * into aj from kv.tech_alliance_job where alliance_id=a for update;
   if p_action='alliance_research' then
     if role_name not in ('leader','officer') then perform kv.map_fail('OFFICER_ONLY');end if;
     if aj.alliance_id is not null then perform kv.map_fail('TECH_BUSY');end if;
     select coalesce((select level from kv.tech_alliance_levels where alliance_id=a and tech_id=d.id),0) into lv;
     if lv>=d.max_level then perform kv.map_fail('TECH_MAX');end if;
     if d.prereq is not null and not exists(select 1 from kv.tech_alliance_levels where alliance_id=a and tech_id=d.prereq) then perform kv.map_fail('TECH_PRE');end if;
     insert into kv.tech_alliance_job(alliance_id,tech_id,target,required) values(a,d.id,lv+1,d.points+2*lv);
     return jsonb_build_object('ok',true,'code','TECH_SELECTED');
   end if;
   if aj.alliance_id is null or aj.tech_id<>p_tech or aj.due_ms<>0 or aj.funded>=aj.required then perform kv.map_fail('TECH_NO_FUNDING');end if;
   select coalesce((select count from kv.tech_donation_day where user_id=p_user and day_no=t/86400000),0) into donated;
   if donated>=10 then perform kv.map_fail('TECH_DAILY_LIMIT');end if;
   w:=s->'w';
   if (w->>'wood')::int<40 or (w->>'metal')::int<25 or (w->>'crystal')::int<2 then perform kv.map_fail('TECH_RESOURCES');end if;
   w:=jsonb_build_object('wood',(w->>'wood')::int-40,'metal',(w->>'metal')::int-25,'crystal',(w->>'crystal')::int-2);
   update kv.authority_states set state=jsonb_set(s,'{w}',w),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
   insert into kv.tech_donation_day as dd values(p_user,t/86400000,1) on conflict(user_id,day_no) do update set count=dd.count+1;
   update kv.tech_alliance_job set funded=funded+1,due_ms=case when funded+1=required then t+d.seconds*1000*target else 0 end where alliance_id=a;
   return jsonb_build_object('ok',true,'code','TECH_DONATED');
 elsif p_action='season_research' then
   if d.scope<>'season' then perform kv.map_fail('BAD_TARGET');end if;
   sn:=kv.tech_season_no(t);
   if exists(select 1 from kv.tech_season_job where user_id=p_user and season_no=sn) then perform kv.map_fail('TECH_BUSY');end if;
   select coalesce((select level from kv.tech_season_levels where user_id=p_user and season_no=sn and tech_id=d.id),0) into lv;
   if lv>=d.max_level then perform kv.map_fail('TECH_MAX');end if;
   if kv.tech_academy(s)<least(25,d.academy_min+lv) then perform kv.map_fail('TECH_ACADEMY');end if;
   if d.prereq is not null and not exists(select 1 from kv.tech_season_levels where user_id=p_user and season_no=sn and tech_id=d.prereq) then perform kv.map_fail('TECH_PRE');end if;
   cost:=d.points*(lv+1);duration:=d.seconds::bigint*(lv+1)*1000;
   if t+duration>=kv.tech_season_end(t) then perform kv.map_fail('TECH_SEASON_END');end if;
   select coalesce((select points from kv.tech_season_wallet where user_id=p_user and season_no=sn),0) into have;
   if have<cost then perform kv.map_fail('TECH_POINTS');end if;
   update kv.tech_season_wallet set points=points-cost where user_id=p_user and season_no=sn;
   insert into kv.tech_season_job values(p_user,sn,d.id,lv+1,t+duration);
   return jsonb_build_object('ok',true,'code','TECH_SEASON_STARTED','duration',duration);
 else perform kv.map_fail('BAD_REQUEST');
 end if;
 return jsonb_build_object('ok',false,'code','BAD_REQUEST');
end $$;

create or replace function kv.tech_effect_cap(k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select case k  when 'wood_production_bonus' then 1.5
 when 'metal_production_bonus' then 1.5
 when 'crystal_production_bonus' then 1.2
 when 'food_production_bonus' then 1.0
 when 'aether_production_bonus' then 1.0
 when 'capacity_bonus' then 0.8
 when 'build_time_reduction' then 0.55
 when 'build_cost_wood_reduction' then 0.35
 when 'build_cost_metal_reduction' then 0.35
 when 'research_time_reduction' then 0.4
 when 'research_cost_wood_reduction' then 0.3
 when 'research_cost_metal_reduction' then 0.3
 when 'ship_upgrade_time_reduction' then 0.5
 when 'ship_upgrade_cost_wood_reduction' then 0.3
 when 'ship_upgrade_cost_metal_reduction' then 0.3
 when 'base_speed_bonus' then 0.65
 when 'peaceful_route_speed_bonus' then 0.45
 when 'hp_bonus' then 0.75
 when 'attack_bonus' then 0.65
 when 'armor_bonus' then 0.65
 when 'cargo_bonus' then 0.85
 when 'pirate_attack_bonus' then 0.6
 when 'boss_attack_bonus' then 0.6
 when 'pvp_attack_bonus' then 0.5
 when 'pve_armor_bonus' then 0.5
 when 'pvp_armor_bonus' then 0.5
 when 'combat_recovery_reduction' then 0.45
 when 'sight_bonus_units' then 65
 when 'gather_time_reduction' then 0.5
 when 'gather_wood_reduction' then 0.35
 when 'gather_metal_reduction' then 0.35
 when 'gather_crystal_reduction' then 0.35
 when 'tow_speed_bonus' then 0.6
 when 'repair_time_reduction' then 0.65
 when 'repair_cost_reduction' then 0.4
 when 'emergency_return_time_reduction' then 0.5
 when 'crew_recovery_time_reduction' then 0.4
 when 'rescue_loss_reduction' then 0.6
 when 'craft_time_reduction' then 0.4
 when 'craft_cost_wood_reduction' then 0.3
 when 'craft_cost_metal_reduction' then 0.3
 when 'food_recipe_time_reduction' then 0.4
 when 'aether_cell_recipe_time_reduction' then 0.4
 when 'lens_recipe_time_reduction' then 0.4
 when 'wind_fuel_recipe_time_reduction' then 0.4
 when 'market_slot_bonus' then 5
 when 'market_delivery_reduction' then 0.5
 when 'market_xp_bonus' then 0.75 else 0 end
$$;
create or replace function kv.city_bonus(s jsonb,k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select least(kv.tech_effect_cap(k),coalesce(sum(case when lv>0 then v+(lv-1)*step else 0 end),0)) from (values
('forestry','wood_production_bonus',0.1,0.018,5),
('ore_processing','metal_production_bonus',0.1,0.018,5),
('farm_yield','food_production_bonus',0.1,0.018,5),
('warehouse_expansion','capacity_bonus',0.1,0.018,5),
('crystal_cutting','crystal_production_bonus',0.1,0.018,5),
('timber_sorting','wood_production_bonus',0.04,0,1),
('ore_washing','metal_production_bonus',0.04,0,1),
('cloud_gardens','food_production_bonus',0.04,0.014,5),
('harvest_cranes','gather_time_reduction',0.035,0.0123,5),
('wood_raiders','gather_wood_reduction',0.04,0.014,5),
('ore_dredges','gather_metal_reduction',0.04,0.014,10),
('crystal_sieves','gather_crystal_reduction',0.04,0.014,10),
('deep_lodes','crystal_production_bonus',0.045,0.0158,10),
('aether_furnaces','aether_production_bonus',0.05,0.0175,10),
('stacked_stores','capacity_bonus',0.045,0.0158,10),
('masonry','build_time_reduction',0.05,0.009,5),
('fast_builder','build_time_reduction',0.1,0.018,5),
('academy_method','research_time_reduction',0.1,0.018,5),
('joinery','build_cost_wood_reduction',0.035,0,1),
('rivet_standards','build_cost_metal_reduction',0.035,0,1),
('scaffold_rigs','build_time_reduction',0.03,0.0105,5),
('measuring_rods','build_time_reduction',0.025,0.0087,5),
('architect_college','research_time_reduction',0.02,0.007,5),
('blueprint_archive','research_cost_wood_reduction',0.035,0.0123,5),
('laboratory_reuse','research_cost_metal_reduction',0.035,0.0123,5),
('prefab_beams','build_cost_wood_reduction',0.03,0.0105,10),
('modular_frames','build_cost_metal_reduction',0.03,0.0105,10),
('sky_cranes','build_time_reduction',0.025,0.0087,10),
('survey_school','research_time_reduction',0.025,0.0087,10),
('guild_methods','research_cost_wood_reduction',0.025,0.0087,10),
('airship_engine','base_speed_bonus',0.03,0.0038,5),
('efficient_propeller','base_speed_bonus',0.03,0.0038,5),
('reinforced_hull','hp_bonus',0.05,0.009,5),
('lightweight_frame','base_speed_bonus',0.04,0.0051,5),
('cargo_racks','cargo_bonus',0.08,0.0144,5),
('shipwright_training','ship_upgrade_time_reduction',0.1,0.018,5),
('flagship_design','ship_upgrade_cost_wood_reduction',0.05,0.009,5),
('keel_truss','hp_bonus',0.035,0,1),
('brass_skin','armor_bonus',0.04,0,1),
('balloon_weave','base_speed_bonus',0.0143,0.005,5),
('cargo_decks','cargo_bonus',0.035,0.0123,10),
('standard_engine_parts','ship_upgrade_cost_metal_reduction',0.035,0.0123,10),
('balanced_keel','ship_upgrade_time_reduction',0.025,0.0087,10),
('light_nacelles','base_speed_bonus',0.0178,0.0062,10),
('golden_bulkheads','hp_bonus',0.04,0.014,10),
('powder_calibration','attack_bonus',0.05,0.009,5),
('rangefinder','attack_bonus',0.02,0.0036,5),
('formation_control','attack_bonus',0.02,0.0036,5),
('barrel_rifling','attack_bonus',0.035,0,1),
('shell_forges','pirate_attack_bonus',0.04,0,1),
('braced_guns','boss_attack_bonus',0.04,0.014,5),
('boarding_batteries','pvp_attack_bonus',0.0316,0.0111,5),
('shock_plates','armor_bonus',0.035,0.0123,5),
('flak_shields','pve_armor_bonus',0.035,0.0123,5),
('duel_shields','pvp_armor_bonus',0.035,0.0123,5),
('quick_reload','combat_recovery_reduction',0.0273,0.0096,10),
('powder_mixture','attack_bonus',0.025,0.0087,10),
('weakpoint_charts','boss_attack_bonus',0.035,0.0123,10),
('pirate_tactics','pirate_attack_bonus',0.035,0.0123,10),
('broadside_drill','pvp_attack_bonus',0.0271,0.0095,10),
('signal_rally','peaceful_route_speed_bonus',0.03,0.0039,5),
('alliance_help','repair_time_reduction',0.05,0.009,5),
('rescue_protocol','emergency_return_time_reduction',0.1,0.0125,5),
('tow_efficiency','tow_speed_bonus',0.1,0.0174,5),
('trade_lanes','peaceful_route_speed_bonus',0.03,0.0039,5),
('watch_rotations','combat_recovery_reduction',0.0195,0.0,1),
('convoy_drill','peaceful_route_speed_bonus',0.0181,0.0,1),
('escort_signals','pve_armor_bonus',0.035,0,1),
('line_defense','pvp_armor_bonus',0.035,0.0123,5),
('cargo_evacuation','rescue_loss_reduction',0.04,0.014,5),
('emergency_command','emergency_return_time_reduction',0.0242,0.0085,10),
('patrol_training','pirate_attack_bonus',0.03,0.0105,10),
('squadron_tactics','pvp_attack_bonus',0.0271,0.0095,10),
('siege_plans','boss_attack_bonus',0.035,0.0123,10),
('fleet_readiness','combat_recovery_reduction',0.0234,0.0082,10),
('wind_map','sight_bonus_units',5,0.7875,5),
('fog_detection','sight_bonus_units',5,0.7875,5),
('weather_station','base_speed_bonus',0.02,0.0026,5),
('route_planning','peaceful_route_speed_bonus',0.03,0.0039,5),
('encrypted_radio','sight_bonus_units',5,0.7875,5),
('star_navigation','sight_bonus_units',5,0.7875,5),
('advanced_rudder','base_speed_bonus',0.03,0.0038,5),
('storm_stabilizer','base_speed_bonus',0.03,0.0038,10),
('cloud_periscope','sight_bonus_units',2.3625,0.0,1),
('compass_correction','peaceful_route_speed_bonus',0.0181,0.0,1),
('tailwind_charts','base_speed_bonus',0.0178,0.0,1),
('beacon_geometry','tow_speed_bonus',0.0386,0.0135,10),
('long_glass','sight_bonus_units',2.3625,0.7875,10),
('drift_prediction','peaceful_route_speed_bonus',0.0181,0.0063,10),
('upper_currents','base_speed_bonus',0.0178,0.0062,10),
('market_contracts','market_slot_bonus',1,0,1),
('food_preservation','food_recipe_time_reduction',0.1,0.018,5),
('fuel_efficiency','wind_fuel_recipe_time_reduction',0.1,0.018,5),
('courier_rosters','market_delivery_reduction',0.04,0.014,5),
('premium_bills','market_xp_bonus',0.04,0.014,10),
('merchant_jetty','market_slot_bonus',1,0,1),
('bulk_packing','cargo_bonus',0.035,0.0123,5),
('food_routes','food_recipe_time_reduction',0.03,0.0105,5),
('fuel_routes','wind_fuel_recipe_time_reduction',0.035,0.0123,5),
('warehouse_codes','capacity_bonus',0.035,0.0123,5),
('travelling_agents','market_delivery_reduction',0.035,0.0123,10),
('merchant_school','market_xp_bonus',0.035,0.0123,10),
('express_mail','market_delivery_reduction',0.03,0.0105,10),
('trade_accounting','market_xp_bonus',0.03,0.0105,10),
('market_guild','market_slot_bonus',1,0,1),
('fast_slipway','repair_time_reduction',0.1,0.018,5),
('aether_capacitor','aether_cell_recipe_time_reduction',0.1,0.018,5),
('emergency_beacon','emergency_return_time_reduction',0.1,0.0125,5),
('beacon_lenses','lens_recipe_time_reduction',0.15,0.027,5),
('crew_training','crew_recovery_time_reduction',0.05,0.0075,5),
('medical_supplies','crew_recovery_time_reduction',0.05,0.0075,5),
('spare_rivets','repair_cost_reduction',0.035,0,1),
('mobile_forge','craft_time_reduction',0.035,0,1),
('safety_harness','rescue_loss_reduction',0.035,0,1),
('reusable_molds','craft_cost_metal_reduction',0.035,0.0123,5),
('wood_offcuts','craft_cost_wood_reduction',0.035,0.0123,10),
('repair_crews','repair_time_reduction',0.035,0.0123,10),
('field_medical','crew_recovery_time_reduction',0.0292,0.0103,10),
('lens_polishing','lens_recipe_time_reduction',0.025,0.0087,10),
('aether_workbench','craft_time_reduction',0.025,0.0087,10)
 ) as d(id,eff,v,step,mx) cross join lateral (select greatest(0,least(mx,coalesce((s->'tech'->>id)::int,0))) lv) x where eff=k
$$;
create or replace function kv.tech_bonus(s jsonb,x jsonb,k text) returns numeric language sql immutable security invoker set search_path='' as $$
 select least(kv.tech_effect_cap(k),kv.city_bonus(s,k)+coalesce((x->>k)::numeric,0))
$$;
create or replace function kv.tech_ship(p_tier int,s jsonb,x jsonb) returns kv.map_ship_stats language sql stable security invoker set search_path='' as $$
 select a.tier,floor(a.hp*(1+kv.tech_bonus(s,x,'hp_bonus')))::int,floor(a.attack*(1+kv.tech_bonus(s,x,'attack_bonus')))::int,floor(a.armor*(1+kv.tech_bonus(s,x,'armor_bonus')))::int,a.speed,floor(a.cargo*(1+kv.tech_bonus(s,x,'cargo_bonus')))::int,a.shot_ms from kv.map_ship_stats a where tier=p_tier
$$;
create or replace function kv.city_ship(p_tier int,s jsonb) returns kv.map_ship_stats language sql stable security invoker set search_path='' as $$
 select * from kv.tech_ship(p_tier,s,'{}'::jsonb)
$$;
create or replace function kv.map_rescue(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets;a record;b record;c jsonb;s jsonb;d bigint;mods jsonb;lost_fraction numeric;
begin
 select * into f from kv.map_fleets where user_id=p_user;select x,z into a from kv.map_nodes where id=f.node_id;select x,z into b from kv.map_nodes where id=f.home;
 select state into s from kv.authority_states where user_id=p_user;
 mods:=kv.tech_extras(p_user,t);lost_fraction:=.2*(1-kv.tech_bonus(s,mods,'rescue_loss_reduction'));
 d:=ceil(30000*greatest(.25,1-kv.tech_bonus(s,mods,'emergency_return_time_reduction')-kv.tech_bonus(s,mods,'crew_recovery_time_reduction')-.04*coalesce((s->'b'->>'infirmary')::int,0)))::bigint;
 c:=jsonb_build_object('wood',(f.cargo->>'wood')::int-floor((f.cargo->>'wood')::int*lost_fraction)::int,'metal',(f.cargo->>'metal')::int-floor((f.cargo->>'metal')::int*lost_fraction)::int,'crystal',(f.cargo->>'crystal')::int-floor((f.cargo->>'crystal')::int*lost_fraction)::int);
 update kv.map_fleets set status='rescued',hp=0,started=t,until_ms=t+d,cargo=c,payload='{}',
 path=jsonb_build_array(jsonb_build_object('node',f.node_id,'x',a.x,'z',a.z,'ms',0),jsonb_build_object('node',f.home,'x',b.x,'z',b.z,'ms',d)),updated_at=clock_timestamp() where user_id=p_user;
end $$;
create or replace function kv.map_settle(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; cfg jsonb; v kv.map_target_state; q int; r text; dest text; st kv.map_ship_stats; beacon text;
begin
 select * into f from kv.map_fleets where user_id=p_user for update;
 if not found or f.status in ('idle','capture') or f.until_ms>t then return;end if;
 if f.status in ('travel','tow','rescued') then
  dest:=f.path->-1->>'node';
  if f.status='tow' then
   beacon:=f.payload->>'beacon';
   update kv.map_beacons set active_node=dest,tow_target=null,tow_until=null,towing=null where world_id=f.world_id and id=beacon and towing=f.user_id and tow_target=dest and tow_until>=f.until_ms;
  end if;
  update kv.map_fleets set status='idle',node_id=dest,path='[]',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 elsif f.status='gather' then
  select config into cfg from kv.map_targets where node_id=f.node_id and kind='resource';select * into st from kv.tech_ship(f.tier,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));
  v:=kv.map_spawn(f.world_id,f.node_id,t);r:=cfg->>'resource';q:=least(v.remaining,st.cargo-kv.map_cargo_sum(f.cargo),(f.payload->>'amount')::int);
  -- Reservation generation: a fleet cannot reopen a respawned node with stale timer.
  if v.generation<>(f.payload->>'gen')::int then q:=0;end if;q:=greatest(0,q);
  perform kv.tech_earn(p_user,f.until_ms,q/20);
  update kv.map_target_state set remaining=remaining-q,respawn_ms=case when remaining-q=0 and remaining>0 then t+(cfg->>'respawn')::int*1000 else respawn_ms end where world_id=f.world_id and node_id=f.node_id;
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',cargo=jsonb_set(cargo,array[r],to_jsonb((cargo->>r)::int+q)),updated_at=clock_timestamp() where user_id=p_user;
 elsif f.status='repair' then
  select * into st from kv.tech_ship(f.tier,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));update kv.map_fleets set status='idle',hp=st.hp,started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 else
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user;
 end if;
end $$;
create or replace function kv.map_deposit(p_user uuid) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; s jsonb; w jsonb; cap int; r text; q int; prize record; dwood int;dmetal int;dcrystal int; dxp int; warehouse int; changed boolean:=false;
begin
 select * into f from kv.map_fleets where user_id=p_user;
 if f.node_id<>f.home or f.status not in ('idle','repair') then return;end if;
 select state into s from kv.authority_states where user_id=p_user for update;w:=s->'w';warehouse:=coalesce((s->'b'->>'warehouse')::int,0);
 foreach r in array array['wood','metal','crystal'] loop
  cap:=kv.city_cap(s,r);
  q:=greatest(0,least((f.cargo->>r)::int,cap-(w->>r)::int));
  if q>0 then w:=jsonb_set(w,array[r],to_jsonb((w->>r)::int+q));f.cargo:=jsonb_set(f.cargo,array[r],to_jsonb((f.cargo->>r)::int-q));changed:=true;end if;
 end loop;
 update kv.map_fleets set cargo=f.cargo where user_id=p_user and cargo is distinct from f.cargo;
 for prize in select * from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0 order by world_id,node_id,generation for update loop
  dwood:=greatest(0,least(prize.wood,kv.city_cap(s,'wood')-(w->>'wood')::int));
  dmetal:=greatest(0,least(prize.metal,kv.city_cap(s,'metal')-(w->>'metal')::int));
  dcrystal:=greatest(0,least(prize.crystal,kv.city_cap(s,'crystal')-(w->>'crystal')::int));dxp:=prize.xp;
  if dwood+dmetal+dcrystal+dxp>0 then
   w:=jsonb_build_object('wood',(w->>'wood')::int+dwood,'metal',(w->>'metal')::int+dmetal,'crystal',(w->>'crystal')::int+dcrystal);
   if dxp>0 then perform kv.tech_earn(p_user,kv.map_ms(),1+dxp/5);end if;
   s:=jsonb_set(s,'{xp}',to_jsonb(coalesce((s->>'xp')::int,0)+dxp));changed:=true;
   update kv.map_prizes set wood=wood-dwood,metal=metal-dmetal,crystal=crystal-dcrystal,xp=0 where world_id=prize.world_id and node_id=prize.node_id and generation=prize.generation and user_id=p_user;
  end if;
 end loop;
 if changed then update kv.authority_states set state=jsonb_set(s,'{w}',w),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
create or replace function kv.map_live(p_user uuid,t bigint) returns jsonb language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; st kv.map_ship_stats; s jsonb; ch int; a uuid; p jsonb; hx int; hz int; sight numeric; home_sight numeric;mods jsonb;
begin
 select * into f from kv.map_fleets where user_id=p_user;
 select state into s from kv.authority_states where user_id=p_user;ch:=(s->>'chapter')::int; mods:=kv.tech_extras(p_user,t);select * into st from kv.tech_ship(f.tier,s,mods); sight:=60+kv.tech_bonus(s,mods,'sight_bonus_units');home_sight:=sight+5*coalesce((s->'b'->>'tower')::int,0);
 select alliance_id into a from kv.map_members where user_id=p_user;
 p:=kv.map_position(f,t);select x,z into hx,hz from kv.map_nodes where id=f.home;
 return jsonb_build_object('serverTime',t,'chapter',ch,'world',f.world_id,'wallet',s->'w','research',kv.tech_status(p_user,t,s),
 'fleet',jsonb_build_object('home',f.home,'node',f.node_id,'tier',f.tier,'hp',least(f.hp,st.hp),'maxHp',st.hp,'attack',st.attack,'armor',st.armor,'speed',st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus')+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus')),'capacity',st.cargo,'cargo',f.cargo,'status',f.status,'start',f.started,'until',f.until_ms,'path',f.path,'position',p,'emergency',f.emergency_metal),
 'prizes',coalesce((select jsonb_build_object('wood',coalesce(sum(wood),0),'metal',coalesce(sum(metal),0),'crystal',coalesce(sum(crystal),0),'xp',coalesce(sum(xp),0)) from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0),'{}'::jsonb),
 'targets',coalesce((select jsonb_agg(jsonb_build_object('node',n.id,'kind',m.kind,'config',m.config,
  'remaining',case when v.remaining is null or (v.remaining=0 and v.respawn_ms<=t) then coalesce((m.config->>'capacity')::int,(m.config->>'hp')::int) else v.remaining end,
  'respawn',case when v.respawn_ms>t then v.respawn_ms else 0 end))
  from kv.map_targets m join kv.map_nodes n on n.id=m.node_id join kv.map_regions r on r.id=n.region_id
  left join kv.map_target_state v on v.world_id=f.world_id and v.node_id=m.node_id
  where m.kind in ('resource','pirate','boss') and greatest(n.chapter,r.chapter,coalesce((m.config->>'chapter')::int,0))<=ch
   and (((n.x-(p->>'x')::numeric)^2+(n.z-(p->>'z')::numeric)^2<=sight^2) or ((n.x-hx)::bigint^2+(n.z-hz)::bigint^2<=home_sight^2))),'[]'::jsonb),
 'others',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('home',o.home,'node',o.node_id,'name',os.state->>'name','school',os.state->>'school','hp',least(o.hp,ss.hp),'maxHp',ss.hp,'tier',o.tier,'status',o.status,'position',pos.v,'alliance',ga.tag,'hostile',a is not null and gm.alliance_id is not null and a<>gm.alliance_id) j
  from kv.map_fleets o join kv.authority_states os using(user_id) cross join lateral kv.tech_ship(o.tier,os.state,kv.tech_extras(o.user_id,t)) ss left join kv.map_members gm using(user_id) left join kv.map_alliances ga on ga.id=gm.alliance_id cross join lateral (select kv.map_position(o,t) v) pos
  where o.world_id=f.world_id and o.user_id<>p_user and (o.node_id<>o.home or o.status in ('travel','tow'))
  and (((pos.v->>'x')::numeric-(p->>'x')::numeric)^2+((pos.v->>'z')::numeric-(p->>'z')::numeric)^2<=sight^2
       or ((pos.v->>'x')::numeric-hx)^2+((pos.v->>'z')::numeric-hz)^2<=home_sight^2)
  order by o.home limit 60) x),'[]'::jsonb),
 'alliance', (select jsonb_build_object('tag',g.tag,'name',g.name,'role',m.role,'count',(select count(*) from kv.map_members mm where mm.alliance_id=g.id),
 'members',(select jsonb_agg(jsonb_build_object('home',cs.node_id,'name',st2.state->>'name','role',mm.role) order by mm.role,cs.node_id) from kv.map_members mm join kv.map_city_slots cs using(user_id) join kv.authority_states st2 using(user_id) where mm.alliance_id=g.id))
  from kv.map_members m join kv.map_alliances g on g.id=m.alliance_id where m.user_id=p_user),
 'alliances',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('tag',g.tag,'name',g.name,'count',(select count(*) from kv.map_members m where m.alliance_id=g.id)) j from kv.map_alliances g where g.world_id=f.world_id order by g.tag limit 100) x),'[]'::jsonb),
 'claims',coalesce((select jsonb_agg(jsonb_build_object('node',m.node_id,'radius',m.config->'radius','site',m.config->'site','owner',g.tag,'mine',c.owner=a)) from kv.map_targets m left join kv.map_claims c on c.world_id=f.world_id and c.node_id=m.node_id left join kv.map_alliances g on g.id=c.owner where m.kind='claim' and kv.map_allowed(m.node_id,ch)),'[]'::jsonb),
 'beacons',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'node',b.active_node,'owner',g.tag,'mine',b.owner=a,'candidates',bc.candidates,'voteUntil',b.vote_until,'towUntil',b.tow_until,'towTarget',b.tow_target,'voted',(select v.choice from kv.map_votes v where v.world_id=f.world_id and v.beacon_id=b.id and v.user_id=p_user))) from kv.map_beacons b join kv.map_beacon_catalog bc on bc.id=b.id left join kv.map_alliances g on g.id=b.owner where b.world_id=f.world_id and bc.chapter<=ch and kv.map_allowed(b.active_node,ch)),'[]'::jsonb),
 'capture',coalesce((select jsonb_agg(jsonb_build_object('node',c.node_id,'end',c.ends_ms,'scores',coalesce((select jsonb_object_agg(g.tag,(v.value)::bigint) from jsonb_each_text(c.scores) v join kv.map_alliances g on g.id=v.key::uuid),'{}'::jsonb))) from kv.map_capture c where c.world_id=f.world_id and kv.map_allowed(c.node_id,ch)),'[]'::jsonb),
 'shortcuts',coalesce((select jsonb_agg(jsonb_build_array(e.a,e.b,e.kind)) from kv.map_edges e join kv.map_beacons b on b.world_id=f.world_id and b.id||'|'||b.active_node=e.condition_id where e.condition='active_beacon_stop' and e.a<e.b and e.chapter<=ch and kv.map_allowed(e.a,ch) and kv.map_allowed(e.b,ch)),'[]'::jsonb)
 );
end $$;
create or replace function public.kv_map_play(p_user uuid,p_action text default null,p_id text default null,p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
<<play>>
declare home kv.map_city_slots;f kv.map_fleets;other kv.map_fleets;s jsonb;ch int;t bigint;count_req int;st kv.map_ship_stats;ost kv.map_ship_stats;
 req jsonb; previous kv.map_receipts;res jsonb:=jsonb_build_object('ok',true);cfg jsonb;target kv.map_targets;spawn kv.map_target_state;
 a uuid;oa uuid;guild kv.map_alliances;member kv.map_members;node text;path jsonb;duration bigint;q int;cost int;blocks int;metal int;loss int;dmg int;ret int;rounds int;hp int;ehp int;hit int;enemy_attack int;phase jsonb;
 beacon kv.map_beacons;bc kv.map_beacon_catalog; c kv.map_capture;rec record;action_args text[];n text;tag text;title text; mods jsonb; othermods jsonb; others jsonb;
begin
 if p_args is null or jsonb_typeof(p_args)<>'object' or pg_column_size(p_args)>2000 then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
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
 perform kv.tech_tick(p_user,t);mods:=kv.tech_extras(p_user,t);
 -- One dedicated expedition frigate unlocked by campaign, mirrors paid ship tier only at home.
 select * into st from kv.tech_ship((s->'ship'->>'tier')::int,s,mods);
 if not found then return jsonb_build_object('ok',false,'code','NO_SHIP');end if;
 insert into kv.map_fleets(user_id,world_id,home,node_id,tier,hp) values(p_user,home.world_id,home.node_id,home.node_id,st.tier,st.hp) on conflict do nothing;
 -- Process timed arrivals and harvests in server completion order, independent of who polls.
 for rec in select user_id from kv.map_fleets where world_id=home.world_id and status not in ('idle','capture') and until_ms<=t order by until_ms,user_id loop perform kv.map_settle(rec.user_id,t);end loop;
 perform kv.map_control_tick(home.world_id,t);
 perform kv.map_deposit(p_user);
 select * into f from kv.map_fleets where user_id=p_user for update;
 select state into s from kv.authority_states where user_id=p_user;
 if f.tier<st.tier and f.node_id=f.home and f.status='idle' and f.hp>0 then
  select * into ost from kv.tech_ship(f.tier,s,mods);
  update kv.map_fleets set tier=st.tier,hp=least(st.hp,f.hp+st.hp-ost.hp) where user_id=p_user returning * into f;
 end if;
 select * into st from kv.tech_ship(f.tier,s,mods);
 if f.hp>st.hp then update kv.map_fleets set hp=st.hp where user_id=p_user returning * into f;end if;
 select * into member from kv.map_members where user_id=p_user;a:=member.alliance_id;
 if p_action is null then return jsonb_build_object('ok',true,'live',kv.map_live(p_user,t));end if;
 req:=jsonb_build_object('action',p_action,'args',p_args);
 select * into previous from kv.map_receipts where user_id=p_user and id=p_id;
 if found then
  if previous.request<>req then return jsonb_build_object('ok',false,'code','ID_REUSED');end if;
  return previous.result||jsonb_build_object('repeat',true,'live',kv.map_live(p_user,t));
 end if;
 -- Game errors roll back only the requested action, not legitimate timed settlement.
 begin
  action_args:=case p_action when 'move' then array['node'] when 'attack_player' then array['home'] when 'alliance_create' then array['tag','name'] when 'alliance_join' then array['tag'] when 'alliance_promote' then array['home'] when 'alliance_transfer' then array['home'] when 'beacon_vote' then array['beacon','node'] when 'beacon_tow' then array['beacon'] when 'alliance_research' then array['tech'] when 'alliance_donate' then array['tech'] when 'season_research' then array['tech'] else array[]::text[] end;
  if (p_args-action_args)<>'{}'::jsonb or exists(select 1 from unnest(action_args) k where jsonb_typeof(p_args->k) is distinct from 'string') then perform kv.map_fail('BAD_REQUEST');end if;
  if p_action in ('move','return','gather','attack','repair','capture','beacon_tow') and (f.status<>'idle' or f.until_ms>t) then perform kv.map_fail('FLEET_BUSY');end if;
  if p_action in ('move','gather','attack','capture','beacon_tow','attack_player') and f.hp<=0 then perform kv.map_fail('REPAIR_REQUIRED');end if;
  if p_action in ('alliance_research','alliance_donate','season_research') then
   res:=kv.tech_command(p_user,t,p_action,p_args->>'tech',s);
  elsif p_action in ('move','return','beacon_tow') then
   node:=case when p_action='return' then f.home else p_args->>'node' end;
   if p_action='beacon_tow' then
    select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon' for update;
    if not found or a is null or beacon.owner is distinct from a or beacon.active_node<>f.node_id or beacon.tow_target is null or beacon.tow_until<t or beacon.towing is not null then perform kv.map_fail('NO_TOW');end if;
    node:=beacon.tow_target;
   end if;
   if node is null or length(node)>120 or not kv.map_allowed(node,ch) or node=f.node_id or exists(select 1 from kv.map_nodes where id=node and kind='city_slot' and id<>f.home) then perform kv.map_fail('BAD_TARGET');end if;
   path:=kv.map_route(f.world_id,f.node_id,node,ch,st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*case when p_action='beacon_tow' then .65*(1+kv.tech_bonus(s,mods,'tow_speed_bonus')) else 1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus') end,a);
   if path is null or jsonb_array_length(path)<2 then perform kv.map_fail('NO_ROUTE');end if;
   duration:=(path->-1->>'ms')::bigint;
   if p_action='beacon_tow' and t+duration>beacon.tow_until then perform kv.map_fail('TOW_TOO_LATE');end if;
   update kv.map_fleets set status=case when p_action='beacon_tow' then 'tow' else 'travel' end,started=t,until_ms=t+duration,path=play.path,payload=case when p_action='beacon_tow' then jsonb_build_object('beacon',beacon.id) else '{}' end,updated_at=clock_timestamp() where user_id=p_user;
   if p_action='beacon_tow' then update kv.map_beacons set towing=p_user where world_id=f.world_id and id=beacon.id;end if;
   res:=jsonb_build_object('ok',true,'code','DEPARTED','duration',duration);
  elsif p_action='gather' then
   select * into target from kv.map_targets where node_id=f.node_id and kind='resource';if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);q:=least(spawn.remaining,st.cargo-kv.map_cargo_sum(f.cargo));
   if q<=0 then perform kv.map_fail(case when spawn.remaining=0 then 'DEPLETED' else 'CARGO_FULL' end);end if;
   duration:=ceil(ceil(q::numeric/(cfg->>'batch')::int)*(cfg->>'tick')::int*1000*greatest(.25,1-kv.tech_bonus(s,mods,'gather_time_reduction')-kv.tech_bonus(s,mods,'gather_'||(cfg->>'resource')||'_reduction')))::bigint;
   update kv.map_fleets set status='gather',started=t,until_ms=t+duration,payload=jsonb_build_object('amount',q,'gen',spawn.generation),updated_at=clock_timestamp() where user_id=p_user;
   res:=jsonb_build_object('ok',true,'code','GATHERING','duration',duration,'amount',q);
  elsif p_action='attack' then
   select * into target from kv.map_targets where node_id=f.node_id and kind in ('pirate','boss');if not found then perform kv.map_fail('BAD_TARGET');end if;cfg:=target.config;
   if ch<(cfg->>'chapter')::int then perform kv.map_fail('MAP_LOCKED');end if;
   spawn:=kv.map_spawn(f.world_id,f.node_id,t);if spawn.remaining=0 then perform kv.map_fail('RESPAWNING');end if;
   hp:=f.hp;ehp:=spawn.remaining;hit:=0;rounds:=0;duration:=0;
   for i in 1..5 loop
    exit when hp<=0 or ehp<=0;
    enemy_attack:=(cfg->>'attack')::int;
    if target.kind='boss' then select value into phase from jsonb_array_elements(cfg->'phases') where ehp::numeric/(cfg->>'hp')::int<=(value->>'hp')::numeric order by (value->>'hp')::numeric limit 1;enemy_attack:=coalesce((phase->>'attack')::int,enemy_attack);end if;
    dmg:=least(ehp,kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,case when target.kind='boss' then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,(cfg->>'armor')::int));ret:=kv.map_damage(enemy_attack,floor(st.armor*(1+kv.tech_bonus(s,mods,'pve_armor_bonus')))::int);
    hp:=greatest(0,hp-ret);ehp:=ehp-dmg;hit:=hit+dmg;rounds:=rounds+1;
    duration:=duration+case when target.kind='boss' then greatest(st.shot_ms,coalesce((phase->>'cooldown')::int*1000,(cfg->>'shot')::int)) else greatest(st.shot_ms,(cfg->>'shot')::int) end;
   end loop;
   duration:=ceil(duration*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage) values(f.world_id,f.node_id,spawn.generation,p_user,hit) on conflict(world_id,node_id,generation,user_id) do update set damage=mc.damage+excluded.damage;
   update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(cfg->>'respawn')::int*1000 else 0 end where world_id=f.world_id and node_id=f.node_id;
   if ehp=0 then perform kv.map_award(f.world_id,f.node_id,spawn.generation,cfg);end if;
   if hp=0 then perform kv.map_rescue(p_user,t);else update kv.map_fleets set hp=play.hp,status='combat',started=t,until_ms=t+duration,payload='{}' where user_id=p_user;end if;
   res:=jsonb_build_object('ok',true,'code',case when ehp=0 then 'VICTORY' when hp=0 then 'DEFEAT' else 'SALVO' end,'damage',hit,'lost',f.hp-hp,'enemyHp',ehp,'rounds',rounds);
  elsif p_action='repair' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;
   blocks:=ceil((st.hp-f.hp)::numeric/100)::int;if blocks=0 then perform kv.map_fail('FULL_HP');end if;
   duration:=ceil(blocks*10000*greatest(.25,1-kv.tech_bonus(s,mods,'repair_time_reduction')))::bigint;cost:=ceil(blocks*5*(1-kv.tech_bonus(s,mods,'repair_cost_reduction')))::int;metal:=(s->'w'->>'metal')::int;q:=greatest(0,cost-metal);
   if q>f.emergency_metal then perform kv.map_fail('NOT_ENOUGH_METAL');end if;
   update kv.authority_states set state=jsonb_set(s,'{w,metal}',to_jsonb(metal-(cost-q))),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
   update kv.map_fleets set emergency_metal=emergency_metal-q,status='repair',started=t,until_ms=t+duration,payload='{}' where user_id=p_user;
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
   if f.status in ('capture','tow') then perform kv.map_fail('FLEET_BUSY');end if;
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
   update kv.map_fleets set status='capture',started=t,until_ms=0,payload='{}' where user_id=p_user;
   res:=jsonb_build_object('ok',true,'code','CAPTURING');
  elsif p_action='capture_leave' then
   if f.status<>'capture' then perform kv.map_fail('BAD_STATE');end if;
   update kv.map_fleets set status='idle',started=0,payload='{}' where user_id=p_user;res:=jsonb_build_object('ok',true,'code','CAPTURE_LEFT');
  elsif p_action='attack_player' then
   if ch<6 or a is null or f.status not in ('idle','capture') or f.until_ms>t then perform kv.map_fail('PVP_LOCKED');end if;
   if not exists(select 1 from kv.map_capture where world_id=f.world_id and node_id=f.node_id) then perform kv.map_fail('SAFE_ZONE');end if;
   select o.* into other from kv.map_fleets o where o.world_id=f.world_id and o.home=p_args->>'home' and o.node_id=f.node_id and o.user_id<>p_user and o.hp>0 and o.status in ('idle','capture') and o.until_ms<=t for update;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
   select alliance_id into oa from kv.map_members where user_id=other.user_id;if oa is null or oa=a then perform kv.map_fail('FRIENDLY');end if;
   select state into others from kv.authority_states where user_id=other.user_id;othermods:=kv.tech_extras(other.user_id,t);select * into ost from kv.tech_ship(other.tier,others,othermods);hp:=least(f.hp,st.hp);ehp:=least(other.hp,ost.hp);rounds:=0;
   for i in 1..5 loop exit when hp<=0 or ehp<=0;hp:=greatest(0,hp-kv.map_damage(floor(ost.attack*(1+kv.tech_bonus(others,othermods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(s,mods,'pvp_armor_bonus')))::int));ehp:=greatest(0,ehp-kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,'pvp_attack_bonus')))::int,floor(ost.armor*(1+kv.tech_bonus(others,othermods,'pvp_armor_bonus')))::int));rounds:=rounds+1;end loop;
   duration:=ceil(rounds*greatest(st.shot_ms,ost.shot_ms)*greatest(.25,1-kv.tech_bonus(s,mods,'combat_recovery_reduction')))::bigint;
   if hp=0 then perform kv.map_rescue(p_user,t);else update kv.map_fleets set hp=play.hp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=p_user;end if;
   if ehp=0 then perform kv.map_rescue(other.user_id,t);else update kv.map_fleets set hp=ehp,status=case when status='capture' then 'capture' else 'combat' end,until_ms=t+duration,started=t where user_id=other.user_id;end if;
   res:=jsonb_build_object('ok',true,'code','PVP_SALVO','damage',other.hp-ehp,'lost',f.hp-hp,'rounds',rounds);
  elsif p_action='beacon_vote' then
   select * into beacon from kv.map_beacons where world_id=f.world_id and id=p_args->>'beacon';
   if not found or beacon.owner is distinct from a or a is null or beacon.vote_until is null or beacon.vote_until<=t then perform kv.map_fail('NO_VOTE');end if;
   select * into bc from kv.map_beacon_catalog where id=beacon.id;
   if not(p_args->>'node'=any(bc.candidates)) or not kv.map_allowed(p_args->>'node',ch) then perform kv.map_fail('BAD_TARGET');end if;
   insert into kv.map_votes(world_id,beacon_id,user_id,choice) values(f.world_id,beacon.id,p_user,p_args->>'node') on conflict(world_id,beacon_id,user_id) do update set choice=excluded.choice;
   res:=jsonb_build_object('ok',true,'code','VOTED');
  elsif p_action='unload' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;perform kv.map_deposit(p_user);
  else perform kv.map_fail('BAD_REQUEST');
  end if;
 exception when no_data_found then res:=jsonb_build_object('ok',false,'code',SQLERRM);
 end;
 insert into kv.map_receipts(user_id,id,request,result) values(p_user,p_id,req,res);
 -- Durable map command receipts; no time-based replay window during early access.
 return res||jsonb_build_object('live',kv.map_live(p_user,t));
end $$;

do $$ declare x record;begin
 for x in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='kv' and (p.proname like 'tech\_%' escape '\' or p.proname in ('city_bonus','city_ship')) loop
  execute 'revoke all on function '||x.sig||' from public,anon,authenticated';
  execute 'grant execute on function '||x.sig||' to service_role';
 end loop;
end $$;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
