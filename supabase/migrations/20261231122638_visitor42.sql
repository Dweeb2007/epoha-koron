CREATE OR REPLACE FUNCTION kv.s9_view(me uuid, tm_now bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with ctx as (select h.world_id wid,m.alliance_id aid,h.node_id home,coalesce(z.seen,0) seen,z.intel,m.joined_at from kv.map_city_slots h left join kv.map_members m using(user_id) left join kv.s9_seen z on z.u=me where h.user_id=me),
outside42 as (
 (select src from kv.s9_feed where kind='global' and not hidden20 and not kv.block20(me,src) order by id desc limit 40)
 union select case when src=me then dst else src end from kv.s9_friends where src=me or dst=me
 union (select case when src=me then dst else src end from kv.s9_feed where kind='dm' and me in(src,dst) and not hidden20 order by id desc limit 60)
),people as materialized (
 select h.user_id uid,z.tm last20,(select jsonb_build_array(avatar,frame,bio,portrait41) from kv.c20_profiles where u=h.user_id) style20,exists(select from kv.c20_blocks where u=me and peer=h.user_id) blocked20,(select r from kv.citizen19 where u=h.user_id) realm19,sp.token,h.school,(s.state->'ship'->>'tier')::int tier,case when h.world_id=ctx.wid then h.node_id else 'remote:'||sp.token end port,h.world_id<>ctx.wid remote,left(s.state->>'name',32) nick,coalesce((s.state->'b'->>'hall')::int,1) hall,
 coalesce((s.state->>'chapter')::int,1) chapter,g.tag,g.name guild,coalesce(z.tm>tm_now-45000,false) online,
 coalesce(combat.battles,0) battles,coalesce(combat.wins,0) wins,
 case when h.user_id=me then 'me' when r.accepted then 'friend' when r.src=me then 'sent' when r.dst=me then 'invite' end rel,
 coalesce((select sum(tier) from kv.map_fleets f where f.user_id=h.user_id),0) tiers
 from ctx join kv.map_city_slots h on (h.world_id=ctx.wid or (h.user_id in(select src from outside42) and not kv.block20(me,h.user_id))) join kv.authority_states s on s.user_id=h.user_id
 left join kv.map_members m on m.user_id=h.user_id left join kv.map_alliances g on g.id=m.alliance_id left join kv.s10_ports sp on sp.u=h.user_id left join kv.s9_seen z on z.u=h.user_id
 left join lateral (select count(*) battles,count(*) filter(where (lg.detail->>'enemyLeft')::int=0) wins from kv.s9_log lg where lg.src=h.user_id and lg.kind in ('siege','attack','attack_player')) combat on true
 left join kv.s9_friends r on (r.src=me and r.dst=h.user_id) or (r.dst=me and r.src=h.user_id)),
events as (select l.* from kv.s9_log l where l.src=me or l.dst=me order by id desc limit 50)
select jsonb_build_object('me',ctx.home,'intel',ctx.intel,'seen',ctx.seen,
'players',coalesce((select jsonb_agg((to_jsonb(p)-'uid')||jsonb_build_object('score',hall*100+chapter*10+tiers*25)) from people p),'[]'),
'feed',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'src',p.port,'dst',d.port,'kind',x.kind,'report',x.report20,'text',x.body,'loc',x.loc,'time',x.tm) order by x.id)
from (select l.* from unnest(array['world','guild','dm','pin']) k cross join lateral
 (select * from kv.s9_feed a where (a.world=ctx.wid or k='dm') and a.kind=k and not a.hidden20 and not kv.block20(me,a.src) and (a.dst is null or not kv.block20(me,a.dst)) and
 (k='world' or (k='dm' and me in(a.src,a.dst)) or (k in('guild','pin') and a.guild=ctx.aid and (k='pin' or a.tm>=floor(extract(epoch from ctx.joined_at)*1000))))
 order by a.id desc limit case when k='pin' then 20 else 60 end) l)x join people p on p.uid=x.src left join people d on d.uid=x.dst),'[]'),
