begin;
create table kv.c20_profiles(u uuid primary key references auth.users on delete cascade,avatar int default 0,frame int default 0,bio text default '',mute bigint default 0,claimed int default 0);
create table kv.c20_blocks(u uuid references auth.users on delete cascade,peer uuid references auth.users on delete cascade,primary key(u,peer));
create table kv.c20_rooms(id uuid primary key default gen_random_uuid(),owner uuid references auth.users on delete cascade,title text,world text);
create table kv.c20_members(room uuid references kv.c20_rooms on delete cascade,u uuid references auth.users on delete cascade,since_ms bigint,primary key(room,u));
create table kv.c20_flags(msg bigint references kv.s9_feed on delete cascade,u uuid references auth.users on delete cascade,reason text,primary key(msg,u));
alter table kv.pair17 add column chat20 uuid default gen_random_uuid();
alter table kv.s9_feed add column room20 uuid,add column hidden20 boolean default false,add column report20 jsonb;
create index c20_channel on kv.s9_feed(kind,room20,id desc);
create index c20_party on kv.c20_members(u);
do $$declare k text;begin foreach k in array array['c20_profiles','c20_blocks','c20_rooms','c20_members','c20_flags'] loop
 execute format('alter table kv.%I enable row level security',k);
 execute format('revoke all on kv.%I from public,anon,authenticated',k);
 execute format('grant select,insert,update,delete on kv.%I to service_role',k);
end loop;end$$;
create function kv.block20(a uuid,b uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from kv.c20_blocks where (u=a and peer=b) or (u=b and peer=a))
$$;
create function kv.extra20(me uuid,t bigint) returns jsonb language sql stable set search_path='' as $$
with home as(select h.world_id w,m.alliance_id team,m.joined_at joined from kv.map_city_slots h left join kv.map_members m using(user_id) where h.user_id=me),
coal as(select chat20 id from kv.pair17,home where sn=kv.tech_season_no(t) and active and team in(a,b)),
rooms as(select r.*,m.since_ms from kv.c20_members m join kv.c20_rooms r on r.id=m.room where m.u=me),
channels as(select 'global' k,null::uuid rid,0::bigint since_ms union all select 'group',id,since_ms from rooms union all select 'coal',id,floor(extract(epoch from joined)*1000)::bigint from coal,home)
select jsonb_build_object('coal',exists(select from coal),'rooms',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',title,'owner',owner=me,'members',(select jsonb_agg(h.node_id) from kv.c20_members m join kv.map_city_slots h on h.user_id=m.u where m.room=r.id))) from rooms r),'[]'),
 'claimed',coalesce((select claimed from kv.c20_profiles where u=me),0),
 'messages',coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'kind',f.kind,'text',f.body,'loc',f.loc,'report',f.report20,'room',f.room20,'time',f.tm,'world',f.world,'nick',left(s.state->>'name',32),'token',p.token,'src',case when h.world_id=home.w then h.node_id end) order by f.id)
 from home cross join channels ch cross join lateral (select z.* from kv.s9_feed z where z.kind=ch.k and z.room20 is not distinct from ch.rid and z.tm>=ch.since_ms and not z.hidden20 and not kv.block20(me,z.src) order by id desc limit 40) f
 join kv.authority_states s on s.user_id=f.src join kv.s10_ports p on p.u=f.src join kv.map_city_slots h on h.user_id=f.src),'[]'),
 'blocked',coalesce((select jsonb_agg(jsonb_build_object('token',p.token,'name',s.state->>'name')) from kv.c20_blocks b join kv.s10_ports p on p.u=b.peer join kv.authority_states s on s.user_id=b.peer where b.u=me),'[]'),
 'flags',case when exists(select from kv.s6_admins where user_id=me) then coalesce((select jsonb_agg(x) from (select distinct f.id,f.body,s.state->>'name' nick,b.reason from kv.c20_flags b join kv.s9_feed f on f.id=b.msg join kv.authority_states s on s.user_id=f.src order by f.id limit 50)x),'[]') end)
