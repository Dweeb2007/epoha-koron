begin;
create table kv.lots25(
 id uuid primary key default gen_random_uuid(),world text not null,seller uuid not null references auth.users,
 give text not null,qty int not null,ask text not null,price int not null,bidder uuid references auth.users,
 closes bigint not null, status text not null default 'open');
create index lots25_time on kv.lots25(world,status,closes);
create table kv.links25(src uuid references kv.map_alliances on delete cascade,dst uuid references kv.map_alliances on delete cascade,
 active boolean default false,expires bigint not null,primary key(src,dst),check(src<>dst));
alter table kv.lots25 enable row level security;
alter table kv.links25 enable row level security;
revoke all on kv.lots25,kv.links25 from public,anon,authenticated;
grant select,insert,update on kv.lots25 to service_role;
grant select,insert,update,delete on kv.links25 to service_role;
alter table kv.s4_trade add column fast25 boolean default false not null,add column guard25 int,add column loss25 int default 0 not null;
create function kv.friends25(a uuid,b uuid,t bigint) returns boolean language sql stable set search_path='' as $$
 select a<>b and exists(select from kv.links25 where active and expires>t and a in(src,dst) and b in(src,dst))
$$;
create function kv.tick25(w text,t bigint) returns void language plpgsql set search_path='' as $$
declare l kv.lots25;
begin
 for l in select * from kv.lots25 where world=w and status='open' and closes<=t order by closes,id for update loop
  perform kv.s4_credit(coalesce(l.bidder,l.seller),l.give,l.qty);
  if l.bidder is not null then perform kv.s4_credit(l.seller,l.ask,l.price);end if;
  update kv.lots25 set status=case when l.bidder is null then 'expired' else 'sold' end where id=l.id;
 end loop;
end $$;
create function kv.board25(me uuid,f kv.map_fleets,a uuid,t bigint) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('lots',coalesce((select jsonb_agg(j) from (
 select jsonb_build_object('id',l.id,'seller',left(st.state->>'name',24),'own',l.seller=me,'winning',l.bidder=me,
 'bids',l.bidder is not null,'give',l.give,'qty',l.qty,'ask',l.ask,'price',l.price,'closes',l.closes,'status',l.status) j
 from kv.lots25 l join kv.authority_states st on st.user_id=l.seller where l.world=f.world_id and
 (l.status='open' or (me in(l.seller,l.bidder) and l.closes>t-86400000))
 order by (l.status='open') desc,(l.seller=me or coalesce(l.bidder=me,false)) desc,l.closes limit 80) z),'[]'),
 'routes',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'own',me=o.buyer,'eta',o.eta,'guard',o.guard25,'loss',o.loss25,
 'give',o.give_res,'qty',o.give_qty,'distance',ceil(kv.s10_range(kv.map_position(f,t),kv.map_position(b,t))),
 'pos',kv.map_position(b,t),'done',o.status='complete'))
 from kv.s4_trade o join kv.map_fleets b on b.user_id=o.buyer and b.fleet_no=o.buyer_fleet
 where o.world_id=f.world_id and o.fast25 and (o.status='transit' and (me=o.buyer or (me<>o.seller and kv.s10_range(kv.map_position(f,t),kv.map_position(b,t))<=600))
 or o.status='complete' and o.buyer=me and o.eta>t-3600000)),'[]'),
 'partners',coalesce((select jsonb_agg(jsonb_build_object('tag',g.tag,'incoming',l.dst=a,'active',l.active,'end',l.expires))
 from kv.links25 l join kv.map_alliances g on g.id in(l.src,l.dst) and g.id<>a where a in(l.src,l.dst) and l.expires>t),'[]'))
