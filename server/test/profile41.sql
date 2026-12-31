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
 select node_id into strict dest from kv.map_city_slots where world_id=w and school='blue' and user_id is null and kv.map_allowed(node_id,6) limit 1;
 j:=public.kv_wing_play(b,'relocate','relocate34',jsonb_build_object('node',dest)); if not (j->>'ok')::boolean then raise exception 'relocate %',j->>'code';end if;
 select home into h from kv.map_fleets where user_id=c;
 select active_node into strict dest from kv.map_beacons where world_id=w and kv.map_allowed(active_node,6) limit 1;
 update kv.map_fleets set node_id=dest where user_id in(a,b,c);
 j:=public.kv_wing_play(a,'capture','capture34','{}');
 out34:=jsonb_build_object('capture',j->>'code');
 j:=public.kv_wing_play(b,'attack_player','attack34',jsonb_build_object('home',h,'enemyFleet','1'));
 out34:=out34||jsonb_build_object('fight',j->>'code','damage',j->'damage','lost',j->'lost');
 j:=public.kv_wing_play(b,'attack_player','attack34',jsonb_build_object('home',h,'enemyFleet','1'));
 out34:=out34||jsonb_build_object('repeat',j->'repeat');
 j:=public.kv_wing_play(b,'return','attack34','{}');
 out34:=out34||jsonb_build_object('conflict',j->>'code');
 perform kv.map_control_tick(w,kv.map_ms()+181000);
 if not exists(select from kv.map_beacons x join kv.map_members m on x.owner=m.alliance_id where x.world_id=w and x.active_node=dest and m.user_id=a) then raise exception 'no beacon';end if;
 insert into kv.s5_wars(a,b,created,begins,ends,status) select least(x.alliance_id,y.alliance_id),greatest(x.alliance_id,y.alliance_id),kv.map_ms()-1000,kv.map_ms()-500,kv.map_ms()+600000,'active' from kv.map_members x,kv.map_members y where x.user_id=a and y.user_id=c;
 update kv.map_fleets set node_id=h,status='idle',until_ms=0 where user_id in(a,b,c);
 j:=public.kv_wing_play(a,'siege','siege_34','{}');
 out34:=out34||jsonb_build_object('siege',j->>'code','siegeDamage',j->'damage','reports',(select count(*) from kv.s9_log where src in(a,b,c)));
 if not out34 @> '{"capture":"CAPTURING","fight":"PVP_SALVO","repeat":true,"conflict":"ID_REUSED","siege":"PVP_SALVO"}' or (out34->>'reports')::int<2 then raise exception 'combat %',out34;end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 j:=public.profile41('Pilot2',1,1,'');if j->>'error' is distinct from 'TAKEN' then raise exception 'duplicate';end if;
 j:=public.profile41('Тест41',12,4,'Привет');
 if j is distinct from public.profile41() then raise exception 'save';end if;
 if not exists(select from jsonb_array_elements(kv.s9_view(b,kv.map_ms())->'players') p where p->>'nick'='Тест41' and p#>>'{style20,3}'='4') then raise exception 'social';end if;
 perform set_config('stage34.output',(j-'life'-'done')::text,true);end $sim$;select current_setting('stage34.output')::jsonb results;rollback;
