begin;
create table kv.port_guard(
 owner_id uuid primary key references auth.users on delete cascade,
 chief text, guns int not null default 0 check(guns between 0 and 5),
 dome bigint not null default 0, next_dome bigint not null default 0,
 fire bigint not null default 0, grace bigint not null default 0,
 repair bigint not null default 0, loot_after bigint not null default 0,
 foreign key(owner_id,chief) references kv.s4_captains(user_id,id)
);
alter table kv.port_guard enable row level security;
revoke all on kv.port_guard from public,anon,authenticated;
grant select,insert,update on kv.port_guard to service_role;

create function kv.port_status(u uuid,tm bigint) returns jsonb language sql stable set search_path='' as $$
 with st as (
 select coalesce((a.state->>'chapter')::int,1) ch,coalesce((a.state->'b'->>'tower')::int,0) tower,
  500+500*coalesce((a.state->'b'->>'warehouse')::int,0) safe,
  coalesce(g.guns,0) guns,g.chief,k.name,case when c.id is null then 0 else kv.s4_caplevel(c.xp) end lvl,
  coalesce(g.dome,0) dome,coalesce(g.next_dome,0) next_dome,coalesce(g.grace,0) grace,coalesce(g.fire,0) fire,coalesce(g.repair,0) repair,coalesce(g.loot_after,0) loot_after,
  h.world_id wid,h.node_id loc,m.alliance_id team
 from kv.authority_states a join kv.map_city_slots h on h.user_id=a.user_id left join kv.map_members m on m.user_id=a.user_id
 left join kv.port_guard g on g.owner_id=a.user_id left join kv.s4_captains c on c.user_id=a.user_id and c.id=g.chief
 left join kv.s4_captain_catalog k on k.id=c.id where a.user_id=u)
 select jsonb_build_object('rookie',ch<6,'tower',tower,'guns',guns,'chief',chief,'name',name,'level',lvl,
 'counter',100+12*tower+20*guns+lvl,'safe',safe,'dome',dome,'nextDome',next_dome,'fire',fire,'grace',grace,'repair',repair,'lootAfter',loot_after,
 'blocked',ch<6 or greatest(dome,grace,fire)>tm,
 'home',(select count(*) from kv.map_fleets z where z.user_id=u and z.node_id=loc and z.hp>0 and z.status in('idle','combat')),
 'aid',coalesce((select jsonb_agg(left(y.state->>'name',32) order by z.user_id) from
 (select distinct f.user_id from kv.map_fleets f join kv.map_members mm using(user_id) where mm.alliance_id=team and f.world_id=wid and f.node_id=loc and f.user_id<>u and f.hp>0 and f.status in('idle','combat')) z join kv.authority_states y using(user_id)),'[]'::jsonb),
 'hp',coalesce((select min(b.health) from kv.bastions b join kv.s5_wars w on w.id=b.war where b.owner_id=u and b.ready>tm and team in(w.a,w.b) and w.status='active' and tm between w.begins and w.ends),3000))
 from st
$$;
create or replace function kv.bastion(u uuid,loc text,tm bigint) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('war',w.id,'hp',case when b.ready>tm then b.health else 3000 end,'until',b.ready,'own',m.alliance_id=d.alliance_id,
 'blocked',coalesce((s.state->>'chapter')::int,1)<6 or coalesce(greatest(g.dome,g.grace,g.fire),0)>tm or (b.ready>tm and b.health=0) is true,
 'fire',g.fire,'dome',g.dome,'grace',g.grace)
 from kv.map_members m join kv.s5_wars w on m.alliance_id in(w.a,w.b) and w.status='active' and tm between w.begins and w.ends
 join kv.map_fleets z on z.user_id=u and z.fleet_no=1
 join kv.map_city_slots h on h.world_id=z.world_id and h.node_id=loc
 join kv.map_members d on d.user_id=h.user_id and d.alliance_id in(w.a,w.b)
 join kv.authority_states s on s.user_id=h.user_id
 left join kv.port_guard g on g.owner_id=h.user_id
 left join kv.bastions b on b.war=w.id and b.owner_id=d.user_id
 where m.user_id=u and not kv.s7_friend(w.a,w.b,tm)
 order by (d.alliance_id<>m.alliance_id) desc,w.begins desc,w.id limit 1