$$;
create function kv.chat20(me uuid,f kv.map_fleets,team uuid,t bigint,s jsonb,args jsonb) returns jsonb language plpgsql set search_path='' as $$
<<chat20>> declare k text:=args->>'op';v text:=args->>'value';dest text:=args->>'target';body text:=btrim(args->>'body');loc text:=nullif(args->>'loc','');ref text:=args->>'ref';peer uuid;rid uuid;mid bigint;report jsonb;ch int:=(s->>'chapter')::int;bits int;rec kv.s9_feed;
begin
 if length(body)>220 or body~'[[:cntrl:]]' or length(dest)>120 or length(v)>64 then perform kv.map_fail('BAD_REQUEST');end if;
 select u into peer from kv.s10_ports where token::text=dest;
 if k='profile' and v~'^[0-7][0-5]$' and length(body)<=80 then
 insert into kv.c20_profiles(u,avatar,frame,bio) values(me,left(v,1)::int,right(v,1)::int,body) on conflict(u) do update set avatar=excluded.avatar,frame=excluded.frame,bio=excluded.bio;
 elsif k='reward' and v in ('1','2','4') then
 bits:=v::int;
 if (bits=2 and ch<7) or (bits=4 and team is null) then perform kv.map_fail('BAD_TARGET');end if;
 insert into kv.c20_profiles(u) values(me) on conflict do nothing;
 update kv.c20_profiles set claimed=claimed|bits where u=me and (claimed&bits)=0;
 if not found then perform kv.map_fail('SKY_USED');end if;
 perform kv.s4_credit(me,'wood',100*bits);perform kv.s4_credit(me,'metal',50*bits);
 elsif k in ('block','unblock') and peer is not null and peer<>me then
 if k='block' then
 insert into kv.c20_blocks values(me,peer) on conflict do nothing;
 delete from kv.s9_friends where (src=me and dst=peer) or (src=peer and dst=me);
 else delete from kv.c20_blocks where u=me and kv.c20_blocks.peer=chat20.peer;end if;
 elsif k='create' and length(body) between 2 and 32 and (select count(*) from kv.c20_rooms where owner=me)<4 then
 insert into kv.c20_rooms(owner,title,world) values(me,body,f.world_id) returning id into rid;
 insert into kv.c20_members values(rid,me,t);
 elsif k in ('add','leave') then
 select id into rid from kv.c20_rooms where id::text=v and world=f.world_id and (owner=me or k='leave') for update;
 if rid is null then perform kv.map_fail('BAD_TARGET');end if;
 if k='leave' then
 delete from kv.c20_members where room=rid and u=me;
 delete from kv.c20_rooms where id=rid and owner=me;
 else
 if kv.block20(me,peer) or not exists(select from kv.s9_friends where accepted and ((src=me and dst=peer) or (src=peer and dst=me))) or (select count(*) from kv.c20_members where room=rid)>=12 or (select count(*) from kv.c20_members where u=peer)>=12 then perform kv.map_fail('ONLY_FRIENDS');end if;
 insert into kv.c20_members values(rid,peer,t) on conflict do nothing;
 end if;
 elsif k='flag' and length(body) between 1 and 80 then
 select * into rec from kv.s9_feed where id::text=v and src<>me;
 if not found or not exists(select from jsonb_array_elements((kv.s9_view(me,t)->'feed')||(kv.extra20(me,t)->'messages')) j where j->>'id'=v) then perform kv.map_fail('BAD_TARGET');end if;
 insert into kv.c20_flags values(rec.id,me,body) on conflict do nothing;
 elsif k in ('hide','mute','dismiss') and exists(select from kv.s6_admins where user_id=me) then
 select * into rec from kv.s9_feed where id::text=v and exists(select from kv.c20_flags where msg=kv.s9_feed.id);
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 if k<>'dismiss' then update kv.s9_feed set hidden20=true where id=rec.id;end if;
 if k='mute' then insert into kv.c20_profiles(u,mute) values(rec.src,t+86400000) on conflict(u) do update set mute=excluded.mute;end if;
 delete from kv.c20_flags where msg=rec.id;
 elsif k='send' and v in ('global','world','guild','dm','coal','group') then
 if exists(select from kv.c20_profiles where u=me and mute>t) then perform kv.map_fail('MUTED20');end if;
 if loc is not null and not exists(select from kv.map_nodes where id=loc and kv.map_allowed(id,ch)) then perform kv.map_fail('BAD_TARGET');end if;
 if ref<>'' then
 select jsonb_build_object('kind',kind,'damage',detail->'damage','lost',detail->'lost','time',tm,'left',detail->'enemyLeft') into report from kv.s9_log where id::text=ref and src=me and kind in ('attack','attack_player','intercept','siege');
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 end if;
 if length(body)=0 then perform kv.map_fail('BAD_REQUEST');end if;
 if (select count(*) from kv.s9_feed where src=me and tm>t-10000)>=5 then perform kv.map_fail('SLOW_CHAT');end if;
 if v='group' then select room into rid from kv.c20_members where u=me and room::text=dest;
 elsif v='coal' then select chat20 into rid from kv.pair17 where sn=kv.tech_season_no(t) and active and team in(a,b);
 elsif v='dm' then
 if kv.block20(me,peer) or not exists(select from kv.s9_friends where accepted and ((src=me and dst=peer) or (src=peer and dst=me))) then perform kv.map_fail('ONLY_FRIENDS');end if;
 elsif v='guild' and team is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 if v in ('group','coal') and rid is null then perform kv.map_fail('BAD_TARGET');end if;
 insert into kv.s9_feed(world,src,dst,guild,kind,body,loc,tm,room20,report20) values(f.world_id,me,case when v='dm' then peer end,case when v='guild' then team end,v,body,loc,t,rid,report) returning id into mid;
 else perform kv.map_fail('BAD_REQUEST');end if;
 return jsonb_build_object('ok',true,'room',rid,'messageId',mid);
