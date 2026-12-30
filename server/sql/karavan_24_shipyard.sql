begin;
alter table kv.wings drop constraint wings_kind_check,
 add check(kind in ('guard','jet','gun','bomb','medic','scout','haul','board')),
 add column grade int check(grade between 1 and 5),
 add column light int not null default 0,
 add column reserve int not null default 0,
 add column refill boolean not null default false,
 add column jobs jsonb not null default '[]',
 add column presets jsonb not null default '{}',
 add column reports jsonb not null default '[]';
create function kv.yard_max(s jsonb,r int) returns int language sql immutable set search_path='' as $$
 select least(r,case when a>=25 then 5 when a>=18 then 4 when a>=10 then 3 when a>=5 then 2 else 1 end)
 from (select kv.tech_academy(s) a) q
$$;
create function kv.yard_cap(s jsonb) returns int language sql immutable set search_path='' as $$
 select case when h>=5 then case when a>=25 then 200000 when a>=21 then 50000 when a>=18 then 20000 when a>=15 then 10000 when a>=10 then 5000 else 500 end when h>=4 then 400 when h>=3 then 300 when h>=2 then 200 else 100 end
 from (select kv.tech_academy(s) a,(s->'b'->>'hall')::int h) q
$$;
create or replace function kv.wing_info(u uuid,n int,s jsonb,tier int) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('aux',w.aux,'px',w.px,'py',w.py,'pilot',fl.captain_id,'maneuver',coalesce(w.maneuver,0),'kind',coalesce(w.kind,'guard'),'form',coalesce(w.formation,'ring'),'count',coalesce(w.strength,100),'damaged',coalesce(w.damaged,0),
 'cap',kv.yard_cap(s),'tier',least(w.grade,kv.yard_max(s,tier)),
 'ready',coalesce(w.ready,0),'shield',coalesce(w.shield_until,0),'boost',coalesce(w.boost_until,0),'shot',w.shot,'target',w.target,'loss',w.loss)
 from kv.map_fleets fl left join kv.wings w on w.user_id=fl.user_id and w.fleet_no=fl.fleet_no where fl.user_id=u and fl.fleet_no=n
$$;
create function kv.yard_view(u uuid,n int,s jsonb,r int) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('max',kv.yard_max(s,r),'academy',kv.tech_academy(s),'light',w.light,'reserve',w.reserve,'auto',w.refill,'jobs',w.jobs,'sets',w.presets,'log',w.reports)
 from kv.wings w where w.user_id=u and w.fleet_no=n
$$;
-- Each paid batch produces unassigned hulls fitted to the current formation at embarkation.
create function kv.yard_tick(u uuid,s jsonb,tm bigint) returns void language plpgsql set search_path='' as $$
declare w kv.wings; j jsonb; onboard int; dock boolean; amount int;
begin
 insert into kv.wings(user_id,fleet_no) select u,fleet_no from kv.map_fleets where user_id=u on conflict do nothing;
 for w in select * from kv.wings where user_id=u and (jobs<>'[]' or light>0 or (refill and reserve>0)) order by fleet_no for update loop
  select status='idle' and node_id=home and until_ms<=tm into dock from kv.map_fleets where user_id=u and fleet_no=w.fleet_no;
  while jsonb_array_length(w.jobs)>0 loop
   j:=w.jobs->0;exit when (j->>'end')::bigint>tm;
   amount:=(j->>'qty')::int;
   if j->>'op'='repair' then w.damaged:=w.damaged-amount;end if;
   w.reserve:=w.reserve+amount;w.jobs:=w.jobs-0;
  end loop;
  if dock then
   w.strength:=w.strength+w.light;w.light:=0;
   if w.refill then
    onboard:=least(w.reserve,greatest(0,kv.yard_cap(s)-w.strength-w.damaged));
    w.strength:=w.strength+onboard;w.reserve:=w.reserve-onboard;
   end if;
  end if;
  update kv.wings set strength=w.strength,light=w.light,damaged=w.damaged,jobs=w.jobs,reserve=w.reserve where user_id=u and fleet_no=w.fleet_no and
   (strength,light,damaged,jobs,reserve) is distinct from (w.strength,w.light,w.damaged,w.jobs,w.reserve);
 end loop;
