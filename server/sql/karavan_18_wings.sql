begin;
create table kv.wings(
 user_id uuid not null,fleet_no int not null,primary key(user_id,fleet_no),
 foreign key(user_id,fleet_no) references kv.map_fleets(user_id,fleet_no) on delete cascade,
 kind text not null default 'guard' check(kind in('guard','jet','gun','bomb','medic')),
 formation text not null default 'ring' check(formation in('ring','line','shield','wedge','arrow','spread')),
 strength int not null default 100 check(strength>=0),damaged int not null default 0 check(damaged>=0),
 shield_until bigint not null default 0,boost_until bigint not null default 0,ready bigint not null default 0,
 shot bigint not null default 0,target text,loss int not null default 0);
alter table kv.wings enable row level security;
revoke all on kv.wings from public,anon,authenticated;
grant select,insert,update on kv.wings to service_role;
create function kv.wing_info(u uuid,n int,s jsonb,tier int) returns jsonb language sql stable set search_path='' as $$
 with stats as (select coalesce((s->'b'->>'academy')::int,1) ac,coalesce((s->'b'->>'hall')::int,1) hall)
 select jsonb_build_object('kind',coalesce(w.kind,'guard'),'form',coalesce(w.formation,'ring'),'count',coalesce(w.strength,100),'damaged',coalesce(w.damaged,0),
 'cap',case when hall>=25 then 20000 when hall>=20 then 10000 when hall>=15 then 5000 when hall>=10 then 2000 when hall>=5 then 500 else 100 end,
 'tier',least(tier,case when ac>=25 then 5 when ac>=18 then 4 when ac>=10 then 3 when ac>=5 then 2 else 1 end),
 'ready',coalesce(w.ready,0),'shield',coalesce(w.shield_until,0),'boost',coalesce(w.boost_until,0),'shot',w.shot,'target',w.target,'loss',w.loss)
 from stats left join kv.wings w on w.user_id=u and w.fleet_no=n
$$;
create function kv.wing_factor(m jsonb,e jsonb,t bigint) returns numeric language sql immutable set search_path='' as $$
 with x as (select m->>'kind' k,e->>'kind' foe,m->>'form' f,e->>'form' ef,
 least(1,(m->>'count')::numeric/100) * (1+ln(greatest(1,(m->>'count')::numeric/100))/5) * (1+.1*(coalesce((m->>'tier')::int,1)-1)) a,
 least(1,coalesce((e->>'count')::numeric,0)/100) b)
 select (1+a*(case k when 'gun' then .23 when 'jet' then .16 when 'bomb' then case when foe='boss' then .55 else .1 end when 'medic' then .04 else .08 end+
 case when (k,foe) in (('jet','gun'),('gun','guard'),('guard','jet')) and b>0 then .30 else 0 end+
 case f when 'wedge' then .15 when 'line' then .10 else 0 end))
 *case when (m->>'boost')::bigint>t then 1.35 else 1 end
 *case when (e->>'shield')::bigint>t then .6 else 1 end
 /(1+b*(case foe when 'guard' then .15 when 'medic' then .12 else 0 end+case ef when 'shield' then .2 when 'ring' then .12 else 0 end)) from x
$$;
create function kv.wing_loss(u uuid,n int,d int,maxhp int,t bigint,enemy text) returns void language plpgsql set search_path='' as $$
declare w kv.wings;q int;
begin
 insert into kv.wings(user_id,fleet_no) values(u,n) on conflict do nothing;
 select * into w from kv.wings where user_id=u and fleet_no=n for update;
 q:=least(w.strength,ceil(w.strength::numeric*greatest(0,d)/greatest(1,maxhp)*case when w.formation='spread' then .55 else .8 end)::int);
 update kv.wings set strength=strength-q,damaged=damaged+floor(q*case when kind='medic' then .95 else .8 end)::int,shot=t,target=enemy,loss=q where user_id=u and fleet_no=n;
end $$;
revoke all on function kv.wing_info(uuid,int,jsonb,int),kv.wing_factor(jsonb,jsonb,bigint),kv.wing_loss(uuid,int,int,int,bigint,text) from public,anon,authenticated;
grant execute on function kv.wing_info(uuid,int,jsonb,int),kv.wing_factor(jsonb,jsonb,bigint),kv.wing_loss(uuid,int,int,int,bigint,text) to service_role;
commit;
