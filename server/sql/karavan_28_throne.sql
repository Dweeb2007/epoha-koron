begin;
alter table kv.map_claims add column emperor uuid references auth.users on delete set null, add column crowned bigint, add column court jsonb not null default '{}',add column levy int not null default 0 check(levy in(0,5,10)),add column treasury bigint not null default 0 check(treasury>=0),add column decree text,add column expires bigint default 0;
create table kv.royal_daily(player uuid primary key references auth.users on delete cascade,day_no bigint not null);
alter table kv.royal_daily enable row level security;
revoke all on kv.royal_daily from public,anon,authenticated;
grant select,insert,update on kv.royal_daily to service_role;
create function kv.throne_change() returns trigger language plpgsql set search_path='' as $$
begin
 if new.owner<>old.owner then
 new.emperor:=null;new.crowned:=null;new.court:='{}';new.levy:=0;new.decree:=null;new.expires:=0;
 end if;return new;
end $$;
create trigger throne_change before update of owner on kv.map_claims for each row execute function kv.throne_change();
create function kv.throne_depart() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' or new.alliance_id<>old.alliance_id or (old.grade=5 and new.grade<>5) then
 update kv.map_claims set emperor=null,crowned=null,levy=0,court='{}',expires=0,decree=null where owner=old.alliance_id and emperor=old.user_id;
 update kv.map_claims c set court=c.court-array(select key from jsonb_each_text(c.court) where value=old.user_id::text)
 where owner=old.alliance_id and node_id='home_01:sky_citadel' and court<>'{}';
 end if;
 return null;
end $$;
revoke all on function kv.throne_depart() from public,anon,authenticated;
create trigger throne_depart after delete or update on kv.map_members for each row execute function kv.throne_depart();
create function kv.throne_view(me uuid,w text,tm bigint) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('tag',g.tag,'king',case when king.user_id is not null then a.state->>'name' end,'since',c.crowned,
 'mine',coalesce(king.user_id=me,false),'eligible',coalesce(m.grade=5 and king.user_id is null,false),
 'tax',case when king.user_id is null then 0 else c.levy end,'bank',coalesce(c.treasury,0),
 'edict',case when king.user_id is not null and c.expires>tm then c.decree end,'until',c.expires,
 'taken',exists(select from kv.royal_daily where player=me and day_no=tm/86400000),
 'court',coalesce((select jsonb_object_agg(k.key,jsonb_build_object('name',s.state->>'name','me',mm.user_id=me))
 from jsonb_each_text(c.court) k join kv.map_members mm on mm.user_id=k.value::uuid and mm.alliance_id=c.owner join kv.authority_states s using(user_id) where king.user_id is not null),'{}'))
from (values(w)) world(id) left join kv.map_claims c on c.world_id=world.id and c.node_id='home_01:sky_citadel'
left join kv.map_alliances g on g.id=c.owner left join kv.map_members m on m.alliance_id=c.owner and m.user_id=me
left join kv.map_members king on king.alliance_id=c.owner and king.user_id=c.emperor and king.grade=5
left join kv.authority_states a on a.user_id=king.user_id
$$;
create function kv.throne_do(me uuid,w text,tm bigint,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare c kv.map_claims;k text:=args->>'op';v text:=args->>'value';peer uuid;fee int:=0;wood int:=200;iron int:=100;gem int:=0;valid boolean;
begin
 select * into c from kv.map_claims where world_id=w and node_id='home_01:sky_citadel' for update;
 if not found then perform kv.map_fail('NO_CROWN');end if;
 valid:=exists(select from kv.map_members where alliance_id=c.owner and user_id=c.emperor and grade=5);
 if k='crown' then
 if valid or not exists(select from kv.map_members where alliance_id=c.owner and user_id=me and grade=5) or exists(select from kv.map_capture where world_id=w and node_id=c.node_id) then perform kv.map_fail('CROWN_DENIED');end if;
 c.emperor:=me;c.crowned:=tm;c.levy:=0;c.court:='{}';c.expires:=0;
 elsif not valid then perform kv.map_fail('NO_CROWN');
 elsif k='daily' then
 insert into kv.royal_daily as d values(me,tm/86400000) on conflict(player) do update set day_no=excluded.day_no where d.day_no<excluded.day_no;
 if not found then perform kv.map_fail('SKY_USED');end if;
 fee:=2*c.levy;c.treasury:=c.treasury+fee;wood:=wood-fee;
 if c.expires>tm then
 if c.decree='forest' then wood:=wood+100;elsif c.decree='forge' then iron:=iron+75;elsif c.decree='star' then gem:=gem+2;end if;
 end if;
 if exists(select from kv.map_members where alliance_id=c.owner and user_id=me) then
 if c.court->>'builder'=me::text then wood:=wood+60;elsif c.court->>'admiral'=me::text then iron:=iron+40;elsif c.court->>'sage'=me::text then gem:=gem+1;end if;
 end if;
 perform kv.s4_credit(me,'wood',wood);perform kv.s4_credit(me,'metal',iron);if gem>0 then perform kv.s4_credit(me,'crystal',gem);end if;
 elsif c.emperor is distinct from me then perform kv.map_fail('CROWN_DENIED');
 elsif k='tax' and v in ('0','5','10') then c.levy:=v::int;
 elsif k='edict' and v in ('forest','forge','star') and c.treasury>=20 and c.expires<=tm then
 c.treasury:=c.treasury-20;c.decree:=v;c.expires:=tm+86400000;
 elsif k in ('title','remove') and v in ('builder','admiral','sage') then
 c.court:=c.court-v;
 if k='title' then
 select h.user_id into peer from kv.map_city_slots h join kv.map_members mm using(user_id) where h.world_id=w and h.node_id=args->>'home' and mm.alliance_id=c.owner and h.user_id<>me;
 if peer is null or exists(select from jsonb_each_text(c.court) where value=peer::text) then perform kv.map_fail('BAD_TARGET');end if;
 c.court:=c.court||jsonb_build_object(v,peer);
 end if;
 else perform kv.map_fail('BAD_TARGET');end if;
 update kv.map_claims set emperor=c.emperor,crowned=c.crowned,levy=c.levy,court=c.court,treasury=c.treasury,decree=c.decree,expires=c.expires where world_id=w and node_id=c.node_id;
 return jsonb_build_object('ok',true,'wood16',wood,'iron16',iron,'gem16',gem,'fee16',fee);
end $$;
revoke all on function kv.throne_change(),kv.throne_view(uuid,text,bigint),kv.throne_do(uuid,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function kv.throne_view(uuid,text,bigint),kv.throne_do(uuid,text,bigint,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''sky'',kv.sky_state','''throne'',kv.throne_view(p_user,f.world_id,t),''sky'',kv.sky_state');
 if strpos(src,'kv.throne_view')=0 then raise exception 'view';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'throne' then array['op','value','home'] when$a$);
 src:=replace(src,'if p_action=''sky_visit'' then','if p_action=''throne'' then res:=kv.throne_do(p_user,f.world_id,t,p_args); elsif p_action=''sky_visit'' then');
 if strpos(src,'kv.throne_do')=0 then raise exception 'action';end if;execute src;
end $patch$;
commit;
