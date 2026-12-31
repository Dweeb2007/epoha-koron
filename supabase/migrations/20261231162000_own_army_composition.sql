-- Reveal aggregate class counts only to the authenticated owner of the march.
-- Existing permissions, authentication, movement, battle and economy are unchanged.
CREATE OR REPLACE FUNCTION public.world35(payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 u uuid:=auth.uid(); act text:=coalesce(payload->>'op','view'); t bigint;
 l kv.lord35; lead35 kv.lord35; pos kv.slot35; z int; cl int; nick35 text; lev int;
 msg text; code text:=lower(trim(coalesce(payload->>'code',''))); price int;
 result35 jsonb; inv35 text; sid int; partial35 boolean; started35 bigint;
begin
 if u is null or not kv.allow32(u) then raise exception 'Войдите в игру или дождитесь окончания обслуживания.'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>2500 then raise exception 'Некорректный приказ.';end if;
 select left(coalesce(nullif(trim(s.state->>'name'),''),'Правитель'),30),
 greatest(1,least(25,(s.state#>>'{b,hall}')::int)) into nick35,lev from kv.authority_states s where s.user_id=u;
 if not found then raise exception 'Сначала создайте город.'; end if;
 perform pg_advisory_xact_lock(350035);
 t:=kv.map_ms(); select started into started35 from kv.epoch35;
 perform kv.resolve35(t);
 select * into l from kv.lord35 where uid=u;
 if code<>'' and act in ('enter','accept','view') then
  select * into lead35 from kv.lord35 where invite=code and team=id;
  if not found then raise exception 'Приглашение недействительно.';end if;
 end if;
 if act='enter' or act='accept' then
  if act='enter' and l.id is not null then raise exception 'Город уже основан.';end if;
  cl:=coalesce((payload->>'clan')::int,1);
  if cl not between 1 and 8 then raise exception 'Выберите клан от 1 до 8.';end if;
  if act='accept' then
   if l.id is null or lead35.id is null or lead35.id=l.team or l.team<>l.id
    or exists(select from kv.lord35 where team=l.team and id<>l.id)
    or exists(select from kv.march35 where pid=l.id or target=-l.id)
    or exists(select from kv.site35 where owner=l.team) then
    raise exception 'Присоединиться может одиночный город без владений и активных походов.';end if;
  end if;
  z:=coalesce(lead35.land,(payload->>'land')::int);
  if z is null or z not in (3,2,0,1,5,6,7,8) then raise exception 'Выберите одну из восьми стран.';end if;
  if lead35.id is not null and (select count(*) from kv.lord35 where team=lead35.id and clan=cl)>=100 then raise exception 'Клан заполнен. Выберите другой.';end if;
  if l.land=z then pos.x:=l.x;pos.y:=l.y;
  else
   select a.* into pos from kv.slot35 a where a.land=z and not exists(select from kv.lord35 b where b.x=a.x and b.y=a.y)
    order by case when lead35.id is null then a.id else (a.x-lead35.x)^2+(a.y-lead35.y)^2 end,a.id limit 1;
   if not found then raise exception 'В этой стране нет свободных участков.'; end if;
  end if;
  if act='enter' then
   insert into kv.lord35(uid,nick,level,land,x,y,team,clan,seen,shield)
   values(u,nick35,lev,z,pos.x,pos.y,coalesce(lead35.id,0),cl,t,t+300000) returning id into sid;
   update kv.lord35 set team=id where id=sid and team=0;
  else
   update kv.lord35 set team=lead35.id,land=z,x=pos.x,y=pos.y,clan=cl where uid=u;
  end if;
  select * into strict l from kv.lord35 where uid=u;
  insert into kv.log35 values(l.id,t,'Город вступил в кампанию. Клан '||cl||' · Альянс '||l.team||'.');
 elsif act<>'view' then
  if l.id is null then raise exception 'Сначала выберите страну.';end if;
  if t-l.last_action<300 then raise exception 'Дождитесь подтверждения прошлого приказа.';end if;
  update kv.lord35 set last_action=t where uid=u;
  if act='heal' then
   if l.wounded=0 then raise exception 'Все в строю.';end if;
   price:=(l.wounded+99)/100;
   if l.grain<price then raise exception 'Не хватает зерна.';end if;
   update kv.lord35 set stock=array(select l.stock[i]+l.infirmary[i] from generate_series(1,20) i order by i),
    infirmary=array_fill(0,array[20]),wounded=0,grain=grain-price where uid=u;
   insert into kv.log35 values(l.id,t,'В строй вернулось '||l.wounded||'. Потрачено зерна — '||price||'.');
  elsif act='chat' then
   msg:=btrim(regexp_replace(payload->>'body','[[:cntrl:]]+',' ','g'));
   if msg is null or length(msg) not between 1 and 180 or t-l.last_chat<1200 then raise exception 'Сообщение от 1 до 180 символов. Подождите две секунды.';end if;
   update kv.lord35 set last_chat=t where uid=u;
   insert into kv.chat35(team,pid,at_ms,body) values(l.team,l.id,t,msg);
   delete from kv.chat35 where team=l.team and id<(select id from kv.chat35 where team=l.team order by id desc offset 99 limit 1);
  elsif act='upgrade' then
   if l.level>=25 or l.timber<500*l.level or l.gold<200*l.level or l.stone<350*l.level or l.metal<150*l.level then raise exception 'Проверьте уровень и стоимость улучшения.';end if;
   update kv.lord35 set level=level+1,timber=timber-500*l.level,gold=gold-200*l.level,stone=stone-350*l.level,metal=metal-150*l.level where uid=u;
  elsif act='rotate' and l.team=l.id then
   update kv.lord35 set invite=replace(gen_random_uuid()::text,'-','') where uid=u;
  elsif act in ('attack','capture','aid','gather','move','rally','join','back','stop') then
   perform kv.turn35(l.id,payload,t);
  else raise exception 'Приказ не распознан.';end if;
 end if;
 if l.id is not null then
  if t-l.seen>=10000 or l.nick<>nick35 then update kv.lord35 set seen=t,nick=nick35 where uid=u; end if;
  select * into l from kv.lord35 where uid=u;
  select invite into inv35 from kv.lord35 where id=l.team and team=id;
 end if;
 partial35:=coalesce(payload->>'delta','')='1' and act='view' and l.id is not null;
 result35:=jsonb_build_object(
 'now',t,'season',kv.season35(t),'epoch',started35,'me',l.id,'invite',inv35,
 'host',case when lead35.id is not null then jsonb_build_object('team',lead35.id,'nick',lead35.nick,'land',lead35.land) end,
 'self',case when l.id is not null then to_jsonb(l)-'uid'-'invite'-'last_action'-'last_chat'-'infirmary' end,
 'sites',case when not partial35 then (select jsonb_agg(to_jsonb(s) order by s.id) from kv.site35 s) end,
 'delta',case when partial35 then (select coalesce(jsonb_agg(jsonb_build_array(s.id,s.owner,s.hp,s.until_ms)),'[]'::jsonb) from kv.site35 s where owner<>0 or hp<>maxhp or until_ms>0) end,
 'players',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'nick',p.nick,'level',p.level,'x',p.x,'y',p.y,'team',p.team,'clan',p.clan,'land',p.land,'seen',p.seen,'shield',p.shield) order by p.id),'[]'::jsonb) from kv.lord35 p where l.id is not null),
 'marches',(select coalesce(jsonb_agg((to_jsonb(m)-'q'-'power')||jsonb_build_object('count',(select sum(v) from unnest(m.q) v),
 'kind',(select (i-1)/5 from generate_series(1,20) i group by (i-1)/5 order by sum(m.q[i]) desc,(i-1)/5 limit 1),
 'composition',case when m.pid=l.id then
   (select jsonb_agg(c.total order by c.cls) from
      (select (i-1)/5 as cls,sum(m.q[i]) as total from generate_series(1,20) i group by (i-1)/5) c)
   else null end) order by m.id),'[]'::jsonb) from kv.march35 m where l.id is not null),
 'log',(select coalesce(jsonb_agg(to_jsonb(h)),'[]'::jsonb) from (select at_ms,body from kv.log35 where pid=l.id order by at_ms desc limit 24) h),
 'chat',(select coalesce(jsonb_agg(to_jsonb(d) order by id),'[]'::jsonb) from (select c.id,c.pid,p.nick,c.body,c.at_ms from kv.chat35 c join kv.lord35 p on c.pid=p.id where c.team=l.team order by c.id desc limit 40) d));
 return result35;
end $function$;

