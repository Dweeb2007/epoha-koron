begin;set local lock_timeout='700ms';set local statement_timeout='8s';
do $sim$
declare a uuid:=gen_random_uuid();b uuid:=gen_random_uuid();c uuid:=gen_random_uuid();u uuid;j jsonb; k uuid;w text;dest text;h text;out34 jsonb:='{}';i int:=0;users34 uuid[]:=array[a,b,c];start34 timestamptz;ms float8[]:='{}';size34 bigint:=0;
begin
 select world_id into strict w from kv.map_city_slots group by world_id having count(user_id)=0 order by world_id desc limit 1;
 for n in 4..12 loop users34:=array_append(users34,gen_random_uuid());end loop;
 foreach u in array users34 loop
 i:=i+1;
 insert into auth.users(id) values(u);
 insert into kv.authority_states(user_id,state,revision) values(u,'{"kv":1,"rules":"m4-fleets","uid":"x","name":"Test","school":"blue","chapter":6,"rev":1,"seq":0,"ts":1798715002342,"born":1798715002342,"w":{"wood":600,"metal":400,"crystal":60},"frac":{"wood":0,"metal":0,"crystal":0},"prodAt":1798715002342,"b":{"hall":3,"mast":1,"shipyard":0,"alliance":1,"command":1},"pier":0,"job":null,"mj":null,"ship":{"tier":1,"hp":600,"at":"H","trip":null,"load":null,"upg":null,"pilot":null,"hold":{"wood":0,"metal":0,"crystal":0}},"run":{"id":"run-1","engine":"aboard","aboard":0,"rescued":0,"carrier":null,"docked":false},"mine":{"left":600,"regen":null},"grove":{"left":900,"regen":null},"st":{"i":0,"cnt":0,"job":null,"pick":{},"res":{}},"pe":[],"ports":[],"cj":null,"cq":[],"xp":0,"owed":[0,0,0],"gr":{},"tech":{},"techJob":null,"marketJobs":[],"marketDay":{},"itemFrac":{},"crew":["nika"],"items":{},"fl":{},"seen":{},"log":[],"mail":[{"id":"bram","t":1798715002342,"read":0}],"rc":{},"rcq":[]}'::jsonb||jsonb_build_object('uid',u,'name','Pilot'||i),1);
 perform set_config('request.jwt.claim.sub',u::text,true);
 if u=a then
 update kv.map_city_slots set user_id=a,assigned_at=now() where world_id=w and school='blue' and slot_id=(select slot_id from kv.map_city_slots where world_id=w and school='blue' order by ordinal limit 1);
 k:=(public.friend34()->>'ticket')::uuid;if k is null then raise exception 'no ticket';end if;
 else
 j:=public.friend34(k);if j->>'world' is distinct from w then raise exception 'wrong world %',j;end if;
 end if;
 j:=public.kv_map_snapshot(u);
 if j->>'world' is distinct from w then raise exception 'bad snapshot';end if;
 if i>3 then continue;end if;
 j:=public.kv_wing_play(u,case when u=b then 'alliance_join' else 'alliance_create' end,'alliance34',case when u=b then '{"tag":"ABC"}'::jsonb else jsonb_build_object('tag',case when u=a then 'ABC' else 'XYZ' end,'name','Guild'||i) end);
 if not (j->>'ok')::boolean then raise exception 'guild %',j->>'code';end if;
 end loop;
 j:=public.kv_wing_play(a,'social','friend34',jsonb_build_object('kind','friend','node',(select home from kv.map_fleets where user_id=b),'text',''));
 if not (j->>'ok')::boolean then raise exception 'friend %',j->>'code';end if;
 j:=public.kv_wing_play(b,'social','accept34',jsonb_build_object('kind','accept','node',(select home from kv.map_fleets where user_id=a),'text',''));
 if not (j->>'ok')::boolean then raise exception 'accept %',j->>'code';end if;
 select node_id into strict dest from kv.map_city_slots where world_id=w and school='blue' and user_id is null and kv.map_allowed(node_id,6) limit 1;
 j:=public.kv_wing_play(b,'relocate','relocate34',jsonb_build_object('node',dest)); if not (j->>'ok')::boolean then raise exception 'relocate %',j->>'code';end if;
 
 for r in 1..3 loop
 foreach u in array users34 loop
 start34:=clock_timestamp();
 j:=public.kv_wing_play(u);
 if (j->>'ok') is distinct from 'true' or j#>>'{live,fleet,home}' is distinct from (select home from kv.map_fleets where user_id=u) then raise exception 'tick %',j->>'code';end if;
 size34:=size34+octet_length(j::text);
 ms:=array_append(ms,extract(epoch from clock_timestamp()-start34)*1000);
 end loop;
 end loop;
 select jsonb_build_object('requests',count(*),'p95',percentile_cont(.95) within group(order by d),'total',sum(d),'avgBytes',size34/count(*)) into out34 from unnest(ms) d;
 perform set_config('stage34.output',out34::text,true);
end $sim$;select current_setting('stage34.output')::jsonb results;rollback;
