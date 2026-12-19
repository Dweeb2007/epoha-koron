-- «Эпоха корон»: альянсы, шаг 1 (19.12.2026).
-- Выполнить один раз: Supabase → SQL Editor → вставить весь файл → Run. Повторный запуск безопасен.
-- Что появляется: таблицы альянсов и участников, чат альянса, тег альянса у игрока (players.atag),
-- функции создать / вступить / выйти / исключить / сменить ранг / изменить / распустить.
-- Таблицы меняются только через функции: напрямую записать в них из игры нельзя.

create table if not exists public.alliances (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tag text not null,
  color smallint not null default 0,
  emblem smallint not null default 0,
  notice text not null default '',
  is_open boolean not null default true,
  leader uuid not null,
  created_at timestamptz not null default now(),
  constraint alliances_name_len check (char_length(name) between 3 and 20),
  constraint alliances_tag_len check (char_length(tag) between 3 and 4),
  constraint alliances_notice_len check (char_length(notice) <= 300),
  constraint alliances_color_rng check (color between 0 and 11),
  constraint alliances_emblem_rng check (emblem between 0 and 11)
);
create unique index if not exists alliances_name_u on public.alliances (lower(name));
create unique index if not exists alliances_tag_u on public.alliances (upper(tag));

create table if not exists public.alliance_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alliance_id uuid not null references public.alliances(id) on delete cascade,
  rank smallint not null default 1 check (rank between 1 and 5),
  joined_at timestamptz not null default now()
);
create index if not exists alliance_members_a on public.alliance_members (alliance_id);

