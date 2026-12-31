begin;set local lock_timeout='1s';
do $sim$
declare a uuid:=gen_random_uuid();b uuid:=gen_random_uuid();c uuid:=gen_random_uuid();u uuid;j jsonb; k uuid;w text;dest text;h text;out34 jsonb:='{}';i int:=0;
begin
 select world_id into strict w from kv.map_city_slots group by world_id having count(user_id)=0 order by world_id desc limit 1;
 foreach u in array array[a,b,c] loop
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
 j:=public.kv_wing_play(u,case when u=b then 'alliance_join' else 'alliance_create' end,'alliance34',case when u=b then '{"tag":"ABC"}'::jsonb else jsonb_build_object('tag',case when u=a then 'ABC' else 'XYZ' end,'name','Guild'||i) end);
 if not (j->>'ok')::boolean then raise exception 'guild %',j->>'code';end if;
 end loop;
 j:=public.kv_wing_play(a,'social','friend34',jsonb_build_object('kind','friend','node',(select home from kv.map_fleets where user_id=b),'text',''));
 if not (j->>'ok')::boolean then raise exception 'friend %',j->>'code';end if;
 j:=public.kv_wing_play(b,'social','accept34',jsonb_build_object('kind','accept','node',(select home from kv.map_fleets where user_id=a),'text',''));
 if not (j->>'ok')::boolean then raise exception 'accept %',j->>'code';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 select token into k from kv.s10_ports where s10_ports.u=b;
 perform public.city43('mark',k);
 if not (public.city43('list')->'tokens' ? k::text) then raise exception 'mark';end if;
 perform public.city43('remove',k);
 if public.city43('list')->'tokens' ? k::text then raise exception 'remove';end if;
 j:=public.city43('send',k,a,20,10,1);
 if j->>'ok' is distinct from 'true' then raise exception 'send %',j;end if;
 j:=public.city43('send',k,a,20,10,1);
 if j->>'repeat' is distinct from 'true' then raise exception 'repeat';end if;
 if public.city43('send',k,b,200000,10,1)->>'error' is distinct from 'FUNDS' then raise exception 'funds';end if;
 if public.city43('send',(select token from kv.s10_ports where s10_ports.u=c),c,1,1,1)->>'error' is distinct from 'ALLY' then raise exception 'ally';end if;
 perform kv.s4_credit_deposit(b);
 select jsonb_object_agg(state->>'name',state->'w') into out34 from kv.authority_states where user_id in(a,b);
 perform set_config('stage34.output',out34::text,true);end $sim$;
 select current_setting('stage34.output')::jsonb results;rollback;
