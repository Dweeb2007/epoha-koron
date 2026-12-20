-- «Эпоха корон»: Летопись Короны, шаг 1 (20.12.2026).
-- Выполнить один раз: Supabase → SQL Editor → вставить весь файл → Run. Повторный запуск безопасен.
-- Что появляется: три новые таблицы (главы летописи, пороги целей, счётчик игрока) и функции к ним.
-- Существующие таблицы и данные не меняются: файл только добавляет новое.
-- Таблицы закрыты: читать и менять их из игры можно только через функции chronicle_sync и chronicle_admin.

-- главы: одна строка на главу текущего круга летописи; новая глава появляется, когда выполнена цель предыдущей
create table if not exists public.chronicle (
  run int not null,
  chapter smallint not null check (chapter between 1 and 7),
  started_at timestamptz not null default now(),
  done_at timestamptz,
  camps int not null default 0,   -- сколько лагерей разбойников разбито всеми игроками, пока идёт эта глава
  final jsonb,                    -- счётчики на момент завершения
  primary key (run, chapter)
);

-- пороги целей: их можно менять без обновления игры (функция chronicle_admin)
create table if not exists public.chronicle_cfg (
  chapter smallint not null check (chapter between 1 and 7),
  goal text not null check (goal in ('jarl', 'camp', 'ally', 'amem')),
  need int not null check (need between 1 and 1000000),
  primary key (chapter, goal)
);

-- что игра сообщила о каждом игроке: сколько лагерей он разбил за всё время
create table if not exists public.chronicle_players (
  user_id uuid primary key references auth.users(id) on delete cascade,
  camps int not null default 0 check (camps >= 0),
  updated_at timestamptz not null default now()
);

-- глава 1: правителей в Эпохе Ярлов и разбитых лагерей; глава 2: альянсов и правителей в альянсах
insert into public.chronicle_cfg (chapter, goal, need)
values (1, 'jarl', 10), (1, 'camp', 100), (2, 'ally', 3), (2, 'amem', 10)
on conflict do nothing;

-- летопись начинается с главы 1 в момент первого запуска этого файла
insert into public.chronicle (run, chapter)
select 1, 1 where not exists (select 1 from public.chronicle);

-- сколько сейчас набрано по цели (p_camps — счётчик лагерей текущей главы)
create or replace function public.chronicle_have(p_goal text, p_camps int) returns int
language plpgsql stable security definer set search_path = public as $$
begin
  if p_goal = 'jarl' then return (select count(*) from public.players where hall >= 6)::int; end if;
  if p_goal = 'camp' then return coalesce(p_camps, 0); end if;
  if p_goal = 'ally' then return (select count(*) from public.alliances)::int; end if;
  if p_goal = 'amem' then return (select count(*) from public.alliance_members)::int; end if;
  return 0;
end $$;

-- проверка целей: если все цели текущей главы выполнены, глава закрывается и начинается следующая
create or replace function public.chronicle_tick() returns void
language plpgsql security definer set search_path = public as $$
declare r public.chronicle%rowtype; v_ok boolean; v_final jsonb; i int := 0;
begin
  perform pg_advisory_xact_lock(74201);
  loop
    i := i + 1;
    exit when i > 7;
    select * into r from public.chronicle
     where run = (select max(run) from public.chronicle) and done_at is null
     order by chapter desc limit 1;
    exit when not found;
    -- у главы без порогов цели в игре ещё нет (нужен штурм): она ждёт
    exit when not exists (select 1 from public.chronicle_cfg where chapter = r.chapter);
    select bool_and(public.chronicle_have(c.goal, r.camps) >= c.need),
           jsonb_object_agg(c.goal, public.chronicle_have(c.goal, r.camps))
      into v_ok, v_final
      from public.chronicle_cfg c where c.chapter = r.chapter;
    exit when not coalesce(v_ok, false);
    update public.chronicle set done_at = now(), final = v_final where run = r.run and chapter = r.chapter;
    if r.chapter < 7 then
      insert into public.chronicle (run, chapter) values (r.run, r.chapter + 1) on conflict do nothing;
    end if;
  end loop;
end $$;