$$;
create function kv.market25(me uuid,f kv.map_fleets,a uuid,t bigint,s jsonb,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare op text:=args->>'op';ref text:=args->>'ref';v text:=args->>'value';l kv.lots25;o kv.s4_trade;other kv.map_fleets;
 r jsonb;q int;price int;pay text;n int;g uuid;team uuid;st kv.map_ship_stats;def kv.map_ship_stats;es jsonb;dist numeric;
begin
 if op in ('invite','accept','end') then
  if not exists(select from kv.map_members where user_id=me and alliance_id=a and grade>=4) then perform kv.map_fail('OFFICER25');end if;
  select id into g from kv.map_alliances where world_id=f.world_id and tag=upper(ref) and id<>a;
  if not found then perform kv.map_fail('BAD_TARGET');end if;
  delete from kv.links25 where a in(src,dst) and g in(src,dst) and expires<=t;
  if op='invite' then
   if exists(select from kv.links25 where a in(src,dst) and g in(src,dst)) or (select count(*) from kv.links25 where src=a and expires>t)>=10 then perform kv.map_fail('TRADE_LIMIT');end if;
   insert into kv.links25(src,dst,expires) values(a,g,t+86400000);
  elsif op='accept' then
   update kv.links25 set active=true,expires=t+604800000 where src=g and dst=a and not active;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
  else delete from kv.links25 where a in(src,dst) and g in(src,dst);end if;
  return jsonb_build_object('ok',true);
 end if;
 if op='post' or op='bid' then
  if coalesce((s#>>'{b,market}')::int,0)<1 then perform kv.map_fail('TRADE_LOCKED');end if;
  if v!~'^[1-9][0-9]{0,3}$' then perform kv.map_fail('BAD_REQUEST');end if;
  if v::int>5000 then perform kv.map_fail('BAD_REQUEST');end if;
  price:=v::int;
  if op='post' then
   if ref not in ('wood','metal','crystal') or args->>'ask' not in ('wood','metal','crystal') or ref=args->>'ask'
    or args->>'qty'!~'^[1-9][0-9]{0,3}$' or args->>'minutes' not in ('10','60','360') then perform kv.map_fail('BAD_REQUEST');end if;
   if (args->>'qty')::int>5000 then perform kv.map_fail('BAD_REQUEST');end if;
   if (select count(*) from kv.lots25 where seller=me and status='open')>=5 then perform kv.map_fail('TRADE_LIMIT');end if;
   pay:=ref;q:=(args->>'qty')::int;
   insert into kv.lots25(world,seller,give,qty,ask,price,closes) values(f.world_id,me,pay,q,args->>'ask',price,t+(args->>'minutes')::int*60000) returning * into l;
  else
   select * into l from kv.lots25 where world=f.world_id and id::text=ref and status='open' and closes>t for update;
   if not found or l.seller=me or l.bidder=me or price<l.price+(case when l.bidder is null then 0 else 1 end) then perform kv.map_fail('BID25');end if;
   if l.bidder is not null then perform kv.s4_credit(l.bidder,l.ask,l.price);end if;
   pay:=l.ask;q:=price;
   update kv.lots25 set bidder=me,price=q where id=l.id;
  end if;
  perform kv.s4_pay(me,s,case when pay='wood' then q else 0 end,case when pay='metal' then q else 0 end,case when pay='crystal' then q else 0 end);
  return jsonb_build_object('ok',true,'lot',l.id);
 elsif op='cancel' then
  update kv.lots25 set status='cancelled',closes=t where seller=me and world=f.world_id and id::text=ref and status='open' and bidder is null returning * into l;
  if not found then perform kv.map_fail('BID25');end if;
  perform kv.s4_credit(me,l.give,l.qty);return jsonb_build_object('ok',true);
 end if;
 if f.status<>'idle' or f.until_ms>t or f.hp<=0 or exists(select from kv.s4_rally_members where user_id=me and fleet_no=f.fleet_no) then perform kv.map_fail('FLEET_BUSY');end if;
 if op='fast' then
  if v!~'^[0-9]$' then perform kv.map_fail('BAD_REQUEST');end if;
  n:=v::int;
  if n>0 and (n=f.fleet_no or not exists(select from kv.map_fleets where user_id=me and fleet_no=n and node_id=home and status='idle' and until_ms<=t and hp>0 and kv.map_cargo_sum(cargo)=0) or exists(select from kv.s4_rally_members where user_id=me and fleet_no=n)) then perform kv.map_fail('FLEET_BUSY');end if;
  r:=kv.s7_s4_command(me,f.fleet_no,t,'trade_accept',jsonb_build_object('offer',ref),s,f,a);
  if r->>'ok' is distinct from 'true' then return r;end if;
  update kv.map_fleets set path=(select jsonb_agg(jsonb_set(z,'{ms}',to_jsonb((z->>'ms')::bigint*3/4)) order by i) from jsonb_array_elements(path) with ordinality x(z,i)),until_ms=t+(until_ms-t)*3/4
  where user_id=me and fleet_no=f.fleet_no returning * into other;
  update kv.s4_trade set fast25=true,guard25=nullif(n,0),eta=other.until_ms where id::text=ref and buyer=me;
  if n>0 then update kv.map_fleets set status='trade',started=t,until_ms=other.until_ms,path=other.path,payload=jsonb_build_object('escort',ref) where user_id=me and fleet_no=n;end if;
  return r||jsonb_build_object('duration',other.until_ms-t);
 elsif op='rob' then
  select * into o from kv.s4_trade where world_id=f.world_id and id::text=ref and status='transit' and fast25 and eta>t and loss25=0 for update;
  if not found or me in(o.buyer,o.seller) or o.buyer is null or (s->>'chapter')::int<6 or exists(select from kv.port_guard where owner_id=me and dome>t) then perform kv.map_fail('DENY25');end if;
  select alliance_id into team from kv.map_members where user_id=o.buyer;
  if a=team or kv.s7_friend(a,team,t) or kv.friends25(a,team,t) then perform kv.map_fail('DENY25');end if;
  select * into other from kv.map_fleets where user_id=o.buyer and fleet_no=o.buyer_fleet and status='trade' and payload->>'offer'=ref;
  if not found or kv.s10_range(kv.map_position(f,t),kv.map_position(other,t))>180 then perform kv.map_fail('DENY25');end if;
  select state into es from kv.authority_states where user_id=o.buyer;
  st:=kv.s4_ship(me,f.fleet_no,f.tier,s,kv.tech_extras(me,t));def:=kv.s4_ship(o.buyer,other.fleet_no,other.tier,es,kv.tech_extras(o.buyer,t));
  q:=least(st.cargo-kv.map_cargo_sum(f.cargo),floor(o.give_qty*least(.20,.20*st.attack/greatest(1,def.armor))*case when o.guard25 is null then 1 else .25 end)::int);
  if q<1 then perform kv.map_fail('DENY25');end if;
  update kv.s4_trade set loss25=q where id=o.id;
  update kv.map_fleets set cargo=jsonb_set(cargo,array[o.give_res],to_jsonb(coalesce((cargo->>o.give_res)::int,0)+q)),status='combat',started=t,until_ms=t+30000 where user_id=me and fleet_no=f.fleet_no;
  return jsonb_build_object('ok',true,'loot',q);
 end if;
 perform kv.map_fail('BAD_REQUEST');return '{}';
end $$;
revoke all on function kv.tick25(text,bigint),kv.friends25(uuid,uuid,bigint),kv.board25(uuid,kv.map_fleets,uuid,bigint),kv.market25(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function kv.tick25(text,bigint),kv.friends25(uuid,uuid,bigint),kv.board25(uuid,kv.map_fleets,uuid,bigint),kv.market25(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''raids'',kv.raids23','''market'',kv.board25(p_user,f,(select alliance_id from kv.map_members where user_id=p_user),t),''raids'',kv.raids23');
 if strpos(src,'kv.board25')=0 then raise exception 'live';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'perform kv.s4_trade_tick(home.world_id,t);','perform kv.s4_trade_tick(home.world_id,t);perform kv.tick25(home.world_id,t);');
 src:=replace(src,'action_args:=case p_action when','action_args:=case p_action when ''market'' then array[''op'',''ref'',''value'',''ask'',''qty'',''minutes''] when');
 src:=replace(src,'if p_action=''raid'' then','if p_action=''market'' then res:=kv.market25(p_user,f,a,t,s,p_args); elsif p_action=''raid'' then');
 if strpos(src,'kv.market25')=0 or strpos(src,'kv.tick25')=0 then raise exception 'gateway';end if;execute src;
 src:=pg_get_functiondef('kv.s7_s4_command(uuid,int,bigint,text,jsonb,jsonb,kv.map_fleets,uuid)'::regprocedure);
 src:=replace(src,'if kv.s7_friend(a,(select alliance_id from kv.map_members where user_id=o.seller),t) then','if kv.s7_friend(a,(select alliance_id from kv.map_members where user_id=o.seller),t) or kv.friends25(a,(select alliance_id from kv.map_members where user_id=o.seller),t) then');
 if strpos(src,'kv.friends25')=0 then raise exception 'union';end if;execute src;
 src:=pg_get_functiondef('kv.s4_trade_settle(kv.map_fleets,bigint)'::regprocedure);
 src:=replace(src,'kv.s4_credit(o.buyer,o.give_res,o.give_qty)','kv.s4_credit(o.buyer,o.give_res,o.give_qty-o.loss25)');
 if strpos(src,'o.loss25')=0 then raise exception 'loss';end if;execute src;
 src:=pg_get_functiondef('kv.score22()'::regprocedure);
 src:=replace(src,'when act in (''mission_start''','when act=''market'' and new.request#>>''{args,op}''=''fast'' then 5 when act in (''mission_start''');
 if strpos(src,'''market''')=0 then raise exception 'festival';end if;execute src;
end $patch$;
commit;
