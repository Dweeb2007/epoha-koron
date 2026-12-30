-- M0/M2: изолированный авторитетный прототип. НЕ изменяет public.saves или kv.players.
-- Развёртывать на тестовой БД перед включением клиентского режима.
begin;
create schema if not exists kv;
create table if not exists kv.authority_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) < 500000),
  updated_at timestamptz not null default now()
);
create table if not exists kv.authority_receipts (
  user_id uuid not null references kv.authority_states(user_id) on delete cascade,
  command_id text not null check (command_id ~ '^[a-zA-Z0-9_-]{8,80}$'),
  request jsonb not null check (pg_column_size(request) < 12000),
  result jsonb not null check (pg_column_size(result) < 500000),
  created_at timestamptz not null default now(),
  primary key (user_id, command_id)
);
alter table kv.authority_states enable row level security;
alter table kv.authority_receipts enable row level security;
revoke all on kv.authority_states, kv.authority_receipts from public, anon, authenticated;
grant usage on schema kv to service_role;
grant select, insert, update on kv.authority_states to service_role;
grant select, insert on kv.authority_receipts to service_role;

-- Только доверенный Edge Function вызывает эти RPC от service_role.
-- SECURITY INVOKER: полномочия не повышаются; ACL дополнительно закрывает оба RPC.
create or replace function public.kv_authority_load(p_user uuid, p_id text default null)
returns jsonb language sql security invoker set search_path = '' as $$
  select jsonb_build_object('revision', coalesce(s.revision, 0),
    'state', s.state, 'now', floor(extract(epoch from statement_timestamp()) * 1000)::bigint,
    'receipt', case when r.command_id is null then null
      else jsonb_build_object('request', r.request, 'result', r.result) end)
  from (select p_user as uid) x
  left join kv.authority_states s on s.user_id = x.uid
  left join kv.authority_receipts r on r.user_id = x.uid and r.command_id = p_id
$$;

create or replace function public.kv_authority_commit(
  p_user uuid, p_expected bigint, p_id text, p_request jsonb, p_state jsonb, p_result jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare h jsonb; v_revision bigint;
begin
  if p_user is null or p_expected is null or p_expected < 0
    or p_state is null or p_state->>'uid' is distinct from p_user::text
    or p_state->>'kv' is distinct from '1' or p_result is null
    or (p_id is null) <> (p_request is null) then
    raise exception 'invalid commit' using errcode = '22023';
  end if;
  -- Один поток записи на капитана, в том числе при первом создании порта.
  perform pg_advisory_xact_lock(hashtextextended('kv_authority:' || p_user::text, 0));
  h := public.kv_authority_load(p_user, p_id);
  if h->'receipt' <> 'null'::jsonb then
    if h->'receipt'->'request' <> p_request then
      return h - 'receipt' || jsonb_build_object('code','ID_REUSED');
    end if;
    return h - 'receipt' || jsonb_build_object('result',h->'receipt'->'result','repeat',true);
  end if;
  v_revision := (h->>'revision')::bigint;
  if v_revision <> p_expected then return jsonb_build_object('conflict',true); end if;
  if p_expected = 0 then
    -- Новые тестовые порты только с операции create. Прежнее сохранение не импортируется.
    if p_request->>'op' is distinct from 'create' then raise exception 'create required'; end if;
    insert into kv.authority_states(user_id,revision,state) values(p_user,1,p_state);
  else
    update kv.authority_states set revision = v_revision + 1, state = p_state,
      updated_at = statement_timestamp() where user_id = p_user;
  end if;
  if p_id is not null then
    insert into kv.authority_receipts(user_id,command_id,request,result)
      values(p_user,p_id,p_request,p_result);
  end if;
  return public.kv_authority_load(p_user, null) - 'receipt' || jsonb_build_object('result',p_result);
end $$;

revoke all on function public.kv_authority_load(uuid,text),
  public.kv_authority_commit(uuid,bigint,text,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.kv_authority_load(uuid,text),
  public.kv_authority_commit(uuid,bigint,text,jsonb,jsonb,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
