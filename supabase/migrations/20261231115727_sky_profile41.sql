alter table kv.c20_profiles add column portrait41 int check(portrait41 between 0 and 7);
create function public.profile41(nick text default null,av int default null,ring int default null,about text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();s jsonb;v kv.c20_profiles;f int;stats jsonb;j jsonb;
begin
 if me is null or not kv.allow32(me) then raise exception 'DENIED';end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||me::text,0));
 select state into strict s from kv.authority_states where user_id=me;
 if nick is not null then
 nick:=btrim(nick);
 if nick is distinct from s->>'name' then
 if char_length(nick) not between 2 and 20 or nick !~ '^[a-zA-Zа-яА-ЯёЁіІїЇєЄґҐ0-9 _-]+$' then return '{"error":"NAME"}';end if;
 perform pg_advisory_xact_lock(hashtextextended('profile41:'||lower(nick),0));
 if exists(select from kv.authority_states where user_id<>me and lower(btrim(state->>'name'))=lower(nick)) then return '{"error":"TAKEN"}';end if;
 end if;
 if av is null or av not between 0 and 15 or ring is null or ring not between 0 and 5 or about is null or length(about)>80 or about ~ '[[:cntrl:]]' then return '{"error":"STYLE"}';end if;
 if nick is distinct from s->>'name' then
 s:=jsonb_set(s,'{name}',to_jsonb(nick));
 update kv.authority_states set state=s,revision=revision+1,updated_at=clock_timestamp() where user_id=me;
 end if;
 insert into kv.c20_profiles(u,avatar,frame,bio,portrait41) values(me,av%8,ring,about,case when av>=8 then av-8 end)
 on conflict(u) do update set avatar=excluded.avatar,frame=excluded.frame,bio=excluded.bio,portrait41=excluded.portrait41;
 end if;
 select * into v from kv.c20_profiles where u=me;
 select coalesce(sum(tier),0) into f from kv.map_fleets where user_id=me;
 select jsonb_build_object('total',count(*),'wins',count(*) filter(where enemy=0 and own>0),'losses',count(*) filter(where own=0 and enemy>0),'mutual',count(*) filter(where own=0 and enemy=0),'damage',coalesce(sum(damage),0),'lost',coalesce(sum(lost),0),'siege',count(*) filter(where kind='siege')) into stats from (
 select kind,(detail->>case when src=me then 'left' else 'enemyLeft' end)::int own,(detail->>case when src=me then 'enemyLeft' else 'left' end)::int enemy,
 (detail->>case when src=me then 'damage' else 'lost' end)::int damage,(detail->>case when src=me then 'lost' else 'damage' end)::int lost
 from kv.s9_log where (src=me or dst=me) and kind in ('attack','attack_player','siege','intercept') and detail?'damage') r;
 j:=kv.journal27(me,kv.map_ms(),s,'{"op":"view","id":"0"}')->'journal';
 return jsonb_build_object('name',s->>'name','avatar',coalesce(v.portrait41+8,v.avatar,8),'frame',coalesce(v.frame,0),'bio',coalesce(v.bio,''),'hall',(s#>>'{b,hall}')::int,'chapter',(s->>'chapter')::int,'tiers',f,'stats',stats,'life',j->'life','done',j->'done','xp',s->'xp');
end$$;
revoke all on function public.profile41(text,int,int,text) from public,anon;
grant execute on function public.profile41(text,int,int,text) to authenticated;
notify pgrst,'reload schema';
CREATE OR REPLACE FUNCTION kv.s9_view(me uuid, tm_now bigint)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with ctx as (select h.world_id wid,m.alliance_id aid,h.node_id home,coalesce(z.seen,0) seen,z.intel,m.joined_at from kv.map_city_slots h left join kv.map_members m using(user_id) left join kv.s9_seen z on z.u=me where h.user_id=me),
people as materialized (
 select h.user_id uid,z.tm last20,(select jsonb_build_array(avatar,frame,bio,portrait41) from kv.c20_profiles where u=h.user_id) style20,exists(select from kv.c20_blocks where u=me and peer=h.user_id) blocked20,(select r from kv.citizen19 where u=h.user_id) realm19,sp.token,h.school,(s.state->'ship'->>'tier')::int tier,h.node_id port,left(s.state->>'name',32) nick,coalesce((s.state->'b'->>'hall')::int,1) hall,
 coalesce((s.state->>'chapter')::int,1) chapter,g.tag,g.name guild,coalesce(z.tm>tm_now-45000,false) online,
 coalesce(combat.battles,0) battles,coalesce(combat.wins,0) wins,
 case when h.user_id=me then 'me' when r.accepted then 'friend' when r.src=me then 'sent' when r.dst=me then 'invite' end rel,
 coalesce((select sum(tier) from kv.map_fleets f where f.user_id=h.user_id),0) tiers
 from ctx join kv.map_city_slots h on h.world_id=ctx.wid join kv.authority_states s on s.user_id=h.user_id
 left join kv.map_members m on m.user_id=h.user_id left join kv.map_alliances g on g.id=m.alliance_id left join kv.s10_ports sp on sp.u=h.user_id left join kv.s9_seen z on z.u=h.user_id
 left join lateral (select count(*) battles,count(*) filter(where (lg.detail->>'enemyLeft')::int=0) wins from kv.s9_log lg where lg.src=h.user_id and lg.kind in ('siege','attack','attack_player')) combat on true
 left join kv.s9_friends r on (r.src=me and r.dst=h.user_id) or (r.dst=me and r.src=h.user_id)),
events as (select l.* from kv.s9_log l where l.src=me or l.dst=me order by id desc limit 50)
select jsonb_build_object('me',ctx.home,'intel',ctx.intel,'seen',ctx.seen,
'players',coalesce((select jsonb_agg((to_jsonb(p)-'uid')||jsonb_build_object('score',hall*100+chapter*10+tiers*25)) from people p),'[]'),
'feed',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'src',p.port,'dst',d.port,'kind',x.kind,'report',x.report20,'text',x.body,'loc',x.loc,'time',x.tm) order by x.id)
from (select l.* from unnest(array['world','guild','dm','pin']) k cross join lateral
 (select * from kv.s9_feed a where a.world=ctx.wid and a.kind=k and not a.hidden20 and not kv.block20(me,a.src) and (a.dst is null or not kv.block20(me,a.dst)) and
 (k='world' or (k='dm' and me in(a.src,a.dst)) or (k in('guild','pin') and a.guild=ctx.aid and (k='pin' or a.tm>=floor(extract(epoch from ctx.joined_at)*1000))))
 order by a.id desc limit case when k='pin' then 20 else 60 end) l)x join people p on p.uid=x.src left join people d on d.uid=x.dst),'[]'),
'mail',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'src',p.port,'dst',d.port,'kind',e.kind,'loc',e.loc,'time',e.tm,'detail',e.detail) order by e.id desc) from events e join people p on p.uid=e.src left join people d on d.uid=e.dst),'[]'),
'wars',coalesce((select jsonb_agg(to_jsonb(v)) from (select a.tag team,b.tag foe,w.score_a sa,w.score_b sb,w.status,w.begins,w.ends from kv.s5_wars w join kv.map_alliances a on a.id=w.a join kv.map_alliances b on b.id=w.b where ctx.aid in(w.a,w.b) and w.begins is not null order by w.created desc limit 30)v),'[]')) from ctx
$function$
;
