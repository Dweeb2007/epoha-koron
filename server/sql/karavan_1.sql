-- «Небесный караван» — общее небо для многих игроков.
-- Что даёт: капитаны видят друг друга (кто в игре, чьи корабли в пути), могут звать на помощь к «Кромке»
-- и прилетать на зов. Двигатель один: кто первым подобрал, тот и везёт — это решает сервер.
--
-- Как поставить: Supabase → SQL Editor → вставить весь файл → Run. Повторный запуск ничего не ломает и не стирает.
-- Таблицы лежат в схеме kv и снаружи недоступны. Игра вызывает только две функции: public.kv_sync и public.kv_cmd.
-- Имена команд и коды ошибок — из технического задания (стр. 34–35): party.create, party.join, run.pickup, trip.return …

create schema if not exists kv;

create table if not exists kv.players (            -- капитан: открытая карточка и «я в игре»
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Капитан',
  school text not null default 'blue',
  hall int not null default 1,
  tier int not null default 1,
  chapter int not null default 1,
  trip jsonb,                                       -- рейс по карте: {r: узлы, a: начало, b: конец} — время сервера, мс
  assists int not null default 0,                   -- сколько раз доставил чужой двигатель
  seen_at timestamptz not null default now()
);
create table if not exists kv.runs (                -- рейс владельца к «Кромке» и его двигатель
  id bigserial primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  code text not null,                               -- одноразовый код приглашения
  code_until timestamptz not null,                  -- код действует 10 минут
  is_open boolean not null default true,            -- зов виден всем капитанам в игре
  engine text not null default 'aboard',            -- aboard → tethered → carried → port
  station boolean not null default true,            -- станция ещё на месте
  aboard int not null default 0,                    -- сколько пассажиров владелец уже взял
  carrier uuid,                                     -- кто везёт двигатель
  hold_until timestamptz,                           -- подобрал, но ещё не вылетел: держит груз, пока на связи
  home_at timestamptz,                              -- вылет подтверждён: когда двигатель будет в порту владельца
  delivered_by uuid,
  delivered_at timestamptz,
  rev int not null default 1,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create unique index if not exists runs_owner_active on kv.runs(owner) where closed_at is null;
create unique index if not exists runs_code_active on kv.runs(code) where closed_at is null;
create table if not exists kv.members (             -- помощники рейса: у каждого свой учебный почтовик
  run_id bigint not null references kv.runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  school text not null default 'blue',
  joined_at timestamptz not null default now(),
  arrive_at timestamptz not null,                   -- когда почтовик помощника дойдёт до станции
  left_at timestamptz,
  primary key (run_id, user_id)
);
create index if not exists members_user on kv.members(user_id) where left_at is null;
create table if not exists kv.receipts (            -- квитанции: одна команда — одна выдача
  actor uuid not null,
  command_id text not null,
  body text not null,
  result jsonb not null,
  at timestamptz not null default now(),
  primary key (actor, command_id)
);
alter table kv.players enable row level security;
alter table kv.runs enable row level security;
alter table kv.members enable row level security;
alter table kv.receipts enable row level security;
revoke all on schema kv from anon, authenticated;

-- ---------- служебные функции (снаружи не вызываются) ----------
create or replace function kv.fail(p_code text, p_run jsonb default null) returns jsonb language sql immutable as $$
  select jsonb_build_object('ok', false, 'code', p_code) || case when p_run is null then '{}'::jsonb else jsonb_build_object('run', p_run) end
$$;
create or replace function kv.ms(p_t timestamptz) returns bigint language sql stable as $$
  select case when p_t is null then null else greatest(0, (extract(epoch from p_t - now()) * 1000)::bigint) end
$$;
create or replace function kv.view(r kv.runs) returns jsonb language sql stable set search_path = kv, public as $$
  select jsonb_build_object(
    'id', r.id, 'owner', r.owner,
    'owner_name', (select p.name from kv.players p where p.user_id = r.owner),
    'owner_school', (select p.school from kv.players p where p.user_id = r.owner),
    'code', r.code, 'code_ms', kv.ms(r.code_until), 'open', r.is_open,
    'engine', r.engine, 'station', r.station, 'aboard', r.aboard,
    'carrier', r.carrier, 'carrier_name', (select p.name from kv.players p where p.user_id = r.carrier),
    'home_ms', kv.ms(r.home_at),
    'delivered_by', r.delivered_by, 'delivered_name', (select p.name from kv.players p where p.user_id = r.delivered_by),
    'rev', r.rev, 'closed', r.closed_at is not null,
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.name, 'school', m.school, 'eta_ms', kv.ms(m.arrive_at)) order by m.joined_at)
                         from kv.members m where m.run_id = r.id and m.left_at is null), '[]'::jsonb))
