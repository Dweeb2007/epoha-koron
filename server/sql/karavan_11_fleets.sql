-- Stage 4: fleet slots, captains/crews, rallies, escrow trade, interworld front.
begin;
-- Stage 4: extend existing expedition fleets without changing any original save or fleet.
alter table kv.map_fleets add column if not exists fleet_no int not null default 1 check(fleet_no between 1 and 3);
-- No foreign keys referenced the old single-column primary key. Existing rows become fleet 1.
alter table kv.map_fleets drop constraint map_fleets_pkey;
alter table kv.map_fleets add primary key(user_id,fleet_no);
alter table kv.map_fleets drop constraint map_fleets_status_check;
alter table kv.map_fleets add constraint map_fleets_status_check check(status in ('idle','travel','gather','combat','repair','rescued','capture','tow','building','upgrading','trade','contract','season'));
alter table kv.map_fleets add column captain_id text;
alter table kv.map_fleets add column crew_kind text not null default 'deck' check(crew_kind in ('deck','marines','navigator','engineers','traders'));
alter table kv.map_fleets add column crew_level int not null default 1 check(crew_level between 1 and 5);
create unique index map_fleet_captain_unique on kv.map_fleets(user_id,captain_id) where captain_id is not null;
create table kv.s4_captain_catalog(id text primary key,name text not null,role text not null,chapter int not null,bonus text not null,price int not null);
insert into kv.s4_captain_catalog values
('nika','Ника Вейл','Штурман',1,'speed',100),('bram','Брам Рук','Буксирщик',3,'cargo',130),
('iva','Ива Рен','Механик',4,'armor',150),('tikhon','Тихон Лис','Судовой врач',2,'hp',120),
('klim','Клим','Резчик',5,'attack',170),('mira','Мира','Радистка',10,'speed',200);
create table kv.s4_captains(user_id uuid not null references auth.users(id) on delete cascade,id text not null references kv.s4_captain_catalog(id),xp int not null default 0 check(xp between 0 and 43500),primary key(user_id,id));
alter table kv.map_fleets add foreign key(user_id,captain_id) references kv.s4_captains(user_id,id);
create table kv.s4_rallies(id uuid primary key default gen_random_uuid(),world_id text not null references kv.map_worlds(id),alliance_id uuid not null references kv.map_alliances(id) on delete cascade,
 leader uuid not null references auth.users(id) on delete cascade,leader_fleet int not null,stage text not null references kv.map_nodes(id),target text not null references kv.map_nodes(id),
 status text not null default 'forming' check(status in ('forming','march','battle','finished','cancelled')),created bigint not null,deadline bigint not null);
create index s4_rallies_alliance on kv.s4_rallies(alliance_id,status);
create table kv.s4_rally_members(rally_id uuid not null references kv.s4_rallies(id) on delete cascade,user_id uuid not null,fleet_no int not null,
 primary key(rally_id,user_id),unique(user_id,fleet_no),foreign key(user_id,fleet_no) references kv.map_fleets(user_id,fleet_no) on delete cascade);
create table kv.s4_trade(id uuid primary key default gen_random_uuid(),world_id text not null references kv.map_worlds(id),seller uuid not null references auth.users(id) on delete cascade,seller_home text not null references kv.map_nodes(id),
 alliance_id uuid references kv.map_alliances(id) on delete set null,scope text not null check(scope in ('world','alliance')),give_res text not null check(give_res in ('wood','metal','crystal')),give_qty int not null check(give_qty between 1 and 5000),
 ask_res text not null check(ask_res in ('wood','metal','crystal')),ask_qty int not null check(ask_qty between 1 and 5000),buyer uuid references auth.users(id) on delete set null,buyer_fleet int,
 status text not null default 'open' check(status in ('open','transit','complete','cancelled')),created bigint not null,eta bigint,check(give_res<>ask_res));
create index s4_trade_world on kv.s4_trade(world_id,status,created);
create index s4_trade_seller on kv.s4_trade(seller,status);
create index s4_trade_buyer on kv.s4_trade(buyer,status);
-- Escrow payout ledger; only the receiving player's own transaction changes their authority wallet.
create table kv.s4_trade_credit(user_id uuid not null references auth.users(id) on delete cascade,resource text not null check(resource in ('wood','metal','crystal')),amount bigint not null check(amount>=0),primary key(user_id,resource));
-- Six cross-world ports with shared 28-day standings, independent of persistent home territory.
create table kv.s4_season_sites(id text primary key,name text not null,weight int not null);
insert into kv.s4_season_sites values ('north','Северный маяк',1),('east','Восточная верфь',1),('south','Южный причал',1),('west','Западный форт',1),('cloud','Облачный порт',2),('crown','Сердце небес',3);
create table kv.s4_season_clock(season_no bigint not null,site text not null references kv.s4_season_sites(id),last_ms bigint not null,primary key(season_no,site));
create table kv.s4_season_scores(season_no bigint not null,site text not null references kv.s4_season_sites(id),world_id text not null references kv.map_worlds(id),score bigint not null default 0 check(score>=0),primary key(season_no,site,world_id));
create table kv.s4_season_personal(season_no bigint not null,user_id uuid not null references auth.users(id) on delete cascade,world_id text not null references kv.map_worlds(id),
 score bigint not null default 0,damage bigint not null default 0,claimed boolean not null default false,primary key(season_no,user_id));
create index s4_season_personal_world on kv.s4_season_personal(season_no,world_id);
create table kv.s4_season_deploy(id uuid not null unique default gen_random_uuid(),user_id uuid not null,fleet_no int not null,season_no bigint not null,site text not null references kv.s4_season_sites(id),
 world_id text not null references kv.map_worlds(id),arrival_ms bigint not null,leave_ms bigint,return_ms bigint,hp int not null check(hp>=0),max_hp int not null,attack int not null,armor int not null,cooldown bigint not null default 0,
 primary key(user_id,fleet_no),foreign key(user_id,fleet_no) references kv.map_fleets(user_id,fleet_no) on delete cascade);
create index s4_season_deploy_site on kv.s4_season_deploy(season_no,site,arrival_ms);
do $$ declare k text;begin foreach k in array array['s4_captain_catalog','s4_captains','s4_rallies','s4_rally_members','s4_trade','s4_trade_credit','s4_season_sites','s4_season_clock','s4_season_scores','s4_season_personal','s4_season_deploy'] loop
 execute format('alter table kv.%I enable row level security',k);
 execute format('revoke all on table kv.%I from public,anon,authenticated',k);
 execute format('grant select,insert,update,delete on table kv.%I to service_role',k);
end loop;end $$;
-- Attribute prizes to the participating ship; a second idle ship cannot unload another ship's rewards.
alter table kv.map_contrib add column fleet_no int not null default 1 check(fleet_no between 1 and 3);
alter table kv.map_contrib drop constraint map_contrib_pkey;
alter table kv.map_contrib add primary key(world_id,node_id,generation,user_id,fleet_no);
alter table kv.map_prizes add column fleet_no int not null default 1 check(fleet_no between 1 and 3);
alter table kv.map_prizes drop constraint map_prizes_pkey;
alter table kv.map_prizes add primary key(world_id,node_id,generation,user_id,fleet_no);
create index map_prizes_fleet_balance on kv.map_prizes(user_id,fleet_no) where wood+metal+crystal+xp>0;

create table kv.s4_contract_catalog(id text primary key,name text not null,item text not null,qty int not null,tier int not null,hall int not null,chapter int not null,wood int not null,metal int not null,crystal int not null,xp int not null);
insert into kv.s4_contract_catalog values
('alliance_contract_postal_t1','Доставка: Доставить почту','mail_crate',2,1,1,6,45,20,0,15),
('alliance_contract_postal_t2','Доставка: Доставить почту','mail_crate',4,2,2,6,90,40,0,30),
('alliance_contract_postal_t3','Доставка: Доставить почту','mail_crate',6,3,3,6,135,60,1,45),
('alliance_contract_postal_t4','Доставка: Доставить почту','mail_crate',8,4,4,6,180,80,1,60),
('alliance_contract_postal_t5','Доставка: Доставить почту','mail_crate',10,5,5,6,225,100,1,75),
('alliance_contract_food_t1','Доставка: Провизия','food_crate',2,1,1,6,55,10,0,15),
('alliance_contract_food_t2','Доставка: Провизия','food_crate',4,2,2,6,110,20,0,30),
('alliance_contract_food_t3','Доставка: Провизия','food_crate',6,3,3,6,165,30,1,45),
('alliance_contract_food_t4','Доставка: Провизия','food_crate',8,4,4,6,220,40,1,60),
('alliance_contract_food_t5','Доставка: Провизия','food_crate',10,5,5,6,275,50,1,75),
('alliance_contract_bread_t1','Доставка: Хлеб','bread_basket',2,1,1,13,115,80,4,15),
('alliance_contract_bread_t2','Доставка: Хлеб','bread_basket',4,2,2,13,230,160,8,30),
('alliance_contract_bread_t3','Доставка: Хлеб','bread_basket',6,3,3,13,345,240,13,45),
('alliance_contract_bread_t4','Доставка: Хлеб','bread_basket',8,4,4,13,460,320,17,60),
('alliance_contract_bread_t5','Доставка: Хлеб','bread_basket',10,5,5,13,575,400,21,75),
('alliance_contract_medicine_t1','Доставка: Лекарства','medicine_box',2,1,1,6,75,40,0,15),
('alliance_contract_medicine_t2','Доставка: Лекарства','medicine_box',4,2,2,6,150,80,0,30),
('alliance_contract_medicine_t3','Доставка: Лекарства','medicine_box',6,3,3,6,225,120,1,45),
('alliance_contract_medicine_t4','Доставка: Лекарства','medicine_box',8,4,4,6,300,160,1,60),
('alliance_contract_medicine_t5','Доставка: Лекарства','medicine_box',10,5,5,6,375,200,1,75),
('alliance_contract_tools_t1','Доставка: Припасы','supply_crate',2,1,1,6,75,40,0,15),
('alliance_contract_tools_t2','Доставка: Припасы','supply_crate',4,2,2,6,150,80,0,30),
('alliance_contract_tools_t3','Доставка: Припасы','supply_crate',6,3,3,6,225,120,1,45),
('alliance_contract_tools_t4','Доставка: Припасы','supply_crate',8,4,4,6,300,160,1,60),
('alliance_contract_tools_t5','Доставка: Припасы','supply_crate',10,5,5,6,375,200,1,75),
('alliance_contract_fuel_t1','Доставка: Бочки топлива','fuel_drum',2,1,1,7,115,80,4,15),
('alliance_contract_fuel_t2','Доставка: Бочки топлива','fuel_drum',4,2,2,7,230,160,8,30),
('alliance_contract_fuel_t3','Доставка: Бочки топлива','fuel_drum',6,3,3,7,345,240,13,45),
('alliance_contract_fuel_t4','Доставка: Бочки топлива','fuel_drum',8,4,4,7,460,320,17,60),
('alliance_contract_fuel_t5','Доставка: Бочки топлива','fuel_drum',10,5,5,7,575,400,21,75),
('alliance_contract_windfuel_t1','Доставка: Ветровое топливо','wind_fuel',2,1,1,13,115,80,4,15),
('alliance_contract_windfuel_t2','Доставка: Ветровое топливо','wind_fuel',4,2,2,13,230,160,8,30),
('alliance_contract_windfuel_t3','Доставка: Ветровое топливо','wind_fuel',6,3,3,13,345,240,13,45),
('alliance_contract_windfuel_t4','Доставка: Ветровое топливо','wind_fuel',8,4,4,13,460,320,17,60),
('alliance_contract_windfuel_t5','Доставка: Ветровое топливо','wind_fuel',10,5,5,13,575,400,21,75),
('alliance_contract_water_t1','Доставка: Вода','water_flask',2,1,1,6,45,20,0,15),
('alliance_contract_water_t2','Доставка: Вода','water_flask',4,2,2,6,90,40,0,30),
('alliance_contract_water_t3','Доставка: Вода','water_flask',6,3,3,6,135,60,1,45),
('alliance_contract_water_t4','Доставка: Вода','water_flask',8,4,4,6,180,80,1,60),
('alliance_contract_water_t5','Доставка: Вода','water_flask',10,5,5,6,225,100,1,75),
('alliance_contract_salt_t1','Доставка: Соль','salt_sack',2,1,1,8,45,20,0,15),
('alliance_contract_salt_t2','Доставка: Соль','salt_sack',4,2,2,8,90,40,0,30),
('alliance_contract_salt_t3','Доставка: Соль','salt_sack',6,3,3,8,135,60,1,45),
('alliance_contract_salt_t4','Доставка: Соль','salt_sack',8,4,4,8,180,80,1,60),
('alliance_contract_salt_t5','Доставка: Соль','salt_sack',10,5,5,8,225,100,1,75),
('alliance_contract_seed_t1','Доставка: Семена','seed_pouch',2,1,1,6,45,20,0,15),
('alliance_contract_seed_t2','Доставка: Семена','seed_pouch',4,2,2,6,90,40,0,30),
('alliance_contract_seed_t3','Доставка: Семена','seed_pouch',6,3,3,6,135,60,1,45),
('alliance_contract_seed_t4','Доставка: Семена','seed_pouch',8,4,4,6,180,80,1,60),
('alliance_contract_seed_t5','Доставка: Семена','seed_pouch',10,5,5,6,225,100,1,75);
create table kv.s4_contract_jobs(id uuid primary key default gen_random_uuid(),world_id text not null references kv.map_worlds(id),alliance_id uuid references kv.map_alliances(id) on delete set null,user_id uuid not null references auth.users(id) on delete cascade,fleet_no int not null,contract_id text not null references kv.s4_contract_catalog(id),day_no bigint not null,first_stop text not null references kv.map_nodes(id),second_stop text not null references kv.map_nodes(id),eta bigint not null,status text not null default 'transit' check(status in ('transit','complete')),xp_paid boolean not null default false,unique(alliance_id,contract_id,day_no));
create index s4_contract_jobs_owner on kv.s4_contract_jobs(user_id,status);
create index s4_contract_jobs_alliance on kv.s4_contract_jobs(alliance_id,day_no);
alter table kv.s4_contract_catalog enable row level security;
alter table kv.s4_contract_jobs enable row level security;
revoke all on kv.s4_contract_catalog,kv.s4_contract_jobs from public,anon,authenticated;
grant select,insert,update,delete on kv.s4_contract_catalog,kv.s4_contract_jobs to service_role;

