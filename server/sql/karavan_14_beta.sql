-- Stage 6: closed beta. Private operator role, invitation audit, bug reports.
-- No changes to existing player states, resources, cities, or ordinary auth.
begin;
create table if not exists kv.s6_admins(user_id uuid primary key references auth.users(id) on delete cascade);
-- Only bootstrap the role when the project has exactly one existing protected player.
insert into kv.s6_admins(user_id)
select user_id from kv.authority_states
where (select count(*) from kv.authority_states)=1 and (select count(*) from auth.users)=1 and not exists(select 1 from kv.s6_admins)
on conflict do nothing;
create table if not exists kv.s6_invites(
 id uuid primary key, owner uuid not null references auth.users(id) on delete cascade,
 email text not null check(char_length(email) between 5 and 254), created_at timestamptz not null default now(),
 status text not null default 'pending' check(status in ('pending','issued','failed')),
 finished_at timestamptz
);
create index if not exists s6_invites_owner_date on kv.s6_invites(owner,created_at desc);
create table if not exists kv.s6_feedback(
 id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('bug','balance','suggestion','connection')),
 body text not null check(char_length(body) between 10 and 800),
 created_at timestamptz not null default now(),
 status text not null default 'new' check(status in ('new','review','closed'))
);
create index if not exists s6_feedback_user_date on kv.s6_feedback(user_id,created_at desc);
create index if not exists s6_feedback_status_date on kv.s6_feedback(status,created_at desc);
create table if not exists kv.s6_rate(user_id uuid primary key references auth.users(id) on delete cascade, starts timestamptz not null,n integer not null);
alter table kv.s6_admins enable row level security;
alter table kv.s6_invites enable row level security;
alter table kv.s6_feedback enable row level security;
alter table kv.s6_rate enable row level security;
revoke all on kv.s6_admins,kv.s6_invites,kv.s6_feedback,kv.s6_rate from public,anon,authenticated;
grant select on kv.s6_admins to service_role;
grant select,insert,update on kv.s6_invites,kv.s6_feedback,kv.s6_rate to service_role;
-- Target the hot world-wide completion query and monitoring windows.
create index if not exists s6_fleet_due on kv.map_fleets(world_id,until_ms,user_id,fleet_no) where status not in ('idle','capture','season');
create index if not exists s6_fleet_node on kv.map_fleets(world_id,node_id,status);
create index if not exists s6_map_receipt_date on kv.map_receipts(at desc);
create index if not exists s6_authority_receipt_date on kv.authority_receipts(created_at desc);
create index if not exists s6_map_rate_date on kv.map_play_rate(at desc);
create index if not exists s6_authority_rate_date on kv.authority_rate(window_at desc);
create index if not exists s6_map_member_alliance on kv.map_members(alliance_id);
create or replace function public.kv_beta(p_user uuid,p_cmd text,p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare admin boolean; rid uuid; k text; b text; em text; st text; n int; t timestamptz:=clock_timestamp(); outj jsonb; existing kv.s6_invites;
begin
 if p_user is null or p_args is null or jsonb_typeof(p_args)<>'object' or pg_column_size(p_args)>5000 then return jsonb_build_object('ok',false,'code','BAD_REQUEST'); end if;
 admin:=exists(select 1 from kv.s6_admins where user_id=p_user);
 if p_cmd not in ('status','feedback','report','invite_begin','invite_finish') then return jsonb_build_object('ok',false,'code','BAD_REQUEST'); end if;
 if p_cmd in ('report','invite_begin','invite_finish') and not admin then return jsonb_build_object('ok',false,'code','FORBIDDEN'); end if;
 if p_cmd<>'invite_finish' then
  insert into kv.s6_rate as r(user_id,starts,n) values(p_user,t,1)
  on conflict(user_id) do update set n=case when r.starts<t-interval '1 minute' then 1 else r.n+1 end,starts=case when r.starts<t-interval '1 minute' then t else r.starts end returning r.n into n;
  if n>30 then return jsonb_build_object('ok',false,'code','RATE_LIMIT'); end if;
 end if;
 if p_cmd='status' then
  outj:=jsonb_build_object('ok',true,'admin',admin,'reports',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,kind,body,status,created_at from kv.s6_feedback where user_id=p_user order by created_at desc limit 15)x),'[]'::jsonb));
  if admin then
   outj:=outj||jsonb_build_object('metrics',jsonb_build_object(
    'players',(select count(*) from kv.authority_states),
    'active5',(select count(*) from kv.authority_states s left join kv.map_play_rate m using(user_id) left join kv.authority_rate a using(user_id) where greatest(s.updated_at,m.at,a.window_at)>t-interval '5 minutes'),
    'active24',(select count(*) from kv.authority_states s left join kv.map_play_rate m using(user_id) left join kv.authority_rate a using(user_id) where greatest(s.updated_at,m.at,a.window_at)>t-interval '24 hours'),
    'fleets',(select count(*) from kv.map_fleets),
    'alliances',(select count(*) from kv.map_alliances),
    'queue',(select count(*) from kv.s5_arena_queue where seen>kv.map_ms()-45000),
    'matches',(select count(*) from kv.s5_arena where finished is null and ends>kv.map_ms() and not practice),
    'commands24',(select count(*) from kv.map_receipts where at>t-interval '24 hours')+(select count(*) from kv.authority_receipts where created_at>t-interval '24 hours'),
    'declines24',(select count(*) from kv.map_receipts where at>t-interval '24 hours' and result->>'ok'='false')+(select count(*) from kv.authority_receipts where created_at>t-interval '24 hours' and result->>'ok'='false'),
    'worlds',coalesce((select jsonb_agg(to_jsonb(x)) from (select world_id,count(*) filter(where user_id is not null) occupied,count(*) capacity from kv.map_city_slots group by world_id order by world_id)x),'[]'::jsonb)),
    'inbox',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,kind,body,status,created_at from kv.s6_feedback where status<>'closed' order by created_at desc limit 60)x),'[]'::jsonb),
    'invites',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,email,status,created_at from kv.s6_invites where owner=p_user order by created_at desc limit 20)x),'[]'::jsonb));
  end if;
  return outj;
 end if;
 if coalesce(p_args->>'id','')!~'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
 rid:=(p_args->>'id')::uuid;
 if p_cmd='feedback' then
  k:=p_args->>'kind'; b:=btrim(p_args->>'body');
  if k is null or k not in ('bug','balance','suggestion','connection') or b is null or char_length(b) not between 10 and 800 then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
  perform pg_advisory_xact_lock(hashtextextended('s6-report:'||p_user::text,0));
  if exists(select 1 from kv.s6_feedback where id=rid and user_id=p_user and kind=k and body=b) then return jsonb_build_object('ok',true,'repeat',true);end if;
  if exists(select 1 from kv.s6_feedback where id=rid) then return jsonb_build_object('ok',false,'code','ID_REUSED');end if;
  if (select count(*) from kv.s6_feedback where user_id=p_user and created_at>t-interval '24 hours')>=5 then return jsonb_build_object('ok',false,'code','DAILY_LIMIT');end if;
  insert into kv.s6_feedback(id,user_id,kind,body) values(rid,p_user,k,b);
 elsif p_cmd='report' then
  st:=p_args->>'status'; if st is null or st not in ('review','closed') then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
  update kv.s6_feedback set status=st where id=rid;
  if not found then return jsonb_build_object('ok',false,'code','NOT_FOUND');end if;
 elsif p_cmd='invite_begin' then
  em:=lower(btrim(p_args->>'email'));
  if em is null or char_length(em)>254 or em!~'^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then return jsonb_build_object('ok',false,'code','BAD_EMAIL');end if;
  perform pg_advisory_xact_lock(hashtextextended('s6-invites',0));
  if exists(select 1 from kv.s6_invites where id=rid) then return jsonb_build_object('ok',false,'code','ID_REUSED');end if;
  if exists(select 1 from kv.s6_invites where email=em and (status='issued' or status='pending' and created_at>t-interval '10 minutes')) then return jsonb_build_object('ok',false,'code','INVITE_EXISTS');end if;
  if (select count(*) from kv.s6_invites where owner=p_user and created_at>t-interval '24 hours')>=10 then return jsonb_build_object('ok',false,'code','DAILY_LIMIT');end if;
  insert into kv.s6_invites(id,owner,email) values(rid,p_user,em);
 elsif p_cmd='invite_finish' then
  st:=p_args->>'status';if st is null or st not in ('issued','failed') then return jsonb_build_object('ok',false,'code','BAD_REQUEST');end if;
  update kv.s6_invites set status=st,finished_at=t where id=rid and owner=p_user and status='pending';
  if not found then return jsonb_build_object('ok',false,'code','NOT_FOUND');end if;
 end if;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.kv_beta(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.kv_beta(uuid,text,jsonb) to service_role;
-- Triggers run as triggers, not as public API calls. Keep legacy functions used by
-- the old project intact; close only trigger execution grants and fixed-path helpers.
do $$
declare f record;
begin
 for f in select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) args
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.prosecdef and p.prorettype in ('trigger'::regtype,'event_trigger'::regtype)
 loop execute format('revoke execute on function %I.%I(%s) from public,anon,authenticated',f.nspname,f.proname,f.args);end loop;
 if to_regprocedure('kv.fail(text,jsonb)') is not null then execute 'alter function kv.fail(text,jsonb) set search_path = '''''; end if;
 if to_regprocedure('kv.ms(timestamp with time zone)') is not null then execute 'alter function kv.ms(timestamptz) set search_path = '''''; end if;
end $$;
commit;