'mail',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'src',p.port,'dst',d.port,'kind',e.kind,'loc',e.loc,'time',e.tm,'detail',e.detail) order by e.id desc) from events e join people p on p.uid=e.src left join people d on d.uid=e.dst),'[]'),
'wars',coalesce((select jsonb_agg(to_jsonb(v)) from (select a.tag team,b.tag foe,w.score_a sa,w.score_b sb,w.status,w.begins,w.ends from kv.s5_wars w join kv.map_alliances a on a.id=w.a join kv.map_alliances b on b.id=w.b where ctx.aid in(w.a,w.b) and w.begins is not null order by w.created desc limit 30)v),'[]')) from ctx
$function$
;
CREATE OR REPLACE FUNCTION kv.s9_do(me uuid, f kv.map_fleets, aid uuid, tm_now bigint, chapter integer, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare k text:=args->>'kind';msg text:=btrim(args->>'text');loc text:=args->>'node';peer uuid;pa uuid;rec kv.s9_friends;fort jsonb;
begin
 select h.user_id,m.alliance_id into peer,pa from kv.map_city_slots h left join kv.map_members m using(user_id) where h.world_id=f.world_id and h.node_id=loc;
 if k in ('friend','accept','remove') and left(loc,7)='remote:' then
 select u into peer from kv.s10_ports where token::text=substr(loc,8);
 end if;
 
 if k in ('friend','accept','dm') and kv.block20(me,peer) then perform kv.map_fail('BAD_TARGET');end if;
 if k in ('world','guild','pin','dm') and exists(select from kv.c20_profiles where u=me and mute>tm_now) then perform kv.map_fail('MUTED20');end if;
 if k in ('friend','accept','remove','dm','scout') then
  if peer is null or peer=me then perform kv.map_fail('BAD_TARGET');end if;
  select * into rec from kv.s9_friends where (src=me and dst=peer) or (src=peer and dst=me);
 end if;
 if k='friend' then
  if (select count(*) from kv.s9_friends where src=me and not accepted)>=30 then perform kv.map_fail('REQUEST_LIMIT');end if;
  if rec.src is not null then perform kv.map_fail('BAD_STATE');end if;
  insert into kv.s9_friends(src,dst) values(me,peer);
 elsif k='accept' then
  update kv.s9_friends set accepted=true where src=peer and dst=me and not accepted;
  if not found then perform kv.map_fail('BAD_STATE');end if;
 elsif k='remove' then delete from kv.s9_friends where (src=me and dst=peer) or (src=peer and dst=me);
 elsif k in ('world','guild','dm','pin') then
  if length(msg) not between 1 and 220 or msg~'[[:cntrl:]]' then perform kv.map_fail('BAD_REQUEST');end if;
  if k in ('guild','pin') and aid is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
  if k='dm' and rec.accepted is not true then perform kv.map_fail('ONLY_FRIENDS');end if;
  if k='pin' and msg in ('Сбор на осаду','Нужны подкрепления') and (chapter<6 or kv.bastion(me,loc,tm_now) is null or (kv.bastion(me,loc,tm_now)->>'own')::boolean<>(msg='Нужны подкрепления')) then perform kv.map_fail('PVP_LOCKED');end if;
  if k='pin' and not exists(select 1 from kv.map_nodes n where n.id=loc and n.chapter<=s9_do.chapter) then perform kv.map_fail('BAD_TARGET');end if;
  if (select count(*) from kv.s9_feed where src=me and tm>tm_now-10000)>=5 then perform kv.map_fail('SLOW_CHAT');end if;
  insert into kv.s9_feed(world,src,dst,guild,kind,body,loc,tm) values(f.world_id,me,case when k='dm' then peer end,case when k in ('guild','pin') then aid end,k,msg,case when k='pin' then loc end,tm_now);
 elsif k='unpin' then
  delete from kv.s9_feed where guild=aid and id::text=msg and kind='pin' and (src=me or exists(select 1 from kv.map_members where user_id=me and role in ('leader','officer')));
  if not found then perform kv.map_fail('BAD_STATE');end if;
 elsif k='read' then update kv.s9_seen set seen=coalesce((select max(id) from kv.s9_log where dst=me),0) where u=me;
 elsif k='scout' then
  if chapter<6 or aid is null or pa=aid or pa is null or kv.s7_friend(aid,pa,tm_now) then perform kv.map_fail('PVP_LOCKED');end if;
  
  if (kv.port_status(peer,tm_now)->>'rookie')::boolean then perform kv.map_fail('PORT_SAFE');end if;
  fort:=kv.bastion(me,loc,tm_now);
  update kv.s9_seen set scout=tm_now,intel=jsonb_build_object('port',loc,'time',tm_now,'defense',kv.port_status(peer,tm_now)-'nextDome'-'repair'-'lootAfter'-'chief','walls',fort->'hp','ships',
   (select count(*) from kv.map_fleets where world_id=f.world_id and node_id=loc and status in ('idle','combat') and hp>0 and user_id in(select user_id from kv.map_members where alliance_id=pa)))
   where u=me and scout<=tm_now-60000;
  if not found then perform kv.map_fail('SCOUT_WAIT');end if;
  insert into kv.s9_log(world,src,dst,kind,loc,tm,detail) values(f.world_id,me,peer,k,loc,tm_now,'{}');
 else perform kv.map_fail('BAD_REQUEST');end if;
 return jsonb_build_object('ok',true,'code','SOCIAL_OK');
end$function$
;
CREATE OR REPLACE FUNCTION kv.chat20(me uuid, f kv.map_fleets, team uuid, t bigint, s jsonb, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
 if peer is null or peer=me or kv.block20(me,peer) then perform kv.map_fail('BAD_TARGET');end if;
 if not exists(select from kv.s9_friends where accepted and ((src=me and dst=peer) or (src=peer and dst=me))) then
 if exists(select from kv.s9_feed where kind='dm' and src=me and dst=peer and tm>t-86400000) and not exists(select from kv.s9_feed where kind='dm' and src=peer and dst=me and tm>t-86400000) then perform kv.map_fail('WAIT42');end if;
 end if;
 elsif v='guild' and team is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 if v in ('group','coal') and rid is null then perform kv.map_fail('BAD_TARGET');end if;
 insert into kv.s9_feed(world,src,dst,guild,kind,body,loc,tm,room20,report20) values(f.world_id,me,case when v='dm' then peer end,case when v='guild' then team end,v,body,loc,t,rid,report) returning id into mid;
 else perform kv.map_fail('BAD_REQUEST');end if;
 return jsonb_build_object('ok',true,'room',rid,'messageId',mid);
end $function$
;
create function public.visitor42(target uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid();me uuid;stats jsonb;
begin
 if caller is null or not kv.allow32(caller) then raise exception 'DENIED';end if;
 select u into me from kv.s10_ports where token=target;
 if me is null or kv.block20(caller,me) or not exists(select from kv.map_city_slots where user_id=caller) then return null;end if;
 select jsonb_build_object('total',count(*),'wins',count(*) filter(where enemy=0 and own>0),'losses',count(*) filter(where own=0 and enemy>0),'mutual',count(*) filter(where own=0 and enemy=0),'damage',coalesce(sum(damage),0),'lost',coalesce(sum(lost),0),'siege',count(*) filter(where kind='siege')) into stats from (
 select kind,(detail->>case when src=me then 'left' else 'enemyLeft' end)::int own,(detail->>case when src=me then 'enemyLeft' else 'left' end)::int enemy,
 (detail->>case when src=me then 'damage' else 'lost' end)::int damage,(detail->>case when src=me then 'lost' else 'damage' end)::int lost
 from kv.s9_log where (src=me or dst=me) and kind in ('attack','attack_player','siege','intercept') and detail?'damage') r;

 return stats;
end$$;
revoke all on function public.visitor42(uuid) from public,anon;
grant execute on function public.visitor42(uuid) to authenticated;
notify pgrst,'reload schema';