$$;
create function kv.port_order(u uuid,s jsonb,tm bigint,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare g kv.port_guard;op text:=args->>'op';v text:=args->>'value';q int;
begin
 insert into kv.port_guard(owner_id) values(u) on conflict do nothing;
 select * into g from kv.port_guard where owner_id=u for update;
 if op='chief' then
  if v<>'' and (not exists(select 1 from kv.s4_captains where user_id=u and id=v) or exists(select 1 from kv.map_fleets where user_id=u and v in(captain_id,deputy))) then perform kv.map_fail('PAIR_BUSY');end if;
  update kv.port_guard set chief=nullif(v,'') where owner_id=u;
 elsif op='guns' and g.guns<5 and g.fire<=tm then
  q:=g.guns+1;perform kv.s4_pay(u,s,150*q,100*q,0);
  update kv.port_guard set guns=q where owner_id=u;
 elsif op='dome' and g.next_dome<=tm and greatest(g.grace,g.fire)<=tm then
  if exists(select from kv.map_fleets where user_id=u and (node_id<>home or status<>'idle' or until_ms>tm)) then perform kv.map_fail('DOME_HOME');end if;
  update kv.port_guard set dome=tm+7200000,next_dome=tm+86400000 where owner_id=u;
 elsif op='lower' and g.dome>tm then
  update kv.port_guard set dome=0 where owner_id=u;
 elsif op='water' and g.fire>tm then
  update kv.port_guard set fire=0 where owner_id=u;
 elsif op='repair' and g.fire<=tm and g.repair<=tm then
  if not exists(select 1 from kv.bastions where owner_id=u and health<3000 and ready>tm) then perform kv.map_fail('FULL_HP');end if;
  perform kv.s4_pay(u,s,100,60,0);
  update kv.bastions set health=least(3000,health+750) where owner_id=u and ready>tm;
  update kv.port_guard set repair=tm+60000 where owner_id=u;
 else perform kv.map_fail('DEF_WAIT');end if;
 return jsonb_build_object('ok',true,'code','DEF_OK');
end $$;

-- World lock serializes sieges. Never wait for a second authority lock.
create function kv.port_breach(v uuid,att uuid,team uuid,fl kv.map_fleets,tm bigint) returns jsonb language plpgsql set search_path='' as $$
declare s jsonb;g kv.port_guard;safe int;wood int:=0;metal int:=0;ids uuid[];n int; i int;
begin
 if not pg_try_advisory_xact_lock(hashtextextended('kv_authority:'||v::text,0)) then perform kv.map_fail('PORT_BUSY');end if;
 select state into strict s from kv.authority_states where user_id=v for update;
 insert into kv.port_guard(owner_id) values(v) on conflict do nothing;
 select * into g from kv.port_guard where owner_id=v for update;
 if greatest(g.grace,g.fire,g.dome)>tm or (s->>'chapter')::int<6 then perform kv.map_fail('PORT_SAFE');end if;
 select array[att]||array(select distinct f.user_id from kv.map_fleets f join kv.map_members m using(user_id)
 where f.world_id=fl.world_id and f.node_id=fl.node_id and f.user_id<>att and m.alliance_id=team and f.status in('idle','combat') and f.hp>0 order by f.user_id) into ids;
 n:=cardinality(ids);
 if g.loot_after<=tm then
  safe:=500+500*coalesce((s->'b'->>'warehouse')::int,0);
  wood:=least(2000,greatest(0,(s->'w'->>'wood')::int-safe)/10);
  metal:=least(1000,greatest(0,(s->'w'->>'metal')::int-safe)/10);
  if wood+metal>0 then
   update kv.authority_states set state=jsonb_set(jsonb_set(s,'{w,wood}',to_jsonb((s->'w'->>'wood')::int-wood)),'{w,metal}',to_jsonb((s->'w'->>'metal')::int-metal)),revision=revision+1,updated_at=clock_timestamp() where user_id=v;
   for i in 1..n loop
    perform kv.s4_credit(ids[i],'wood',wood/n+case when i=1 then wood%n else 0 end);
    perform kv.s4_credit(ids[i],'metal',metal/n+case when i=1 then metal%n else 0 end);
    insert into kv.s9_log(world,src,dst,kind,loc,tm,detail) values(fl.world_id,att,ids[i],'spoils',fl.node_id,tm,
     jsonb_build_object('wood',wood/n+case when i=1 then wood%n else 0 end,'metal',metal/n+case when i=1 then metal%n else 0 end));
   end loop;
  end if;
 end if;
 update kv.port_guard set fire=tm+600000,grace=tm+3600000,loot_after=case when wood+metal>0 then tm+86400000 else loot_after end where owner_id=v;
 return jsonb_build_object('wood',wood,'metal',metal,'shares',n,'fire',tm+600000);
end $$;
revoke all on function kv.port_status(uuid,bigint),kv.port_order(uuid,jsonb,bigint,jsonb),kv.port_breach(uuid,uuid,uuid,kv.map_fleets,bigint) from public,anon,authenticated;
grant execute on function kv.port_status(uuid,bigint),kv.port_order(uuid,jsonb,bigint,jsonb),kv.port_breach(uuid,uuid,uuid,kv.map_fleets,bigint) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'(o.node_id<>o.home or o.status in', '(o.node_id<>o.home or (o.node_id=f.node_id and kv.bastion(p_user,f.node_id,t) is not null and o.status in (''idle'',''combat'')) or o.status in');
 src:=replace(src,'''yard'',kv.yard_view','''defense'',kv.port_status(p_user,t),''yard'',kv.yard_view');
 if strpos(src,'port_status')=0 or strpos(src,'o.node_id=f.node_id and kv.bastion')=0 then raise exception 'view mismatch';end if;execute src;
 src:=pg_get_functiondef('kv.s9_do(uuid,kv.map_fleets,uuid,bigint,integer,jsonb)'::regprocedure);
 src:=replace(src,'fort:=kv.bastion(me,loc,tm_now);',$a$
  if (kv.port_status(peer,tm_now)->>'rookie')::boolean then perform kv.map_fail('PORT_SAFE');end if;
  fort:=kv.bastion(me,loc,tm_now);$a$);
 src:=replace(src,'''walls'',fort->''hp''',$a$'defense',kv.port_status(peer,tm_now)-'nextDome'-'repair'-'lootAfter'-'chief','walls',fort->'hp'$a$);
 if strpos(src,'''defense''')=0 then raise exception 'intel mismatch';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'declare home kv.map_city_slots;', 'declare guard13 jsonb; loot13 jsonb; home kv.map_city_slots;');
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'defense' then array['op','value'] when$a$);
 src:=replace(src,$a$if p_action in ('yard','wing_fix','wing_build') then$a$,$b$
 if (p_action='captain_assign' or (p_action='captain_train' and p_args->>'kind'='assist')) and exists(select 1 from kv.port_guard where owner_id=p_user and chief=p_args->>'captain') then perform kv.map_fail('CHIEF_BUSY');end if;
 if p_action in ('attack_player','siege','intercept') and ch<6 then perform kv.map_fail('PORT_SAFE');end if;
 if p_action in ('attack_player','siege','intercept') and exists(select from kv.port_guard where owner_id=p_user and dome>t) then perform kv.map_fail('DOME_ACTIVE');end if;
 if p_action='move' then
  fort:=kv.bastion(p_user,p_args->>'node',t);
  if fort is not null and not (fort->>'own')::boolean and ((fort->>'blocked')::boolean or exists(select from kv.port_guard where owner_id=p_user and dome>t)) then perform kv.map_fail('PORT_SAFE');end if;
 end if;
 if p_action in ('siege','attack_player') and (kv.bastion(p_user,f.node_id,t)->>'blocked')::boolean then perform kv.map_fail('PORT_SAFE');end if;
 if p_action='defense' then
  res:=kv.port_order(p_user,s,t,p_args);
 elsif p_action in ('yard','wing_fix','wing_build') then$b$);
 src:=replace(src,'dmg:=least((fort->>''hp'')::int,greatest(1,round(dmg*(1+.15*least(3,support))/(1+.20*least(3,guards)))::int));',$a$
   guard13:=kv.port_status(victim,t);
   if guard13 is null or (guard13->>'blocked')::boolean then perform kv.map_fail('PORT_SAFE');end if;
   dmg:=least((fort->>'hp')::int,greatest(1,round(dmg*(1+.15*least(3,support))/(1+.20*least(3,guards)+.08*(guard13->>'home')::int+.04*(guard13->>'tower')::int+.005*(guard13->>'level')::int))::int));$a$);
 src:=replace(src,'hp:=greatest(0,f.hp-round(100*kv.wing_factor',$a$
   if ehp=0 then loot13:=kv.port_breach(victim,p_user,a,f,t);end if;
   hp:=greatest(0,f.hp-round((guard13->>'counter')::int*kv.wing_factor$a$);
 src:=replace(src,$a$perform kv.s5_war_damage(p_user,victim,t,dmg,'siege:'||p_user||':'||p_id);
   res:=jsonb_build_object('ok',true,'code','PVP_SALVO'$a$,$b$perform kv.s5_war_damage(p_user,victim,t,dmg,'siege:'||p_user||':'||p_id);
   res:=jsonb_build_object('loot',loot13,'chief',guard13->'name','guns',guard13->'guns','tower',guard13->'tower','ok',true,'code',case when ehp=0 then 'BREACH' else 'PVP_SALVO' end$b$);
 if strpos(src,'guard13:=')=0 or strpos(src,'kv.port_breach')=0 or strpos(src,'kv.port_order')=0 or strpos(src,'''BREACH''')=0 then raise exception 'gateway mismatch';end if;
 execute src;
end $patch$;
commit;
