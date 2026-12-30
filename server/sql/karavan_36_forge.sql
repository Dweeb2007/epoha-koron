begin;
alter table kv.s4_captains
 add column sets24 int[] not null default '{0,0,0,0,0,0}',
 add column polish24 int[] not null default '{0,0,0,0,0,0}',
 add column gems24 int[] not null default '{0,0,0,0,0,0}',
 add column relic24 int not null default 0 check(relic24 between 0 and 3);
alter table kv.bag21 add column relics24 int[] not null default '{0,0,0}';

create function kv.bonus24(c kv.s4_captains) returns int[] language plpgsql immutable set search_path='' as $$
declare b int[]:='{0,0,0,0,0}';i int;j int;n int;
begin
 for i in 1..6 loop
  j:=(array[2,3,1,5,4,1])[i];
  b[j]:=b[j]+c.polish24[i]*2;
  if c.gems24[i]>0 then
   j:=c.gems24[i];b[j]:=b[j]+c.gear[i]*2;
  end if;
 end loop;
 for i in 1..3 loop
  n:=cardinality(array_positions(c.sets24,i));
  j:=(array[1,2,4])[i];
  if n>=2 then b[j]:=b[j]+15;end if;
  if n>=4 then b[j]:=b[j]+20;end if;
  if n=6 then b[j]:=b[j]+30;end if;
 end loop;
 if c.relic24>0 then b[c.relic24]:=b[c.relic24]+50;end if;
 return b;
end $$;

create function kv.work24(c kv.s4_captains,s jsonb,op text,i int) returns void language plpgsql set search_path='' as $$
declare n int;u uuid:=c.user_id;available24 int[];
begin
 if op='relic' then
  if i not between 0 and 3 or i=c.relic24 then perform kv.map_fail('CAP_LIMIT');end if;
  select relics24 into available24 from kv.bag21 where kv.bag21.u=c.user_id for update;
  if not found or (i>0 and available24[i]<1) then perform kv.map_fail('NO_RELIC');end if;
  if c.relic24>0 then available24[c.relic24]:=available24[c.relic24]+1;end if;
  if i>0 then available24[i]:=available24[i]-1;end if;
  update kv.bag21 set relics24=available24 where kv.bag21.u=c.user_id;
  c.relic24:=i;
 else
  if i not between 1 and 6 or c.gear[i]<1 then perform kv.map_fail('CAP_LIMIT');end if;
  if op='polish' and c.polish24[i]<2*c.gear[i] then
   n:=c.polish24[i]+1;
   perform kv.s4_pay(u,s,0,25*n,n);
   c.polish24[i]:=n;
  elsif op~'^set[1-3]$' and c.sets24[i]<>right(op,1)::int then
   perform kv.s4_pay(u,s,60,90,2);
   c.sets24[i]:=right(op,1)::int;
  elsif op~'^gem[1-5]$' and c.gems24[i]<>right(op,1)::int then
   perform kv.s4_pay(u,s,0,40,5);
   c.gems24[i]:=right(op,1)::int;
  else perform kv.map_fail('CAP_LIMIT');end if;
 end if;
 update kv.s4_captains set sets24=c.sets24,polish24=c.polish24,gems24=c.gems24,relic24=c.relic24 where user_id=u and id=c.id;
end $$;
revoke all on function kv.work24(kv.s4_captains,jsonb,text,int),kv.bonus24(kv.s4_captains) from public,anon,authenticated;
grant execute on function kv.work24(kv.s4_captains,jsonb,text,int),kv.bonus24(kv.s4_captains) to service_role;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.cap_bonus(kv.s4_captains,kv.s4_captain_catalog)'::regprocedure);
 src:=replace(src,'return array(select v+m*4 from unnest(b) v);','return array(select v+m*4+z from unnest(b,kv.bonus24(c)) as q(v,z));');
 if strpos(src,'kv.bonus24')=0 then raise exception 'bonus';end if;execute src;
 src:=pg_get_functiondef('kv.cap_change(uuid,kv.map_fleets,jsonb,bigint,jsonb)'::regprocedure);
 src:=replace(src,'elsif op=''plan'' then',$x$elsif op in ('polish','relic','set1','set2','set3','gem1','gem2','gem3','gem4','gem5') then
 perform kv.work24(c,s,op,i);
 elsif op='plan' then$x$);
 if strpos(src,'kv.work24')=0 then raise exception 'captain';end if;execute src;
 src:=pg_get_functiondef('kv.bagview21(uuid,bigint)'::regprocedure);
 src:=replace(src,'''stock'',coalesce(b.stock','''relics24'',coalesce(b.relics24,''{0,0,0}''),''stock'',coalesce(b.stock');
 if strpos(src,'relics24')=0 then raise exception 'bag';end if;execute src;
 src:=pg_get_functiondef('kv.raid23(uuid,kv.map_fleets,bigint,jsonb,jsonb)'::regprocedure);
 src:=replace(src,'update kv.party23 set taken=true',$x$
 if boss then
  update kv.bag21 set relics24[1+d%3]=relics24[1+d%3]+1 where u=me;
 end if;
 update kv.party23 set taken=true$x$);
 src:=replace(src,'''prize'',kind23','''relic'',case when boss then 1+d%3 else 0 end,''prize'',kind23');
 if strpos(src,'relics24')=0 then raise exception 'boss';end if;execute src;
end $patch$;
commit;