create or replace function kv.map_position(f kv.map_fleets,t bigint) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare a jsonb;b jsonb; i int; q numeric; n record;elapsed bigint:=greatest(0,t-f.started);
begin
 if f.status in ('travel','tow','rescued','trade','contract') and jsonb_array_length(f.path)>1 then
  for i in 1..jsonb_array_length(f.path)-1 loop
   a:=f.path->(i-1);b:=f.path->i;
   if elapsed<=(b->>'ms')::bigint or i=jsonb_array_length(f.path)-1 then
    q:=greatest(0,least(1,(elapsed-(a->>'ms')::bigint)::numeric/greatest(1,(b->>'ms')::bigint-(a->>'ms')::bigint)));
    return jsonb_build_object('x',(a->>'x')::numeric+q*((b->>'x')::numeric-(a->>'x')::numeric),'z',(a->>'z')::numeric+q*((b->>'z')::numeric-(a->>'z')::numeric));
   end if;
  end loop;
 end if;
 select x,z into n from kv.map_nodes where id=f.node_id;return jsonb_build_object('x',n.x,'z',n.z);
end $$;
create or replace function kv.map_award(p_world text,p_node text,p_gen int,cfg jsonb) returns void language sql security invoker set search_path='' as $$
 with base as (select user_id,fleet_no,damage,sum(damage) over() total from kv.map_contrib where world_id=p_world and node_id=p_node and generation=p_gen),
 parts as (select user_id,fleet_no,k,((cfg->'reward'->>k)::bigint*damage/total)::int n,mod((cfg->'reward'->>k)::bigint*damage,total) rem,(cfg->'reward'->>k)::int pool from base cross join unnest(array['wood','metal','crystal','xp']) k),
 ranked as (select *,sum(n) over(partition by k) used,row_number() over(partition by k order by rem desc,user_id,fleet_no) rn from parts),
 values1 as (select user_id,fleet_no,k,n+case when rn<=pool-used then 1 else 0 end v from ranked)
 insert into kv.map_prizes(world_id,node_id,generation,user_id,fleet_no,wood,metal,crystal,xp)
 select p_world,p_node,p_gen,user_id,fleet_no,max(v) filter(where k='wood'),max(v) filter(where k='metal'),max(v) filter(where k='crystal'),max(v) filter(where k='xp') from values1 group by user_id,fleet_no on conflict do nothing
$$;
-- Authoritative stage-4 balance; three fleet slots and six 30-level captains match the original catalogue.
create or replace function kv.s4_slots(s jsonb) returns int language sql immutable security invoker set search_path='' as $$
 select case when coalesce((s->'b'->>'hall')::int,0)>=5 and coalesce((s->'b'->>'command')::int,0)>=3 then 3
 when coalesce((s->'b'->>'hall')::int,0)>=3 and coalesce((s->'b'->>'command')::int,0)>=1 then 2 else 1 end
$$;
create or replace function kv.s4_caplevel(x int) returns int language sql immutable security invoker set search_path='' as $$
 select least(30, floor((1+sqrt(1+8*greatest(0,x)::numeric/100))/2)::int)
$$;
create or replace function kv.s4_story_captains(p_user uuid,s jsonb) returns void language sql security invoker set search_path='' as $$
 insert into kv.s4_captains(user_id,id) select p_user,c.id from kv.s4_captain_catalog c where (s->>'chapter')::int>=c.chapter and coalesce(s->'crew','[]'::jsonb)?c.id on conflict do nothing
$$;
create or replace function kv.s4_captain_xp(p_user uuid,p_fleet int,n int) returns void language sql security invoker set search_path='' as $$
 update kv.s4_captains c set xp=least(43500,c.xp+greatest(0,n)) from kv.map_fleets f where f.user_id=p_user and f.fleet_no=p_fleet and c.user_id=f.user_id and c.id=f.captain_id
$$;
create or replace function kv.s4_ship(p_user uuid,p_fleet int,p_tier int,s jsonb,x jsonb) returns kv.map_ship_stats language plpgsql stable security invoker set search_path='' as $$
declare st kv.map_ship_stats;f kv.map_fleets;skill text;lv int;v numeric;crew numeric;
begin
 st:=kv.tech_ship(p_tier,s,x);
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;
 if not found then return st;end if;
 select cat.bonus,kv.s4_caplevel(c.xp) into skill,lv from kv.s4_captains c join kv.s4_captain_catalog cat using(id) where c.user_id=p_user and c.id=f.captain_id;
 v:=case when lv is not null then .025+.004*lv else 0 end;
 crew:=.025*f.crew_level;
 st.hp:=floor(st.hp*(1+case when skill='hp' then v else 0 end+case when f.crew_kind='engineers' then crew else 0 end))::int;
 st.attack:=floor(st.attack*(1+case when skill='attack' then v else 0 end+case when f.crew_kind='marines' then crew else 0 end))::int;
 st.armor:=floor(st.armor*(1+case when skill='armor' then v else 0 end+case when f.crew_kind='engineers' then crew else 0 end))::int;
 st.speed:=floor(st.speed*(1+case when skill='speed' then v else 0 end+case when f.crew_kind='navigator' then crew else 0 end))::int;
 st.cargo:=floor(st.cargo*(1+case when skill='cargo' then v else 0 end+case when f.crew_kind='traders' then crew else 0 end))::int;
 return st;
end $$;
create or replace function kv.s4_fleet_json(f kv.map_fleets,t bigint,s jsonb,x jsonb) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare st kv.map_ship_stats;health int;
begin
 st:=kv.s4_ship(f.user_id,f.fleet_no,f.tier,s,x);
 health:=f.hp;if f.status='season' then select hp into health from kv.s4_season_deploy where user_id=f.user_id and fleet_no=f.fleet_no;health:=coalesce(health,f.hp);end if;
 return jsonb_build_object('no',f.fleet_no,'home',f.home,'node',f.node_id,'tier',f.tier,'hp',least(health,st.hp),'maxHp',st.hp,'attack',st.attack,'armor',st.armor,
 'speed',st.speed*(1+kv.tech_bonus(s,x,'base_speed_bonus'))*(1+kv.tech_bonus(s,x,'peaceful_route_speed_bonus')),'capacity',st.cargo,
 'cargo',f.cargo,'status',f.status,'start',f.started,'until',f.until_ms,'path',f.path,'position',kv.map_position(f,t),'emergency',f.emergency_metal,'captain',f.captain_id,'crew',f.crew_kind,'crewLevel',f.crew_level);