end $$;
create function kv.yard_cmd(u uuid,f kv.map_fleets,s jsonb,tm bigint,op text,v text) returns jsonb language plpgsql set search_path='' as $$
declare w kv.wings; lim int:=kv.yard_cap(s); q int; reserved int; job jsonb; finish bigint; grade int;
begin
 if f.status<>'idle' or f.home<>f.node_id or f.until_ms>tm or exists(select from kv.s4_rally_members where user_id=u and fleet_no=f.fleet_no) then perform kv.map_fail('AT_HOME_REQUIRED');end if;
 select * into strict w from kv.wings where user_id=u and fleet_no=f.fleet_no for update;
 if op in ('build','repair') then
  if v not in ('100','500','1000','5000','10000') or jsonb_array_length(w.jobs)>=3 then perform kv.map_fail('YARD_LIMIT');end if;
  select coalesce(sum((j->>'qty')::int),0) into reserved from jsonb_array_elements(w.jobs) j where j->>'op'=op;
  q:=least(v::int,case when op='build' then 2*lim-w.strength-w.damaged-w.reserve-reserved else w.damaged-reserved end);
  if q<=0 then perform kv.map_fail('YARD_LIMIT');end if;
  perform kv.s4_pay(u,s,case when op='build' then q else 0 end,ceil(q*case when op='build' then .5 when f.captain_id='tikhon' then .10 else .15 end)::int,0);
  finish:=greatest(tm,(w.jobs->-1->>'end')::bigint)+5000+q*case when op='build' then 100 else 50 end;
  w.jobs:=w.jobs||jsonb_build_object('op',op,'qty',q,'end',finish);
 elsif op='auto' and v in ('on','off') then w.refill:=v='on';
 elsif op='load' then
  q:=least(w.reserve,lim-w.strength-w.damaged);
  if q<=0 then perform kv.map_fail('YARD_LIMIT');end if;
  w.strength:=w.strength+q;w.reserve:=w.reserve-q;
 elsif op='grade' and v~'^[1-5]$' and v::int<=kv.yard_max(s,f.tier) then w.grade:=v::int;
 elsif op='save' and v in ('1','2','3') then
  w.presets:=jsonb_set(w.presets,array[v],jsonb_build_object('kind',w.kind,'aux',w.aux,'form',w.formation,'tier',least(w.grade,kv.yard_max(s,f.tier))));
 elsif op='use' and v in ('1','2','3') and w.presets?v then
  job:=w.presets->v;w.kind:=job->>'kind';w.aux:=job->>'aux';w.formation:=job->>'form';w.grade:=least((job->>'tier')::int,kv.yard_max(s,f.tier));
 else perform kv.map_fail('YARD_LIMIT');end if;
 update kv.wings set kind=w.kind,aux=w.aux,formation=w.formation,grade=w.grade,refill=w.refill,presets=w.presets,jobs=w.jobs,reserve=w.reserve,strength=w.strength where user_id=u and fleet_no=f.fleet_no;
 return jsonb_build_object('ok',true,'code','WING_OK');
end $$;
create function kv.yard_hit(u uuid,n int,d int,maxhp int,t bigint,enemy text,mode text,dealt int) returns void language plpgsql set search_path='' as $$
declare w kv.wings;q int; mild int; lost int; entry jsonb;
begin
 insert into kv.wings(user_id,fleet_no) values(u,n) on conflict do nothing;
 select * into w from kv.wings where user_id=u and fleet_no=n for update;
 q:=least(w.strength,ceil(w.strength::numeric*greatest(0,d)/greatest(1,maxhp)*case when w.formation='spread' then .55 else .8 end)::int);
 lost:=case when mode in ('siege','pvp','intercept') then floor(q*case when w.kind='medic' and w.aux is null then .05 when w.kind='medic' or w.aux='medic' then .125 else .20 end) else 0 end;
 mild:=floor(q*case when w.kind='medic' then .65 when w.aux='medic' then .55 else .40 end);
 entry:=jsonb_build_object('ts',t,'mode',mode,'enemy',enemy,'out',dealt,'hp',d,'before',w.strength,'after',w.strength-q,'light',mild,'heavy',q-mild-lost,'lost',lost,'kind',w.kind,'aux',w.aux,'form',w.formation);
 update kv.wings set strength=strength-q,damaged=damaged+q-mild-lost,light=light+mild,shot=t,target=enemy,loss=q,reports=(jsonb_build_array(entry)||reports)-20 where user_id=u and fleet_no=n;
end $$;
create or replace function kv.wing_loss(u uuid,n int,d int,maxhp int,t bigint,enemy text) returns void language sql set search_path='' as $$
 select kv.yard_hit(u,n,d,maxhp,t,enemy,'pve',0)
$$;
do $acl$
declare fn regprocedure;
begin
 for fn in select oid::regprocedure from pg_proc where pronamespace='kv'::regnamespace and proname in ('yard_max','yard_cap','yard_hit','yard_cmd','yard_view','yard_tick') loop
  execute format('revoke all on function %s from public,anon,authenticated',fn);
  execute format('grant execute on function %s to service_role',fn);
 end loop;
