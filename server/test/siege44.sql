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
 insert into kv.s5_wars(a,b,created,begins,ends,status) select least(x.alliance_id,y.alliance_id),greatest(x.alliance_id,y.alliance_id),kv.map_ms()-1000,kv.map_ms()-500,kv.map_ms()+600000,'active' from kv.map_members x,kv.map_members y where x.user_id=a and y.user_id=c;
 select home into h from kv.map_fleets where user_id=c;
 perform set_config('request.jwt.claim.sub',a::text,true);
 j:=public.raid44('create',h,null,1,60);
 if j->>'ok' is distinct from 'true' then raise exception 'create %',j;end if;
 k:=(j->>'id')::uuid;
 perform set_config('request.jwt.claim.sub',c::text,true);
 if public.raid44('join','',k)->>'error' is distinct from 'TEAM' then raise exception 'enemy';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 j:=public.raid44('join','',k);
 if j->>'ok' is distinct from 'true' then raise exception 'join %',j;end if;
 perform public.raid44('leave','',k);
 if exists(select from kv.join44 where rid=k and join44.u=b) then raise exception 'leave';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.raid44('leave','',k);
 if not exists(select from kv.siege44 where id=k and status='cancelled') then raise exception 'cancel';end if;
 j:=public.raid44('create',h,null,1,180);
 k:=(j->>'id')::uuid;
 perform set_config('request.jwt.claim.sub',b::text,true);
 perform public.raid44('join','',k);
 perform kv.launch44();
 if exists(select from kv.map_fleets where user_id in(a,b) and status='travel') then raise exception 'early';end if;
 update kv.siege44 set deadline=kv.map_ms()-1 where id=k;
 perform kv.launch44();
 perform kv.launch44();
 j:=public.raid44();
 if (select count(*) from kv.map_fleets where user_id in(a,b) and status='travel')<>2 or (select count(distinct started) from kv.map_fleets where user_id in(a,b))<>1 then raise exception 'failed %',j;end if;
 perform set_config('stage34.output',j::text,true);end $sim$;select current_setting('stage34.output')::jsonb results;rollback;