end $$;
-- Debit only the locked caller. All resource amounts are calculated or validated on server.
create or replace function kv.s4_pay(p_user uuid,s jsonb,wood int,metal int,crystal int) returns void language plpgsql security invoker set search_path='' as $$
declare w jsonb:=s->'w';
begin
 if least(wood,metal,crystal)<0 or (w->>'wood')::int<wood or (w->>'metal')::int<metal or (w->>'crystal')::int<crystal then perform kv.map_fail('NOT_ENOUGH_RESOURCES');end if;
 update kv.authority_states set state=jsonb_set(s,'{w}',jsonb_build_object('wood',(w->>'wood')::int-wood,'metal',(w->>'metal')::int-metal,'crystal',(w->>'crystal')::int-crystal)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
end $$;
create or replace function kv.s4_credit(p_user uuid,r text,n int) returns void language sql security invoker set search_path='' as $$
 insert into kv.s4_trade_credit as c values(p_user,r,n) on conflict(user_id,resource) do update set amount=c.amount+excluded.amount
$$;
create or replace function kv.s4_credit_deposit(p_user uuid) returns void language plpgsql security invoker set search_path='' as $$
declare s jsonb;w jsonb;r record;n int;changed boolean:=false;
begin
 select state into s from kv.authority_states where user_id=p_user;w:=s->'w';
 for r in select * from kv.s4_trade_credit where user_id=p_user and amount>0 order by resource for update loop
  n:=greatest(0,least(r.amount,kv.city_cap(s,r.resource)-(w->>r.resource)::int));
  if n>0 then update kv.s4_trade_credit set amount=amount-n where user_id=p_user and resource=r.resource;
    w:=jsonb_set(w,array[r.resource],to_jsonb((w->>r.resource)::int+n));changed:=true;end if;
 end loop;
 if changed then update kv.authority_states set state=jsonb_set(s,'{w}',w),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
create or replace function kv.s4_trade_settle(f kv.map_fleets,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare o kv.s4_trade;
begin
 select * into o from kv.s4_trade where id=(f.payload->>'offer')::uuid and buyer=f.user_id and buyer_fleet=f.fleet_no and status='transit' for update;
 if found then
  perform kv.s4_credit(o.seller,o.ask_res,o.ask_qty);perform kv.s4_credit(o.buyer,o.give_res,o.give_qty);
  perform kv.s4_captain_xp(f.user_id,f.fleet_no,greatest(5,(o.give_qty+o.ask_qty)/5));
  perform kv.tech_earn(f.user_id,t,1+(o.give_qty+o.ask_qty)/100);
  update kv.s4_trade set status='complete' where id=o.id;
 end if;
 update kv.map_fleets set status='idle',node_id=home,path='[]',started=0,until_ms=0,payload='{}' where user_id=f.user_id and fleet_no=f.fleet_no;
end $$;
create or replace function kv.s4_rally_tick(p_world text,t bigint) returns void language plpgsql security invoker set search_path='' as $$
begin
 update kv.s4_rallies r set status='cancelled' where r.world_id=p_world and r.status='forming' and (r.deadline<=t or not exists(select 1 from kv.map_members m where m.user_id=r.leader and m.alliance_id=r.alliance_id));
 delete from kv.s4_rally_members m using kv.s4_rallies r where m.rally_id=r.id and r.world_id=p_world and (r.status in ('finished','cancelled') or not exists(select 1 from kv.map_members a where a.user_id=m.user_id and a.alliance_id=r.alliance_id));
 update kv.s4_rallies r set status='battle' where r.world_id=p_world and r.status='march' and exists(select 1 from kv.s4_rally_members m where m.rally_id=r.id)
  and not exists(select 1 from kv.s4_rally_members m join kv.map_fleets f using(user_id,fleet_no) where m.rally_id=r.id and f.status='travel');
 update kv.s4_rallies r set status='finished' where r.world_id=p_world and r.status in ('march','battle') and (r.deadline<=t or (r.status='battle' and not exists(select 1 from kv.s4_rally_members m join kv.map_fleets f using(user_id,fleet_no) where m.rally_id=r.id and f.hp>0 and f.node_id=r.target and f.status in ('idle','combat','capture'))));
 delete from kv.s4_rally_members m using kv.s4_rallies r where m.rally_id=r.id and r.world_id=p_world and r.status in ('finished','cancelled');
end $$;

-- A single cross-world contest lock protects event ledgers, not other worlds' authority wallets/fleet rows.
-- Every arrival, retreat, and shot settles elapsed uncontested intervals first.
create or replace function kv.s4_season_tick(t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare sn bigint;deadline bigint;site_rec record;at_ms bigint;stop_ms bigint;cut bigint;side text;sides int;gain bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended('kv_s4_season',0));
 for sn in select distinct n from (select season_no n from kv.s4_season_deploy union select kv.tech_season_no(t)) q order by n loop
  deadline:=1798588800000+sn*2419200000;stop_ms:=least(t,deadline);
  for site_rec in select * from kv.s4_season_sites order by id loop
   insert into kv.s4_season_clock values(sn,site_rec.id,stop_ms) on conflict do nothing;
   select last_ms into at_ms from kv.s4_season_clock where season_no=sn and kv.s4_season_clock.site=site_rec.id;
   while at_ms<stop_ms loop
    select least(stop_ms,coalesce(min(v),stop_ms)) into cut from (
      select arrival_ms v from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.arrival_ms>at_ms and d.arrival_ms<stop_ms
      union all select leave_ms from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.leave_ms>at_ms and d.leave_ms<stop_ms
    ) q;
    select count(distinct world_id),min(world_id) into sides,side from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.arrival_ms<=at_ms and coalesce(d.leave_ms,deadline)>at_ms and d.hp>0;
    if sides=1 then
      gain:=(cut-at_ms)*site_rec.weight;
      insert into kv.s4_season_scores as z values(sn,site_rec.id,side,gain) on conflict(season_no,site,world_id) do update set score=z.score+excluded.score;
      insert into kv.s4_season_personal as z(season_no,user_id,world_id,score)
       select distinct sn,d.user_id,d.world_id,gain from kv.s4_season_deploy d where d.season_no=sn and d.site=site_rec.id and d.world_id=side and d.arrival_ms<=at_ms and coalesce(d.leave_ms,deadline)>at_ms and d.hp>0
       on conflict(season_no,user_id) do update set score=z.score+excluded.score;
    end if;
    at_ms:=cut;
   end loop;
   update kv.s4_season_clock set last_ms=greatest(last_ms,stop_ms) where season_no=sn and kv.s4_season_clock.site=site_rec.id and last_ms<stop_ms;
  end loop;
 end loop;
end $$;
create or replace function kv.s4_season_settle(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare d kv.s4_season_deploy;
begin
 -- Caller has home-world lock and user's authority lock. No enemy fleet row is touched.
 perform kv.s4_season_tick(t);
 for d in select * from kv.s4_season_deploy where user_id=p_user and (return_ms<=t or season_no<kv.tech_season_no(t)) for update loop
  update kv.map_fleets set status='idle',hp=d.hp,node_id=home,started=0,until_ms=0,path='[]',payload='{}' where user_id=p_user and fleet_no=d.fleet_no and status='season';
  delete from kv.s4_season_deploy where id=d.id;
 end loop;
end $$;
create or replace function kv.s4_season_command(p_user uuid,p_fleet int,t bigint,p_action text,p_args jsonb,s jsonb,f kv.map_fleets) returns jsonb language plpgsql security invoker set search_path='' as $$
declare sn bigint:=kv.tech_season_no(t);d kv.s4_season_deploy;op kv.s4_season_deploy;st kv.map_ship_stats;data kv.s4_season_personal;hit int;lost int;claim_no bigint;prize int;
begin
 perform kv.s4_season_tick(t);
 if p_action='front_claim' then
  if (p_args->>'cycle')!~'^[0-9]{1,7}$' then perform kv.map_fail('BAD_REQUEST');end if;
  claim_no:=(p_args->>'cycle')::bigint;
  if claim_no not between greatest(1,sn-1) and sn then perform kv.map_fail('FRONT_REWARD');end if;
  select * into data from kv.s4_season_personal where season_no=claim_no and user_id=p_user for update;
  if not found or data.claimed or (data.score<60000 and data.damage<100) then perform kv.map_fail('FRONT_REWARD');end if;
  prize:=least(500,20+floor(data.score/60000)::bigint+data.damage/100)::int;
  update kv.s4_season_personal set claimed=true where season_no=claim_no and user_id=p_user;
  perform kv.tech_earn(p_user,t,prize);perform kv.s4_credit(p_user,'wood',prize*5);perform kv.s4_credit(p_user,'metal',prize*3);
  return jsonb_build_object('ok',true,'code','FRONT_REWARDED','points',prize);
 end if;
 if p_action='front_deploy' then
  if (s->>'chapter')::int<6 or coalesce((s->'b'->>'command')::int,0)<1 then perform kv.map_fail('FRONT_LOCKED');end if;
  if f.node_id<>f.home or f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('AT_HOME_REQUIRED');end if;
  if not exists(select 1 from kv.s4_season_sites where id=p_args->>'site') then perform kv.map_fail('BAD_TARGET');end if;
  if t+80000>=kv.tech_season_end(t) then perform kv.map_fail('TECH_SEASON_END');end if;
  st:=kv.s4_ship(p_user,p_fleet,f.tier,s,kv.tech_extras(p_user,t));
  insert into kv.s4_season_deploy(user_id,fleet_no,season_no,site,world_id,arrival_ms,hp,max_hp,attack,armor)
   values(p_user,p_fleet,sn,p_args->>'site',f.world_id,t+30000,least(f.hp,st.hp),st.hp,st.attack,st.armor);
  update kv.map_fleets set status='season',started=t,until_ms=t+30000,path='[]',payload='{}' where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','FRONT_DEPLOYED','duration',30000);
 end if;
 select * into d from kv.s4_season_deploy where user_id=p_user and fleet_no=p_fleet and season_no=sn for update;
 if not found or d.leave_ms is not null or f.status<>'season' then perform kv.map_fail('FRONT_NOT_DEPLOYED');end if;
 if p_action='front_return' then
  update kv.s4_season_deploy set leave_ms=t,return_ms=t+30000 where id=d.id;
  update kv.map_fleets set until_ms=t+30000 where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','FRONT_RETURNING','duration',30000);
 end if;
 if p_action='front_attack' then
  if d.arrival_ms>t or d.hp<=0 or d.cooldown>t then perform kv.map_fail('FLEET_BUSY');end if;
  if (p_args->>'enemy')!~'^[0-9a-fA-F-]{36}$' then perform kv.map_fail('BAD_TARGET');end if;
  select * into op from kv.s4_season_deploy where id::text=p_args->>'enemy' and season_no=sn and site=d.site and world_id<>d.world_id and arrival_ms<=t and leave_ms is null and hp>0 and cooldown<=t for update;
  if not found then perform kv.map_fail('BAD_TARGET');end if;
  hit:=least(op.hp,5*kv.map_damage(d.attack,op.armor));lost:=least(d.hp,5*kv.map_damage(op.attack,d.armor));
  update kv.s4_season_deploy set hp=hp-lost,cooldown=t+12000,leave_ms=case when hp-lost=0 then t else leave_ms end,return_ms=case when hp-lost=0 then t+30000 else return_ms end where id=d.id;
  update kv.s4_season_deploy set hp=hp-hit,cooldown=t+12000,leave_ms=case when hp-hit=0 then t else leave_ms end,return_ms=case when hp-hit=0 then t+30000 else return_ms end where id=op.id;
  insert into kv.s4_season_personal as z(season_no,user_id,world_id,damage) values(sn,p_user,d.world_id,hit)
   on conflict(season_no,user_id) do update set damage=z.damage+excluded.damage;
  perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,hit/10));
  return jsonb_build_object('ok',true,'code','FRONT_SALVO','damage',hit,'lost',lost);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}'::jsonb;