$$;
-- Всё, что случается по времени: доставка по расписанию и возврат груза на трос, если перевозчик пропал до вылета.
create or replace function kv.tick(p_id bigint) returns kv.runs language plpgsql set search_path = kv, public as $$
declare r kv.runs;
begin
  select * into r from kv.runs x where x.id = p_id for update;
  if not found then return null; end if;
  if r.engine = 'carried' and r.home_at is not null and now() >= r.home_at then
    update kv.runs x set engine = 'port', delivered_by = r.carrier, delivered_at = r.home_at, carrier = null, hold_until = null, home_at = null, rev = x.rev + 1
      where x.id = p_id returning * into r;
    if r.delivered_by <> r.owner then update kv.players p set assists = p.assists + 1 where p.user_id = r.delivered_by; end if;
  elsif r.engine = 'carried' and r.home_at is null and r.hold_until is not null and now() > r.hold_until then
    update kv.runs x set engine = 'tethered', carrier = null, hold_until = null, rev = x.rev + 1 where x.id = p_id returning * into r;
  end if;
  return r;
end $$;

-- party.create: владелец зовёт на помощь (или обновляет код). args: engine aboard|tethered, station, aboard, open
create or replace function kv.c_create(me uuid, a jsonb) returns jsonb language plpgsql set search_path = kv, public as $$
declare r kv.runs; v_code text; v_eng text := coalesce(a->>'engine', 'aboard'); v_try int := 0;
begin
  if not exists (select 1 from kv.players p where p.user_id = me) then return kv.fail('BAD_STATE'); end if;
  if v_eng not in ('aboard', 'tethered') then return kv.fail('BAD_STATE'); end if;
  select * into r from kv.runs x where x.owner = me and x.closed_at is null for update;
  if found then
    r := kv.tick(r.id);
    if r.engine = 'port' then return kv.fail('WINDOW_CLOSED', kv.view(r)); end if;
    update kv.runs x set code_until = now() + interval '10 minutes', is_open = coalesce((a->>'open')::boolean, x.is_open) where x.id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'run', kv.view(r));
  end if;
  loop
    v_code := '';
    for v_i in 1..6 loop v_code := v_code || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1); end loop;
    begin
      insert into kv.runs(owner, code, code_until, is_open, engine, station, aboard)
        values (me, v_code, now() + interval '10 minutes', coalesce((a->>'open')::boolean, true), v_eng, coalesce((a->>'station')::boolean, true), least(6, greatest(0, coalesce((a->>'aboard')::int, 0))))
        returning * into r;
      exit;
    exception when unique_violation then
      v_try := v_try + 1; if v_try > 5 then return kv.fail('QUEUE_BUSY'); end if;
    end;
  end loop;
  return jsonb_build_object('ok', true, 'run', kv.view(r));
end $$;

