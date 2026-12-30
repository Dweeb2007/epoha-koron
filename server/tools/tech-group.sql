-- Private shared technology state. All mutations are invoked from the existing world-locked RPC.
create table if not exists kv.tech_shared_catalog(
 id text primary key,scope text not null check(scope in ('alliance','season')),branch text not null,name text not null,ord int not null,prereq text,
 effect text not null,value numeric not null,step numeric not null,max_level int not null check(max_level=5),academy_min int not null,points int not null,seconds int not null
);
-- CATALOG_INSERT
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
