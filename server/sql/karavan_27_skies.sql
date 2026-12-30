begin;
create table kv.sky_visits(u uuid references auth.users on delete cascade,loc text references kv.map_nodes on delete cascade,day_no bigint not null,primary key(u,loc));
alter table kv.sky_visits enable row level security;
revoke all on kv.sky_visits from public,anon,authenticated;
grant select,insert,update on kv.sky_visits to service_role;
-- Four symmetrical paths. Original story hubs remain accessible at their original chapters.
do $seed$
declare q text; sx int; sz int; rec record; loc text; reg text; link text; hub text; label text; xx int; zz int; cfg jsonb; typ text;
begin
 foreach q in array array['nw','ne','se','sw'] loop
  sx:=case when right(q,1)='w' then -1 else 1 end;sz:=case when left(q,1)='n' then -1 else 1 end;
  for rec in select * from (values
  ('trader',1,4,4440,1800,'Странствующая лавка','island_autumn','harbor','pod_01'),
  ('yard',2,4,3370,1820,'Заброшенная верфь','island_rocky','harbor','pod_02'),
  ('raider',2,4,3510,3060,'Пик корсаров','pirate_base','pirate_base','pod_03'),
  ('pass',3,6,2880,1680,'Воздушный перевал','relay_beacon','alliance_site','mid_1,mid_2'),
  ('mine',4,7,2030,1370,'Копи лазури','crystal_node','resource','mid_1'),
  ('light',5,8,1290,800,'Древний маяк','lighthouse','alliance_site','inner_1,inner_2'),
  ('capital',5,8,1080,510,'Столица пиратов','pirate_base','pirate_base','inner_2'),
  ('gate',5,9,860,290,'Штормовые врата','relay_beacon','portal','inner_2'),
  ('maze',6,9,630,235,'Облачный лабиринт','island_snow','harbor','inner_2'),
  ('secret',6,9,410,125,'Тайный остров','island_forest','harbor','sky_maze'),
  ('vault',6,9,295,542,'Сокровищница','capital_gold','harbor','sky_secret'),
  ('temple',6,10,185,670,'Храм небесного стража','ancient_ruins','boss_arena','sky_vault')
  )a(code,belt,ch,x,z,title,art,kind,hubs) loop
   loc:='home_01:'||q||'_sky_'||rec.code;xx:=sx*rec.x;zz:=sz*rec.z;
   reg:='home_01:'||case when rec.belt<3 then q||'_outer' when rec.belt<5 then q||'_middle' when rec.belt=5 then q||'_inner' else 'central' end;
   label:=rec.title||' · '||case q when 'nw' then 'СЗ' when 'ne' then 'СВ' when 'se' then 'ЮВ' else 'ЮЗ' end;
   insert into kv.map_nodes values(loc,reg,rec.ch,xx,zz,rec.kind,jsonb_build_object('id',loc,'name',label,'region',reg,'x',xx,'z',zz,'r',51,'kind',rec.kind,'sprite',rec.art,'belt',rec.belt,'sky',rec.code,'sector',q,'chapter',rec.ch));
   foreach link in array string_to_array(rec.hubs,',') loop
    hub:='home_01:'||q||'_'||link;
    insert into kv.map_edges(id,a,b,chapter,condition,known,kind,length_units,wind,corridor)
    select a||'>'||b,a,b,rec.ch,'always',true,'sky_lane',ceil(sqrt((x-xx)^2+(z-zz)^2))::int,case when rec.code='pass' then 1.35 else 1 end,true
    from kv.map_nodes n cross join (values(loc,hub),(hub,loc))d(a,b) where n.id=hub;
    if not found then raise exception 'missing hub %',hub;end if;
   end loop;
   if rec.code in ('pass','light') then
    insert into kv.map_targets values(loc,'claim',jsonb_build_object('chapter',rec.ch,'site',rec.code,'radius',case when rec.code='light' then 340 else 240 end));
   elsif rec.code='mine' then
    insert into kv.map_targets values(loc,'resource','{"resource":"crystal","tier":5,"capacity":720,"batch":12,"tick":5,"respawn":1200}');
   elsif rec.code in ('raider','capital','temple') then
    typ:=case when rec.code='temple' then 'boss' else 'pirate' end;
    select config into strict cfg from kv.map_targets where node_id=case when typ='boss' then 'home_01:storm_dragon' else 'home_01:nw_pirate_1' end;
    cfg:=cfg||jsonb_build_object('name',label,'chapter',rec.ch);
    if rec.code='capital' then cfg:=cfg||'{"hp":6200,"attack":125,"armor":45,"respawn":3600,"reward":{"wood":300,"metal":250,"crystal":18,"xp":65}}';end if;
    insert into kv.map_targets values(loc,typ,cfg);
   end if;
  end loop;
 end loop;
