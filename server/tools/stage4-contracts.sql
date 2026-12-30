create or replace function kv.s4_contract_start(p_user uuid,p_fleet int,t bigint,p_code text,s jsonb,f kv.map_fleets,a uuid) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c kv.s4_contract_catalog;st kv.map_ship_stats;mods jsonb;first text;second text;n record;route1 jsonb;route2 jsonb;route3 jsonb;route jsonb;speed numeric;d1 bigint;d2 bigint;d bigint;j uuid;amount int;
begin
 if a is null then perform kv.map_fail('JOIN_ALLIANCE');end if;
 select * into c from kv.s4_contract_catalog where id=p_code;
 if not found then perform kv.map_fail('BAD_TARGET');end if;
 if (s->>'chapter')::int<c.chapter or coalesce((s->'b'->>'hall')::int,0)<c.hall or coalesce((s->'b'->>'market')::int,0)<1 then perform kv.map_fail('CONTRACT_LOCKED');end if;
 if f.node_id<>f.home or f.status<>'idle' or f.hp<=0 or f.until_ms>t or kv.map_cargo_sum(f.cargo)>0 then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 if exists(select 1 from kv.s4_contract_jobs where alliance_id=a and contract_id=c.id and day_no=t/86400000) then perform kv.map_fail('CONTRACT_DONE');end if;
 if (select count(*) from kv.s4_contract_jobs where alliance_id=a and status='transit')>=8 then perform kv.map_fail('CONTRACT_LIMIT');end if;
 amount:=coalesce((s->'items'->>c.item)::int,0);if amount<c.qty then perform kv.map_fail('CONTRACT_ITEMS');end if;
 mods:=kv.tech_extras(p_user,t);st:=kv.s4_ship(p_user,p_fleet,f.tier,s,mods);speed:=st.speed*(1+kv.tech_bonus(s,mods,'base_speed_bonus'))*(1+kv.tech_bonus(s,mods,'peaceful_route_speed_bonus'));
 -- Choose two actual reachable neutral delivery points near the port; both stops are traversed.
 for n in select m.id from kv.map_nodes m cross join (select x,z from kv.map_nodes where id=f.home) h where m.kind not in ('city_slot') and m.id<>f.home and exists(select 1 from kv.map_targets x where x.node_id=m.id and x.kind in ('resource','claim')) and kv.map_allowed(m.id,(s->>'chapter')::int) order by (m.x-h.x)^2+(m.z-h.z)^2,m.id limit 12 loop
  if first is null then route1:=kv.map_route(f.world_id,f.home,n.id,(s->>'chapter')::int,speed,a);if route1 is not null then first:=n.id;end if;
  else route2:=kv.map_route(f.world_id,first,n.id,(s->>'chapter')::int,speed,a);route3:=kv.map_route(f.world_id,n.id,f.home,(s->>'chapter')::int,speed,a);if route2 is not null and route3 is not null then second:=n.id;exit;end if;end if;
 end loop;
 if first is null or second is null then perform kv.map_fail('NO_ROUTE');end if;
 d1:=(route1->-1->>'ms')::bigint+1000;d2:=d1+(route2->-1->>'ms')::bigint+1000;d:=d2+(route3->-1->>'ms')::bigint;
 select route1||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d1)) order by nr) into route from jsonb_array_elements(route2) with ordinality e(value,nr);
 select route||jsonb_agg(jsonb_set(e.value,'{ms}',to_jsonb((e.value->>'ms')::bigint+d2)) order by nr) into route from jsonb_array_elements(route3) with ordinality e(value,nr);
 update kv.authority_states set state=jsonb_set(s,array['items',c.item],to_jsonb(amount-c.qty)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
 insert into kv.s4_contract_jobs(world_id,alliance_id,user_id,fleet_no,contract_id,day_no,first_stop,second_stop,eta) values(f.world_id,a,p_user,p_fleet,c.id,t/86400000,first,second,t+d) returning id into j;
 update kv.map_fleets set status='contract',started=t,until_ms=t+d,path=route,payload=jsonb_build_object('contract',j) where user_id=p_user and fleet_no=p_fleet;
 return jsonb_build_object('ok',true,'code','CONTRACT_DEPARTED','duration',d);
end $$;
create or replace function kv.s4_contract_settle(f kv.map_fleets,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare j kv.s4_contract_jobs;c kv.s4_contract_catalog;
begin
 select * into j from kv.s4_contract_jobs where id::text=f.payload->>'contract' and user_id=f.user_id and fleet_no=f.fleet_no and status='transit' for update;
 if found then
  select * into c from kv.s4_contract_catalog where id=j.contract_id;
  perform kv.s4_credit(f.user_id,'wood',c.wood);perform kv.s4_credit(f.user_id,'metal',c.metal);perform kv.s4_credit(f.user_id,'crystal',c.crystal);
  perform kv.s4_captain_xp(f.user_id,f.fleet_no,c.xp);
  update kv.s4_contract_jobs set status='complete' where id=j.id;
 end if;
 update kv.map_fleets set status='idle',node_id=home,path='[]',started=0,until_ms=0,payload='{}' where user_id=f.user_id and fleet_no=f.fleet_no;
end $$;
create or replace function kv.s4_contract_deposit(p_user uuid,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare j record;xp_sum int:=0;
begin
 for j in select c.xp,job.id from kv.s4_contract_jobs job join kv.s4_contract_catalog c on c.id=job.contract_id where job.user_id=p_user and job.status='complete' and not job.xp_paid for update of job loop
  xp_sum:=xp_sum+j.xp;update kv.s4_contract_jobs set xp_paid=true where id=j.id;
 end loop;
 if xp_sum>0 then
  update kv.authority_states set state=jsonb_set(state,'{xp}',to_jsonb(coalesce((state->>'xp')::int,0)+xp_sum)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
  perform kv.tech_earn(p_user,t,1+xp_sum/5);
 end if;
end $$;
create or replace function kv.s4_contract_status(p_user uuid,t bigint,s jsonb,a uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'item',c.item,'qty',c.qty,'tier',c.tier,'hall',c.hall,'chapter',c.chapter,'available',coalesce((s->'items'->>c.item)::int,0),'wood',c.wood,'metal',c.metal,'crystal',c.crystal,'xp',c.xp,'status',job.status,'mine',job.user_id=p_user,'eta',job.eta,'first',job.first_stop,'second',job.second_stop) order by c.tier,c.id),'[]'::jsonb) from kv.s4_contract_catalog c left join kv.s4_contract_jobs job on job.contract_id=c.id and job.alliance_id=a and job.day_no=t/86400000
$$;