end $$;
create or replace function kv.s4_season_status(p_user uuid,t bigint) returns jsonb language sql stable security invoker set search_path='' as $$
 with sn as (select kv.tech_season_no(t) n)
 select jsonb_build_object('cycle',(select n from sn),'end',kv.tech_season_end(t),
 'sites',(select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'weight',s.weight,
 'scores',coalesce((select jsonb_object_agg(world_id,score) from kv.s4_season_scores sc where sc.site=s.id and sc.season_no=(select n from sn)),'{}'::jsonb),
 'forces',coalesce((select jsonb_object_agg(world_id,cnt) from (select world_id,count(*) cnt from kv.s4_season_deploy d where d.site=s.id and d.season_no=(select n from sn) and d.hp>0 and d.arrival_ms<=t and d.leave_ms is null group by world_id) q),'{}'::jsonb),
 'enemies',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'world',d.world_id,'hp',d.hp,'maxHp',d.max_hp,'name',st.state->>'name','cooldown',d.cooldown) order by d.id) from kv.s4_season_deploy d join kv.authority_states st using(user_id) where d.site=s.id and d.season_no=(select n from sn) and d.hp>0 and d.arrival_ms<=t and d.leave_ms is null and exists(select 1 from kv.s4_season_deploy mine where mine.user_id=p_user and mine.site=d.site and mine.season_no=d.season_no and mine.world_id<>d.world_id and mine.arrival_ms<=t and mine.leave_ms is null)),'[]'::jsonb)) order by s.id) from kv.s4_season_sites s),
 'deployments',coalesce((select jsonb_agg(jsonb_build_object('fleet',fleet_no,'site',site,'hp',hp,'maxHp',max_hp,'arrival',arrival_ms,'return',return_ms,'cooldown',cooldown) order by fleet_no) from kv.s4_season_deploy where user_id=p_user),'[]'::jsonb),
 'ranking',coalesce((select jsonb_agg(jsonb_build_object('world',w.id,'score',coalesce(q.score,0)) order by coalesce(q.score,0) desc,w.id) from kv.map_worlds w left join (select world_id,sum(score) score from kv.s4_season_scores where season_no=(select n from sn) group by world_id) q on w.id=q.world_id),'[]'::jsonb),
 'personal',coalesce((select jsonb_agg(jsonb_build_object('cycle',season_no,'score',score,'damage',damage,'claimed',claimed) order by season_no desc) from kv.s4_season_personal where user_id=p_user and season_no between (select n-1 from sn) and (select n from sn)),'[]'::jsonb))
$$;

create or replace function kv.s4_contract_start(p_user uuid,p_fleet int,t bigint,p_code text,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c kv.s4_contract_catalog;st kv.map_ship_stats;mods jsonb;first text;second text;n record;route1 jsonb;route2 jsonb;route3 jsonb;route jsonb;speed numeric;d1 bigint;d2 bigint;d bigint;j uuid;amount int;
begin
 if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 select * into c from kv.s4_contract_catalog where id=p_code;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 if (s->>'chapter')::int<c.chapter or coalesce((s->'b'->>'hall')::int,0)<c.hall or coalesce((s->'b'->>'market')::int,0)<1 then perform kv.map_fail('CONTRACT_LOCKED');end if;
 if f.node_id<>f.home or f.status<>'idle' or f.hp<=0 or f.until_ms>t or kv.map_cargo_sum(f.cargo)>0 then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if exists(select 1 from kv.s4_contract_jobs where alliance_id=a and contract_id=c.id and day_no=t/86400000) then perform kv.map_fail('CONTRACT_DONE');end if;
 if (select count(*) from kv.s4_contract_jobs where alliance_id=a and status='transit')>=8 then perform kv.map_fail('CONTRACT_LIMIT');end if;
 amount:=coalesce((s->'items'->>c.item)::int,0);if amount<c.qty then perform kv.map_fail('CONTRACT_ITEMS');end if;
 mods:=kv.tech_extras(p_user,t);st:=kv.s4_ship(p_user,p_fleet,f.tier,s,mods);speed:=st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*(1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus'));
 -- Choose two actual reachable neutral delivery points near the port; both stops are traversed.
 for n in select m.id from kv.map_nodes m cross join (select x,z from kv.map_nodes where id=f.home) h where m.kind not in ('city_slot') and m.id<>f.home and exists(select 1 from kv.map_targets x where x.node_id=m.id and x.kind in ('resource','claim')) and kv.map_allowed(m.id,(s->>'chapter')::int) order by (m.x-h.x)^2+(m.z-h.z)^2,m.id limit 12 loop
  if first is null then route1:=kv.map_route(f.world_id,f.home,n.id,(s->>'chapter')::int,speed,a);if route1 is not null then first:=n.id;end if;
  else route2:=kv.map_route(f.world_id,first,n.id,(s->>'chapter')::int,speed,a);route3:=kv.map_route(f.world_id,n.id,f.home,(s->>'chapter')::int,speed,a);if route2 is not null and route3 is not null then second:=n.id;exit;end if;end if;
 end loop;
 if first is null or second is null then perform kv.map_fail('NO_ROUTE');end if;
 d1:=(route1->-1->>'ms')::bigint+1000;d2:=d1+(route2->-1->>'ms')::bigint+1000;d:=d2+(route3->-1->>'ms')::bigint;
 select route1||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d1)) order by nr) into route from jsonb_array_elements(route2) with ordinality e(value,nr);
 select route||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d2)) order by nr) into route from jsonb_array_elements(route3) with ordinality e(value,nr);
 update kv.authority_states set state=jsonb_set(s,array['items',c.item],to_jsonb(amount-c.qty)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
 insert into kv.s4_contract_jobs(world_id,alliance_id,user_id,fleet_no,contract_id,day_no,first_stop,second_stop,eta) values(f.world_id,a,p_user,p_fleet,c.id,t/86400000,first,second,t+d) returning id into j;
 update kv.map_fleets set status='contract',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('contract',j) where user_id=p_user and fleet_no=p_fleet;
 return jsonb_build_object('ok',true,'code','CONTRACT_DEPARTED','duration',d);
end $$;
create or replace function kv.s4_contract_settle(f kv.map_fleets,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare j kv.s4_contract_jobs;c kv.s4_contract_catalog;
begin
 select * into j from kv.s4_contract_jobs where id::text=f.payload->>'contract' and user_id=f.user_id and fleet_no=f.fleet_no and status='transit' for update;
 if found then
  select * into c from kv.s4_contract_catalog where id=j.contract_id;
  perform kv.s4_credit(f.user_id,'wood',c.wood);perform kv.s4_credit(f.user_id,'metal',c.metal);perform kv.s4_credit(f.user_id,'crystal',c.crystal);
  perform kv.s4_captain_xp(f.user_id,f.fleet_no,c.xp);
  update kv.s4_contract_jobs set status='complete' where id=j.id;
 end if;
 update kv.map_fleets set status='idle',node_id=home,path='[]',started=0,until_ms=0,payload='{}' where user_id=f.user_id and fleet_no=f.fleet_no;
end $$;
create or replace function kv.s4_contract_deposit(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare j record;xp_sum int:=0;
begin
 for j in select c.xp,job.id from kv.s4_contract_jobs job join kv.s4_contract_catalog c on c.id=job.contract_id where job.user_id=p_user and job.status='complete' and not job.xp_paid for update of job loop
  xp_sum:=xp_sum+j.xp;update kv.s4_contract_jobs set xp_paid=true where id=j.id;
 end loop;
 if xp_sum>0 then
  update kv.authority_states set state=jsonb_set(state,'{xp}',to_jsonb(coalesce((state->>'xp')::int,0)+xp_sum)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
  perform kv.tech_earn(p_user,t,1+xp_sum/5);
 end if;
end $$;
create or replace function kv.s4_contract_status(p_user uuid,t bigint,s jsonb,a uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'item',c.item,'qty',c.qty,'tier',c.tier,'hall',c.hall,'chapter',c.chapter,'available',coalesce((s->'items'->>c.item)::int,0),'wood',c.wood,'metal',c.metal,'crystal',c.crystal,'xp',c.xp,'status',job.status,'mine',job.user_id=p_user,'eta',job.eta,'first',job.first_stop,'second',job.second_stop) order by c.tier,c.id),'[]'::jsonb) from kv.s4_contract_catalog c left join kv.s4_contract_jobs job on job.contract_id=c.id and job.alliance_id=a and job.day_no=t/86400000
$$;

create or replace function kv.map_rescue_slot(p_user uuid,t bigint,p_fleet int) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets;a record;b record;c jsonb;s jsonb;d bigint;mods jsonb;lost_fraction numeric;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;select x,z into a from kv.map_nodes where id=f.node_id;select x,z into b from kv.map_nodes where id=f.home;
 select state into s from kv.authority_states where user_id=p_user;
 mods:=kv.tech_extras(p_user,t);lost_fraction:=.2*(1-kv.tech_bonus(s,mods,'rescue_loss_reduction'));
 d:=ceil(30000*greatest(.25,1-kv.tech_bonus(s,mods,'emergency_return_time_reduction')-kv.tech_bonus(s,mods,'crew_recovery_time_reduction')-.04*coalesce((s->'b'->>'infirmary')::int,0)))::bigint;
 c:=jsonb_build_object('wood',(f.cargo->>'wood')::int-floor((f.cargo->>'wood')::int*lost_fraction)::int,'metal',(f.cargo->>'metal')::int-floor((f.cargo->>'metal')::int*lost_fraction)::int,'crystal',(f.cargo->>'crystal')::int-floor((f.cargo->>'crystal')::int*lost_fraction)::int);
 update kv.map_fleets set status='rescued',hp=0,started=t,until_ms=t+d,cargo=c,payload='{}',
 path=jsonb_build_array(jsonb_build_object('node',f.node_id,'x',a.x,'z',a.z,'ms',0),jsonb_build_object('node',f.home,'x',b.x,'z',b.z,'ms',d)),updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
end $$;
create or replace function kv.map_settle_slot(p_user uuid,t bigint,p_fleet int) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; cfg jsonb; v kv.map_target_state; q int; r text; dest text; st kv.map_ship_stats; beacon text;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet for update;
 if not found or f.status in ('idle','capture','season') or f.until_ms>t then return;end if;
 if f.status='trade' then
  perform kv.s4_trade_settle(f,t);
 elsif f.status='contract' then
  perform kv.s4_contract_settle(f,t);
 elsif f.status in ('building','upgrading') then
  select * into st from kv.s4_ship(p_user,p_fleet,case when f.status='upgrading' then (f.payload->>'tier')::int else f.tier end,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));
  update kv.map_fleets set tier=st.tier,hp=st.hp,status='idle',started=0,until_ms=0,payload='{}' where user_id=p_user and fleet_no=p_fleet;
 elsif f.status in ('travel','tow','rescued') then
  dest:=f.path->-1->>'node';
  if f.status='tow' then
   beacon:=f.payload->>'beacon';
   update kv.map_beacons set active_node=dest,tow_target=null,tow_until=null,towing=null where world_id=f.world_id and id=beacon and towing=f.user_id and tow_target=dest and tow_until>=f.until_ms;
  end if;
  update kv.map_fleets set status='idle',node_id=dest,path='[]',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 elsif f.status='gather' then
  select config into cfg from kv.map_targets where node_id=f.node_id and kind='resource';select * into st from kv.s4_ship(p_user,p_fleet,f.tier,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));
  v:=kv.map_spawn(f.world_id,f.node_id,t);r:=cfg->>'resource';q:=least(v.remaining,st.cargo-kv.map_cargo_sum(f.cargo),(f.payload->>'amount')::int);
  -- Reservation generation: a fleet cannot reopen a respawned node with stale timer.
  if v.generation<>(f.payload->>'gen')::int then q:=0;end if;q:=greatest(0,q);
  perform kv.tech_earn(p_user,f.until_ms,q/20);perform kv.s4_captain_xp(p_user,p_fleet,q/10);
  update kv.map_target_state set remaining=remaining-q,respawn_ms=case when remaining-q=0 and remaining>0 then t+(cfg->>'respawn')::int*1000 else respawn_ms end where world_id=f.world_id and node_id=f.node_id;
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',cargo=jsonb_set(cargo,array[r],to_jsonb((cargo->>r)::int+q)),updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 elsif f.status='repair' then
  select * into st from kv.s4_ship(p_user,p_fleet,f.tier,(select state from kv.authority_states where user_id=p_user),kv.tech_extras(p_user,t));update kv.map_fleets set status='idle',hp=st.hp,started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 else
  update kv.map_fleets set status='idle',started=0,until_ms=0,payload='{}',updated_at=clock_timestamp() where user_id=p_user and fleet_no=p_fleet;
 end if;
