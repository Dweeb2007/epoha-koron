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
-- CONTRACT_CATALOG
create table kv.s4_contract_jobs(id uuid primary key default gen_random_uuid(),world_id text not null references kv.map_worlds(id),alliance_id uuid references kv.map_alliances(id) on delete set null,user_id uuid not null references auth.users(id) on delete cascade,fleet_no int not null,contract_id text not null references kv.s4_contract_catalog(id),day_no bigint not null,first_stop text not null references kv.map_nodes(id),second_stop text not null references kv.map_nodes(id),eta bigint not null,status text not null default 'transit' check(status in ('transit','complete')),xp_paid boolean not null default false,unique(alliance_id,contract_id,day_no));
create index s4_contract_jobs_owner on kv.s4_contract_jobs(user_id,status);
create index s4_contract_jobs_alliance on kv.s4_contract_jobs(alliance_id,day_no);
alter table kv.s4_contract_catalog enable row level security;
alter table kv.s4_contract_jobs enable row level security;
revoke all on kv.s4_contract_catalog,kv.s4_contract_jobs from public,anon,authenticated;
grant select,insert,update,delete on kv.s4_contract_catalog,kv.s4_contract_jobs to service_role;
