create table kv.siege44(id uuid primary key default gen_random_uuid(),world text not null,team uuid not null,leader uuid not null,victim uuid not null,node text not null,deadline bigint not null,status text not null default 'forming',reason text,depart bigint);
create unique index siege44_target on kv.siege44(team,node) where status='forming';
create index siege44_due on kv.siege44(deadline) where status='forming';
create table kv.join44(rid uuid references kv.siege44 on delete cascade,u uuid,slot int not null,origin text not null,primary key(rid,u));
create index join44_player on kv.join44(u);
alter table kv.join44 enable row level security;
alter table kv.siege44 enable row level security;
revoke all on kv.join44,kv.siege44 from public,anon,authenticated;
create function kv.ready44(player uuid,slot44 int,r kv.siege44) returns text language plpgsql set search_path='' as $$
declare f kv.map_fleets; t bigint:=kv.map_ms();fort jsonb;ch int;
begin
 if not exists(select from kv.map_members where user_id=player and alliance_id=r.team) then return 'TEAM';end if;
 if not exists(select from kv.map_city_slots where world_id=r.world and node_id=r.node and user_id=r.victim) then return 'MOVED';end if;
 select (state->>'chapter')::int into ch from kv.authority_states where user_id=player;
 if coalesce(ch,0)<6 then return 'CHAPTER';end if;
 fort:=kv.bastion(player,r.node,t);
 if fort is null or (fort->>'own')::boolean then return 'WAR';end if;
 if (fort->>'blocked')::boolean or exists(select from kv.port_guard where owner_id=player and dome>t) then return 'DOME';end if;
 select * into f from kv.map_fleets where user_id=player and fleet_no=slot44 and world_id=r.world;
 if not found or f.status<>'idle' or f.until_ms>t or f.hp<=0 or f.node_id=r.node or exists(select from kv.s4_rally_members where user_id=player and fleet_no=slot44) then return 'FLEET';end if;
 if not kv.map_allowed(r.node,ch) or coalesce(jsonb_array_length(kv.map_route(r.world,f.node_id,r.node,ch,14,r.team)),0)<2 then return 'NO_ROUTE';end if;
 return null;
end$$;
create function kv.launch44() returns void language plpgsql set search_path='' as $$
declare r kv.siege44;m kv.join44;j jsonb;why text;ts bigint;
begin
 perform set_config('lock_timeout','1500ms',true);
 for r in select * from kv.siege44 where status='forming' and deadline<=kv.map_ms() order by deadline limit 5 loop
 if not pg_try_advisory_xact_lock(hashtextextended('kv_map_play:'||r.world,0)) then continue;end if;
 if not exists(select from kv.siege44 where id=r.id and status='forming' for update) then continue;end if;
 begin
 update kv.siege44 set status='starting' where id=r.id;
 why:=null;
 if r.deadline<kv.map_ms()-90000 then why:='EXPIRED';end if;
 if (select count(*) from kv.join44 where rid=r.id)<2 then why:='FEW';end if;
 if why is not null then raise exception 'cancel44';end if;
 for m in select * from kv.join44 where rid=r.id order by u loop
 why:=kv.ready44(m.u,m.slot,r);
 if why is null and not exists(select from kv.map_fleets where user_id=m.u and fleet_no=m.slot and node_id=m.origin) then why:='FLEET';end if;
 if why is not null then raise exception 'cancel44';end if;
 j:=public.kv_wing_play(m.u,'move','siege44-'||r.id,jsonb_build_object('node',r.node,'fleet',m.slot::text));
 if (j->>'ok') is distinct from 'true' then why:=coalesce(j->>'code','FLEET');raise exception 'cancel44';end if;
 end loop;
 ts:=kv.map_ms();
 update kv.map_fleets f set until_ms=ts+(f.until_ms-f.started),started=ts from kv.join44 x where x.rid=r.id and f.user_id=x.u and f.fleet_no=x.slot and f.status='travel';
 update kv.siege44 set status='sent',depart=ts where id=r.id;
 exception when lock_not_available or deadlock_detected then null;
 when others then update kv.siege44 set status='cancelled',reason=coalesce(why,sqlstate) where id=r.id;
 end;
 end loop;
 delete from kv.siege44 where deadline<kv.map_ms()-86400000 and status<>'forming';
