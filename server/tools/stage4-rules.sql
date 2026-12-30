-- Authoritative stage-4 balance; three fleet slots and six 30-level captains match the original catalogue.
create or replace function kv.s4_slots(s jsonb) returns int language sql immutable security invoker set search_path='' as $$
 select case when coalesce((s->'b'->>'hall')::int,0)>=5 and coalesce((s->'b'->>'command')::int,0)>=3 then 3
 when coalesce((s->'b'->>'hall')::int,0)>=3 and coalesce((s->'b'->>'command')::int,0)>=1 then 2 else 1 end
$$;
create or replace function kv.s4_caplevel(x int) returns int language sql immutable security invoker set search_path='' as $$
 select least(30, floor((1+sqrt(1+8*greatest(0,x)::numeric/100))/2)::int)
$$;
create or replace function kv.s4_story_captains(p_user uuid,s jsonb) returns void language sql security invoker set search_path='' as $$
 insert into kv.s4_captains(user_id,id) select p_user,c.id from kv.s4_captain_catalog c where (s->>'chapter')::int>=c.chapter and coalesce(s->'crew','[]'::jsonb)?c.id on conflict do nothing
$$;
create or replace function kv.s4_captain_xp(p_user uuid,p_fleet int,n int) returns void language sql security invoker set search_path='' as $$
 update kv.s4_captains c set xp=least(43500,c.xp+greatest(0,n)) from kv.map_fleets f where f.user_id=p_user and f.fleet_no=p_fleet and c.user_id=f.user_id and c.id=f.captain_id
$$;
create or replace function kv.s4_ship(p_user uuid,p_fleet int,p_tier int,s jsonb,x jsonb) returns kv.map_ship_stats language plpgsql stable security invoker set search_path='' as $$
declare st kv.map_ship_stats;f kv.map_fleets;skill text;lv int;v numeric;crew numeric;
begin
 st:=kv.tech_ship(p_tier,s,x);
 select * into f from kv.map_fleets where user_id=p_user and fleet_no=p_fleet;
 if not found then return st;end if;
 select cat.bonus,kv.s4_caplevel(c.xp) into skill,lv from kv.s4_captains c join kv.s4_captain_catalog cat using(id) where c.user_id=p_user and c.id=f.captain_id;
 v:=case when lv is not null then .025+.004*lv else 0 end;
 crew:=.025*f.crew_level;
 st.hp:=floor(st.hp*(1+case when skill='hp' then v else 0 end+case when f.crew_kind='engineers' then crew else 0 end))::int;
 st.attack:=floor(st.attack*(1+case when skill='attack' then v else 0 end+case when f.crew_kind='marines' then crew else 0 end))::int;
 st.armor:=floor(st.armor*(1+case when skill='armor' then v else 0 end+case when f.crew_kind='engineers' then crew else 0 end))::int;
 st.speed:=floor(st.speed*(1+case when skill='speed' then v else 0 end+case when f.crew_kind='navigator' then crew else 0 end))::int;
 st.cargo:=floor(st.cargo*(1+case when skill='cargo' then v else 0 end+case when f.crew_kind='traders' then crew else 0 end))::int;
 return st;
end $$;
create or replace function kv.s4_fleet_json(f kv.map_fleets,t bigint,s jsonb,x jsonb) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare st kv.map_ship_stats;health int;
begin
 st:=kv.s4_ship(f.user_id,f.fleet_no,f.tier,s,x);
 health:=f.hp;if f.status='season' then select hp into health from kv.s4_season_deploy where user_id=f.user_id and fleet_no=f.fleet_no;health:=coalesce(health,f.hp);end if;
 return jsonb_build_object('no',f.fleet_no,'home',f.home,'node',f.node_id,'tier',f.tier,'hp',least(health,st.hp),'maxHp',st.hp,'attack',st.attack,'armor',st.armor,
 'speed',st.speed*(1+kv.tech_bonus(s,x,'base_speed_bonus'))*(1+kv.tech_bonus(s,x,'peaceful_route_speed_bonus')),'capacity',st.cargo,
 'cargo',f.cargo,'status',f.status,'start',f.started,'until',f.until_ms,'path',f.path,'position',kv.map_position(f,t),'emergency',f.emergency_metal,'captain',f.captain_id,'crew',f.crew_kind,'crewLevel',f.crew_level);
