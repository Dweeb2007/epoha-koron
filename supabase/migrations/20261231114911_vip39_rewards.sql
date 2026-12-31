create table kv.vip39(u uuid primary key references auth.users(id) on delete cascade,points int not null default 0 check(points between 0 and 50000),last_day int default -1,streak int default 0,daily int default -1,battle int default -1,chests int default 0);
alter table kv.vip39 enable row level security;
revoke all on kv.vip39 from public,anon,authenticated;
create function kv.steps39() returns int[] language sql immutable set search_path='' as $$ select array[50,150,300,550,900,1400,2100,3000,4200,5800,7900,10600,14000,18300,23700,30500,39100,50000] $$;
create function kv.rank39(n int) returns int language sql immutable set search_path='' as $$select count(*)::int from unnest(kv.steps39()) x where x<=n$$;
create or replace function kv.s5_grant(p_user uuid,r jsonb) returns void language plpgsql set search_path='' as $$
declare k text;n int;v int:=coalesce((select kv.rank39(points) from kv.vip39 where u=p_user),0);
begin
 foreach k in array array['wood','metal','crystal'] loop
 n:=coalesce((r->>k)::int,0);
 if n>0 then perform kv.s4_credit(p_user,k,n+floor(n::numeric*(case when k='crystal' then v/3 else v end)/100)::int);end if;
 end loop;
 n:=coalesce((r->>'xp')::int,0);
 if n>0 then n:=n+floor(n::numeric*(v/2)/100)::int;update kv.authority_states set state=jsonb_set(state,'{xp}',to_jsonb(coalesce((state->>'xp')::int,0)+n)),revision=revision+1,updated_at=clock_timestamp() where user_id=p_user;end if;
end$$;
create function public.vip39(op text default 'status',target int default 0) returns jsonb language plpgsql security definer set search_path='' as $$
declare id39 uuid:=auth.uid();t bigint:=kv.map_ms();d int:=t/86400000;v kv.vip39;lv int;gain int:=0;ch int;loot jsonb:='{}';b jsonb;item record;ready boolean;
begin
 if id39 is null or not kv.allow32(id39) or op is null or op not in ('status','daily','battle','chest') then raise exception 'DENIED';end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||id39::text,0));
 select (state->>'chapter')::int into strict ch from kv.authority_states where user_id=id39;
 insert into kv.vip39(u) values(id39) on conflict do nothing;
 select * into strict v from kv.vip39 where u=id39 for update;
 if v.last_day<d then
 v.streak:=case when v.last_day=d-1 then v.streak+1 else 1 end;
 gain:=least(200,50+25*least(6,v.streak-1));v.last_day:=d;
 end if;
 ready:=v.battle<d and kv.battle21(id39,t);
 if op='battle' and ready and target=d then v.battle:=d;gain:=gain+75;ready:=false;loot:='{"7.1":1}';end if;
 v.points:=least(50000,v.points+gain);lv:=kv.rank39(v.points);
 if op='daily' and v.daily<d and target=d then
 v.daily:=d;loot:=jsonb_build_object('4.1',1+lv/3,'5.1',1+lv/6);
 if lv>=2 then loot:=loot||jsonb_build_object('8.1',1+lv/6);end if;
 if lv>=4 then loot:=loot||jsonb_build_object('9.1',1+lv/8);end if;
 if lv>=6 then loot:=loot||jsonb_build_object('6.1',lv/6);end if;
 if lv>=10 then loot:=loot||jsonb_build_object('7.2',1);end if;
 if lv>=14 then loot:=loot||jsonb_build_object('25.2',1);end if;
 elsif op='chest' and target=v.chests+1 and target<=lv then
 v.chests:=target;loot:=jsonb_build_object('7.'||(1+(target-1)/3),1,'3.1',5*target,'6.1',target);
 end if;
 if loot<>'{}' then
 insert into kv.bag21(u) values(id39) on conflict do nothing;
 select stock into strict b from kv.bag21 where u=id39 for update;
 for item in select * from jsonb_each_text(loot) loop b:=kv.put21(b,split_part(item.key,'.',1)::int,split_part(item.key,'.',2)::int,item.value::int);end loop;
 update kv.bag21 set stock=b where u=id39;
 end if;
 if gain>0 or loot<>'{}' then update kv.vip39 set points=v.points,last_day=v.last_day,streak=v.streak,daily=v.daily,battle=v.battle,chests=v.chests where u=id39;end if;
 return jsonb_build_object('level',lv,'points',v.points,'steps',kv.steps39(),'streak',v.streak,'day',d,'daily',v.daily<d,'battle',ready,'won',v.battle=d,'chests',v.chests,'loot',loot,'gain',gain,'chapter',ch);
end$$;
revoke all on function public.vip39(text,int) from public,anon;
grant execute on function public.vip39(text,int) to authenticated;
notify pgrst,'reload schema';
