begin;
create table kv.bag21(
 u uuid primary key references auth.users on delete cascade, stock jsonb not null default '{}', buffs jsonb not null default '{}',
 day_no bigint not null default -1,plans int not null default 0 check(plans between 0 and 100),battle bigint default -1
);
alter table kv.bag21 enable row level security;
revoke all on kv.bag21 from public,anon,authenticated;
grant select,insert,update on kv.bag21 to service_role;
create function kv.put21(b jsonb,k int,r int,q int) returns jsonb language plpgsql immutable set search_path='' as $$
declare key text:=k||'.'||r;n int:=coalesce((b->>key)::int,0)+q;
begin
 if k not between 1 and 25 or r not between 1 and 6 or n<0 then perform kv.map_fail('EMPTY21');end if;
 if n=0 then return b-key;end if;
 return jsonb_set(b,array[key],to_jsonb(n));
end $$;
create function kv.battle21(me uuid,t bigint) returns boolean language sql stable set search_path='' as $$
 select exists(select from kv.s9_log where src=me and tm>=t/86400000*86400000 and kind in('attack','attack_player','siege','intercept') and (detail->>'damage')::bigint>0)
$$;
create function kv.bagview21(me uuid,t bigint) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('stock',coalesce(b.stock,'{}'),'buffs',coalesce(b.buffs,'{}'),'plans',coalesce(b.plans,0),'new',coalesce(b.day_no,-1)=-1,'daily',coalesce(b.day_no,-1)<t/86400000,'battle',coalesce(b.battle,-1)<t/86400000 and kv.battle21(me,t),'waiting',(select jsonb_object_agg(resource,amount) from kv.s4_trade_credit where user_id=me and amount>0))
 from (values(me)) v(id) left join kv.bag21 b on b.u=v.id
