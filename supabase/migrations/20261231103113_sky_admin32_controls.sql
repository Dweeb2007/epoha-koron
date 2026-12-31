create table guard31.control32(id boolean primary key check(id),maintenance boolean not null default false,notice text not null default '',ver bigint not null default 1);
insert into guard31.control32(id) values(true);
create table guard31.access32(u uuid primary key,seen timestamptz,blocked boolean not null default false);
create table guard31.log32(id uuid primary key,actor uuid not null,ts timestamptz default clock_timestamp(),op text not null,args jsonb not null);
revoke all on guard31.control32,guard31.access32,guard31.log32 from public,anon,authenticated,service_role;
create function kv.allow32(u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select u is not null and (exists(select from kv.s6_admins where user_id=$1) or
 (not exists(select from guard31.access32 where access32.u=$1 and blocked) and not exists(select from guard31.control32 where maintenance)))
$$;
revoke all on function kv.allow32(uuid) from public,anon,authenticated;
grant execute on function kv.allow32(uuid) to service_role;
create function public.sky32(op text,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();adm boolean;u uuid;v bigint;val int;msg text;cfg guard31.control32;row32 kv.authority_states;rid uuid;kind text;out32 jsonb;
begin
 if me is null then raise exception 'AUTH';end if;
 select exists(select from kv.s6_admins where user_id=me) into adm;
 select * into strict cfg from guard31.control32;
 if op='status' then
 insert into guard31.access32 as a(u,seen) values(me,now()) on conflict on constraint access32_pkey do update set seen=now() where a.seen is null or a.seen<now()-interval '20 seconds';
 return to_jsonb(cfg)||jsonb_build_object('admin',adm,'allowed',kv.allow32(me));
 end if;
 if not adm then raise exception 'DENIED';end if;
 if op='list' then
 select jsonb_build_object('control',to_jsonb(cfg),'online',(select count(*) from guard31.access32 where seen>now()-interval '2 minutes' and not blocked),
 'total',(select count(*) from kv.authority_states),
 'players',(select jsonb_agg(x) from (select a.user_id id,a.state->>'name' nick,a.state->>'chapter' chapter,b.blocked,b.seen from kv.authority_states a left join guard31.access32 b on a.user_id=b.u
 where position(lower(left(coalesce(p->>'q',''),64)) in lower(coalesce(a.state->>'name','')||' '||a.user_id::text))>0 order by b.seen desc nulls last,a.user_id limit 30 offset least(100000,greatest(0,(p->>'skip')::int))) x),
 'guilds',(select jsonb_agg(x) from (select id,tag,name,wood,metal from kv.map_alliances where position(lower(left(coalesce(p->>'q',''),64)) in lower(name||' '||tag))>0 order by name limit 50)x),
 'events',(select jsonb_agg(x) from (select id,name_ru,reward from kv.s5_catalog where s5_catalog.kind='rotating' order by id)x),
 'cases',(select jsonb_agg(x) from (select id,player,incidents.kind,detail,at_time from guard31.incidents where reviewed_at is null order by id desc limit 30)x),
 'audit',(select jsonb_agg(x) from (select l.ts,l.actor,l.op,l.args from guard31.log32 l order by l.ts desc limit 30)x)) into out32;
 return out32;
 end if;
 u:=(p->>'u')::uuid;
 if op='player' then
 select * into strict row32 from kv.authority_states where user_id=u;
 return jsonb_build_object('id',u,'nick',row32.state->>'name','w',row32.state->'w','rev',row32.revision,
 'blocked',not kv.allow32(u) and exists(select from guard31.access32 a where a.u=row32.user_id and blocked),
 'admin',exists(select from kv.s6_admins where user_id=u),
 'ships',(select jsonb_agg(jsonb_build_array(fleet_no,tier,hp,status,node_id)) from kv.map_fleets where user_id=u),
 'copies',(select jsonb_agg(x) from (select id,rev,saved,reason,body->'w' w from guard31.snapshots where player=u order by saved desc limit 32)x));
 end if;
 if length(p::text)>2500 or length(trim(coalesce(p->>'why','')))<8 then raise exception 'REASON';end if;
 rid:=(p->>'rid')::uuid;
 insert into guard31.log32 values(rid,me,clock_timestamp(),op,p) on conflict do nothing;
 if not found then
 if exists(select from guard31.log32 l where l.id=rid and l.actor=me and l.args=p and l.op=sky32.op) then return '{"ok":true,"repeat":true}';end if;
 raise exception 'CONFLICT';end if;
 v:=(p->>'rev')::bigint;msg:=trim(p->>'value');kind:=p->>'resource';
 if op in ('ban','unban','grant','restore') then
 select * into strict row32 from kv.authority_states where user_id=u for update;
 if op in ('ban','unban') then
 if exists(select from kv.s6_admins where user_id=u) then raise exception 'ADMIN';end if;
 insert into guard31.access32(u,blocked) values(u,op='ban') on conflict on constraint access32_pkey do update set blocked=excluded.blocked;
 elsif op='restore' then
 if not cfg.maintenance then raise exception 'MAINTENANCE';end if;
 perform guard31.restore_port(u,msg::bigint,v,p->>'why');
 else
 if v is distinct from row32.revision then raise exception 'STALE';end if;
 val:=msg::int;
 if kind is null or kind not in ('wood','metal','crystal') or val is null or val not between 1 and 10000 then raise exception 'AMOUNT';end if;
 update kv.authority_states set state=jsonb_set(state,array['w',kind],to_jsonb((state->'w'->>kind)::int+val)),revision=revision+1,updated_at=clock_timestamp() where user_id=u;
 end if;
 elsif op='review' then perform guard31.review(msg::bigint,p->>'why');
 elsif op='rename' then
 if msg is null or length(msg) not between 3 and 24 or msg !~ '^[[:alnum:]А-Яа-яЁёІіЄєЇї _-]+$' then raise exception 'NAME';end if;
 update kv.map_alliances set name=msg where id=u and name=p->>'old';if not found then raise exception 'STALE';end if;
 elsif op='event' then
 val:=msg::int;if val is null or val not between 1 and 500 then raise exception 'AMOUNT';end if;
 update kv.s5_catalog c set reward=jsonb_set(c.reward,'{crystal}',to_jsonb(val)) where c.kind='rotating' and c.id=p->>'event' and c.reward=p->'old';
 if not found then raise exception 'STALE';end if;
 elsif op in ('notice','maintenance') then
 if msg is null or length(msg)>220 or (op='maintenance' and msg not in ('true','false')) then raise exception 'VALUE';end if;
 update guard31.control32 set ver=ver+1,maintenance=case when op='maintenance' then msg::boolean else maintenance end,notice=case when op='notice' then msg else notice end where ver=v;
 if not found then raise exception 'STALE';end if;
 else raise exception 'UNKNOWN';end if;
 return '{"ok":true}';
end$$;
revoke all on function public.sky32(text,jsonb) from public,anon;
grant execute on function public.sky32(text,jsonb) to authenticated;
do $install$
declare r record;src text;gate text;ct int:=0;
begin
 for r in select oid,proname from pg_proc where pronamespace='public'::regnamespace and proname in ('kv_authority_commit','kv_world_commit','kv_cmd','kv_sync','kv_map_play','kv_wing_play','kv_season_play','kv_map_snapshot','kv_beta') loop
 src:=pg_get_functiondef(r.oid);
 gate:=' if not kv.allow32('||case when r.proname in ('kv_cmd','kv_sync') then 'auth.uid()' else 'p_user' end||') then return jsonb_build_object(''ok'',false,''code'',''ACCESS_PAUSED''); end if;';
 if src not like E'%\nbegin\n%' then raise exception 'unexpected body %',r.proname;end if;
 execute regexp_replace(src,E'\nbegin\n',E'\nbegin\n'||gate||E'\n');
 ct:=ct+1;
 end loop;
 if ct<>9 then raise exception 'missing handler';end if;
end $install$;
notify pgrst,'reload schema';