end $$;
-- Debit only the locked caller. All resource amounts are calculated or validated on server.
create or replace function kv.s4_pay(p_user uuid,s jsonb,wood int,metal int,crystal int) returns void language plpgsql security invoker set search_path='' as $$
declare w jsonb:=s->'w';
begin
 if least(wood,metal,crystal)<0 or (w->>'wood')::int<wood or (w->>'metal')::int<metal or (w->>'crystal')::int<crystal then perform kv.map_fail('NOT_ENOUGH_RESOURCES');end if;
 update kv.authority_states set state=jsonb_set(s,'{w}',jsonb_build_object('wood',(w->>'wood')::int-wood,'metal',(w->>'metal')::int-metal,'crystal',(w->>'crystal')::int-crystal)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;
end $$;
create or replace function kv.s4_credit(p_user uuid,r text,n int) returns void language sql security invoker set search_path='' as $$
 insert into kv.s4_trade_credit as c values(p_user,r,n) on conflict(user_id,resource) do update set amount=c.amount+excluded.amount
$$;
create or replace function kv.s4_credit_deposit(p_user uuid) returns void language plpgsql security invoker set search_path='' as $$
declare s jsonb;w jsonb;r record;n int;changed boolean:=false;
begin
 select state into s from kv.authority_states where user_id=p_user;w:=s->'w';
 for r in select * from kv.s4_trade_credit where user_id=p_user and amount>0 order by resource for update loop
  n:=greatest(0,least(r.amount,kv.city_cap(s,r.resource)-(w->>r.resource)::int));
  if n>0 then update kv.s4_trade_credit set amount=amount-n where user_id=p_user and resource=r.resource;
    w:=jsonb_set(w,array[r.resource],to_jsonb((w->>r.resource)::int+n));changed:=true;end if;
 end loop;
 if changed then update kv.authority_states set state=jsonb_set(s,'{w}',w),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end $$;
create or replace function kv.s4_trade_settle(f kv.map_fleets,t bigint) returns void language plpgsql security invoker set search_path='' as $$
declare o kv.s4_trade;
begin
 select * into o from kv.s4_trade where id=(f.payload->>'offer')::uuid and buyer=f.user_id and buyer_fleet=f.fleet_no and status='transit' for update;
 if found then
  perform kv.s4_credit(o.seller,o.ask_res,o.ask_qty);perform kv.s4_credit(o.buyer,o.give_res,o.give_qty);
  perform kv.s4_captain_xp(f.user_id,f.fleet_no,greatest(5,(o.give_qty+o.ask_qty)/5));
  perform kv.tech_earn(f.user_id,t,1+(o.give_qty+o.ask_qty)/100);
  update kv.s4_trade set status='complete' where id=o.id;
 end if;
 update kv.map_fleets set status='idle',node_id=home,path='[]',started=0,until_ms=0,payload='{}' where user_id=f.user_id and fleet_no=f.fleet_no;
end $$;
create or replace function kv.s4_rally_tick(p_world text,t bigint) returns void language plpgsql security invoker set search_path='' as $$
begin
 update kv.s4_rallies r set status='cancelled' where r.world_id=p_world and r.status='forming' and (r.deadline<=t or not exists(select 1 from kv.map_members m where m.user_id=r.leader and m.alliance_id=r.alliance_id));
 delete from kv.s4_rally_members m using kv.s4_rallies r where m.rally_id=r.id and r.world_id=p_world and (r.status in ('finished','cancelled') or not exists(select 1 from kv.map_members a where a.user_id=m.user_id and a.alliance_id=r.alliance_id));
 update kv.s4_rallies r set status='battle' where r.world_id=p_world and r.status='march' and exists(select 1 from kv.s4_rally_members m where m.rally_id=r.id)
  and not exists(select 1 from kv.s4_rally_members m join kv.map_fleets f using(user_id,fleet_no) where m.rally_id=r.id and f.status='travel');
 update kv.s4_rallies r set status='finished' where r.world_id=p_world and r.status in ('march','battle') and (r.deadline<=t or (r.status='battle' and not exists(select 1 from kv.s4_rally_members m join kv.map_fleets f using(user_id,fleet_no) where m.rally_id=r.id and f.hp>0 and f.node_id=r.target and f.status in ('idle','combat','capture'))));
 delete from kv.s4_rally_members m using kv.s4_rallies r where m.rally_id=r.id and r.world_id=p_world and r.status in ('finished','cancelled');
end $$;
