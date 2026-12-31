create table guard31.links34(owner_id uuid primary key references auth.users(id) on delete cascade, code uuid unique not null default gen_random_uuid(),expires timestamptz not null default now()+interval '7 days');
revoke all on guard31.links34 from public,anon,authenticated,service_role;
create function public.friend34(ticket uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); host kv.map_city_slots; place kv.map_city_slots; school34 text; key34 uuid;
begin
 if me is null or not kv.allow32(me) then raise exception 'DENIED';end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||me::text,0));
 select state->>'school' into school34 from kv.authority_states where user_id=me and (state->>'chapter')::int>=4;
 if not found then return '{"code":"CHAPTER"}';end if;
 select * into place from kv.map_city_slots where user_id=me;
 if ticket is null then
  if place.user_id is null then return '{"code":"NO_CITY"}';end if;
  insert into guard31.links34 as l(owner_id) values(me) on conflict(owner_id) do update set code=case when l.expires<now() then gen_random_uuid() else l.code end,expires=now()+interval '7 days' returning code into key34;
  return jsonb_build_object('ticket',key34);
 end if;
 select h.* into host from kv.map_city_slots h join guard31.links34 l on l.owner_id=h.user_id where l.code=ticket and l.expires>now();
 if not found then return '{"code":"EXPIRED"}';end if;
 if place.user_id is not null and place.world_id<>host.world_id then return '{"code":"OTHER"}';end if;
 if place.user_id is null then
  select c.* into place from kv.map_city_slots c join kv.map_nodes n on n.id=c.node_id join kv.map_nodes a on a.id=host.node_id
  where c.world_id=host.world_id and c.school=school34 and c.user_id is null
  order by (n.x-a.x)::bigint^2+(n.z-a.z)::bigint^2,c.ordinal for update of c skip locked limit 1;
  if not found then return '{"code":"FULL"}';end if;
  update kv.map_city_slots set user_id=me,assigned_at=clock_timestamp() where world_id=place.world_id and slot_id=place.slot_id and user_id is null;
  if not found then raise exception 'RETRY';end if;
 end if;
 return jsonb_build_object('home',host.node_id,'world',host.world_id);
end$$;
revoke all on function public.friend34(uuid) from public,anon;
grant execute on function public.friend34(uuid) to authenticated;
notify pgrst,'reload schema';
create or replace function guard31.activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name in ('map_play_rate','authority_rate') then
 if new.n=(case when tg_table_name='map_play_rate' then 19 else 101 end) then
 insert into guard31.incidents(player,kind,detail) values(new.user_id,'rate_limit',tg_table_name);end if;
 elsif tg_table_name='map_fleets' then
 if new.hp<0 or not exists(select from kv.map_ship_stats where tier=new.tier)
 or (new.hp>(select hp from kv.map_ship_stats where tier=new.tier) and
 not (tg_op='UPDATE' and new.tier=old.tier and new.user_id=old.user_id and new.hp<=old.hp) and
 not exists(select from kv.authority_states s where s.user_id=new.user_id and new.hp<=(kv.s4_ship(new.user_id,new.fleet_no,new.tier,s.state,kv.tech_extras(new.user_id,kv.map_ms()))).hp))
 then raise exception 'invalid fleet health' using errcode='23514';end if;
 elsif tg_table_name='map_capture' then
 if new.ends_ms<=0 or new.last_ms<0 or exists(select from jsonb_each_text(new.scores) where value::numeric<0)
 then raise exception 'invalid capture' using errcode='23514';end if;
 elsif tg_table_name in ('map_receipts','authority_receipts') then
 if new.result->>'code' in ('BAD_REQUEST','BAD_ARGS','FORBIDDEN','ID_REUSED') then
 insert into guard31.incidents(player,kind,detail) values(new.user_id,'rejected',new.result->>'code');end if;
 end if;
 return new;
end$$;