end $$;
create or replace function kv.map_deposit_slot(p_user uuid,p_fleet int) returns void language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; s jsonb; w jsonb; cap int; r text; q int; prize record; dwood int;dmetal int;dcrystal int; dxp int; warehouse int; changed boolean:=false;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;
 if f.node_id<>f.home or f.status not in ('idle','repair') then return;end if;
 select state into s from kv.authority_states where user_id=p_user for update;w:=s->'w';warehouse:=coalesce((s->'b'->>'warehouse')::int,0);
 foreach r in array array['wood','metal','crystal'] loop
  cap:=kv.city_cap(s,r);
  q:=greatest(0,least((f.cargo->>r)::int,cap-(w->>r)::int));
  if q>0 then w:=jsonb_set(w,array[r],to_jsonb((w->>r)::int+q));f.cargo:=jsonb_set(f.cargo,array[r],to_jsonb((f.cargo->>r)::int-q));changed:=true;end if;
 end loop;
 update kv.map_fleets set cargo=f.cargo where user_id=p_user and fleet_no=p_fleet and cargo is distinct from f.cargo;
 for prize in select * from kv.map_prizes where user_id=p_user and fleet_no=p_fleet and wood+metal+crystal+xp>0 order by world_id,node_id,generation for update loop
  dwood:=greatest(0,least(prize.wood,kv.city_cap(s,'wood')-(w->>'wood')::int));
  dmetal:=greatest(0,least(prize.metal,kv.city_cap(s,'metal')-(w->>'metal')::int));
  dcrystal:=greatest(0,least(prize.crystal,kv.city_cap(s,'crystal')-(w->>'crystal')::int));dxp:=prize.xp;
  if dwood+dmetal+dcrystal+dxp>0 then
   w:=jsonb_build_object('wood',(w->>'wood')::int+dwood,'metal',(w->>'metal')::int+dmetal,'crystal',(w->>'crystal')::int+dcrystal);
   if dxp>0 then perform kv.tech_earn(p_user,kv.map_ms(),1+dxp/5);end if;
   s:=jsonb_set(s,'{xp}',to_jsonb(coalesce((s->>'xp')::int,0)+dxp));changed:=true;
   update kv.map_prizes set wood=wood-dwood,metal=metal-dmetal,crystal=crystal-dcrystal,xp=0 where world_id=prize.world_id and node_id=prize.node_id and generation=prize.generation and user_id=p_user and fleet_no=p_fleet;
  end if;
 end loop;
 if changed then update kv.authority_states set state=jsonb_set(s,'{w}',w),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