end $seed$;
insert into kv.map_nodes values('home_01:sky_citadel','home_01:central',12,275,0,'alliance_site','{"id":"home_01:sky_citadel","name":"Цитадель семи ветров","sky":"citadel","region":"home_01:central","kind":"alliance_site","x":275,"z":0,"r":82,"sprite":"capital_gold","belt":7,"chapter":12}');
insert into kv.map_targets values('home_01:sky_citadel','claim','{"site":"citadel","radius":420,"chapter":12}');
insert into kv.map_edges(id,a,b,chapter,condition,known,kind,length_units,wind,corridor)
select a||'>'||b,a,b,12,case when n.data->>'sky'='gate' then 'weather_open' else 'always' end,n.data->>'sky'='secret','sky_lane',ceil(sqrt((n.x-275)^2+n.z^2))::int,case when n.data->>'sky'='gate' then 2.5 else 1 end,true
from kv.map_nodes n cross join lateral (values(n.id,'home_01:sky_citadel'),('home_01:sky_citadel',n.id))d(a,b) where n.data->>'sky' in ('secret','gate');
create function kv.sky_weather(w text,tm bigint) returns int language sql immutable set search_path='' as $$
 select ((tm/1800000+ascii(right(w,1)))%6)::int
$$;
-- A consistent forecast per departure. 0/2 east/west, 1/3 thunder/cloud, 4 cyclone, 5 clear.
create function kv.sky_wind(wx int,dx numeric,dz numeric) returns numeric language sql immutable set search_path='' as $$
 select case when wx in (0,2) then 1+case when wx=0 then .20 else -.20 end*dx/greatest(1,abs(dx)+abs(dz)) when wx=4 then .85 else 1 end
$$;
create function kv.sky_merchant(tm bigint) returns text language sql immutable set search_path='' as $$
 select 'home_01:'||(array['nw','ne','se','sw'])[1+((tm/1800000)%4)::int]||'_sky_trader'
$$;
revoke all on function kv.sky_merchant(bigint) from public,anon,authenticated;
grant execute on function kv.sky_merchant(bigint) to service_role;
create function kv.sky_state(u uuid,w text,tm bigint,ch int) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('merchant',kv.sky_merchant(tm),'weather',kv.sky_weather(w,tm),'until',(tm/1800000+1)*1800000,
 'visited',coalesce((select jsonb_agg(loc) from kv.sky_visits where sky_visits.u=$1 and day_no=tm/86400000),'[]'),
 'lanes',coalesce((select jsonb_agg(jsonb_build_array(a,b)) from kv.map_edges where condition='weather_open' and chapter<=ch and a<b),'[]'))
$$;
create function kv.sky_visit(me uuid,fl kv.map_fleets,s jsonb,tm bigint) returns jsonb language plpgsql set search_path='' as $$
declare k text;d bigint:=tm/86400000;w int:=0;m int:=0;c int:=0;need text;st kv.map_ship_stats;
begin
 if fl.status<>'idle' or fl.until_ms>tm or fl.hp<=0 or not kv.map_allowed(fl.node_id,(s->>'chapter')::int) then perform kv.map_fail('FLEET_BUSY');end if;
 select data->>'sky' into k from kv.map_nodes where id=fl.node_id;
 if k='secret' then need:='maze';elsif k='vault' then need:='secret';end if;
 if need is not null and not exists(select from kv.sky_visits where u=me and day_no=d and loc=replace(fl.node_id,'_sky_'||k,'_sky_'||need)) then perform kv.map_fail('SKY_KEY');end if;
 insert into kv.sky_visits as h values(me,fl.node_id,d) on conflict(u,loc) do update set day_no=d where h.day_no<d;
 if not found then perform kv.map_fail('SKY_USED');end if;
 case k
 when 'trader' then perform kv.s4_pay(me,s,100,0,0);m:=case when fl.node_id=kv.sky_merchant(tm) then 100 else 70 end;
 when 'yard' then
  st:=kv.s4_ship(me,fl.fleet_no,fl.tier,s,kv.tech_extras(me,tm));
  if fl.hp>=st.hp then perform kv.map_fail('FULL_HP');end if;
  update kv.map_fleets set hp=least(st.hp,hp+400) where user_id=me and fleet_no=fl.fleet_no;
 when 'maze' then perform kv.s4_captain_xp(me,fl.fleet_no,60);
 when 'secret' then w:=100;m:=50;
 when 'vault' then c:=15;
 when 'gate' then if kv.sky_weather(fl.world_id,tm)=4 then perform kv.map_fail('SKY_CLOSED');end if; c:=3;
 else perform kv.map_fail('BAD_TARGET');end case;
 if w>0 then perform kv.s4_credit(me,'wood',w);end if;
 if m>0 then perform kv.s4_credit(me,'metal',m);end if;
 if c>0 then perform kv.s4_credit(me,'crystal',c);end if;
 return jsonb_build_object('ok',true,'code','SKY_'||upper(k));