end $acl$;
-- Preserve existing world locks, receipts and anti-replay checks in the gateway.
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.part_factor(jsonb,jsonb,bigint)'::regprocedure);
 src:=replace(src,'when ''gun'' then .23',$a$when 'board' then case when foe in ('haul','gun','medic') then .48 else .21 end when 'scout' then .09 when 'haul' then .03 when 'gun' then .23$a$);
 src:=replace(src,'when ''guard'' then .15',$a$when 'scout' then .08 when 'guard' then .15+.025*(coalesce((e->>'tier')::int,1)-1)$a$);
 if strpos(src,'board')=0 then raise exception 'factor';end if;execute src;
 src:=pg_get_functiondef('kv.s4_ship(uuid,int,int,jsonb,jsonb)'::regprocedure);
 src:=replace(src,'declare b int[];', 'declare esc kv.wings; rank12 int; share12 numeric; b int[];');
 src:=replace(src,'-- Helper skills',$a$
 select * into esc from kv.wings where user_id=p_user and fleet_no=p_fleet;
 if found and esc.strength>0 then
  rank12:=least(esc.grade,kv.yard_max(s,p_tier));
  share12:=least(esc.strength,100)/100.0*case when esc.aux is null then 1 else .5 end;
  if 'haul' in (esc.kind,esc.aux) then st.cargo:=round(st.cargo*(1+share12*(.2+.06*rank12)));end if;
  if 'jet' in (esc.kind,esc.aux) then st.speed:=round(st.speed*(1+share12*(.05+.03*rank12)));end if;
 end if;
 -- Helper skills$a$);
 if strpos(src,'rank12:=')=0 then raise exception 'ship';end if;execute src;
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,$a$'vision',jsonb_build_object$a$,$b$'yard',kv.yard_view(p_user,p_fleet,s,f.tier),'vision',jsonb_build_object$b$);
 src:=replace(src,'home_sight:=sight+', $a$
 sight:=sight+coalesce((select round((15+5*least(grade,kv.yard_max(s,f.tier)))*least(strength,100)/100.0*(case when aux is null then 1 else .5 end)) from kv.wings where user_id=p_user and fleet_no=p_fleet and 'scout' in(kind,aux)),0);
 home_sight:=sight+$a$);
 if strpos(src,'yard_view')=0 or strpos(src,'''scout'' in(kind')=0 then raise exception 'view';end if;execute src;
 src:=pg_get_functiondef('kv.s10_cmd(uuid,kv.map_fleets,uuid,bigint,jsonb,text,jsonb)'::regprocedure);
 src:=replace(src,'kv.wing_loss(me,fl.fleet_no,ret,ship.hp,tm,enemy.home)','kv.yard_hit(me,fl.fleet_no,ret,ship.hp,tm,enemy.home,''intercept'',hit)');
 src:=replace(src,'kv.wing_loss(enemy.user_id,enemy.fleet_no,hit,estat.hp,tm,fl.home)','kv.yard_hit(enemy.user_id,enemy.fleet_no,hit,estat.hp,tm,fl.home,''intercept'',ret)');
 if strpos(src,'wing_loss')>0 then raise exception 'intercept';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'select * into flagship from','perform kv.yard_tick(p_user,s,t); select * into flagship from');
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'yard' then array['op','value'] when$a$);
 src:=replace(src,$a$if p_action='captain_train' then$a$,$b$if p_action in ('yard','wing_fix','wing_build') then
  res:=kv.yard_cmd(p_user,f,s,t,case p_action when 'wing_fix' then 'repair' when 'wing_build' then 'build' else p_args->>'op' end,coalesce(p_args->>'value','100'));
  perform kv.yard_tick(p_user,s,t);
 elsif p_action='captain_train' then$b$);
 src:=replace(src,'''bomb'',''medic'')','''bomb'',''medic'',''scout'',''haul'',''board'')');
 src:=replace(src,'kv.wing_loss(p_user,p_fleet,f.hp-hp,st.hp,t,f.node_id);perform kv.s4_captain_xp','kv.yard_hit(p_user,p_fleet,f.hp-hp,st.hp,t,f.node_id,target.kind,hit);perform kv.s4_captain_xp');
 src:=replace(src,'kv.wing_loss(p_user,p_fleet,f.hp-hp,st.hp,t,f.node_id);','kv.yard_hit(p_user,p_fleet,f.hp-hp,st.hp,t,f.node_id,''siege'',dmg);');
 src:=replace(src,'kv.wing_loss(p_user,p_fleet,f.hp-hp,st.hp,t,other.home)','kv.yard_hit(p_user,p_fleet,f.hp-hp,st.hp,t,other.home,''pvp'',other.hp-ehp)');
 src:=replace(src,'kv.wing_loss(other.user_id,other.fleet_no,other.hp-ehp,ost.hp,t,f.home)','kv.yard_hit(other.user_id,other.fleet_no,other.hp-ehp,ost.hp,t,f.home,''pvp'',f.hp-hp)');
 if strpos(src,'wing_loss')>0 or strpos(src,'yard_cmd')=0 or strpos(src,'target.kind,hit')=0 or strpos(src,'yard_tick(p_user,s,t); select')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