-- party.join: капитан летит на помощь. args: code (по коду) или run (на открытый зов). Мест — 12, один аккаунт — одно место.
create or replace function kv.c_join(me uuid, a jsonb) returns jsonb language plpgsql set search_path = kv, public as $$
declare r kv.runs; v_rid bigint; v_p kv.players; v_n int;
begin
  select * into v_p from kv.players p where p.user_id = me;
  if not found then return kv.fail('BAD_STATE'); end if;
  if a ? 'code' then select x.id into v_rid from kv.runs x where x.code = upper(trim(a->>'code')) and x.closed_at is null and x.code_until > now();
  else select x.id into v_rid from kv.runs x where x.id = (a->>'run')::bigint and x.closed_at is null and x.is_open; end if;
  if v_rid is null then return kv.fail('WINDOW_CLOSED'); end if;
  r := kv.tick(v_rid);
  if r.owner = me then return kv.fail('BAD_STATE', kv.view(r)); end if;
  if r.engine = 'port' then return kv.fail('WINDOW_CLOSED', kv.view(r)); end if;
  if exists (select 1 from kv.members m join kv.runs x on x.id = m.run_id where m.user_id = me and m.left_at is null and x.closed_at is null and x.engine <> 'port' and x.id <> v_rid) then
    return kv.fail('QUEUE_BUSY');
  end if;
  if not exists (select 1 from kv.members m where m.run_id = v_rid and m.user_id = me and m.left_at is null) then
    select count(*) into v_n from kv.members m where m.run_id = v_rid and m.left_at is null;
    if v_n >= 12 then return kv.fail('CARGO_FULL', kv.view(r)); end if;
    insert into kv.members as m (run_id, user_id, name, school, arrive_at) values (v_rid, me, v_p.name, v_p.school, now() + interval '20 seconds')
      on conflict (run_id, user_id) do update set left_at = null, joined_at = now(), arrive_at = now() + interval '20 seconds', name = excluded.name, school = excluded.school;
    update kv.runs x set rev = x.rev + 1 where x.id = v_rid returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'run', kv.view(r));
end $$;

-- run.report: владелец сообщает о своём рейсе. args: engine = tethered, station (может только исчезнуть), aboard
create or replace function kv.c_report(me uuid, a jsonb) returns jsonb language plpgsql set search_path = kv, public as $$
declare r kv.runs; v_rid bigint;
begin
  select x.id into v_rid from kv.runs x where x.owner = me and x.closed_at is null;
  if v_rid is null then return kv.fail('BAD_STATE'); end if;
  r := kv.tick(v_rid);
  update kv.runs x set
      engine = case when x.engine = 'aboard' and a->>'engine' = 'tethered' then 'tethered' else x.engine end,
      station = case when a ? 'station' then x.station and (a->>'station')::boolean else x.station end,
      aboard = case when a ? 'aboard' then least(6, greatest(x.aboard, (a->>'aboard')::int)) else x.aboard end,
      rev = x.rev + 1
    where x.id = v_rid returning * into r;
  return jsonb_build_object('ok', true, 'run', kv.view(r));
end $$;

-- run.pickup: подобрать двигатель с троса. Только один перевозчик; второй получает отказ и видит, кто везёт.
create or replace function kv.c_pickup(me uuid, a jsonb) returns jsonb language plpgsql set search_path = kv, public as $$
declare r kv.runs; v_m kv.members; v_rid bigint := (a->>'run')::bigint;
begin
  r := kv.tick(v_rid);
  if r.id is null or r.closed_at is not null then return kv.fail('WINDOW_CLOSED'); end if;
  if r.owner <> me then
    select * into v_m from kv.members m where m.run_id = v_rid and m.user_id = me and m.left_at is null;
    if not found then return kv.fail('NO_ACCESS'); end if;
  end if;
  if r.engine = 'carried' and r.carrier = me then return jsonb_build_object('ok', true, 'run', kv.view(r)); end if;
  if r.engine <> 'tethered' then return kv.fail(case when r.engine = 'port' then 'WINDOW_CLOSED' else 'BAD_STATE' end, kv.view(r)); end if;
  if r.owner <> me and now() < v_m.arrive_at then return kv.fail('BAD_STATE', kv.view(r)); end if;
  update kv.runs x set engine = 'carried', carrier = me, home_at = null, rev = x.rev + 1,
      hold_until = case when x.owner = me then null else now() + interval '30 seconds' end   -- у владельца груз не отбирается: это его двигатель
    where x.id = v_rid returning * into r;
  return jsonb_build_object('ok', true, 'run', kv.view(r));
end $$;

