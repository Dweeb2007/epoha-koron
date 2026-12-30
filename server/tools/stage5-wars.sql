create or replace function kv.s5_war_tick(t bigint) returns void language sql security invoker set search_path='' as $$
 update kv.s5_wars set status=case when status='active' then 'finished' else 'declined' end where status in ('active','invited') and coalesce(ends,created+86400000)<=t
$$;
create or replace function kv.s5_war_command(p_user uuid,t bigint,s jsonb,p_a uuid,act text,args jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare w kv.s5_wars;foe uuid;other_leader uuid;g kv.map_alliances;me kv.map_members;
begin
 if p_a is null or (s->>'chapter')::int<6 then perform kv.map_fail('WAR_LOCKED');end if;
 select * into me from kv.map_members where user_id=p_user;if me.role<>'leader' then perform kv.map_fail('LEADER_ONLY');end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_war',0));perform kv.s5_war_tick(t);
 if act='war_invite' then
  select id into foe from kv.map_alliances where id::text=args->>'alliance' and id<>p_a;
  if foe is null then perform kv.map_fail('BAD_TARGET');end if;
  if exists(select 1 from kv.s5_wars where status in ('active','invited') and (p_a=s5_wars.a or p_a=s5_wars.b or foe=s5_wars.a or foe=s5_wars.b)) then perform kv.map_fail('WAR_BUSY');end if;
  insert into kv.s5_wars(a,b,created,status) values(p_a,foe,t,'invited');
  return jsonb_build_object('ok',true,'code','WAR_INVITED');
 end if;
 select * into w from kv.s5_wars where id::text=args->>'war' and p_a in (s5_wars.a,s5_wars.b);
 if not found then perform kv.map_fail('WAR_MISSING');end if;
 if act='war_accept' and w.status='invited' and w.b=p_a then
  update kv.s5_wars set status='active',begins=t,ends=t+86400000 where id=w.id;
  return jsonb_build_object('ok',true,'code','WAR_STARTED');
 elsif act='war_decline' and w.status='invited' then update kv.s5_wars set status='declined' where id=w.id;return jsonb_build_object('ok',true,'code','WAR_DECLINED');
 elsif act='war_truce' and w.status='active' then
  update kv.s5_wars set truce_a=truce_a or w.a=p_a,truce_b=truce_b or w.b=p_a where id=w.id returning * into w;
  if w.truce_a and w.truce_b then
   update kv.s5_wars set status='finished',ends=t where id=w.id;
   -- Real mutually signed truce; only leaders who agreed receive the diplomacy counter.
   for g in select * from kv.map_alliances where id in(w.a,w.b) loop perform kv.s5_add(g.leader,t,'treaty_fulfilled','any',1,'truce:'||least(w.a::text,w.b::text)||':'||greatest(w.a::text,w.b::text)||':'||(t/86400000));end loop;
  end if;return jsonb_build_object('ok',true,'code','WAR_TRUCE');
 end if;
 perform kv.map_fail('WAR_MISSING');return '{}'::jsonb;
end $$;
create or replace function kv.s5_war_damage(p_user uuid,enemy uuid,t bigint,hit int,eid text) returns void language plpgsql security invoker set search_path='' as $$
declare own_a uuid;foe_a uuid;w kv.s5_wars;
begin
 if hit<=0 or enemy is null then return;end if;
 select alliance_id into own_a from kv.map_members where user_id=p_user;select alliance_id into foe_a from kv.map_members where user_id=enemy;
 if own_a is null or foe_a is null or own_a=foe_a then return;end if;
 if not exists(select 1 from kv.s5_wars where status='active' and ends>t and ((a=own_a and b=foe_a) or (a=foe_a and b=own_a))) then return;end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_s5_war',0));
 select * into w from kv.s5_wars where status='active' and ends>t and ((a=own_a and b=foe_a) or (a=foe_a and b=own_a));
 if not found then return;end if;
 insert into kv.s5_war_log values(w.id,eid,p_user,hit,t) on conflict do nothing;
 if found then update kv.s5_wars set score_a=score_a+case when w.a=own_a then hit else 0 end,score_b=score_b+case when w.b=own_a then hit else 0 end where id=w.id;end if;
end $$;
create or replace function kv.s5_vote(p_user uuid,t bigint,s jsonb,f kv.map_fleets,choice text) returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 if (s->>'chapter')::int<19 then perform kv.map_fail('VOTE_LOCKED');end if;
 if choice not in ('dispatcher','direct') then perform kv.map_fail('BAD_REQUEST');end if;
 insert into kv.s5_navigation_vote values(kv.tech_season_no(t),p_user,f.world_id,choice,t) on conflict do nothing;
 if not found then perform kv.map_fail('VOTE_CAST');end if;
 return jsonb_build_object('ok',true,'code','NAV_VOTED');
end $$;