end$$;
revoke all on function kv.launch44(),kv.ready44(uuid,int,kv.siege44) from public,anon,authenticated,service_role;
create function public.raid44(op text default 'list',target text default '',rid44 uuid default null,slot44 int default 1,seconds44 int default 60) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();wid text;aid uuid;r kv.siege44;why text;tm bigint;
begin
 if me is null or not kv.allow32(me) then raise exception 'DENIED';end if;
 select world_id into wid from kv.map_city_slots where user_id=me;
 if wid is null then return '{"error":"TEAM"}';end if;
 if op<>'list' then perform pg_advisory_xact_lock(hashtextextended('kv_map_play:'||wid,0));end if;
 select alliance_id into aid from kv.map_members where user_id=me;
 tm:=kv.map_ms();
 if op='list' then
 return jsonb_build_object('now',tm,'rows',coalesce((select jsonb_agg(to_jsonb(q) order by q.deadline) from (
 select z.id,z.node,z.status,z.deadline,z.depart,z.reason,z.leader=me as leader,
 (select state->>'name' from kv.authority_states where user_id=z.victim) as city,
 (select jsonb_agg(jsonb_build_object('name',s.state->>'name','slot',x.slot,'mine',x.u=me,'chief',x.u=z.leader) order by (x.u=z.leader) desc,x.u) from kv.join44 x join kv.authority_states s on s.user_id=x.u where x.rid=z.id) members
 from kv.siege44 z where z.world=wid and (z.team=aid or exists(select from kv.join44 x where x.u=me and x.rid=z.id)) and (z.status='forming' or z.deadline>tm-300000) order by (z.status='forming') desc,z.deadline desc limit 25) q),'[]'));
 end if;
 if op='create' then
 if aid is null then return '{"error":"TEAM"}';end if;
 if seconds44 is null or seconds44 not in (60,180,300,600,1800) then return '{"error":"TIME"}';end if;
 select user_id into r.victim from kv.map_city_slots where world_id=wid and node_id=target;
 if r.victim is null then return '{"error":"MOVED"}';end if;
 r.id:=gen_random_uuid();r.node:=target;r.team:=aid;r.world:=wid;r.leader:=me;r.deadline:=tm+1000*seconds44;
 if exists(select from kv.siege44 where team=aid and node=target and status='forming') then return '{"error":"EXISTS"}';end if;
 else
 select * into r from kv.siege44 where id=rid44 and world=wid and status='forming' for update;
 if not found or r.deadline<=tm then return '{"error":"EXPIRED"}';end if;
 if op='leave' then
 if r.leader=me then update kv.siege44 set status='cancelled',reason='LEADER' where id=r.id;
 else delete from kv.join44 where rid=r.id and u=me;end if;
 return '{"ok":true}';
 end if;
 if op is distinct from 'join' or aid is distinct from r.team then return '{"error":"TEAM"}';end if;
 end if;
 if exists(select from kv.join44 x join kv.siege44 z on z.id=x.rid where x.u=me and z.status='forming') then return '{"error":"BUSY"}';end if;
 why:=kv.ready44(me,slot44,r);if why is not null then return jsonb_build_object('error',why);end if;
 if op='create' then insert into kv.siege44 values(r.id,wid,aid,me,r.victim,target,r.deadline,'forming',null,null);end if;
 insert into kv.join44 select r.id,me,slot44,node_id from kv.map_fleets where user_id=me and fleet_no=slot44;
 return jsonb_build_object('ok',true,'id',r.id);
end$$;
revoke all on function public.raid44(text,text,uuid,int,int) from public,anon;
grant execute on function public.raid44(text,text,uuid,int,int) to authenticated;
notify pgrst,'reload schema';
create function kv.withdraw44() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update kv.siege44 z set status='cancelled',reason='FLEET' from kv.join44 x where z.id=x.rid and x.u=old.user_id and x.slot=old.fleet_no and z.leader=x.u and z.status='forming';
 delete from kv.join44 x using kv.siege44 z where z.id=x.rid and x.u=old.user_id and x.slot=old.fleet_no and z.status='forming';
 return new;
end$$;
revoke all on function kv.withdraw44() from public,anon,authenticated;
create trigger withdraw44 after update of status,node_id on kv.map_fleets for each row when (old.status='idle' and (new.status<>'idle' or old.node_id<>new.node_id)) execute function kv.withdraw44();
create extension if not exists pg_cron;
select cron.schedule('sky_siege44','5 seconds','select kv.launch44()');
