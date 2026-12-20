-- «Эпоха корон»: Летопись Короны — 12 глав и свиток имён (21.12.2026).
-- Заменяет chronicle_1.sql (7 глав): тот файл на боевом сервере не запускался.
-- Выполнить один раз: Supabase → SQL Editor → вставить весь файл → Run. Повторный запуск безопасен.
-- Что появляется: четыре новые таблицы (главы летописи, пороги целей, счётчики игрока, вклад игрока в главу) и функции к ним.
-- Существующие таблицы и данные не меняются: файл только добавляет новое.
-- Таблицы закрыты: читать и менять их из игры можно только через функции chronicle_sync и chronicle_admin.
-- Цели считает сервер у глав: 1 — правители в Эпохе Ярлов, 2 — разбитые лагеря разбойников, 3 — альянсы,
-- 5 — общая мощь правителей, 8 — отбитые волны «Тёмных костров». У глав 4, 6, 7, 9–12 цели в игре ещё нет:
-- порогов у них нет, и такая глава ждёт (закрыть её может только владелец игры).
-- Свиток: когда глава закрывается, в неё записываются имена — кто внёс больше всех и какой альянс был лучшим.

-- главы: одна строка на главу текущего круга летописи; новая глава появляется, когда выполнена цель предыдущей
create table if not exists public.chronicle (
  run int not null,
  chapter smallint not null,
  started_at timestamptz not null default now(),
  done_at timestamptz,
  camps int not null default 0,   -- сколько лагерей разбойников разбито всеми игроками, пока идёт эта глава
  waves int not null default 0,   -- сколько тёмных волн отбито всеми игроками, пока идёт эта глава
  final jsonb,                    -- запись свитка: счётчики и имена на момент завершения
  primary key (run, chapter)
);
alter table public.chronicle add column if not exists waves int not null default 0;
alter table public.chronicle drop constraint if exists chronicle_chapter_check;
alter table public.chronicle add constraint chronicle_chapter_check check (chapter between 1 and 12);

-- пороги целей: их можно менять без обновления игры (функция chronicle_admin)
create table if not exists public.chronicle_cfg (
  chapter smallint not null,
  goal text not null,
  need int not null,
  primary key (chapter, goal)
);
alter table public.chronicle_cfg drop constraint if exists chronicle_cfg_chapter_check;
alter table public.chronicle_cfg drop constraint if exists chronicle_cfg_goal_check;
alter table public.chronicle_cfg drop constraint if exists chronicle_cfg_need_check;
alter table public.chronicle_cfg add constraint chronicle_cfg_chapter_check check (chapter between 1 and 12);
alter table public.chronicle_cfg add constraint chronicle_cfg_goal_check check (goal in ('jarl', 'camp', 'ally', 'amem', 'pow', 'wave'));
alter table public.chronicle_cfg add constraint chronicle_cfg_need_check check (need between 1 and 2000000000);

