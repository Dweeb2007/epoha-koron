create or replace function kv.s5_arena_finish(m kv.s5_arena,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare w int; p record; won boolean;
begin
 if m.finished is not null then return;end if;
 w:=case when m.score_a>m.score_b then 1 when m.score_b>m.score_a then 2 else 0 end;
 update kv.s5_arena set finished=t,winner=w where id=m.id and finished is null;
 if not found or m.practice then return;end if;
 for p in select * from kv.s5_arena_player where match_id=m.id and user_id is not null and not is_bot order by user_id loop
  won:=p.team=w and p.respawn<=m.ends;
  insert into kv.s5_arena_rating as r(user_id,season_no,rating,wins,losses,draws) values(p.user_id,m.season_no,1000+case when p.respawn>m.ends then -25 when w=0 then 0 when won then 25 else -25 end,case when won then 1 else 0 end,case when p.respawn>m.ends or w<>0 and not won then 1 else 0 end,case when w=0 and p.respawn<=m.ends then 1 else 0 end)
  on conflict(user_id,season_no) do update set rating=greatest(0,r.rating+excluded.rating-1000),wins=r.wins+excluded.wins,losses=r.losses+excluded.losses,draws=r.draws+excluded.draws;
 end loop;
end $$;
create or replace function kv.s5_arena_shot(m uuid,actor int,enemy int,t bigint) returns int language plpgsql security invoker set search_path='' as $$
declare p kv.s5_arena_player;o kv.s5_arena_player;h int;d int;
begin
 select * into p from kv.s5_arena_player where match_id=m and slot=actor;
 select * into o from kv.s5_arena_player where match_id=m and slot=enemy;
 if p.hp<=0 or p.station=0 or p.arrival>t or p.ready>t or o.hp<=0 or o.station<>p.station or o.arrival>t or o.team=p.team or o.slot is null then return 0;end if;
 d:=least(o.hp,3*kv.map_damage(85,35));h:=o.hp-d;
 update kv.s5_arena_player set hp=h,respawn=case when h<=0 then t+15000 else respawn end,station=case when h<=0 then 0 else station end,destination=case when h<=0 then 0 else destination end,arrival=case when h<=0 then 0 else arrival end where match_id=m and slot=enemy;
 update kv.s5_arena_player set ready=t+6000,damage=damage+d,kills=kills+case when h<=0 then 1 else 0 end where match_id=m and slot=actor;
 return d;
end $$;
create or replace function kv.s5_arena_tick(mid uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare m kv.s5_arena;at_ms bigint;stop_ms bigint;cut bigint;st int;sides int;side int;bot record;e int;dest int;
begin
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_arena',0));
 select * into m from kv.s5_arena where id=mid;
 if not found or m.finished is not null then return;end if;
 stop_ms:=least(t,m.ends);at_ms:=m.last_ms;
 while at_ms+2000<=stop_ms or at_ms<stop_ms and stop_ms=m.ends loop
  cut:=least(stop_ms,at_ms+2000);
  -- Accrue using positions during the completed interval, then process movement and respawns.
  for st in 1..2 loop
   select count(distinct team),min(team) into sides,side from kv.s5_arena_player where match_id=mid and station=st and hp>0 and arrival<=at_ms;
   if sides=1 then if side=1 then m.score_a:=m.score_a+cut-at_ms;else m.score_b:=m.score_b+cut-at_ms;end if;end if;
  end loop;
  update kv.s5_arena_player set hp=1200,respawn=0,station=0,destination=0,arrival=0,ready=cut where match_id=mid and hp=0 and respawn>0 and respawn<=cut;
  update kv.s5_arena_player set station=destination,arrival=0 where match_id=mid and arrival>0 and arrival<=cut and hp>0;
  if m.practice then
   for bot in select * from kv.s5_arena_player where match_id=mid and is_bot and hp>0 and arrival=0 order by slot loop
    if bot.station=0 then dest:=1+mod(bot.slot+((cut-m.created)/30000)::int,2);update kv.s5_arena_player set destination=dest,arrival=cut+8000 where match_id=mid and slot=bot.slot;
    elsif bot.ready<=cut then
     select slot into e from kv.s5_arena_player where match_id=mid and team<>bot.team and station=bot.station and hp>0 and arrival=0 order by hp,slot limit 1;
     if e is not null then perform kv.s5_arena_shot(mid,bot.slot,e,cut);
     elsif mod((cut-m.created)/2000+bot.slot,15)=0 then update kv.s5_arena_player set station=0,destination=3-bot.station,arrival=cut+8000 where match_id=mid and slot=bot.slot;end if;
    end if;
   end loop;
  end if;
  at_ms:=cut;
 end loop;
 update kv.s5_arena set last_ms=at_ms,score_a=m.score_a,score_b=m.score_b where id=mid;
 if stop_ms=m.ends then perform kv.s5_arena_finish(m,m.ends);end if;
end $$;
create or replace function kv.s5_arena_match(p_user uuid,t bigint) returns uuid language sql stable security invoker set search_path='' as $$
 select p.match_id from kv.s5_arena_player p join kv.s5_arena m on m.id=p.match_id where p.user_id=p_user and m.finished is null order by m.created desc limit 1
$$;
create or replace function kv.s5_arena_tick_user(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare mid uuid;q record;i int:=0;members uuid[];
begin
 -- Avoid a cross-world lock for ordinary map polls when not queued or in a match.
 mid:=kv.s5_arena_match(p_user,t);
 if mid is null and not exists(select 1 from kv.s5_arena_queue where user_id=p_user) then return;end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_arena',0));
 if mid is not null then perform kv.s5_arena_tick(mid,t);return;end if;
 update kv.s5_arena_queue set seen=t where user_id=p_user;
 delete from kv.s5_arena_queue where seen<t-60000;
 select array_agg(user_id) into members from (select user_id from kv.s5_arena_queue order by joined,user_id limit 8) q;
 if coalesce(array_length(members,1),0)<8 then return;end if;
 insert into kv.s5_arena(practice,created,ends,last_ms,season_no) values(false,t,t+600000,t,kv.tech_season_no(t)) returning id into mid;
 for q in select u.user_id,coalesce(ar.rating,1000) rating,s.state->>'name' name from unnest(members) u(user_id) join kv.authority_states s using(user_id) left join kv.s5_arena_rating ar on ar.user_id=u.user_id and ar.season_no=kv.tech_season_no(t) order by rating desc,u.user_id loop
  i:=i+1;insert into kv.s5_arena_player(match_id,slot,user_id,team,name,is_bot) values(mid,i,q.user_id,case when i in (1,4,5,8) then 1 else 2 end,q.name,false);
 end loop;
 delete from kv.s5_arena_queue where user_id=any(members);
end $$;
create or replace function kv.s5_arena_command(p_user uuid,t bigint,s jsonb,act text,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare mid uuid;m kv.s5_arena;p kv.s5_arena_player;i int;d int;nm text;
begin
 if (s->>'chapter')::int<4 then perform kv.map_fail('STAGE5_LOCKED');end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_arena',0));
 mid:=kv.s5_arena_match(p_user,t);if mid is not null then perform kv.s5_arena_tick(mid,t);end if;
 mid:=kv.s5_arena_match(p_user,t);
 if act in ('arena_queue','arena_practice') then
  if mid is not null then perform kv.map_fail('ARENA_ACTIVE');end if;
  if act='arena_queue' then
   insert into kv.s5_arena_queue values(p_user,t,t) on conflict(user_id) do update set seen=excluded.seen;
   perform kv.s5_arena_tick_user(p_user,t);return jsonb_build_object('ok',true,'code','ARENA_QUEUED');
  end if;
  delete from kv.s5_arena_queue where user_id=p_user;
  insert into kv.s5_arena(practice,created,ends,last_ms,season_no) values(true,t,t+600000,t,kv.tech_season_no(t)) returning id into mid;
  insert into kv.s5_arena_player(match_id,slot,user_id,team,name,is_bot) values(mid,1,p_user,1,s->>'name',false);
  for i in 2..8 loop insert into kv.s5_arena_player(match_id,slot,team,name,is_bot) values(mid,i,case when i<=4 then 1 else 2 end,'Бот '||i,true);end loop;
  return jsonb_build_object('ok',true,'code','ARENA_STARTED');
 elsif act='arena_cancel' then delete from kv.s5_arena_queue where user_id=p_user;return jsonb_build_object('ok',true,'code','ARENA_CANCELLED');
 end if;
 if mid is null then perform kv.map_fail('ARENA_MISSING');end if;
 select * into m from kv.s5_arena where id=mid;select * into p from kv.s5_arena_player where match_id=mid and user_id=p_user;
 if act='arena_leave' then
  if m.practice then update kv.s5_arena set finished=t,winner=0 where id=mid;
  else update kv.s5_arena_player set hp=0,station=0,destination=0,arrival=0,respawn=m.ends+1 where match_id=mid and slot=p.slot;end if;
  return jsonb_build_object('ok',true,'code','ARENA_LEFT');
 end if;
 if p.hp<=0 or p.arrival>t then perform kv.map_fail('ARENA_BUSY');end if;
 if act='arena_move' then
  if args->>'station' not in ('0','1','2') then perform kv.map_fail('BAD_TARGET');end if;
  i:=(args->>'station')::int;if i=p.station then perform kv.map_fail('BAD_TARGET');end if;
  update kv.s5_arena_player set destination=i,station=0,arrival=t+8000 where match_id=mid and slot=p.slot;
  return jsonb_build_object('ok',true,'code','ARENA_MOVING','duration',8000);
 elsif act='arena_attack' then
  if args->>'slot' not in ('1','2','3','4','5','6','7','8') then perform kv.map_fail('BAD_TARGET');end if;
  d:=kv.s5_arena_shot(mid,p.slot,(args->>'slot')::int,t);if d<=0 then perform kv.map_fail('ARENA_BUSY');end if;
  return jsonb_build_object('ok',true,'code','ARENA_SHOT','damage',d);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}'::jsonb;
end $$;
create or replace function kv.s5_arena_status(p_user uuid,t bigint) returns jsonb language sql stable security invoker set search_path='' as $$
 with mine as (select m.*,p.slot myslot from kv.s5_arena_player p join kv.s5_arena m on m.id=p.match_id where p.user_id=p_user order by m.created desc limit 1)
 select jsonb_build_object('queued',exists(select 1 from kv.s5_arena_queue where user_id=p_user),'queueCount',(select count(*) from kv.s5_arena_queue where seen>=t-60000),
 'match',(select jsonb_build_object('id',m.id,'practice',m.practice,'ends',m.ends,'finished',m.finished,'winner',m.winner,'a',m.score_a,'b',m.score_b,'mine',m.myslot,'players',
 (select jsonb_agg(jsonb_build_object('slot',p.slot,'name',p.name,'team',p.team,'station',p.station,'destination',p.destination,'arrival',p.arrival,'hp',p.hp,'ready',p.ready,'respawn',p.respawn,'damage',p.damage,'kills',p.kills,'bot',p.is_bot) order by p.slot) from kv.s5_arena_player p where p.match_id=m.id)) from mine m),
 'rank',coalesce((select to_jsonb(x)-'user_id'-'season_no' from kv.s5_arena_rating x where x.user_id=p_user and x.season_no=kv.tech_season_no(t)),jsonb_build_object('rating',1000,'wins',0,'losses',0,'draws',0)),
 'ranking',coalesce((select jsonb_agg(to_jsonb(x)) from (select s.state->>'name' name,r.rating,r.wins,r.losses,r.draws,r.user_id=p_user mine from kv.s5_arena_rating r join kv.authority_states s using(user_id) where r.season_no=kv.tech_season_no(t) order by r.rating desc,r.wins desc,r.user_id limit 30) x),'[]'),
 'cup',coalesce((select jsonb_agg(to_jsonb(x)) from (select s.state->>'name' name,count(*) filter(where m.winner=p.team and p.respawn<=m.ends) wins,count(*) played,p.user_id=p_user mine from kv.s5_arena m join kv.s5_arena_player p on m.id=p.match_id join kv.authority_states s on s.user_id=p.user_id where not m.practice and m.finished is not null and m.finished>=(kv.s5_week(t)*7-3)*86400000 and m.finished<(kv.s5_week(t)*7+4)*86400000 group by p.user_id,s.state->>'name' order by wins desc,played asc,p.user_id limit 30) x),'[]'))
$$;