-- игра вызывает это раз в несколько минут: сообщает свой счётчик лагерей и получает состояние летописи
create or replace function public.chronicle_sync(p_camps int default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_old int; v_d int := 0; v_run int;
        r public.chronicle%rowtype; v_have jsonb; v_cfg jsonb; v_done jsonb;
begin
  if v_uid is null then raise exception 'not_signed'; end if;
  select max(run) into v_run from public.chronicle;
  if v_run is null then
    insert into public.chronicle (run, chapter) values (1, 1) on conflict do nothing;
    v_run := 1;
  end if;
  if p_camps is not null and p_camps >= 0 then
    select camps into v_old from public.chronicle_players where user_id = v_uid for update;
    if not found then
      -- первое сообщение игрока только запоминается: в общий счёт идут лагеря, разбитые после него
      insert into public.chronicle_players (user_id, camps) values (v_uid, least(p_camps, 10000000))
      on conflict (user_id) do nothing;
    elsif p_camps > v_old then
      -- не больше 200 за один вызов: ошибочное или поддельное число не закроет главу за всех
      v_d := least(p_camps - v_old, 200);
      update public.chronicle_players set camps = v_old + v_d, updated_at = now() where user_id = v_uid;
    end if;
  end if;
  if v_d > 0 then
    update public.chronicle set camps = camps + v_d where run = v_run and done_at is null;
  end if;
  perform public.chronicle_tick();
  select * into r from public.chronicle where run = v_run order by chapter desc limit 1;
  select coalesce(jsonb_object_agg(c.goal, public.chronicle_have(c.goal, r.camps)), '{}'::jsonb) into v_have
    from public.chronicle_cfg c where c.chapter = r.chapter;
  select coalesce(jsonb_object_agg(x.chapter::text, x.goals), '{}'::jsonb) into v_cfg
    from (select chapter, jsonb_object_agg(goal, need) as goals from public.chronicle_cfg group by chapter) x;
  select coalesce(jsonb_object_agg(d.chapter::text, d.done_at), '{}'::jsonb) into v_done
    from public.chronicle d where d.run = v_run and d.done_at is not null;
  return jsonb_build_object('run', v_run, 'chapter', r.chapter, 'started', r.started_at,
                            'have', v_have, 'cfg', v_cfg, 'done', v_done, 'now', now());
end $$;

-- для владельца игры (тот, кого узнаёт is_admin): сменить порог, закрыть текущую главу, начать летопись заново
create or replace function public.chronicle_admin(p_op text, p_chapter int default null, p_goal text default null, p_need int default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_adm boolean := false; v_run int; r public.chronicle%rowtype;
begin
  if auth.uid() is null then raise exception 'not_signed'; end if;
  if to_regprocedure('public.is_admin()') is not null then
    execute 'select coalesce(public.is_admin(), false)' into v_adm;
  end if;
  if not coalesce(v_adm, false) then raise exception 'no_rights'; end if;
  perform pg_advisory_xact_lock(74201);
  select max(run) into v_run from public.chronicle;
  if p_op = 'need' then
    if p_need is null or p_need not between 1 and 1000000
       or not exists (select 1 from public.chronicle_cfg where chapter = p_chapter and goal = p_goal) then
      raise exception 'bad_value';
    end if;
    update public.chronicle_cfg set need = p_need where chapter = p_chapter and goal = p_goal;
  elsif p_op = 'finish' then
    select * into r from public.chronicle where run = v_run and done_at is null order by chapter desc limit 1;
    if not found or not exists (select 1 from public.chronicle_cfg where chapter = r.chapter) then
      raise exception 'nothing_to_finish';
    end if;
    update public.chronicle set done_at = now(), final = jsonb_build_object('forced', true)
     where run = r.run and chapter = r.chapter;
    if r.chapter < 7 then
      insert into public.chronicle (run, chapter) values (r.run, r.chapter + 1) on conflict do nothing;
    end if;
  elsif p_op = 'restart' then
    insert into public.chronicle (run, chapter) values (coalesce(v_run, 0) + 1, 1);
  else
    raise exception 'bad_op';
  end if;
  return public.chronicle_sync(null);
end $$;

alter table public.chronicle enable row level security;
alter table public.chronicle_cfg enable row level security;
alter table public.chronicle_players enable row level security;

revoke all on public.chronicle, public.chronicle_cfg, public.chronicle_players from anon, authenticated;
revoke all on function public.chronicle_have(text, int), public.chronicle_tick(), public.chronicle_sync(int),
  public.chronicle_admin(text, int, text, int) from public, anon, authenticated;
grant execute on function public.chronicle_sync(int), public.chronicle_admin(text, int, text, int) to authenticated;