-- что игра сообщила о каждом игроке: сколько лагерей он разбил и сколько волн отбил за всё время
create table if not exists public.chronicle_players (
  user_id uuid primary key references auth.users(id) on delete cascade,
  camps int not null default 0,
  waves int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.chronicle_players add column if not exists waves int not null default 0;
alter table public.chronicle_players drop constraint if exists chronicle_players_camps_check;
alter table public.chronicle_players drop constraint if exists chronicle_players_waves_check;
alter table public.chronicle_players add constraint chronicle_players_camps_check check (camps >= 0);
alter table public.chronicle_players add constraint chronicle_players_waves_check check (waves >= 0);

-- вклад игрока в главу: сколько лагерей и волн он добавил, пока она шла (для свитка имён)
create table if not exists public.chronicle_marks (
  run int not null,
  chapter smallint not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  camps int not null default 0,
  waves int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (run, chapter, user_id)
);

-- если когда-то запускали первую редакцию (7 глав, лагеря в главе 1): её пороги убираются,
-- а летопись начинается заново с главы 1 — номера глав в двух редакциях не совпадают
do $$ begin
  if exists (select 1 from public.chronicle_cfg where chapter = 1 and goal = 'camp') then
    delete from public.chronicle_cfg;
    insert into public.chronicle (run, chapter) select coalesce(max(run), 0) + 1, 1 from public.chronicle;
  end if;
end $$;

insert into public.chronicle_cfg (chapter, goal, need)
values (1, 'jarl', 10), (2, 'camp', 100), (3, 'ally', 3), (3, 'amem', 10), (5, 'pow', 300000), (8, 'wave', 200)
on conflict do nothing;

-- летопись начинается с главы 1 в момент первого запуска этого файла
insert into public.chronicle (run, chapter)
select 1, 1 where not exists (select 1 from public.chronicle);

-- функции первой редакции с другим набором параметров
drop function if exists public.chronicle_have(text, int);
drop function if exists public.chronicle_sync(int);

-- сколько сейчас набрано по цели (p_camps и p_waves — счётчики текущей главы)
create or replace function public.chronicle_have(p_goal text, p_camps int, p_waves int) returns int
language plpgsql stable security definer set search_path = public as $$
begin
  if p_goal = 'jarl' then return (select count(*) from public.players where hall >= 6)::int; end if;
  if p_goal = 'camp' then return coalesce(p_camps, 0); end if;
  if p_goal = 'wave' then return coalesce(p_waves, 0); end if;
  if p_goal = 'ally' then return (select count(*) from public.alliances)::int; end if;
  if p_goal = 'amem' then return (select count(*) from public.alliance_members)::int; end if;
  if p_goal = 'pow' then return (select least(coalesce(sum(power), 0), 2000000000) from public.players)::int; end if;
  return 0;
end $$;

-- имена для свитка: лучший правитель (top) и лучший альянс (ally) по мере главы.
-- Мера — по цели главы: лагеря и волны — вклад за главу, мощь — сильнейшие сейчас,
-- альянсы — первый созданный альянс, Эпоха Ярлов — самый высокий Чертог. У главы без порогов имён нет.
create or replace function public.chronicle_names(p_run int, p_chapter int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_goal text; v_top jsonb; v_ally jsonb;
begin
  select goal into v_goal from public.chronicle_cfg where chapter = p_chapter
   order by array_position(array['camp', 'wave', 'pow', 'ally', 'amem', 'jarl'], goal) limit 1;
  if v_goal is null then return '{}'::jsonb; end if;
  if v_goal in ('camp', 'wave') then
    select jsonb_build_object('name', p.name, 'tag', p.atag, 'n', x.n) into v_top
      from (select k.user_id, k.updated_at, case when v_goal = 'camp' then k.camps else k.waves end as n
              from public.chronicle_marks k where k.run = p_run and k.chapter = p_chapter) x
      left join public.players p on p.user_id = x.user_id
     where x.n > 0 order by x.n desc, x.updated_at, x.user_id limit 1;
    select jsonb_build_object('name', a.name, 'tag', a.tag, 'n', y.n) into v_ally
      from (select m.alliance_id, sum(case when v_goal = 'camp' then k.camps else k.waves end)::int as n
              from public.chronicle_marks k join public.alliance_members m on m.user_id = k.user_id
             where k.run = p_run and k.chapter = p_chapter group by m.alliance_id) y
      join public.alliances a on a.id = y.alliance_id
     where y.n > 0 order by y.n desc, a.created_at, a.id limit 1;
  elsif v_goal = 'pow' then
    select jsonb_build_object('name', p.name, 'tag', p.atag, 'n', least(p.power, 2000000000)::int) into v_top
      from public.players p where coalesce(p.power, 0) > 0 order by p.power desc, p.user_id limit 1;
    select jsonb_build_object('name', a.name, 'tag', a.tag, 'n', y.n) into v_ally
      from (select m.alliance_id, least(sum(coalesce(p.power, 0)), 2000000000)::int as n
              from public.alliance_members m left join public.players p on p.user_id = m.user_id
             group by m.alliance_id) y
      join public.alliances a on a.id = y.alliance_id
     order by y.n desc, a.created_at, a.id limit 1;
  elsif v_goal in ('ally', 'amem') then
    select jsonb_build_object('name', a.name, 'tag', a.tag,
                              'n', (select count(*) from public.alliance_members m where m.alliance_id = a.id)::int) into v_ally
      from public.alliances a order by a.created_at, a.id limit 1;
  elsif v_goal = 'jarl' then
    select jsonb_build_object('name', p.name, 'tag', p.atag, 'n', p.hall) into v_top
      from public.players p where coalesce(p.hall, 0) >= 1
     order by p.hall desc, p.power desc nulls last, p.user_id limit 1;
  end if;
  return jsonb_strip_nulls(jsonb_build_object('k', v_goal, 'top', v_top, 'ally', v_ally));
end $$;

-- закрыть главу: записать счётчики и имена, начать следующую
create or replace function public.chronicle_close(p_run int, p_chapter int, p_forced boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r public.chronicle%rowtype; v_have jsonb;
begin
  select * into r from public.chronicle where run = p_run and chapter = p_chapter and done_at is null for update;
  if not found then return; end if;
  select coalesce(jsonb_object_agg(c.goal, public.chronicle_have(c.goal, r.camps, r.waves)), '{}'::jsonb) into v_have
    from public.chronicle_cfg c where c.chapter = r.chapter;
  update public.chronicle
     set done_at = now(),
         final = public.chronicle_names(r.run, r.chapter) || jsonb_build_object('have', v_have)
                 || case when p_forced then jsonb_build_object('forced', true) else '{}'::jsonb end
   where run = r.run and chapter = r.chapter;
  if r.chapter < 12 then
    insert into public.chronicle (run, chapter) values (r.run, r.chapter + 1) on conflict do nothing;
  end if;
end $$;

-- проверка целей: если все цели текущей главы выполнены, глава закрывается и начинается следующая
create or replace function public.chronicle_tick() returns void
language plpgsql security definer set search_path = public as $$
declare r public.chronicle%rowtype; v_ok boolean; i int := 0;
begin
  perform pg_advisory_xact_lock(74201);
  loop
    i := i + 1;
    exit when i > 12;
    select * into r from public.chronicle
     where run = (select max(run) from public.chronicle) and done_at is null
     order by chapter desc limit 1;
    exit when not found;
    -- у главы без порогов цели в игре ещё нет: она ждёт
    exit when not exists (select 1 from public.chronicle_cfg where chapter = r.chapter);
    select bool_and(public.chronicle_have(c.goal, r.camps, r.waves) >= c.need) into v_ok
      from public.chronicle_cfg c where c.chapter = r.chapter;
    exit when not coalesce(v_ok, false);
    perform public.chronicle_close(r.run, r.chapter, false);
  end loop;
end $$;

-- игра вызывает это раз в несколько минут: сообщает свои счётчики (лагеря, волны) и получает состояние летописи
create or replace function public.chronicle_sync(p_camps int default null, p_waves int default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_c int; v_w int; v_dc int := 0; v_dw int := 0; v_run int; v_open smallint;
        r public.chronicle%rowtype; v_have jsonb; v_cfg jsonb; v_done jsonb; v_scroll jsonb; v_mine jsonb; v_lead jsonb;
begin
  if v_uid is null then raise exception 'not_signed'; end if;
  select max(run) into v_run from public.chronicle;
  if v_run is null then
    insert into public.chronicle (run, chapter) values (1, 1) on conflict do nothing;
    v_run := 1;
  end if;
  if (p_camps is not null and p_camps >= 0) or (p_waves is not null and p_waves >= 0) then
    select camps, waves into v_c, v_w from public.chronicle_players where user_id = v_uid for update;
    if not found then
      -- первое сообщение игрока только запоминается: в общий счёт идёт то, что сделано после него
      insert into public.chronicle_players (user_id, camps, waves)
      values (v_uid, least(greatest(coalesce(p_camps, 0), 0), 10000000), least(greatest(coalesce(p_waves, 0), 0), 10000000))
      on conflict (user_id) do nothing;
    else
      -- не больше 200 лагерей и 50 волн за один вызов: ошибочное или поддельное число не закроет главу за всех
      if p_camps is not null and p_camps > v_c then v_dc := least(p_camps - v_c, 200); end if;
      if p_waves is not null and p_waves > v_w then v_dw := least(p_waves - v_w, 50); end if;
      if v_dc > 0 or v_dw > 0 then
        update public.chronicle_players set camps = v_c + v_dc, waves = v_w + v_dw, updated_at = now() where user_id = v_uid;
      end if;
    end if;
  end if;
  if v_dc > 0 or v_dw > 0 then
    select chapter into v_open from public.chronicle where run = v_run and done_at is null order by chapter desc limit 1;
    if v_open is not null then
      update public.chronicle set camps = camps + v_dc, waves = waves + v_dw where run = v_run and chapter = v_open;
      insert into public.chronicle_marks (run, chapter, user_id, camps, waves) values (v_run, v_open, v_uid, v_dc, v_dw)
      on conflict (run, chapter, user_id) do update
        set camps = public.chronicle_marks.camps + excluded.camps,
            waves = public.chronicle_marks.waves + excluded.waves, updated_at = now();
    end if;
  end if;
  perform public.chronicle_tick();
  select * into r from public.chronicle where run = v_run order by chapter desc limit 1;
  select coalesce(jsonb_object_agg(c.goal, public.chronicle_have(c.goal, r.camps, r.waves)), '{}'::jsonb) into v_have
    from public.chronicle_cfg c where c.chapter = r.chapter;
  select coalesce(jsonb_object_agg(x.chapter::text, x.goals), '{}'::jsonb) into v_cfg
    from (select chapter, jsonb_object_agg(goal, need) as goals from public.chronicle_cfg group by chapter) x;
  select coalesce(jsonb_object_agg(d.chapter::text, d.done_at), '{}'::jsonb),
         coalesce(jsonb_object_agg(d.chapter::text, coalesce(d.final, '{}'::jsonb) - 'have'), '{}'::jsonb)
    into v_done, v_scroll
    from public.chronicle d where d.run = v_run and d.done_at is not null;
  if r.done_at is null then
    -- пока глава идёт: вклад самого игрока и те, кто попал бы в свиток прямо сейчас
    select jsonb_build_object('camps', k.camps, 'waves', k.waves) into v_mine
      from public.chronicle_marks k where k.run = v_run and k.chapter = r.chapter and k.user_id = v_uid;
    v_lead := public.chronicle_names(v_run, r.chapter);
  end if;
  return jsonb_build_object('run', v_run, 'chapter', r.chapter, 'started', r.started_at, 'have', v_have, 'cfg', v_cfg,
                            'done', v_done, 'scroll', v_scroll, 'mine', coalesce(v_mine, '{}'::jsonb),
                            'lead', coalesce(v_lead, '{}'::jsonb), 'fin', r.done_at is not null, 'now', now());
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
    if p_need is null or p_need not between 1 and 2000000000
       or not exists (select 1 from public.chronicle_cfg where chapter = p_chapter and goal = p_goal) then
      raise exception 'bad_value';
    end if;
    update public.chronicle_cfg set need = p_need where chapter = p_chapter and goal = p_goal;
  elsif p_op = 'finish' then
    -- закрыть можно любую идущую главу, в том числе ту, чьей цели в игре ещё нет
    select * into r from public.chronicle where run = v_run and done_at is null order by chapter desc limit 1;
    if not found then raise exception 'nothing_to_finish'; end if;
    perform public.chronicle_close(r.run, r.chapter, true);
  elsif p_op = 'restart' then
    insert into public.chronicle (run, chapter) values (coalesce(v_run, 0) + 1, 1);
  else
    raise exception 'bad_op';
  end if;
  return public.chronicle_sync(null, null);
end $$;

alter table public.chronicle enable row level security;
alter table public.chronicle_cfg enable row level security;
alter table public.chronicle_players enable row level security;
alter table public.chronicle_marks enable row level security;

revoke all on public.chronicle, public.chronicle_cfg, public.chronicle_players, public.chronicle_marks from anon, authenticated;
revoke all on function public.chronicle_have(text, int, int), public.chronicle_names(int, int),
  public.chronicle_close(int, int, boolean), public.chronicle_tick(), public.chronicle_sync(int, int),
  public.chronicle_admin(text, int, text, int) from public, anon, authenticated;
grant execute on function public.chronicle_sync(int, int), public.chronicle_admin(text, int, text, int) to authenticated;

-- чтобы сервер запросов сразу увидел новые функции
notify pgrst, 'reload schema';
