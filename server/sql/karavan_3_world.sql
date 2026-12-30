-- Stage 1B. Isolated protected multiplayer; legacy tables/RPC remain untouched.
begin;
create table if not exists kv.authority_runs (
 id uuid primary key, owner uuid not null references auth.users(id) on delete cascade,
 revision bigint not null default 1 check(revision>0),
 data jsonb not null check(jsonb_typeof(data)='object' and pg_column_size(data)<30000),
 code text not null check(code ~ '^[A-Z2-9]{6}$'),
 closed_at timestamptz, delivered_at timestamptz,
 delivered_by uuid, updated_at timestamptz not null default now()
);
create unique index if not exists ar_owner_active on kv.authority_runs(owner) where closed_at is null;
create unique index if not exists ar_code_active on kv.authority_runs(code) where closed_at is null;
create index if not exists ar_delivered on kv.authority_runs(delivered_by) where delivered_at is not null;
create index if not exists ar_active_time on kv.authority_runs(updated_at desc) where closed_at is null;
create index if not exists ar_owner_recent on kv.authority_runs(owner,updated_at desc);
create table if not exists kv.authority_helpers (
 user_id uuid primary key references auth.users(id) on delete cascade,
 run_id uuid not null references kv.authority_runs(id) on delete cascade
);
create index if not exists ar_helpers_run on kv.authority_helpers(run_id);
create index if not exists ar_states_seen on kv.authority_states(updated_at desc);
create index if not exists ar_receipts_age on kv.authority_receipts(user_id,created_at);
create table if not exists kv.authority_rate (
 user_id uuid primary key references auth.users(id) on delete cascade,
 window_at timestamptz not null, n integer not null check(n>=0)
);
-- Preserve pre-transition saves as a private snapshot. No automatic import of untrusted resources.
create table if not exists kv.authority_archive (
 user_id uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null, archived_at timestamptz not null default now()
);
insert into kv.authority_archive(user_id,data) select user_id,data from public.saves
 where data->>'kv'='1' on conflict do nothing;
alter table kv.authority_runs enable row level security;
alter table kv.authority_helpers enable row level security;
alter table kv.authority_rate enable row level security;
alter table kv.authority_archive enable row level security;
revoke all on kv.authority_runs,kv.authority_helpers,kv.authority_rate,kv.authority_archive from public,anon,authenticated;
grant select,insert,update on kv.authority_runs,kv.authority_helpers,kv.authority_rate to service_role;
grant delete on kv.authority_helpers,kv.authority_receipts to service_role;
grant select on kv.authority_archive to service_role;