end $$;
revoke all on function kv.sky_state(uuid,text,bigint,int),kv.sky_wind(int,numeric,numeric),kv.sky_weather(text,bigint),kv.sky_visit(uuid,kv.map_fleets,jsonb,bigint) from public,anon,authenticated;
grant execute on function kv.sky_state(uuid,text,bigint,int),kv.sky_wind(int,numeric,numeric),kv.sky_weather(text,bigint),kv.sky_visit(uuid,kv.map_fleets,jsonb,bigint) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.map_route(text,text,text,integer,numeric,uuid)'::regprocedure);
 src:=replace(src,'declare ds jsonb','declare wx15 int:=kv.sky_weather(p_world,kv.map_ms());ds jsonb');
 src:=replace(src,'select m.b,m.length_units,m.wind,','select m.b,m.length_units,m.wind*kv.sky_wind(wx15,b.x-origin.x,b.z-origin.z) as wind,');
 src:=replace(src,'from kv.map_edges m join kv.map_nodes b','from kv.map_edges m join kv.map_nodes origin on origin.id=m.a join kv.map_nodes b');
 src:=replace(src,'(m.condition=''always'' or','(m.condition=''always'' or (m.condition=''weather_open'' and wx15<>4) or');
 if strpos(src,'wx15<>4')=0 or strpos(src,'kv.sky_wind')=0 then raise exception 'route';end if;execute src;
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''guild14'',kv.g14_view','''sky'',kv.sky_state(p_user,f.world_id,t,ch),''guild14'',kv.g14_view');
 src:=replace(src,'home_sight:=sight+', $a$
 sight:=round(sight*case kv.sky_weather(f.world_id,t) when 1 then .65 when 3 then .5 when 4 then .8 else 1 end);
 home_sight:=sight+$a$);
 if strpos(src,'sky_state')=0 or strpos(src,'sight:=round(sight*case')=0 then raise exception 'vision';end if;execute src;
 src:=pg_get_functiondef('kv.s10_cmd(uuid,kv.map_fleets,uuid,bigint,jsonb,text,jsonb)'::regprocedure);
 src:=replace(src,'kv.s10_range(here,goal)*1000/greatest(1,ship.speed)','kv.s10_range(here,goal)*1000/greatest(1,ship.speed*kv.sky_wind(kv.sky_weather(fl.world_id,tm),(goal->>''x'')::numeric-(here->>''x'')::numeric,(goal->>''z'')::numeric-(here->>''z'')::numeric))');
 src:=replace(src,'kv.s10_range(goal,homepos)*1000/greatest(1,ship.speed)','kv.s10_range(goal,homepos)*1000/greatest(1,ship.speed*kv.sky_wind(kv.sky_weather(fl.world_id,tm),(homepos->>''x'')::numeric-(goal->>''x'')::numeric,(homepos->>''z'')::numeric-(goal->>''z'')::numeric))');
 src:=replace(src,'select alliance_id into foe from kv.map_members where user_id=enemy.user_id;', $a$
 if greatest(abs((here->>'x')::numeric),abs((here->>'z')::numeric))>=4000 or greatest(abs((kv.map_position(enemy,tm)->>'x')::numeric),abs((kv.map_position(enemy,tm)->>'z')::numeric))>=4000 then perform kv.map_fail('SKY_SAFE');end if;
 select alliance_id into foe from kv.map_members where user_id=enemy.user_id;$a$);
 if strpos(src,'kv.sky_wind')=0 or strpos(src,'SKY_SAFE')=0 then raise exception 'patrol';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'if p_action=''guild'' then res:=kv.g14_do',$a$if p_action='sky_visit' then res:=kv.sky_visit(p_user,f,s,t);
 elsif p_action='guild' then res:=kv.g14_do$a$);
 if strpos(src,'kv.sky_visit')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
