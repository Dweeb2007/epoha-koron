begin;
create table kv.race22(
 u uuid references auth.users on delete cascade, wk int, team uuid, banner text,
 pts int default 0, shared int default 0, primary key(u,wk)
);
create index race22_week on kv.race22(wk,pts desc);
create table kv.day22(
 u uuid references auth.users on delete cascade, dy int,
 counts int[] default '{0,0,0,0,0}', pts int default 0, taken text[] default '{}',primary key(u,dy)
);
alter table kv.day22 enable row level security;
alter table kv.race22 enable row level security;
revoke all on kv.day22,kv.race22 from public,anon,authenticated;
grant select,insert,update on kv.day22,kv.race22 to service_role;

create function kv.score22() returns trigger language plpgsql set search_path='' as $$
declare
 d int:=kv.map_ms()/86400000; w int:=d-(d+3)%7; i int; gain int;
 act text:=new.request->>'action'; g uuid; tag22 text;
begin
 if new.result->>'ok' is distinct from 'true' then return new;end if;
 i:=case
 when act='move' then 1
 when act='gather' then 2
 when act in ('attack','attack_player','intercept','siege','broadside') and coalesce((new.result->>'damage')::numeric,0)>0 then 3
 when act='inventory' and new.request#>>'{args,op}'='use' then 4
 when act in ('mission_start','alliance_donate','trade_accept') then 5 end;
 if i is null then return new;end if;
 gain:=(array[2,6,8,3,10])[i]*case when d%5+1=i then 2 else 1 end;
 insert into kv.day22(u,dy) values(new.user_id,d) on conflict do nothing;
 update kv.day22 set counts[i]=counts[i]+1,pts=pts+gain where u=new.user_id and dy=d and counts[i]<5;
 if not found then return new;end if;
 select m.alliance_id,a.tag into g,tag22 from kv.map_members m join kv.map_alliances a on a.id=m.alliance_id where user_id=new.user_id;
 insert into kv.race22 as r(u,wk,team,banner,pts,shared)
 values(new.user_id,w,g,tag22,gain,case when g is null then 0 else gain end)
 on conflict(u,wk) do update set pts=r.pts+gain,team=coalesce(r.team,g),banner=coalesce(r.banner,tag22),
 shared=r.shared+case when coalesce(r.team,g)=g then gain else 0 end;
 return new;
end $$;
create trigger award22 after insert on kv.map_receipts for each row execute function kv.score22();

create function kv.today22(me uuid,t bigint) returns jsonb language sql stable set search_path='' as $$
 with stamp as(select (t/86400000)::int d), period as(select d,d-(d+3)%7 w from stamp)
 select jsonb_build_object('day',d,'week',w,'counts',coalesce(b.counts,'{0,0,0,0,0}'),'points',coalesce(b.pts,0),
 'taken',coalesce(b.taken,'{}'),'weekPoints',coalesce(r.pts,0),'banner',r.banner,'shared',coalesce(r.shared,0),
 'calendar',array(select dy-w from kv.day22 where u=me and dy between w and d and 'login'=any(taken) order by dy),
 'prizes',coalesce((select taken from kv.day22 where u=me and dy=w-1),'{}'))
 from period left join kv.day22 b on b.u=me and b.dy=d left join kv.race22 r on r.u=me and r.wk=w
$$;
create function kv.ranks22(me uuid,w int,teams boolean) returns jsonb language sql stable set search_path='' as $$
 with scores as(
 select case when teams then team else u end id,sum(case when teams then shared else pts end) score,
 bool_or(u=me and (not teams or shared>0)) mine,max(banner) tag
 from kv.race22 where wk=w and (not teams or shared>0) group by 1
 ), ranked as(select *,rank() over(order by score desc) pos from scores),
 best as(select * from ranked order by score desc,id limit 10)
 select jsonb_build_object('rank',(select pos from ranked where mine),'score',(select score from ranked where mine),
 'top',coalesce((select jsonb_agg(jsonb_build_object('rank',pos,'name',case when teams then tag else left(s.state->>'name',24) end,'score',score,'mine',mine) order by pos,id)
 from best left join kv.authority_states s on not teams and s.user_id=id),'[]'))
$$;
create function kv.prize22(me uuid,t bigint,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare
 d int:=t/86400000;w int:=d-(d+3)%7;code text:=args->>'op';i int; k int; r int:=1; slot int:=d;place int; b kv.day22;
begin
 if args->>'day' is distinct from d::text then perform kv.map_fail('EXPIRED22');end if;
 if code='board' then
 return jsonb_build_object('ok',true,'boards',jsonb_build_array(kv.ranks22(me,w,false),kv.ranks22(me,w,true),kv.ranks22(me,w-7,false),kv.ranks22(me,w-7,true)));
 end if;
 if code in ('solo','team') then slot:=w-1; end if;
 insert into kv.day22(u,dy) values(me,slot) on conflict do nothing;
 select * into b from kv.day22 where u=me and dy=slot for update;
 if code=any(b.taken) then perform kv.map_fail('SKY_USED');end if;
 if code='login' then
 k:=(array[5,8,6,4,7,25,7])[d-w+1];r:=1+(d-w)/3;
 elsif code~'^q[1-5]$' then
 i:=right(code,1)::int;
 if b.counts[i]<(array[2,1,1,1,1])[i] then perform kv.map_fail('GOAL22');end if;
 k:=(array[8,4,7,5,6])[i];
 elsif code='event' and b.pts>=20 then k:=25;r:=2;
 elsif code in ('solo','team') then
 place:=(kv.ranks22(me,w-7,code='team')->>'rank')::int;
 if place is null then perform kv.map_fail('GOAL22');end if;
 k:=case when code='solo' then 7 else 6 end;
 r:=case when place=1 then 5 when place<=3 then 4 when place<=10 then 3 else 2 end;
 else perform kv.map_fail('GOAL22');end if;
 update kv.day22 set taken=array_append(taken,code) where u=me and dy=slot;
 insert into kv.bag21 as bag(u,stock) values(me,kv.put21('{}',k,r,1))
 on conflict(u) do update set stock=kv.put21(bag.stock,k,r,1);
 return jsonb_build_object('ok',true,'prize',k||'.'||r);
end $$;
revoke all on function kv.score22(),kv.today22(uuid,bigint),kv.ranks22(uuid,int,boolean),kv.prize22(uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function kv.score22(),kv.today22(uuid,bigint),kv.ranks22(uuid,int,boolean),kv.prize22(uuid,bigint,jsonb) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''bag'',kv.bagview21','''festival'',kv.today22(p_user,t),''bag'',kv.bagview21');
 if strpos(src,'kv.today22')=0 then raise exception 'live';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when','action_args:=case p_action when ''festival'' then array[''op'',''day''] when');
 src:=replace(src,'if p_action=''inventory'' then','if p_action=''festival'' then res:=kv.prize22(p_user,t,p_args); elsif p_action=''inventory'' then');
 if strpos(src,'kv.prize22')=0 then raise exception 'gateway';end if;execute src;
end $patch$;
commit;