end $$;
revoke all on function kv.block20(uuid,uuid),kv.extra20(uuid,bigint),kv.chat20(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function kv.block20(uuid,uuid),kv.extra20(uuid,bigint),kv.chat20(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s9_view(uuid,bigint)'::regprocedure);
 src:=replace(src,'h.user_id uid,','h.user_id uid,z.tm last20,(select jsonb_build_array(avatar,frame,bio) from kv.c20_profiles where u=h.user_id) style20,exists(select from kv.c20_blocks where u=me and peer=h.user_id) blocked20,');
 src:=replace(src,'a.world=ctx.wid and a.kind=k and','a.world=ctx.wid and a.kind=k and not a.hidden20 and not kv.block20(me,a.src) and (a.dst is null or not kv.block20(me,a.dst)) and');
 src:=replace(src,'''text'',x.body','''report'',x.report20,''text'',x.body');
 if strpos(src,'style20')=0 or strpos(src,'hidden20')=0 or strpos(src,'report20')=0 then raise exception 'feed';end if;execute src;
 src:=pg_get_functiondef('kv.s9_do(uuid,kv.map_fleets,uuid,bigint,int,jsonb)'::regprocedure);
 src:=replace(src,'if k in (''friend'',''accept'',''remove'',''dm'',''scout'') then',$a$
 if k in ('friend','accept','dm') and kv.block20(me,peer) then perform kv.map_fail('BAD_TARGET');end if;
 if k in ('world','guild','pin','dm') and exists(select from kv.c20_profiles where u=me and mute>tm_now) then perform kv.map_fail('MUTED20');end if;
 if k in ('friend','accept','remove','dm','scout') then$a$);
 if strpos(src,'MUTED20')=0 then raise exception 'guard';end if;execute src;
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''realm'',kv.realm19','''radio20'',kv.extra20(p_user,t),''realm'',kv.realm19');
 if strpos(src,'kv.extra20')=0 then raise exception 'live';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'radio' then array['op','value','target','body','loc','ref'] when$a$);
 src:=replace(src,'if p_action=''realm'' then','if p_action=''radio'' then res:=kv.chat20(p_user,f,a,t,s,p_args); elsif p_action=''realm'' then');
 if strpos(src,'kv.chat20')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