create or replace function kv.s4_trade_tick(p_world text,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare o kv.s4_trade;
begin
 for o in select * from kv.s4_trade where world_id=p_world and status='open' and (created<t-86400000 or (scope='alliance' and (alliance_id is null or not exists(select 1 from kv.map_members m where m.user_id=seller and m.alliance_id=kv.s4_trade.alliance_id)))) for update loop
  perform kv.s4_credit(o.seller,o.give_res,o.give_qty);
  update kv.s4_trade set status='cancelled' where id=o.id;
 end loop;
end $$;
create or replace function kv.s4_rally_command(p_user uuid,p_fleet int,t bigint,p_action text,p_args jsonb,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
<<rally>>
declare r kv.s4_rallies;m kv.s4_rally_members;ff kv.map_fleets;enemy kv.map_fleets;st kv.map_ship_stats;est kv.map_ship_stats;ss jsonb;es jsonb;mods jsonb;emods jsonb;trg kv.map_targets;sp kv.map_target_state;
 route jsonb;d bigint;slow bigint:=0;damage int;lost int;total int:=0;loss int:=0;ehp int;cnt int:=0;bk kv.map_beacons;own uuid;beacon_kind text;
begin
 if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 if (s->>'chapter')::int<6 or coalesce((s->'b'->>'command')::int,0)<1 then perform kv.map_fail('RALLY_LOCKED');end if;
 if p_action='rally_create' then
  if f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('FLEET_BUSY');end if;
  if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MEMBER');end if;
  if exists(select 1 from kv.s4_rallies where leader=p_user and status in ('forming','march','battle')) then perform kv.map_fail('RALLY_MEMBER');end if;
  if not exists(select 1 from kv.map_targets where node_id=p_args->>'node' and kind in ('pirate','boss','claim','beacon')) or not kv.map_allowed(p_args->>'node',(s->>'chapter')::int) then perform kv.map_fail('BAD_TARGET');end if;
  if exists(select 1 from kv.map_nodes where id=f.node_id and kind='city_slot') then perform kv.map_fail('RALLY_NEUTRAL');end if;
  insert into kv.s4_rallies(world_id,alliance_id,leader,leader_fleet,stage,target,created,deadline) values(f.world_id,a,p_user,p_fleet,f.node_id,p_args->>'node',t,t+600000) returning * into r;
  insert into kv.s4_rally_members values(r.id,p_user,p_fleet);
  return jsonb_build_object('ok',true,'code','RALLY_CREATED','rally',r.id);
 end if;
 select * into r from kv.s4_rallies where id::text=p_args->>'rally' and world_id=f.world_id and alliance_id=a and status in ('forming','march','battle') for update;
 if not found then perform kv.map_fail('RALLY_MISSING');end if;
 if p_action='rally_join' then
  if r.status<>'forming' or r.deadline<=t or f.node_id<>r.stage or f.status<>'idle' or f.hp<=0 or f.until_ms>t then perform kv.map_fail('RALLY_STAGE');end if;
  if exists(select 1 from kv.s4_rally_members where (user_id=p_user and fleet_no=p_fleet) or (rally_id=r.id and user_id=p_user)) then perform kv.map_fail('RALLY_MEMBER');end if;
  if (select count(*) from kv.s4_rally_members where rally_id=r.id)>=least(8,3+coalesce((select (state->'b'->>'alliance')::int from kv.authority_states where user_id=r.leader),0)) then perform kv.map_fail('RALLY_FULL');end if;
  if not kv.map_allowed(r.target,(s->>'chapter')::int) then perform kv.map_fail('MAP_LOCKED');end if;
  insert into kv.s4_rally_members values(r.id,p_user,p_fleet);
  return jsonb_build_object('ok',true,'code','RALLY_JOINED');
 end if;
 if p_action='rally_leave' then
  if r.status='march' then perform kv.map_fail('FLEET_BUSY');end if;
  if not exists(select 1 from kv.s4_rally_members where rally_id=r.id and user_id=p_user and fleet_no=p_fleet) then perform kv.map_fail('RALLY_MISSING');end if;
  if r.leader=p_user then update kv.s4_rallies set status='cancelled' where id=r.id;delete from kv.s4_rally_members where rally_id=r.id;
  else delete from kv.s4_rally_members where rally_id=r.id and user_id=p_user and fleet_no=p_fleet;end if;
  return jsonb_build_object('ok',true,'code','RALLY_LEFT');
 end if;
 if r.leader<>p_user then perform kv.map_fail('LEADER_ONLY');end if;
 if p_action='rally_launch' then
  if r.status<>'forming' or (select count(*) from kv.s4_rally_members where rally_id=r.id)<2 then perform kv.map_fail('RALLY_NEED_TWO');end if;
  for m in select * from kv.s4_rally_members where rally_id=r.id order by user_id loop
   select * into ff from kv.map_fleets where user_id=m.user_id and fleet_no=m.fleet_no for update;
   select state into ss from kv.authority_states where user_id=ff.user_id;
   if ff.node_id<>r.stage or ff.status<>'idle' or ff.hp<=0 or ff.until_ms>t or not exists(select 1 from kv.map_members mm where mm.user_id=ff.user_id and mm.alliance_id=a) then perform kv.map_fail('RALLY_STAGE');end if;
   if not kv.map_allowed(r.target,(ss->>'chapter')::int) then perform kv.map_fail('MAP_LOCKED');end if;
   if r.target<>r.stage then
    mods:=kv.tech_extras(ff.user_id,t);st:=kv.s4_ship(ff.user_id,ff.fleet_no,ff.tier,ss,mods);
    route:=kv.map_route(ff.world_id,ff.node_id,r.target,(ss->>'chapter')::int,st.speed*(1+kv.tech_bonus(ss,mods,'base_speed_bonus'))*(1+kv.tech_bonus(ss,mods,'peaceful_route_speed_bonus')),a);
    if route is null or jsonb_array_length(route)<2 then perform kv.map_fail('NO_ROUTE');end if;
    d:=(route->-1->>'ms')::bigint;slow:=greatest(slow,d);
    update kv.map_fleets set status='travel',started=t,until_ms=t+d,path=route,payload='{}' where user_id=ff.user_id and fleet_no=ff.fleet_no;
   end if;
  end loop;
  -- Keep all group arrivals synchronized to the slowest route, preserving route shape.
  if slow>0 then
   update kv.map_fleets f2 set path=(select jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb(ceil((e.value->>'ms')::numeric*slow/greatest(1,f2.until_ms-t))::bigint)) order by e.nr) from jsonb_array_elements(f2.path) with ordinality as e(value,nr)),until_ms=t+slow
    from kv.s4_rally_members mm where mm.rally_id=r.id and f2.user_id=mm.user_id and f2.fleet_no=mm.fleet_no;
  end if;
  update kv.s4_rallies set status=case when slow=0 then 'battle' else 'march' end,deadline=t+slow+1800000 where id=r.id;
  return jsonb_build_object('ok',true,'code','RALLY_LAUNCHED','duration',slow);
 end if;
 if r.status<>'battle' then perform kv.map_fail('RALLY_STAGE');end if;
 select * into trg from kv.map_targets where node_id=r.target;
 if p_action='rally_capture' then
  if trg.kind not in ('claim','beacon') then perform kv.map_fail('BAD_TARGET');end if;
  if trg.kind='beacon' then
   select * into bk from kv.map_beacons where world_id=r.world_id and active_node=r.target and id=trg.config->>'id';
   if not found or bk.vote_until is not null or bk.tow_until is not null then perform kv.map_fail('BEACON_BUSY');end if;own:=bk.owner;beacon_kind:=bk.id;
  else select owner into own from kv.map_claims where world_id=r.world_id and node_id=r.target;end if;
  if not exists(select 1 from kv.map_capture where world_id=r.world_id and node_id=r.target) then
   if own=a then perform kv.map_fail('ALREADY_OWNED');end if;
   insert into kv.map_capture(world_id,node_id,beacon_id,ends_ms,last_ms) values(r.world_id,r.target,beacon_kind,t+180000,t);
  end if;
  update kv.map_fleets f2 set status='capture',started=t,until_ms=0,payload='{}' from kv.s4_rally_members mm where mm.rally_id=r.id and f2.user_id=mm.user_id and f2.fleet_no=mm.fleet_no and f2.node_id=r.target and f2.status='idle' and f2.hp>0 and f2.until_ms<=t;
  get diagnostics cnt=row_count;if cnt=0 then perform kv.map_fail('FLEET_BUSY');end if;
  return jsonb_build_object('ok',true,'code','RALLY_CAPTURING','ships',cnt);
 end if;
 if p_action<>'rally_strike' then perform kv.map_fail('BAD_REQUEST');end if;
 if trg.kind in ('pirate','boss') then
  sp:=kv.map_spawn(r.world_id,r.target,t);ehp:=sp.remaining;if ehp<=0 then perform kv.map_fail('RESPAWNING');end if;
 elsif not exists(select 1 from kv.map_capture where world_id=r.world_id and node_id=r.target) then perform kv.map_fail('SAFE_ZONE');end if;
 for m in select * from kv.s4_rally_members where rally_id=r.id order by user_id loop
  select * into ff from kv.map_fleets where user_id=m.user_id and fleet_no=m.fleet_no for update;
  if ff.status not in ('idle','capture') or ff.node_id<>r.target or ff.hp<=0 or ff.until_ms>t then continue;end if;
  select state into ss from kv.authority_states where user_id=ff.user_id;
  mods:=kv.tech_extras(ff.user_id,t);st:=kv.s4_ship(ff.user_id,ff.fleet_no,ff.tier,ss,mods);
  if trg.kind in ('pirate','boss') then
   exit when ehp<=0;
   damage:=least(ehp,5*kv.map_damage(floor(st.attack*(1+kv.tech_bonus(ss,mods,case when trg.kind='boss' then 'boss_attack_bonus' else 'pirate_attack_bonus' end)))::int,(trg.config->>'armor')::int));
   lost:=least(ff.hp,5*kv.map_damage((trg.config->>'attack')::int,floor(st.armor*(1+kv.tech_bonus(ss,mods,'pve_armor_bonus')))::int));
   d:=ceil(5*greatest(st.shot_ms,(trg.config->>'shot')::int)*greatest(.25,1-kv.tech_bonus(ss,mods,'combat_recovery_reduction')))::bigint;
   ehp:=ehp-damage;
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage,fleet_no) values(r.world_id,r.target,sp.generation,ff.user_id,damage,ff.fleet_no) on conflict(world_id,node_id,generation,user_id,fleet_no) do update set damage=mc.damage+excluded.damage;
  else
   select f2.* into enemy from kv.map_fleets f2 join kv.map_members mm using(user_id) where f2.world_id=r.world_id and f2.node_id=r.target and mm.alliance_id<>a and f2.hp>0 and f2.status in ('idle','capture','combat') and (f2.until_ms<=t or f2.started=t) order by f2.hp,f2.user_id,f2.fleet_no limit 1 for update of f2;
   if not found then continue;end if;
   select state into es from kv.authority_states where user_id=enemy.user_id;emods:=kv.tech_extras(enemy.user_id,t);est:=kv.s4_ship(enemy.user_id,enemy.fleet_no,enemy.tier,es,emods);
   damage:=least(enemy.hp,5*kv.map_damage(floor(st.attack*(1+kv.tech_bonus(ss,mods,'pvp_attack_bonus')))::int,floor(est.armor*(1+kv.tech_bonus(es,emods,'pvp_armor_bonus')))::int));
   lost:=least(ff.hp,5*kv.map_damage(floor(est.attack*(1+kv.tech_bonus(es,emods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(ss,mods,'pvp_armor_bonus')))::int));
   d:=ceil(5*greatest(st.shot_ms,est.shot_ms)*greatest(.25,1-kv.tech_bonus(ss,mods,'combat_recovery_reduction')))::bigint;
   if damage>=enemy.hp then perform kv.map_rescue_slot(enemy.user_id,t,enemy.fleet_no);
   else update kv.map_fleets set hp=hp-damage,status=case when status='capture' then 'capture' else 'combat' end,started=t,until_ms=t+d where user_id=enemy.user_id and fleet_no=enemy.fleet_no;end if;
  end if;
  if lost>=ff.hp then perform kv.map_rescue_slot(ff.user_id,t,ff.fleet_no);
  else update kv.map_fleets set hp=hp-lost,status=case when status='capture' then 'capture' else 'combat' end,started=t,until_ms=t+d where user_id=ff.user_id and fleet_no=ff.fleet_no;end if;
  perform kv.s4_captain_xp(ff.user_id,ff.fleet_no,greatest(1,damage/10));
  total:=total+damage;loss:=loss+lost;cnt:=cnt+1;
 end loop;
 if cnt=0 then perform kv.map_fail('RALLY_NO_TARGET');end if;
 if trg.kind in ('pirate','boss') then
  update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(trg.config->>'respawn')::int*1000 else 0 end where world_id=r.world_id and node_id=r.target;
  if ehp=0 then perform kv.map_award(r.world_id,r.target,sp.generation,trg.config);update kv.s4_rallies set status='finished' where id=r.id;delete from kv.s4_rally_members where rally_id=r.id;end if;
 end if;
 return jsonb_build_object('ok',true,'code',case when ehp=0 then 'RALLY_VICTORY' else 'RALLY_SALVO' end,'damage',total,'lost',loss,'ships',cnt,'enemyHp',ehp);
end $$;
create or replace function kv.s4_command(p_user uuid,p_fleet int,t bigint,p_action text,p_args jsonb,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
<<s4>>
declare k int;lv int;st kv.map_ship_stats;cat kv.s4_captain_catalog;c kv.s4_captains;o kv.s4_trade;give_r text;ask_r text;give_q int;ask_q int;scope text;d bigint;d1 bigint;path1 jsonb;path2 jsonb;route jsonb;mods jsonb;price int;newcrew text;
begin
 mods:=kv.tech_extras(p_user,t);
 if p_action='contract_start' then return kv.s4_contract_start(p_user,p_fleet,t,p_args->>'contract',s,f,a);end if;
 if p_action like 'rally_%' then return kv.s4_rally_command(p_user,p_fleet,t,p_action,p_args,s,f,a);end if;
 if p_action like 'front_%' then return kv.s4_season_command(p_user,p_fleet,t,p_action,p_args,s,f);end if;
 if p_action in ('fleet_build','fleet_upgrade','captain_assign','captain_unassign','crew_train','trade_accept') and (f.node_id<>f.home or f.status<>'idle' or f.until_ms>t) then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if p_action='fleet_build' then
  select min(n) into k from generate_series(2,kv.s4_slots(s)) n where not exists(select 1 from kv.map_fleets where user_id=p_user and fleet_no=n);
  if k is null then perform kv.map_fail('FLEET_SLOT_LOCKED');end if;
  if exists(select 1 from kv.map_fleets where user_id=p_user and status in ('building','upgrading')) then perform kv.map_fail('SHIP_QUEUE');end if;
  perform kv.s4_pay(p_user,s,300*(k-1),200*(k-1),15*(k-1));d:=60000*(k-1);
  insert into kv.map_fleets(user_id,fleet_no,world_id,home,node_id,tier,hp,status,started,until_ms) values(p_user,k,f.world_id,f.home,f.home,1,0,'building',t,t+d);
  return jsonb_build_object('ok',true,'code','FLEET_BUILDING','fleet',k,'duration',d);
 elsif p_action='fleet_upgrade' then
  if p_fleet=1 or f.tier>=5 or f.tier>=coalesce((s->'b'->>'shipyard')::int,0) or f.tier>=(s->'ship'->>'tier')::int then perform kv.map_fail('FLEET_TIER_LOCKED');end if;
  if exists(select 1 from kv.map_fleets where user_id=p_user and status in ('building','upgrading')) then perform kv.map_fail('SHIP_QUEUE');end if;
  perform kv.s4_pay(p_user,s,250*f.tier,150*f.tier,12*f.tier);d:=90000*f.tier;
  update kv.map_fleets set status='upgrading',started=t,until_ms=t+d,payload=jsonb_build_object('tier',f.tier+1) where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','FLEET_UPGRADING','duration',d);
 elsif p_action='captain_hire' then
  select * into cat from kv.s4_captain_catalog where id=p_args->>'captain';
  if not found then perform kv.map_fail('BAD_TARGET');end if;
  if coalesce((s->'b'->>'tavern')::int,0)<1 or (s->>'chapter')::int<cat.chapter then perform kv.map_fail('CAPTAIN_LOCKED');end if;
  if exists(select 1 from kv.s4_captains where user_id=p_user and id=cat.id) then perform kv.map_fail('CAPTAIN_OWNED');end if;
  perform kv.s4_pay(p_user,s,cat.price,cat.price/2,10);
  insert into kv.s4_captains(user_id,id) values(p_user,cat.id);
  return jsonb_build_object('ok',true,'code','CAPTAIN_HIRED');
 elsif p_action='captain_assign' then
  select * into c from kv.s4_captains where user_id=p_user and id=p_args->>'captain';
  if not found then perform kv.map_fail('CAPTAIN_LOCKED');end if;
  if exists(select 1 from kv.map_fleets where user_id=p_user and captain_id=c.id and fleet_no<>p_fleet) then perform kv.map_fail('CAPTAIN_ASSIGNED');end if;
  update kv.map_fleets set captain_id=c.id where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','CAPTAIN_ASSIGNED');
 elsif p_action='captain_unassign' then
  update kv.map_fleets set captain_id=null where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','CAPTAIN_REMOVED');
 elsif p_action='crew_train' then
  newcrew:=p_args->>'crew';if newcrew not in ('marines','navigator','engineers','traders') then perform kv.map_fail('BAD_TARGET');end if;
  lv:=case when f.crew_kind=newcrew then f.crew_level+1 else 1 end;
  if coalesce((s->'b'->>'tavern')::int,0)<lv or lv>5 then perform kv.map_fail('CREW_LOCKED');end if;
  -- Training consumes resources, including switching specialization. No free stat reset.
  perform kv.s4_pay(p_user,s,60*lv,40*lv,4*lv);
  update kv.map_fleets set crew_kind=newcrew,crew_level=lv where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','CREW_TRAINED');
 elsif p_action='trade_offer' then
  if coalesce((s->'b'->>'market')::int,0)<1 then perform kv.map_fail('TRADE_LOCKED');end if;
  scope:=p_args->>'scope';give_r:=p_args->>'give';ask_r:=p_args->>'ask';
  if give_r not in ('wood','metal','crystal') or ask_r not in ('wood','metal','crystal') or give_r=ask_r or scope not in ('world','alliance') or (scope='alliance' and a is null) or (p_args->>'giveQty')!~'^[1-9][0-9]{0,3}$' or (p_args->>'askQty')!~'^[1-9][0-9]{0,3}$' then perform kv.map_fail('BAD_REQUEST');end if;
  give_q:=(p_args->>'giveQty')::int;ask_q:=(p_args->>'askQty')::int;
  if greatest(give_q,ask_q)>5000 then perform kv.map_fail('BAD_REQUEST');end if;
  if (select count(*) from kv.s4_trade where seller=p_user and status in ('open','transit'))>=least(10,2+coalesce((s->'b'->>'market')::int,0)) then perform kv.map_fail('TRADE_LIMIT');end if;
  perform kv.s4_pay(p_user,s,case when give_r='wood' then give_q else 0 end,case when give_r='metal' then give_q else 0 end,case when give_r='crystal' then give_q else 0 end);
  insert into kv.s4_trade(world_id,seller,seller_home,alliance_id,scope,give_res,give_qty,ask_res,ask_qty,created) values(f.world_id,p_user,f.home,case when scope='alliance' then a end,s4.scope,give_r,give_q,ask_r,ask_q,t) returning * into o;
  return jsonb_build_object('ok',true,'code','TRADE_POSTED','offer',o.id);
 elsif p_action in ('trade_accept','trade_cancel') then
  select * into o from kv.s4_trade where id::text=p_args->>'offer' and world_id=f.world_id and status='open' for update;
  if not found then perform kv.map_fail('TRADE_MISSING');end if;
  if p_action='trade_cancel' then
   if o.seller<>p_user then perform kv.map_fail('TRADE_MISSING');end if;
   perform kv.s4_credit(o.seller,o.give_res,o.give_qty);update kv.s4_trade set status='cancelled' where id=o.id;
   return jsonb_build_object('ok',true,'code','TRADE_CANCELLED');
  end if;
  if coalesce((s->'b'->>'market')::int,0)<1 then perform kv.map_fail('TRADE_LOCKED');end if;
  if o.seller=p_user or (o.scope='alliance' and (a is null or o.alliance_id is distinct from a)) then perform kv.map_fail('TRADE_MISSING');end if;
  if f.hp<=0 or kv.map_cargo_sum(f.cargo)>0 then perform kv.map_fail('TRADE_EMPTY_HOLD');end if;
  st:=kv.s4_ship(p_user,p_fleet,f.tier,s,mods);
  if greatest(o.give_qty,o.ask_qty)>st.cargo then perform kv.map_fail('CARGO_FULL');end if;
  -- Real route out to the seller and back. Both legs are calculated before taking buyer escrow.
  path1:=kv.map_route(f.world_id,f.home,o.seller_home,(s->>'chapter')::int,st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*(1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus')),a);
  path2:=kv.map_route(f.world_id,o.seller_home,f.home,(s->>'chapter')::int,st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*(1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus')),a);
  if path1 is null or path2 is null or jsonb_array_length(path1)<2 or jsonb_array_length(path2)<2 then perform kv.map_fail('NO_ROUTE');end if;
  d1:=(path1->-1->>'ms')::bigint;d:=d1+(path2->-1->>'ms')::bigint+1000;
  select path1||coalesce(jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d1+1000)) order by nr),'[]'::jsonb) into route from jsonb_array_elements(path2) with ordinality as e(value,nr);
  perform kv.s4_pay(p_user,s,case when o.ask_res='wood' then o.ask_qty else 0 end,case when o.ask_res='metal' then o.ask_qty else 0 end,case when o.ask_res='crystal' then o.ask_qty else 0 end);
  update kv.s4_trade set buyer=p_user,buyer_fleet=p_fleet,status='transit',eta=t+d where id=o.id;
  update kv.map_fleets set status='trade',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('offer',o.id) where user_id=p_user and fleet_no=p_fleet;
  return jsonb_build_object('ok',true,'code','TRADE_DEPARTED','duration',d);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}'::jsonb;
end $$;
create or replace function kv.s4_status(p_user uuid,t bigint,s jsonb,f kv.map_fleets,a uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('slots',kv.s4_slots(s),'commandLevel',coalesce((s->'b'->>'command')::int,0),'tavernLevel',coalesce((s->'b'->>'tavern')::int,0),'marketLevel',coalesce((s->'b'->>'market')::int,0),'shipyardLevel',coalesce((s->'b'->>'shipyard')::int,0),'flagshipTier',(s->'ship'->>'tier')::int,'hall',coalesce((s->'b'->>'hall')::int,0),
 'captains',(select jsonb_agg(jsonb_build_object('id',cat.id,'name',cat.name,'role',cat.role,'bonus',cat.bonus,'chapter',cat.chapter,'price',cat.price,'owned',c.id is not null,'xp',coalesce(c.xp,0),'level',case when c.id is not null then kv.s4_caplevel(c.xp) else 0 end,'fleet',(select fleet_no from kv.map_fleets where user_id=p_user and captain_id=cat.id)) order by cat.chapter,cat.id) from kv.s4_captain_catalog cat left join kv.s4_captains c on c.id=cat.id and c.user_id=p_user),
 'rallies',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'stage',r.stage,'target',r.target,'status',r.status,'deadline',r.deadline,'leader',r.leader=p_user,'leaderName',st.state->>'name','capacity',least(8,3+coalesce((st.state->'b'->>'alliance')::int,0)),
 'members',(select jsonb_agg(jsonb_build_object('name',st2.state->>'name','fleet',m.fleet_no,'mine',m.user_id=p_user,'status',f2.status,'hp',f2.hp,'node',f2.node_id) order by m.user_id) from kv.s4_rally_members m join kv.map_fleets f2 using(user_id,fleet_no) join kv.authority_states st2 using(user_id) where m.rally_id=r.id)) order by r.created) from kv.s4_rallies r join kv.authority_states st on st.user_id=r.leader where r.world_id=f.world_id and r.alliance_id=a and r.status in ('forming','march','battle')),'[]'::jsonb),
 'trades',coalesce((select jsonb_agg(j) from (select jsonb_build_object('id',o.id,'seller',st.state->>'name','own',o.seller=p_user,'buyer',o.buyer=p_user,'home',o.seller_home,'scope',o.scope,'give',o.give_res,'giveQty',o.give_qty,'ask',o.ask_res,'askQty',o.ask_qty,'status',o.status,'eta',o.eta,'buyerFleet',case when o.buyer=p_user then o.buyer_fleet end) j from kv.s4_trade o join kv.authority_states st on st.user_id=o.seller where o.world_id=f.world_id and ((o.status='open' and (o.scope='world' or o.alliance_id=a)) or (o.seller=p_user or o.buyer=p_user)) order by case when o.status in ('open','transit') then 0 else 1 end,o.created desc limit 100) q),'[]'::jsonb),
 'credits',coalesce((select jsonb_object_agg(resource,amount) from kv.s4_trade_credit where user_id=p_user and amount>0),'{}'::jsonb),
 'contracts',kv.s4_contract_status(p_user,t,s,a),'front',kv.s4_season_status(p_user,t))
