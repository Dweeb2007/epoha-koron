-- A protected event ledger derived from real server commits. Period 0 stores pre-update lifetime baseline only.
create table kv.s5_catalog(id text primary key,kind text not null check(kind in ('daily','weekly','achievement','rotating','season')),name_ru text not null,metric text not null,target_id text not null,target_count int not null check(target_count>0),band int not null,hall_min int not null,chapter_min int not null,previous_id text,duration_s int,reward jsonb);
-- CATALOG
create table kv.s5_skill_catalog(id text primary key,captain_id text not null references kv.s4_captain_catalog(id),name_ru text not null,slot text not null,effect_key text not null,effect_value numeric not null,duration_s int not null,cooldown_s int not null,range_units int not null,context text not null,unlock_captain_level int not null,max_uses_per_run int);
-- SKILLS
create table kv.s5_metrics(user_id uuid not null references auth.users(id) on delete cascade,day_no bigint not null,metric text not null,target text not null,count bigint not null check(count>=0),primary key(user_id,day_no,metric,target));
create index s5_metrics_lifetime on kv.s5_metrics(user_id,metric,target);
create table kv.s5_metric_events(user_id uuid not null references auth.users(id) on delete cascade,event_id text not null,metric text not null,target text not null,primary key(user_id,event_id,metric,target));
create table kv.s5_claims(user_id uuid not null references auth.users(id) on delete cascade,kind text not null,period bigint not null,group_key text not null,catalog_id text not null,claimed bigint not null,primary key(user_id,kind,period,group_key));
create table kv.s5_login_catalog(day_index int primary key,reward jsonb not null);
-- LOGIN
create table kv.s5_login(user_id uuid primary key references auth.users(id) on delete cascade,last_day bigint not null,streak int not null check(streak>0));
create table kv.s5_skill_state(user_id uuid not null,fleet_no int not null,id text not null references kv.s5_skill_catalog(id),used_at bigint not null,ready_at bigint not null,active_until bigint not null,run_start bigint not null default 0,primary key(user_id,fleet_no,id),foreign key(user_id,fleet_no) references kv.map_fleets(user_id,fleet_no) on delete cascade);
-- One real route (rescue / scout / storm / relief delivery) per mission; no client-supplied destination/rewards.
alter table kv.map_fleets drop constraint map_fleets_status_check;
alter table kv.map_fleets add constraint map_fleets_status_check check(status in ('idle','travel','gather','combat','repair','rescued','capture','tow','building','upgrading','trade','contract','season','mission'));
create table kv.s5_missions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,fleet_no int not null,kind text not null check(kind in ('rescue','scout','storm','auria','help')),alliance_id uuid references kv.map_alliances(id) on delete set null,target text not null references kv.map_nodes(id),day_no bigint not null,eta bigint not null,completed bigint,foreign key(user_id,fleet_no) references kv.map_fleets(user_id,fleet_no) on delete cascade);
create index s5_missions_player on kv.s5_missions(user_id,day_no,kind);
create table kv.s5_reports(id uuid primary key references kv.s5_missions(id) on delete cascade,alliance_id uuid not null references kv.map_alliances(id) on delete cascade,target text not null references kv.map_nodes(id),at_ms bigint not null,summary jsonb not null);
create index s5_reports_alliance on kv.s5_reports(alliance_id,at_ms desc);
-- The arena is separate from owned ships. Ranked matches contain eight real players only; bots can never earn rank or rewards.
create table kv.s5_arena_queue(user_id uuid primary key references auth.users(id) on delete cascade,joined bigint not null,seen bigint not null);
create table kv.s5_arena(id uuid primary key default gen_random_uuid(),practice boolean not null,created bigint not null,ends bigint not null,last_ms bigint not null,score_a bigint not null default 0,score_b bigint not null default 0,finished bigint,winner int check(winner in (0,1,2)),season_no bigint not null);
create index s5_arena_finished_ranked on kv.s5_arena(finished) where not practice and finished is not null;
create index s5_arena_running on kv.s5_arena(ends) where finished is null;
create table kv.s5_arena_player(match_id uuid not null references kv.s5_arena(id) on delete cascade,slot int not null check(slot between 1 and 8),user_id uuid references auth.users(id) on delete set null,team int not null check(team in (1,2)),name text not null,station int not null default 0 check(station between 0 and 2),destination int not null default 0 check(destination between 0 and 2),arrival bigint not null default 0,hp int not null default 1200 check(hp between 0 and 1200),ready bigint not null default 0,respawn bigint not null default 0,damage bigint not null default 0,kills int not null default 0,is_bot boolean not null,primary key(match_id,slot),unique(match_id,user_id));
create index s5_arena_player_user on kv.s5_arena_player(user_id,match_id);
create table kv.s5_arena_rating(user_id uuid not null references auth.users(id) on delete cascade,season_no bigint not null,rating int not null default 1000,wins int not null default 0,losses int not null default 0,draws int not null default 0,primary key(user_id,season_no));
create index s5_arena_leaderboard on kv.s5_arena_rating(season_no,rating desc,user_id);
-- Wars are mutual, and award score from real combat only; no bypass of normal territorial attack rules.
create table kv.s5_wars(id uuid primary key default gen_random_uuid(),a uuid not null references kv.map_alliances(id) on delete cascade,b uuid not null references kv.map_alliances(id) on delete cascade,created bigint not null,begins bigint,ends bigint,status text not null check(status in ('invited','active','declined','finished')),score_a bigint not null default 0,score_b bigint not null default 0,truce_a boolean not null default false,truce_b boolean not null default false,check(a<>b));
create index s5_wars_a on kv.s5_wars(a,status);
create index s5_wars_b on kv.s5_wars(b,status);
create table kv.s5_war_log(war_id uuid not null references kv.s5_wars(id) on delete cascade,event_id text not null,user_id uuid not null references auth.users(id) on delete cascade,damage int not null,at_ms bigint not null,primary key(war_id,event_id));
create table kv.s5_navigation_vote(season_no bigint not null,user_id uuid not null references auth.users(id) on delete cascade,world_id text not null references kv.map_worlds(id),choice text not null check(choice in ('dispatcher','direct')),at_ms bigint not null,primary key(season_no,user_id));
create table kv.s5_port_work(season_no bigint not null,site text not null references kv.s4_season_sites(id),world_id text not null references kv.map_worlds(id),work int not null check(work between 0 and 300),primary key(season_no,site,world_id));
create table kv.s5_port_daily(user_id uuid not null references auth.users(id) on delete cascade,day_no bigint not null,n int not null,primary key(user_id,day_no));