create table if not exists public.alliance_chat (
  id bigint generated always as identity primary key,
  alliance_id uuid not null references public.alliances(id) on delete cascade,
  user_id uuid not null,
  name text,
  civ text,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists alliance_chat_a on public.alliance_chat (alliance_id, id desc);

alter table public.players add column if not exists alliance_id uuid;
alter table public.players add column if not exists atag text;

-- мой альянс (или null)
create or replace function public.my_alliance() returns uuid
language sql stable security definer set search_path = public as
$$ select alliance_id from public.alliance_members where user_id = auth.uid() $$;

-- тег альянса в строке игрока ставит только сервер: что бы ни прислала игра, берётся из состава альянса
create or replace function public.players_ally_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_a uuid; v_t text;
begin
  select m.alliance_id, a.tag into v_a, v_t
    from public.alliance_members m join public.alliances a on a.id = m.alliance_id
   where m.user_id = new.user_id;
  new.alliance_id := v_a;
  new.atag := v_t;
  return new;
end $$;
drop trigger if exists players_ally_guard on public.players;
create trigger players_ally_guard before insert or update on public.players
  for each row execute function public.players_ally_guard();

-- списки для игры: альянсы с числом участников и общей мощью, состав с именами
create or replace view public.alliance_list with (security_invoker = on) as
select a.id, a.name, a.tag, a.color, a.emblem, a.notice, a.is_open, a.leader, a.created_at,
       (select count(*) from public.alliance_members m where m.alliance_id = a.id)::int as members,
       coalesce((select sum(p.power) from public.alliance_members m join public.players p on p.user_id = m.user_id
                  where m.alliance_id = a.id), 0)::bigint as power,
       (select p.name from public.players p where p.user_id = a.leader) as leader_name
  from public.alliances a;

create or replace view public.alliance_roster with (security_invoker = on) as
select m.alliance_id, m.user_id, m.rank, m.joined_at, p.name, p.civ, p.power, p.hall, p.updated_at as seen
  from public.alliance_members m left join public.players p on p.user_id = m.user_id;

-- создать альянс (самоцветы за создание списывает игра)
create or replace function public.alliance_create(p_name text, p_tag text, p_color int default 0, p_emblem int default 0)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'not_signed'; end if;
  if exists (select 1 from public.alliance_members where user_id = v_uid) then raise exception 'already_in'; end if;
  p_name := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  p_tag := upper(btrim(coalesce(p_tag, '')));
  if char_length(p_name) not between 3 and 20 or p_name ~ '[<>&"]' or position('[' in p_name) > 0 or position(']' in p_name) > 0 then
    raise exception 'bad_name';
  end if;
  if char_length(p_tag) not between 3 and 4 or p_tag ~ '[^[:alnum:]]' then raise exception 'bad_tag'; end if;
  if exists (select 1 from public.alliances where lower(name) = lower(p_name)) then raise exception 'name_taken'; end if;
  if exists (select 1 from public.alliances where upper(tag) = p_tag) then raise exception 'tag_taken'; end if;
  insert into public.alliances (name, tag, color, emblem, leader)
  values (p_name, p_tag, greatest(0, least(11, coalesce(p_color, 0))), greatest(0, least(11, coalesce(p_emblem, 0))), v_uid)
  returning id into v_id;
  insert into public.alliance_members (user_id, alliance_id, rank) values (v_uid, v_id, 5);
  update public.players set updated_at = updated_at where user_id = v_uid;
  return v_id;
end $$;

-- вступить в открытый альянс (до 50 участников)
create or replace function public.alliance_join(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_open boolean;
begin
  if v_uid is null then raise exception 'not_signed'; end if;
  if exists (select 1 from public.alliance_members where user_id = v_uid) then raise exception 'already_in'; end if;
  select is_open into v_open from public.alliances where id = p_id;
  if v_open is null then raise exception 'no_alliance'; end if;
  if not v_open then raise exception 'closed'; end if;
  if (select count(*) from public.alliance_members where alliance_id = p_id) >= 50 then raise exception 'full'; end if;
  insert into public.alliance_members (user_id, alliance_id, rank) values (v_uid, p_id, 1);
  update public.players set updated_at = updated_at where user_id = v_uid;
end $$;

-- выйти; если уходит глава, главой становится старший по рангу и стажу, а пустой альянс исчезает
create or replace function public.alliance_leave()
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_a uuid; v_rank int; v_next uuid;
begin
  select alliance_id, rank into v_a, v_rank from public.alliance_members where user_id = v_uid;
  if v_a is null then raise exception 'no_alliance'; end if;
  delete from public.alliance_members where user_id = v_uid;
  if v_rank = 5 then
    select user_id into v_next from public.alliance_members where alliance_id = v_a order by rank desc, joined_at asc limit 1;
    if v_next is null then
      delete from public.alliances where id = v_a;
    else
      update public.alliance_members set rank = 5 where user_id = v_next;
      update public.alliances set leader = v_next where id = v_a;
    end if;
  end if;
  update public.players set updated_at = updated_at where user_id = v_uid;
end $$;

-- исключить участника: ранг 4 и выше, и только того, кто ниже рангом
create or replace function public.alliance_kick(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_a uuid; v_rank int; v_t int;
begin
  select alliance_id, rank into v_a, v_rank from public.alliance_members where user_id = v_uid;
  if v_a is null then raise exception 'no_alliance'; end if;
  select rank into v_t from public.alliance_members where user_id = p_user and alliance_id = v_a;
  if v_t is null then raise exception 'not_member'; end if;
  if v_rank < 4 or v_t >= v_rank then raise exception 'no_rights'; end if;
  delete from public.alliance_members where user_id = p_user;
  update public.players set updated_at = updated_at where user_id = p_user;
end $$;

-- сменить ранг: глава ставит 1–4 или передаёт главенство (5); офицер (4) ставит 1–3 тем, кто ниже
create or replace function public.alliance_set_rank(p_user uuid, p_rank int)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_a uuid; v_rank int; v_t int;
begin
  select alliance_id, rank into v_a, v_rank from public.alliance_members where user_id = v_uid;
  if v_a is null then raise exception 'no_alliance'; end if;
  select rank into v_t from public.alliance_members where user_id = p_user and alliance_id = v_a;
  if v_t is null then raise exception 'not_member'; end if;
  if p_rank is null or p_rank not between 1 and 5 or p_user = v_uid then raise exception 'no_rights'; end if;
  if p_rank = 5 then
    if v_rank <> 5 then raise exception 'no_rights'; end if;
    update public.alliance_members set rank = 4 where user_id = v_uid;
    update public.alliance_members set rank = 5 where user_id = p_user;
    update public.alliances set leader = p_user where id = v_a;
  else
    if v_rank < 4 or v_t >= v_rank or p_rank >= v_rank then raise exception 'no_rights'; end if;
    update public.alliance_members set rank = p_rank where user_id = p_user;
  end if;
end $$;

-- изменить объявление, открытость, цвет и герб: ранг 4 и выше
create or replace function public.alliance_edit(p_notice text default null, p_open boolean default null, p_color int default null, p_emblem int default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_a uuid; v_rank int;
begin
  select alliance_id, rank into v_a, v_rank from public.alliance_members where user_id = v_uid;
  if v_a is null then raise exception 'no_alliance'; end if;
  if v_rank < 4 then raise exception 'no_rights'; end if;
  update public.alliances set
    notice = coalesce(left(btrim(p_notice), 300), notice),
    is_open = coalesce(p_open, is_open),
    color = case when p_color is null then color else greatest(0, least(11, p_color)) end,
    emblem = case when p_emblem is null then emblem else greatest(0, least(11, p_emblem)) end
  where id = v_a;
end $$;

-- распустить альянс: только глава
create or replace function public.alliance_disband()
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_a uuid; v_rank int; v_ids uuid[];
begin
  select alliance_id, rank into v_a, v_rank from public.alliance_members where user_id = v_uid;
  if v_a is null then raise exception 'no_alliance'; end if;
  if v_rank <> 5 then raise exception 'no_rights'; end if;
  select array_agg(user_id) into v_ids from public.alliance_members where alliance_id = v_a;
  delete from public.alliances where id = v_a;
  update public.players set updated_at = updated_at where user_id = any (v_ids);
end $$;

-- чат альянса: автора, альянс и имя ставит сервер; не чаще сообщения в 2 секунды
create or replace function public.alliance_chat_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_a uuid;
begin
  select alliance_id into v_a from public.alliance_members where user_id = v_uid;
  if v_a is null then raise exception 'no_alliance'; end if;
  if exists (select 1 from public.alliance_chat where user_id = v_uid and created_at > now() - interval '2 seconds') then
    raise exception 'slow_down';
  end if;
  new.user_id := v_uid;
  new.alliance_id := v_a;
  new.created_at := now();
  new.name := coalesce((select name from public.players where user_id = v_uid), new.name);
  return new;
end $$;
drop trigger if exists alliance_chat_guard on public.alliance_chat;
create trigger alliance_chat_guard before insert on public.alliance_chat
  for each row execute function public.alliance_chat_guard();

-- права: читать может любой вошедший игрок, менять — только функции выше
alter table public.alliances enable row level security;
alter table public.alliance_members enable row level security;
alter table public.alliance_chat enable row level security;
drop policy if exists alliances_read on public.alliances;
create policy alliances_read on public.alliances for select to authenticated using (true);
drop policy if exists alliance_members_read on public.alliance_members;
create policy alliance_members_read on public.alliance_members for select to authenticated using (true);
drop policy if exists alliance_chat_read on public.alliance_chat;
create policy alliance_chat_read on public.alliance_chat for select to authenticated using (alliance_id = public.my_alliance());
drop policy if exists alliance_chat_write on public.alliance_chat;
create policy alliance_chat_write on public.alliance_chat for insert to authenticated with check (true);

revoke all on public.alliances, public.alliance_members, public.alliance_chat from anon;
revoke insert, update, delete on public.alliances, public.alliance_members from authenticated;
revoke update, delete on public.alliance_chat from authenticated;
grant select on public.alliances, public.alliance_members, public.alliance_list, public.alliance_roster to authenticated;
grant select, insert on public.alliance_chat to authenticated;
revoke all on function public.alliance_create(text, text, int, int), public.alliance_join(uuid), public.alliance_leave(),
  public.alliance_kick(uuid), public.alliance_set_rank(uuid, int), public.alliance_edit(text, boolean, int, int),
  public.alliance_disband(), public.my_alliance() from public, anon;
grant execute on function public.alliance_create(text, text, int, int), public.alliance_join(uuid), public.alliance_leave(),
  public.alliance_kick(uuid), public.alliance_set_rank(uuid, int), public.alliance_edit(text, boolean, int, int),
  public.alliance_disband(), public.my_alliance() to authenticated;

notify pgrst, 'reload schema';