$$;

create or replace function kv.map_live_slot(p_user uuid,t bigint,p_fleet int) returns jsonb language plpgsql security invoker set search_path='' as $$
declare f kv.map_fleets; st kv.map_ship_stats; s jsonb; ch int; a uuid; p jsonb; hx int; hz int; sight numeric; home_sight numeric;mods jsonb;
begin
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;
 select state into s from kv.authority_states where user_id=p_user;ch:=(s->>'chapter')::int; mods:=kv.tech_extras(p_user,t);select * into st from kv.s4_ship(p_user,p_fleet,f.tier,s,mods); sight:=60+kv.tech_bonus(s,mods,'sight_bonus_units');home_sight:=sight+5*coalesce((s->'b'->>'tower')::int,0);
 select alliance_id into a from kv.map_members where user_id=p_user;
 p:=kv.map_position(f,t);select x,z into hx,hz from kv.map_nodes where id=f.home;
 return jsonb_build_object('serverTime',t,'chapter',ch,'world',f.world_id,'wallet',s->'w','research',kv.tech_status(p_user,t,s),'stage4',kv.s4_status(p_user,t,s,f,a),'fleets',(select jsonb_agg(kv.s4_fleet_json(fl,t,s,mods) order by fl.fleet_no) from kv.map_fleets fl where fl.user_id=p_user),
 'fleet',kv.s4_fleet_json(f,t,s,mods),
 'prizes',coalesce((select jsonb_build_object('wood',coalesce(sum(wood),0),'metal',coalesce(sum(metal),0),'crystal',coalesce(sum(crystal),0),'xp',coalesce(sum(xp),0)) from kv.map_prizes where user_id=p_user and wood+metal+crystal+xp>0),'{}'::jsonb),
 'targets',coalesce((select jsonb_agg(jsonb_build_object('node',n.id,'kind',m.kind,'config',m.config,
  'remaining',case when v.remaining is null or (v.remaining=0 and v.respawn_ms<=t) then coalesce((m.config->>'capacity')::int,(m.config->>'hp')::int) else v.remaining end,
  'respawn',case when v.respawn_ms>t then v.respawn_ms else 0 end))
  from kv.map_targets m join kv.map_nodes n on n.id=m.node_id join kv.map_regions r on r.id=n.region_id
  left join kv.map_target_state v on v.world_id=f.world_id and v.node_id=m.node_id
  where m.kind in ('resource','pirate','boss') and greatest(n.chapter,r.chapter,coalesce((m.config->>'chapter')::int,0))<=ch
   and (((n.x-(p->>'x')::numeric)^2+(n.z-(p->>'z')::numeric)^2<=sight^2) or ((n.x-hx)::bigint^2+(n.z-hz)::bigint^2<=home_sight^2))),'[]'::jsonb),
 'others',coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('no',o.fleet_no,'home',o.home,'node',o.node_id,'name',os.state->>'name','school',os.state->>'school','hp',least(o.hp,ss.hp),'maxHp',ss.hp,'tier',o.tier,'status',o.status,'position',pos.v,'alliance',ga.tag,'hostile',a is not null and gm.alliance_id is not null and a<>gm.alliance_id) j
  from kv.map_fleets o join kv.authority_states os using(user_id) cross join lateral kv.s4_ship(o.user_id,o.fleet_no,o.tier,os.state,kv.tech_extras(o.user_id,t)) ss left join kv.map_members gm using(user_id) left join kv.map_alliances ga on ga.id=gm.alliance_id cross join lateral (select kv.map_position(o,t) v) pos
  where o.world_id=f.world_id and o.user_id<>p_user and o.status<>'season' and (o.node_id<>o.home or o.status in ('travel','tow','trade','contract','rescued'))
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
end $$;
create or replace function kv.map_rescue(p_user uuid,t bigint) returns void language sql security invoker set search_path='' as $$select kv.map_rescue_slot(p_user,t,1)$$;
create or replace function kv.map_settle(p_user uuid,t bigint) returns void language sql security invoker set search_path='' as $$select kv.map_settle_slot(p_user,t,1)$$;
create or replace function kv.map_deposit(p_user uuid) returns void language sql security invoker set search_path='' as $$select kv.map_deposit_slot(p_user,1)$$;
create or replace function kv.map_live(p_user uuid,t bigint) returns jsonb language sql security invoker set search_path='' as $$select kv.map_live_slot(p_user,t,1)$$;
create or replace function public.kv_map_play(p_user uuid,p_action text default null,p_id text default null,p_args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
<<play>>
declare home kv.map_city_slots;f kv.map_fleets;other kv.map_fleets;s jsonb;ch int;t bigint;count_req int;st kv.map_ship_stats;ost kv.map_ship_stats;
 req jsonb; previous kv.map_receipts;res jsonb:=jsonb_build_object('ok',true);cfg jsonb;target kv.map_targets;spawn kv.map_target_state;
 a uuid;oa uuid;guild kv.map_alliances;member kv.map_members;node text;path jsonb;duration bigint;q int;cost int;blocks int;metal int;loss int;dmg int;ret int;rounds int;hp int;ehp int;hit int;enemy_attack int;phase jsonb;
 beacon kv.map_beacons;bc kv.map_beacon_catalog; c kv.map_capture;rec record;action_args text[];n text;tag text;title text; mods jsonb; othermods jsonb; others jsonb;p_fleet int:=1;orig_args jsonb;flagship kv.map_fleets;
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
 perform kv.tech_tick(p_user,t);perform kv.s4_story_captains(p_user,s);mods:=kv.tech_extras(p_user,t);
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
 if not found then return jsonb_build_object('ok',false,'code','FLEET_MISSING','live',kv.map_live_slot(p_user,t,1));end if;
 select * into st from kv.s4_ship(p_user,p_fleet,f.tier,s,mods);
 if f.hp>st.hp and f.status<>'season' then update kv.map_fleets set hp=st.hp where user_id=p_user and fleet_no=p_fleet returning * into f;end if;
 select * into member from kv.map_members where user_id=p_user;a:=member.alliance_id;
 if p_action is null then return jsonb_build_object('ok',true,'live',kv.map_live_slot(p_user,t,p_fleet));end if;
 req:=jsonb_build_object('action',p_action,'args',orig_args);
 select * into previous from kv.map_receipts where user_id=p_user and id=p_id;
 if found then
  if previous.request<>req then return jsonb_build_object('ok',false,'code','ID_REUSED');end if;
  return previous.result||jsonb_build_object('repeat',true,'live',kv.map_live_slot(p_user,t,p_fleet));
 end if;
 -- Game errors roll back only the requested action, not legitimate timed settlement.
 begin
  action_args:=case p_action when 'move' then array['node'] when 'attack_player' then array['home','enemyFleet'] when 'alliance_create' then array['tag','name'] when 'alliance_join' then array['tag'] when 'alliance_promote' then array['home'] when 'alliance_transfer' then array['home'] when 'beacon_vote' then array['beacon','node'] when 'beacon_tow' then array['beacon'] when 'alliance_research' then array['tech'] when 'alliance_donate' then array['tech'] when 'season_research' then array['tech'] when 'fleet_build' then array[]::text[] when 'fleet_upgrade' then array[]::text[] when 'captain_hire' then array['captain'] when 'captain_assign' then array['captain'] when 'captain_unassign' then array[]::text[] when 'crew_train' then array['crew']
  when 'trade_offer' then array['scope','give','giveQty','ask','askQty'] when 'trade_accept' then array['offer'] when 'trade_cancel' then array['offer']
  when 'rally_create' then array['node'] when 'rally_join' then array['rally'] when 'rally_leave' then array['rally'] when 'rally_launch' then array['rally'] when 'rally_capture' then array['rally'] when 'rally_strike' then array['rally']
  when 'contract_start' then array['contract'] when 'front_deploy' then array['site'] when 'front_attack' then array['enemy'] when 'front_return' then array[]::text[] when 'front_claim' then array['cycle'] else array[]::text[] end;
  if p_action='attack_player' and not(p_args?'enemyFleet') then p_args:=p_args||jsonb_build_object('enemyFleet','1');end if;
  if (p_args-action_args)<>'{}'::jsonb or exists(select 1 from unnest(action_args) k where jsonb_typeof(p_args->k) is distinct from 'string') then perform kv.map_fail('BAD_REQUEST');end if;
  if exists(select 1 from kv.s4_rally_members where user_id=p_user and fleet_no=p_fleet) and p_action in ('move','return','gather','attack','repair','capture','capture_leave','beacon_tow','attack_player','fleet_upgrade','captain_assign','captain_unassign','crew_train','trade_accept','contract_start','front_deploy') then perform kv.map_fail('RALLY_MEMBER');end if;
  if p_action in ('move','return','gather','attack','repair','capture','beacon_tow') and (f.status<>'idle' or f.until_ms>t) then perform kv.map_fail('FLEET_BUSY');end if;
  if p_action in ('move','gather','attack','capture','beacon_tow','attack_player') and f.hp<=0 then perform kv.map_fail('REPAIR_REQUIRED');end if;
  if p_action in ('fleet_build','fleet_upgrade','captain_hire','captain_assign','captain_unassign','crew_train','trade_offer','trade_accept','trade_cancel','rally_create','rally_join','rally_leave','rally_launch','rally_capture','rally_strike','contract_start','front_deploy','front_attack','front_return','front_claim') then
   res:=kv.s4_command(p_user,p_fleet,t,p_action,p_args,s,f,a);
  elsif p_action in ('alliance_research','alliance_donate','season_research') then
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
   insert into kv.map_contrib as mc(world_id,node_id,generation,user_id,damage,fleet_no) values(f.world_id,f.node_id,spawn.generation,p_user,hit,p_fleet) on conflict(world_id,node_id,generation,user_id,fleet_no) do update set damage=mc.damage+excluded.damage;
   update kv.map_target_state set remaining=ehp,respawn_ms=case when ehp=0 then t+(cfg->>'respawn')::int*1000 else 0 end where world_id=f.world_id and node_id=f.node_id;
   if ehp=0 then perform kv.map_award(f.world_id,f.node_id,spawn.generation,cfg);end if;
   if hp=0 then perform kv.map_rescue_slot(p_user,t,p_fleet);else update kv.map_fleets set hp=play.hp,status='combat',started=t,until_ms=t+duration,payload='{}' where user_id=p_user and fleet_no=p_fleet;end if;
   perform kv.s4_captain_xp(p_user,p_fleet,greatest(1,hit/10));
   res:=jsonb_build_object('ok',true,'code',case when ehp=0 then 'VICTORY' when hp=0 then 'DEFEAT' else 'SALVO' end,'damage',hit,'lost',f.hp-hp,'enemyHp',ehp,'rounds',rounds);
  elsif p_action='repair' then
   if f.node_id<>f.home then perform kv.map_fail('AT_HOME_REQUIRED');end if;
   blocks:=ceil((st.hp-f.hp)::numeric/100)::int;if blocks=0 then perform kv.map_fail('FULL_HP');end if;
   duration:=ceil(blocks*10000*greatest(.25,1-kv.tech_bonus(s,mods,'repair_time_reduction')))::bigint;cost:=ceil(blocks*5*(1-kv.tech_bonus(s,mods,'repair_cost_reduction')))::int;metal:=(s->'w'->>'metal')::int;q:=greatest(0,cost-metal);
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
  elsif p_action='attack_player' then
   if ch<6 or a is null or f.status not in ('idle','capture') or f.until_ms>t then perform kv.map_fail('PVP_LOCKED');end if;
   if not exists(select 1 from kv.map_capture where world_id=f.world_id and node_id=f.node_id) then perform kv.map_fail('SAFE_ZONE');end if;
   select o.* into other from kv.map_fleets o where o.world_id=f.world_id and o.home=p_args->>'home' and o.fleet_no::text=p_args->>'enemyFleet' and o.node_id=f.node_id and o.user_id<>p_user and o.hp>0 and o.status in ('idle','capture') and o.until_ms<=t for update;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
   select alliance_id into oa from kv.map_members where user_id=other.user_id;if oa is null or oa=a then perform kv.map_fail('FRIENDLY');end if;
   select state into others from kv.authority_states where user_id=other.user_id;othermods:=kv.tech_extras(other.user_id,t);select * into ost from kv.s4_ship(other.user_id,other.fleet_no,other.tier,others,othermods);hp:=least(f.hp,st.hp);ehp:=least(other.hp,ost.hp);rounds:=0;
   for i in 1..5 loop exit when hp<=0 or ehp<=0;hp:=greatest(0,hp-kv.map_damage(floor(ost.attack*(1+kv.tech_bonus(others,othermods,'pvp_attack_bonus')))::int,floor(st.armor*(1+kv.tech_bonus(s,mods,'pvp_armor_bonus')))::int));ehp:=greatest(0,ehp-kv.map_damage(floor(st.attack*(1+kv.tech_bonus(s,mods,'pvp_attack_bonus')))::int,floor(ost.armor*(1+kv.tech_bonus(others,othermods,'pvp_armor_bonus')))::int));rounds:=rounds+1;end loop;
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
 perform kv.s4_credit_deposit(p_user);
 insert into kv.map_receipts(user_id,id,request,result) values(p_user,p_id,req,res);
 -- Durable map command receipts; no time-based replay window during early access.
 return res||jsonb_build_object('live',kv.map_live_slot(p_user,t,p_fleet));
end $$;
do $$ declare x record;begin
 for x in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='kv' and (left(p.proname,3)='s4_' or p.proname in ('map_rescue_slot','map_settle_slot','map_deposit_slot','map_live_slot')) loop
 execute 'revoke all on function '||x.sig||' from public,anon,authenticated';
 execute 'grant execute on function '||x.sig||' to service_role';
 end loop;
end $$;
revoke all on function public.kv_map_play(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_map_play(uuid,text,text,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