$$;
create function kv.use21(me uuid,f kv.map_fleets,team uuid,t bigint,s jsonb,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare b kv.bag21;op text:=args->>'op';target text:=args->>'target';k int;r int;q int;m int;v int;n int;w int:=0;iron int:=0;gem int:=0;key text;path text[];due bigint;cut bigint;prev jsonb;drops jsonb:='{}';j jsonb;g kv.port_guard;result jsonb:='{}';st kv.map_ship_stats;item int;rank int;
begin
 insert into kv.bag21(u) values(me) on conflict do nothing;
 select * into b from kv.bag21 where u=me for update;
 if op='daily' and b.day_no<t/86400000 then
  if b.day_no=-1 then
   for n in 1..25 loop b.stock:=kv.put21(b.stock,n,1,case when n in(5,6,7,8,9,10,20) then 3 else 1 end);end loop;
  end if;
  b.day_no:=t/86400000;
  b.stock:=kv.put21(kv.put21(kv.put21(b.stock,5,1,2),25,1,1),6,1,1);
 elsif op='battle' and b.battle<t/86400000 and kv.battle21(me,t) then
  b.battle:=t/86400000;b.stock:=kv.put21(b.stock,7,2,1);
 elsif op in('use','merge') then
  if args->>'kind'!~'^([1-9]|1[0-9]|2[0-5])$' or args->>'rank'!~'^[1-6]$' or args->>'qty'!~'^([1-9]|[1-4][0-9]|50)$' then perform kv.map_fail('BAD_REQUEST');end if;
  k:=(args->>'kind')::int;r:=(args->>'rank')::int;q:=(args->>'qty')::int;
  m:=(array[1,2,4,8,16,32])[r];v:=m*q;
  if op='merge' then
   if r=6 then perform kv.map_fail('LIMIT21');end if;
   b.stock:=kv.put21(kv.put21(b.stock,k,r,-3*q),k,r+1,q);
  else
   b.stock:=kv.put21(b.stock,k,r,-q);
   if k in(1,4) then w:=100*v;end if;
   if k in(2,4) then iron:=60*v;end if;
   if k=3 then gem:=v;end if;
   if k between 5 and 7 then
    for n in 1..q loop
     item:=case k when 5 then (array[1,2,4,8,9,10,11,12])[1+floor(random()*8)::int] when 6 then (array[17,18,19,24])[1+floor(random()*4)::int] else (array[3,13,14,15,16,20,21,22,23])[1+floor(random()*9)::int] end;
     rank:=least(6,r+case when random()<.10 then 1 else 0 end);
     b.stock:=kv.put21(b.stock,item,rank,1);drops:=kv.put21(drops,item,rank,1);
    end loop;
   elsif k in(8,9,11,12) then
    path:=case k when 8 then array['job','end'] when 9 then array['techJob','end'] when 11 then array['ship','upg','end'] else array['cj','end'] end;
    due:=(s#>>path)::bigint;
    if due is null or due<=t or (k=8 and s#>>'{job,k}'<>'build') then perform kv.map_fail('TIMER21');end if;
    if (q-1)*m*60000>=due-t then perform kv.map_fail('EXCESS21');end if;
    cut:=least(due-t,v*60000);
    update kv.authority_states set state=jsonb_set(s,path,to_jsonb(due-cut)),revision=revision+1,updated_at=clock_timestamp() where user_id=me;
    result:=jsonb_build_object('saved',cut);
   elsif k=10 then
    select jobs into j from kv.wings where user_id=me and fleet_no=f.fleet_no for update;
    due:=(j->0->>'end')::bigint;
    if j->0->>'op' is distinct from 'repair' or due<=t then perform kv.map_fail('TIMER21');end if;
    if (q-1)*m*10000>=due-t then perform kv.map_fail('EXCESS21');end if;
    cut:=least(due-t,v*10000);
    update kv.wings set jobs=(select jsonb_agg(jsonb_set(x,array['end'],to_jsonb((x->>'end')::bigint-cut)) order by ord) from jsonb_array_elements(j) with ordinality a(x,ord)) where user_id=me and fleet_no=f.fleet_no;
    perform kv.yard_tick(me,s,t);result:=jsonb_build_object('saved',cut);
   elsif k between 13 and 16 then
    due:=greatest(t,coalesce((b.buffs->>k::text)::bigint,0))+v*300000::bigint;
    if due>t+86400000 then perform kv.map_fail('LIMIT21');end if;
    b.buffs:=jsonb_set(b.buffs,array[k::text],to_jsonb(due));
   elsif k in(17,18,19,24) then
    update kv.s4_captains set shards=shards+case when k=17 then v else 0 end,books=books+case when k=18 then v else 0 end,plans=plans+case when k=19 then v else 0 end,xp=least(177000,xp+case when k=24 then 100*v else 0 end)
    where user_id=me and id=target and (k<>17 or stars<6) and (k<>24 or xp+100*m*(q-1)<177000);
    if not found then perform kv.map_fail('CAP_LIMIT');end if;
   elsif k=20 then
    if b.plans+v>100 then perform kv.map_fail('LIMIT21');end if;b.plans:=b.plans+v;
   elsif k=21 then
    if q<>1 or (s->>'chapter')::int<6 then perform kv.map_fail('LIMIT21');end if;
    insert into kv.port_guard(owner_id) values(me) on conflict do nothing;
    select * into g from kv.port_guard where owner_id=me for update;
    if greatest(g.dome,g.fire,g.grace,g.next_dome)>t or exists(select from kv.map_fleets where user_id=me and (status<>'idle' or node_id<>home or until_ms>t)) then perform kv.map_fail('DOME_HOME');end if;
    update kv.port_guard set dome=t+(array[3,4,6,8,12,18])[r]*3600000::bigint,next_dome=t+86400000 where owner_id=me;
   elsif k=22 then
    if q<>1 then perform kv.map_fail('LIMIT21');end if;
    update kv.s10_ports set moved=0 where u=me;
    result:=kv.s10_cmd(me,f,team,t,s,'relocate',jsonb_build_object('node',target));
    if result->>'ok' is distinct from 'true' then perform kv.map_fail('MOVE_UNSAFE');end if;
    update kv.s10_ports set moved=t-(array[0,2,4,8,12,24])[r]*3600000::bigint where u=me;
   elsif k=23 then
    st:=kv.s4_ship(me,f.fleet_no,f.tier,s,kv.tech_extras(me,t));
    if f.status<>'idle' or f.home<>f.node_id or f.until_ms>t or f.hp+(q-1)*100*m>=st.hp then perform kv.map_fail('HEAL21');end if;
    update kv.map_fleets set hp=least(st.hp,hp+100*v) where user_id=me and fleet_no=f.fleet_no;
   elsif k=25 then
    if target!~'^([1-9]|1[0-9]|2[0-4])$' then perform kv.map_fail('BAD_TARGET');end if;
    b.stock:=kv.put21(b.stock,target::int,r,q);drops:=kv.put21(drops,target::int,r,q);
   end if;
   if w>0 then perform kv.s4_credit(me,'wood',w);end if;
   if iron>0 then perform kv.s4_credit(me,'metal',iron);end if;
   if gem>0 then perform kv.s4_credit(me,'crystal',gem);end if;
  end if;
 else perform kv.map_fail('SKY_USED');end if;
 update kv.bag21 set stock=b.stock,buffs=b.buffs,plans=b.plans,day_no=b.day_no,battle=b.battle where u=me;
 return result||jsonb_build_object('ok',true,'drops',drops);
end $$;
revoke all on function kv.put21(jsonb,int,int,int),kv.battle21(uuid,bigint),kv.bagview21(uuid,bigint),kv.use21(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function kv.put21(jsonb,int,int,int),kv.battle21(uuid,bigint),kv.bagview21(uuid,bigint),kv.use21(uuid,kv.map_fleets,uuid,bigint,jsonb,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s4_ship(uuid,int,int,jsonb,jsonb)'::regprocedure);
 src:=replace(src,'declare realm record;', 'declare bag kv.bag21;now21 bigint:=kv.map_ms();realm record;');
 src:=replace(src,'-- Helper skills',$x$
 select * into bag from kv.bag21 where u=p_user;
 if found then
 st.attack:=round(st.attack*(100+bag.plans/10+case when (bag.buffs->>'13')::bigint>now21 then 10 else 0 end)/100.0);
 st.armor:=round(st.armor*(100+case when (bag.buffs->>'14')::bigint>now21 then 10 else 0 end)/100.0);
 st.speed:=round(st.speed*(100+case when (bag.buffs->>'15')::bigint>now21 then 10 else 0 end)/100.0);
 st.cargo:=round(st.cargo*(100+case when (bag.buffs->>'16')::bigint>now21 then 10 else 0 end)/100.0);
 end if;
 -- Helper skills$x$);
 if strpos(src,'bag.plans')=0 or strpos(src,'bag kv.bag21')=0 then raise exception 'ship';end if;execute src;
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''radio20'',kv.extra20','''bag'',kv.bagview21(p_user,t),''radio20'',kv.extra20');
 if strpos(src,'bagview21')=0 then raise exception 'live';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'inventory' then array['op','kind','rank','qty','target'] when$a$);
 src:=replace(src,'if p_action=''radio'' then','if p_action=''inventory'' then res:=kv.use21(p_user,f,a,t,s,p_args); elsif p_action=''radio'' then');
 src:=replace(src,'''attack_player'',''siege'',''intercept'') and exists(select from kv.port_guard','''attack_player'',''siege'',''intercept'',''broadside'') and exists(select from kv.port_guard');
 if strpos(src,'kv.use21')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