-- trip.return: перевозчик подтверждает вылет. С этого момента доставку завершает сервер, даже если игрок пропал.
create or replace function kv.c_return(me uuid, a jsonb) returns jsonb language plpgsql set search_path = kv, public as $$
declare r kv.runs; v_rid bigint := (a->>'run')::bigint;
begin
  r := kv.tick(v_rid);
  if r.id is null or r.closed_at is not null then return kv.fail('WINDOW_CLOSED'); end if;
  if r.owner <> me and not exists (select 1 from kv.members m where m.run_id = v_rid and m.user_id = me) then return kv.fail('NO_ACCESS'); end if;
  if r.engine <> 'carried' or r.carrier is distinct from me then return kv.fail('BAD_STATE', kv.view(r)); end if;
  if r.home_at is null then
    update kv.runs x set home_at = now() + interval '20 seconds', hold_until = null, rev = x.rev + 1 where x.id = v_rid returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'run', kv.view(r));
end $$;

-- party.leave: помощник уходит. Не вылетел с грузом — груз возвращается на трос; вылетел — доставка идёт по расписанию.
create or replace function kv.c_leave(me uuid, a jsonb) returns jsonb language plpgsql set search_path = kv, public as $$
declare r kv.runs; v_rid bigint := (a->>'run')::bigint;
begin
  r := kv.tick(v_rid);
  if r.id is null then return jsonb_build_object('ok', true); end if;
  if r.engine = 'carried' and r.carrier = me and r.home_at is null and r.owner <> me then
    update kv.runs x set engine = 'tethered', carrier = null, hold_until = null, rev = x.rev + 1 where x.id = v_rid;
  end if;
  update kv.members m set left_at = now() where m.run_id = v_rid and m.user_id = me and m.left_at is null;
  return jsonb_build_object('ok', true);
end $$;

-- run.close: владелец закрывает рейс (двигатель получен или помощь больше не нужна)
create or replace function kv.c_close(me uuid, a jsonb) returns jsonb language plpgsql set search_path = kv, public as $$
declare r kv.runs; v_rid bigint;
begin
  select x.id into v_rid from kv.runs x where x.owner = me and x.closed_at is null;
  if v_rid is null then return jsonb_build_object('ok', true); end if;
  r := kv.tick(v_rid);
  if r.engine = 'carried' and r.carrier <> me and r.home_at is not null then return kv.fail('QUEUE_BUSY', kv.view(r)); end if;   -- помощник уже везёт: дождаться
  update kv.runs x set closed_at = now(), rev = x.rev + 1 where x.id = v_rid;   -- помощники ещё две минуты видят итог рейса
  return jsonb_build_object('ok', true);
end $$;