-- Return trusted inputs only to the Edge function. For a join, lookup by code or public run ID.
create or replace function public.kv_world_load(p_user uuid,p_id text,p_target uuid default null,p_code text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select public.kv_authority_load(p_user,p_id) || jsonb_build_object(
 'legacy',exists(select 1 from kv.authority_archive where user_id=p_user),
 'own',(select jsonb_build_object('id',r.id,'revision',r.revision,'data',r.data)
   from kv.authority_runs r where r.owner=p_user and r.closed_at is null limit 1),
 'assist',(select jsonb_build_object('id',r.id,'revision',r.revision,'data',r.data)
   from kv.authority_helpers h join kv.authority_runs r on r.id=h.run_id
   where h.user_id=p_user and (r.closed_at is null or r.closed_at>now()-interval '3 minutes') limit 1),
 'target',(select jsonb_build_object('id',r.id,'revision',r.revision,'data',r.data)
   from kv.authority_runs r where r.closed_at is null and
   ((p_target is not null and r.id=p_target and r.data->>'open'='true')
   or (p_code is not null and r.code=p_code and (r.data->>'codeUntil')::bigint>floor(extract(epoch from now())*1000)::bigint))
   limit 1),
 'sky',coalesce((select jsonb_agg(x.c) from (
   select jsonb_build_object('id',s.user_id,'name',s.state->>'name','school',s.state->>'school',
   'hall',(s.state->'b'->>'hall')::int,'tier',(s.state->'ship'->>'tier')::int,
   'chapter',(s.state->>'chapter')::int,
   'trip',case when jsonb_typeof(s.state->'ship'->'trip')='object' and
      (s.state->'ship'->'trip'->'t'->>-1)::bigint>floor(extract(epoch from now())*1000)::bigint
      then jsonb_build_object('r',s.state->'ship'->'trip'->'route',
      'a',s.state->'ship'->'trip'->'t'->>0,'b',s.state->'ship'->'trip'->'t'->>-1) else null end,
   'assists',(select count(*) from kv.authority_runs rr where rr.delivered_by=s.user_id and rr.delivered_at is not null)) c
   from kv.authority_states s where s.user_id<>p_user and s.updated_at>now()-interval '60 seconds'
   order by s.updated_at desc limit 60) x),'[]'::jsonb),
 'calls',coalesce((select jsonb_agg(x.c) from (
   select jsonb_build_object('id',r.id,'owner',r.owner,'name',r.data->>'ownerName','school',r.data->>'ownerSchool',
   'engine',r.data->>'engine','station',r.data->'station','helpers',jsonb_array_length(r.data->'members')) c
   from kv.authority_runs r join kv.authority_states s on s.user_id=r.owner
   where r.owner<>p_user and r.closed_at is null and r.data->>'open'='true'
     and r.data->>'engine' in ('aboard','tethered') and s.updated_at>now()-interval '90 seconds'
   order by r.updated_at desc limit 20) x),'[]'::jsonb),
 'online',(select count(*) from kv.authority_states where updated_at>now()-interval '60 seconds'),
 'assists',(select count(*) from kv.authority_runs where delivered_by=p_user and delivered_at is not null))
$$;

-- State, receipt, shared engine and helper association are committed atomically.
-- Per-player and per-run CAS; no world-wide lock. Locks always acquired player then run.
create or replace function public.kv_world_commit(
 p_user uuid,p_expected bigint,p_id text,p_request jsonb,p_state jsonb,p_result jsonb,
 p_run jsonb default null,p_membership text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare h jsonb; cur kv.authority_runs; rid uuid; rrev bigint; d jsonb; base jsonb; v_now timestamptz := clock_timestamp(); v_n int;
begin
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||p_user::text,0));
 h := public.kv_authority_load(p_user,p_id);
 if h->'receipt'<>'null'::jsonb then
   if h->'receipt'->'request'<>p_request then return h-'receipt'||jsonb_build_object('code','ID_REUSED'); end if;
   return h-'receipt'||jsonb_build_object('result',h->'receipt'->'result','repeat',true);
 end if;
 if (h->>'revision')::bigint<>p_expected then return jsonb_build_object('conflict',true); end if;
 -- 100 committed requests per 10 seconds, per authenticated player. Not a global lock.
 insert into kv.authority_rate as ar(user_id,window_at,n) values(p_user,v_now,1)
 on conflict(user_id) do update set
   n=case when ar.window_at<v_now-interval '10 seconds' then 1 else ar.n+1 end,
   window_at=case when ar.window_at<v_now-interval '10 seconds' then v_now else ar.window_at end
 returning n into v_n;
 if v_n>100 then return h-'receipt'||jsonb_build_object('code','RATE_LIMIT'); end if;
 if p_run is not null then
   rid := (p_run->>'id')::uuid; rrev := (p_run->>'revision')::bigint; d := p_run->'data';
   -- Advisory lock also serializes two attempts to create the same run ID.
   perform pg_advisory_xact_lock(hashtextextended('kv_authority_run:'||rid::text,0));
   select * into cur from kv.authority_runs where id=rid for update;
   if (found and cur.revision<>rrev) or (not found and rrev<>0) then return jsonb_build_object('conflict',true); end if;
   if p_run->>'write'='true' then
     if d->>'id' is distinct from rid::text or d->>'owner' is null then raise exception 'invalid run'; end if;
     if rrev=0 then
       if d->>'owner' is distinct from p_user::text then raise exception 'invalid owner'; end if;
       insert into kv.authority_runs(id,owner,revision,data,code,closed_at,delivered_at,delivered_by)
       values(rid,p_user,1,d,d->>'code',to_timestamp((d->>'closedAt')::double precision/1000),
       to_timestamp((d->>'deliveredAt')::double precision/1000),(d->>'deliveredBy')::uuid);
     else
       if d->>'owner' is distinct from cur.owner::text then raise exception 'invalid owner'; end if;
       update kv.authority_runs set revision=rrev+1,data=d,code=d->>'code',updated_at=v_now,
       closed_at=to_timestamp((d->>'closedAt')::double precision/1000),
       delivered_at=to_timestamp((d->>'deliveredAt')::double precision/1000),delivered_by=(d->>'deliveredBy')::uuid where id=rid;
     end if;
   end if;
   if p_membership='join' then
     insert into kv.authority_helpers(user_id,run_id) values(p_user,rid)
     on conflict(user_id) do update set run_id=excluded.run_id;
   elsif p_membership='leave' then
     delete from kv.authority_helpers where user_id=p_user and run_id=rid;
   end if;
 elsif p_membership is not null then raise exception 'missing run'; end if;
 base:=public.kv_authority_commit(p_user,p_expected,p_id,p_request,p_state,p_result);
 if base->>'conflict'='true' or base?'code' or base->>'repeat'='true' then
   -- Should be impossible under the same user lock: rollback everything, never partial commit.
   raise exception 'authority commit conflict';
 end if;
 -- Durable receipts for seven days. A retry retains the original revision and cannot
 -- mutate after expiration. Purge only once per minute (based on previous state time).
 if p_expected>0 and (p_expected%60=0) then
   delete from kv.authority_receipts where user_id=p_user and created_at<v_now-interval '7 days';
 end if;
 return base;
exception when unique_violation then return jsonb_build_object('conflict',true);
end $$;
revoke all on function public.kv_world_load(uuid,text,uuid,text),
 public.kv_world_commit(uuid,bigint,text,jsonb,jsonb,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.kv_world_load(uuid,text,uuid,text),
 public.kv_world_commit(uuid,bigint,text,jsonb,jsonb,jsonb,jsonb,text) to service_role;
notify pgrst,'reload schema';
commit;