-- ---------- две функции для игры ----------
-- Команда с квитанцией: повтор того же id возвращает прежний ответ; тот же id с другим содержимым — ID_REUSED.
create or replace function public.kv_cmd(p_id text, p_type text, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = kv, public as $$
declare me uuid := auth.uid(); a jsonb := coalesce(p_args, '{}'::jsonb); v_body text; v_rc kv.receipts; v_res jsonb;
begin
  if me is null then return kv.fail('NO_ACCESS'); end if;
  if p_id is null or length(p_id) not between 8 and 80 or p_type is null then return kv.fail('BAD_STATE'); end if;
  v_body := p_type || ' ' || a::text;
  select * into v_rc from kv.receipts q where q.actor = me and q.command_id = p_id;
  if found then
    if v_rc.body <> v_body then return kv.fail('ID_REUSED'); end if;
    return v_rc.result || jsonb_build_object('repeat', true);
  end if;
  v_res := case p_type
    when 'party.create' then kv.c_create(me, a) when 'party.join' then kv.c_join(me, a) when 'party.leave' then kv.c_leave(me, a)
    when 'run.report' then kv.c_report(me, a) when 'run.pickup' then kv.c_pickup(me, a) when 'trip.return' then kv.c_return(me, a)
    when 'run.close' then kv.c_close(me, a) else kv.fail('BAD_STATE') end;
  if (v_res->>'ok')::boolean then
    insert into kv.receipts(actor, command_id, body, result) values (me, p_id, v_body, v_res) on conflict do nothing;
    delete from kv.receipts q where q.actor = me and q.at < now() - interval '1 day';
  end if;
  return v_res;
end $$;

-- «Я в игре» и всё, что нужно показать: мой рейс, рейс, где я помогаю, кто зовёт на помощь, капитаны в небе.
create or replace function public.kv_sync(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = kv, public as $$
declare me uuid := auth.uid(); r kv.runs; v_rid bigint; v_run jsonb; v_as jsonb; v_calls jsonb; v_sky jsonb; v_n int; v_trip jsonb;
        v_now bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  if me is null then return kv.fail('NO_ACCESS'); end if;
  if p ? 'name' then
    if jsonb_typeof(p->'trip') = 'object' then
      v_trip := jsonb_build_object('r', p->'trip'->'r',
        'a', v_now + coalesce((p->'trip'->>'left')::bigint, 0) - coalesce((p->'trip'->>'total')::bigint, 0),
        'b', v_now + coalesce((p->'trip'->>'left')::bigint, 0));
    end if;
    insert into kv.players as s (user_id, name, school, hall, tier, chapter, trip, seen_at)
      values (me, left(coalesce(nullif(trim(p->>'name'), ''), 'Капитан'), 20),
              case when p->>'school' in ('blue', 'green', 'red', 'amber') then p->>'school' else 'blue' end,
              least(5, greatest(1, coalesce((p->>'hall')::int, 1))), least(5, greatest(1, coalesce((p->>'tier')::int, 1))),
              least(99, greatest(1, coalesce((p->>'chapter')::int, 1))), v_trip, now())
      on conflict (user_id) do update set name = excluded.name, school = excluded.school, hall = excluded.hall, tier = excluded.tier,
              chapter = excluded.chapter, trip = excluded.trip, seen_at = now();
  else
    update kv.players s set seen_at = now() where s.user_id = me;
  end if;

  select x.id into v_rid from kv.runs x where x.owner = me and x.closed_at is null;
  if v_rid is not null then r := kv.tick(v_rid); v_run := kv.view(r); end if;

  v_rid := null;
  select m.run_id into v_rid from kv.members m join kv.runs x on x.id = m.run_id
    where m.user_id = me and m.left_at is null and (x.closed_at is null or x.closed_at > now() - interval '2 minutes')
      and (x.engine <> 'port' or x.delivered_at > now() - interval '3 minutes')
    order by m.joined_at desc limit 1;
  if v_rid is not null then
    r := kv.tick(v_rid);
    if r.engine = 'carried' and r.carrier = me and r.home_at is null then   -- помощник на связи: продолжает держать груз
      update kv.runs x set hold_until = now() + interval '30 seconds' where x.id = v_rid returning * into r;
    end if;
    v_as := kv.view(r);
  end if;

  select coalesce(jsonb_agg(q.c), '[]'::jsonb) into v_calls from (
    select jsonb_build_object('id', x.id, 'owner', x.owner, 'name', o.name, 'school', o.school, 'engine', x.engine, 'station', x.station,
             'helpers', (select count(*) from kv.members m where m.run_id = x.id and m.left_at is null)) c
    from kv.runs x join kv.players o on o.user_id = x.owner
    where x.is_open and x.closed_at is null and x.owner <> me and x.engine in ('aboard', 'tethered') and o.seen_at > now() - interval '90 seconds'
    order by x.created_at desc limit 20) q;

  select coalesce(jsonb_agg(q.c), '[]'::jsonb) into v_sky from (
    select jsonb_build_object('id', s.user_id, 'name', s.name, 'school', s.school, 'hall', s.hall, 'tier', s.tier, 'chapter', s.chapter, 'assists', s.assists,
             'trip', case when (s.trip->>'b')::bigint > v_now then s.trip else null end) c
    from kv.players s where s.user_id <> me and s.seen_at > now() - interval '60 seconds' order by s.seen_at desc limit 60) q;

  select count(*) into v_n from kv.players s where s.seen_at > now() - interval '60 seconds';
  return jsonb_build_object('ok', true, 'now', v_now, 'me', me, 'online', v_n, 'run', v_run, 'assist', v_as, 'calls', v_calls, 'sky', v_sky,
                            'assists', (select s.assists from kv.players s where s.user_id = me));
end $$;

revoke all on function public.kv_cmd(text, text, jsonb), public.kv_sync(jsonb) from public, anon;
grant execute on function public.kv_cmd(text, text, jsonb), public.kv_sync(jsonb) to authenticated;
notify pgrst, 'reload schema';
