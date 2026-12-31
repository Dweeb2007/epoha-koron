-- Expand the existing Earth campaign without resetting player balances or armies.
select pg_advisory_xact_lock(350035);
alter table kv.lord35
 add column if not exists stone bigint not null default 5000 check (stone>=0),
 add column if not exists metal bigint not null default 3000 check (metal>=0);
-- Use signed server coordinates. Never overlap a settled or reserved town plot.
do $nodes$
declare country record; kind text; ordinal int; pos record; cnt int;
begin
 for country in select land,x,y from kv.site35 where type='capital' order by land loop
  foreach kind in array array['stone','metal'] loop
   select count(*) into cnt from kv.site35 where land=country.land and type=kind;
   for ordinal in cnt+1..2 loop
    select v.x,v.y into pos
    from (select country.x+dx as x,country.y+dy as y
          from generate_series(-137,137,7) dx cross join generate_series(-137,137,7) dy
          where dx*dx+dy*dy between 48^2 and 137^2) v
    where kv.land35(v.x,v.y)=country.land
      and not exists(select 1 from kv.site35 s where (s.x-v.x)^2+(s.y-v.y)^2<19^2)
      and not exists(select 1 from kv.slot35 s where (s.x-v.x)^2+(s.y-v.y)^2<11^2)
      and not exists(select 1 from kv.lord35 s where (s.x-v.x)^2+(s.y-v.y)^2<13^2)
    order by (v.x-(country.x+case kind when 'stone' then -64 else 74 end))^2+
             (v.y-(country.y+case ordinal when 1 then -36 else 57 end))^2,v.x,v.y
    limit 1;
    if not found then raise exception 'No free site for % in %',kind,country.land; end if;
    insert into kv.site35(type,name,x,y,land,hp,maxhp)
     values(kind,case kind when 'stone' then case ordinal when 1 then 'Каменный карьер' else 'Гранитная каменоломня' end
                      else case ordinal when 1 then 'Железный рудник' else 'Месторождение металла' end end,pos.x,pos.y,country.land,1,1);
   end loop;
  end loop;
 end loop;
end $nodes$;

CREATE OR REPLACE FUNCTION kv.resolve35(t bigint)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  ev kv.march35%rowtype;
  m35 kv.march35%rowtype;
  fort35 kv.site35%rowtype;
  city35 kv.lord35%rowtype;
  at35 bigint;
  who35 int[];
  guards35 int[];
  speed35 numeric;
  end35 bigint;
  attack35 bigint;
  defend35 bigint;
  hit35 int;
  size35 int;
  new35 int[];
  lost35 int;
  rate35 numeric;
  victory35 boolean;
  valid35 boolean;
  award35 bigint;
  left35 bigint;
  share35 bigint;
  worth35 bigint;
  label35 text;
  detail35 text;
begin
  loop
    select a.* into ev from kv.march35 a
      where a.mode in ('rally','walk','back','fight','farm') and a.eta<=t
      order by a.eta, case a.mode when 'back' then 0 when 'walk' then 1 else 2 end, a.id
      limit 1;
    exit when not found;
    at35:=ev.eta;

    if ev.mode='back' then
      -- Assignment removed on return. No second poll can restore these troops again.
      update kv.lord35 l set stock=array(
        select l.stock[i]+ev.q[i] from generate_series(1,20) i order by i)
        where l.id=ev.pid;
      delete from kv.march35 a where a.id=ev.id;
      continue;
    end if;

    if ev.mode='rally' then
      select array_agg(a.id order by a.id),min(a.speed),count(distinct a.pid)
        into who35,speed35,size35
        from kv.march35 a
        where a.mode='rally' and a.raid=ev.raid and a.team=ev.team
          and a.target=ev.target and a.eta=at35 and a.op=ev.op;
      if size35<2 or not (ev.raid=any(who35)) then
        for m35 in select a.* from kv.march35 a where a.id=any(who35) loop
          insert into kv.log35(pid,at_ms,body) values(m35.pid,at35,'Сбор отменён. Нужен командир и хотя бы один союзник.');
          perform kv.back35(m35.id,at35);
        end loop;
      else
        select a.* into m35 from kv.march35 a where a.id=ev.raid;
        end35:=at35+1000*greatest(2,ceil(sqrt((m35.tx-m35.x)^2+(m35.ty-m35.y)^2)/greatest(speed35,1))::bigint);
        update kv.march35 a set mode='walk',x=m35.x,y=m35.y,started=at35,eta=end35
          where a.id=any(who35);
        insert into kv.log35(pid,at_ms,body)
          select a.pid,at35,'Выступили вместе. Участников в сборе — '||size35||'.'
          from kv.march35 a where a.id=any(who35);
      end if;
      continue;
    end if;

    if ev.mode='walk' and ev.op='move' then
      update kv.march35 a set mode='idle',x=a.tx,y=a.ty,started=at35,eta=at35 where a.id=ev.id;
      continue;
    end if;

    -- Revalidate the target when troops arrive AND when battle closes.
    -- A city may have moved, joined the same team or gained a shield.
    valid35:=false;
    if ev.target<0 then
      select l.* into city35 from kv.lord35 l where l.id=-ev.target;
      valid35:=found and city35.x=ev.tx and city35.y=ev.ty and
        ((ev.op='aid' and city35.team=ev.team) or
         (ev.op='attack' and city35.team<>ev.team and city35.shield<=at35));
      label35:='Город «'||city35.nick||'»';
    elsif ev.target>0 then
      select s.* into fort35 from kv.site35 s where s.id=ev.target;
      valid35:=found and fort35.x=ev.tx and fort35.y=ev.ty and fort35.until_ms<=at35 and
        ((ev.op='gather' and fort35.type in ('gold','timber','grain','stone','metal')) or
         (ev.op='attack' and fort35.type='camp') or
         (ev.op='capture' and fort35.type in ('capital','throne','fort','beacon') and fort35.owner<>ev.team));
      label35:=fort35.name;
    end if;
    if not coalesce(valid35,false) then
      insert into kv.log35(pid,at_ms,body) values(ev.pid,at35,'Цель изменилась или находится под защитой. Отряд возвращается.');
      perform kv.back35(ev.id,at35);
      continue;
    end if;
    if ev.mode='walk' then
      update kv.march35 a set x=a.tx,y=a.ty,started=at35,
        mode=case ev.op when 'gather' then 'farm' when 'aid' then 'guard' else 'fight' end,
        eta=at35+case ev.op when 'aid' then 0 else 8000 end where a.id=ev.id;
      if ev.op='aid' then
        insert into kv.log35(pid,at_ms,body) values
          (ev.pid,at35,'Отряд защищает город «'||city35.nick||'».'),
          (city35.id,at35,'В гарнизон прибыло подкрепление союзника.');
      elsif ev.target<0 then
        insert into kv.log35(pid,at_ms,body) values(city35.id,at35,'Началась осада вашего города.');
      end if;
      continue;
    end if;

    if ev.mode='farm' then
      -- Capacity limits collection, with a shared depletion cooldown.
      select sum(v) into size35 from unnest(ev.q) v;
      award35:=least(12000,greatest(1,size35/2));
      update kv.lord35 l set
        gold=l.gold+case when fort35.type='gold' then award35 else 0 end,
        timber=l.timber+case when fort35.type='timber' then award35 else 0 end,
        grain=l.grain+case when fort35.type='grain' then award35 else 0 end,
        stone=l.stone+case when fort35.type='stone' then award35 else 0 end,
        metal=l.metal+case when fort35.type='metal' then award35 else 0 end
        where l.id=ev.pid;
      update kv.site35 s set until_ms=at35+30000 where s.id=ev.target;
      insert into kv.log35(pid,at_ms,body) values(ev.pid,at35,label35||' · добыто '||award35||'.');
      perform kv.back35(ev.id,at35);
      continue;
    end if;

    -- All same-team forces present by the end of the first eight seconds
    -- fight as one, with their losses recorded against their individual units.
    select array_agg(a.id order by a.id),sum(a.power)
      into who35,attack35 from kv.march35 a
      where a.mode='fight' and a.team=ev.team and a.target=ev.target
        and a.tx=ev.tx and a.ty=ev.ty and a.op=ev.op;
    attack35:=greatest(1,attack35);
    guards35:='{}';
    if ev.target<0 then
      select coalesce(array_agg(a.id),'{}'::int[]),coalesce(sum(a.power),0)
        into guards35,defend35 from kv.march35 a
        where a.mode='guard' and a.team=city35.team and a.target=ev.target and a.tx=ev.tx and a.ty=ev.ty;
      select defend35+20000+(city35.level-1)*3000+coalesce(sum(v),0)/5 into defend35 from unnest(city35.stock) v;
    else
      defend35:=greatest(1,fort35.hp);
    end if;
    victory35:=attack35>=defend35;
    award35:=0;
    if ev.target<0 then
      if victory35 then
        award35:=least(7500,greatest(0,city35.gold-1000)/10,attack35/10);
        update kv.lord35 l set gold=l.gold-award35,shield=at35+300000 where l.id=city35.id;
      end if;
      insert into kv.log35(pid,at_ms,body) values(city35.id,at35,
        case when victory35 then 'Оборона прорвана. Потеряно золота — '||award35||'. Защита на 5 минут.'
             else 'Город отстояли. Осада снята.' end);
    elsif victory35 then
      award35:=case fort35.type when 'camp' then 1500 when 'throne' then 15000 when 'capital' then 7500 else 2000 end;
      update kv.site35 s set owner=case when s.type='camp' then 0 else ev.team end,
        hp=s.maxhp,until_ms=at35+case when s.type='camp' then 90000 else 30000 end where s.id=ev.target;
    else
      hit35:=greatest(1,attack35/2);
      update kv.site35 s set hp=greatest(1,s.hp-hit35) where s.id=ev.target;
    end if;

    left35:=award35;
    for m35 in select a.* from kv.march35 a where a.id=any(who35) or a.id=any(guards35) order by a.id loop
      share35:=0;
      if m35.mode='guard' then
        rate35:=least(0.30,0.15*attack35/greatest(1,defend35));
        detail35:=case when victory35 then 'Потеря гарнизона' else 'Оборона успешна' end;
      else
        rate35:=least(0.36,0.17*defend35/attack35);
        detail35:=case when victory35 then 'Победа' else 'Отступление' end;
        -- Last contributor receives only the rounding remainder.
        share35:=case when m35.id=who35[cardinality(who35)] then left35
                      else least(left35,award35*m35.power/attack35) end;
        left35:=left35-share35;
      end if;
      select sum(v),array_agg(floor(v*(1-rate35))::int order by ord)
        into size35,new35 from unnest(m35.q) with ordinality as u(v,ord);
      select size35-sum(v) into lost35 from unnest(new35) v;
      update kv.march35 a set q=new35,
        power=case when size35<=lost35 then 0 else greatest(1,a.power::bigint*(size35-lost35)/size35) end
        where a.id=m35.id;
      update kv.lord35 l set wounded=l.wounded+lost35,gold=l.gold+share35,
        infirmary=array(select l.infirmary[i]+m35.q[i]-new35[i] from generate_series(1,20) i order by i)
        where l.id=m35.pid;
      insert into kv.log35(pid,at_ms,body) values(m35.pid,at35,
        detail35||' · '||label35||'. Силы сторон '||attack35||' / '||defend35||
        '. Ранено '||lost35||', в строю '||(size35-lost35)||'. Золото +'||share35||'.');
      if m35.mode<>'guard' or victory35 or size35<=lost35 then
        perform kv.back35(m35.id,at35);
      end if;
    end loop;
  end loop;
end
$function$;
CREATE OR REPLACE FUNCTION kv.turn35(who integer, p jsonb, t bigint)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  me35 kv.lord35%rowtype;
  city35 kv.lord35%rowtype;
  place35 kv.site35%rowtype;
  current35 kv.march35%rowtype;
  leader35 kv.march35%rowtype;
  order35 text:=p->>'op';
  action35 text:=order35;
  field35 text;
  mid35 int;
  dest35 int;
  raid35 int:=0;
  mate35 int;
  wait35 int;
  ox35 int;
  oy35 int;
  tx35 int;
  ty35 int;
  land35 int;
  frac35 numeric;
  q35 int[];
  h35 int[];
  caps35 int[]:=array[120000,112000,116000,110000];
  types35 int[]:=array[0,2,1,0];
  pace35 numeric[]:=array[3,5,3.5,2];
  speed35 numeric;
  power35 int;
  total35 int;
  eta35 bigint;
  mode35 text:='walk';
  siege35 boolean:=false;
begin
  if jsonb_typeof(p) is distinct from 'object' or order35 is null or t is null or
     order35 not in ('attack','capture','aid','gather','move','rally','join','back','stop')
    then raise exception 'Неизвестный приказ'; end if;
  foreach field35 in array array['mid','target','raid','x','y','delay'] loop
    if p ? field35 then
      if jsonb_typeof(p->field35) is distinct from 'number' or p->>field35 !~ '^-?[0-9]{1,10}$'
        then raise exception 'Нужны целые числа'; end if;
      if abs((p->>field35)::bigint)>2147483647 or (field35<>'target' and (p->>field35)::bigint<0)
        then raise exception 'Недопустимое значение приказа'; end if;
    end if;
  end loop;
  select l.* into me35 from kv.lord35 l where l.id=who for update;
  if not found or coalesce(me35.team,0)<=0 then raise exception 'Город не найден'; end if;
  ox35:=me35.x; oy35:=me35.y;
  mid35:=(p->>'mid')::int;
  dest35:=(p->>'target')::int;
  if mid35 is not null then
    select a.* into current35 from kv.march35 a where a.id=mid35 and a.pid=who and a.team=me35.team for update;
    if not found then raise exception 'Отряд не найден'; end if;
    if current35.mode='back' then raise exception 'Отряд уже возвращается'; end if;
    if p ? 'q' or p ? 'heroes' or order35 in ('rally','join')
      then raise exception 'Менять состав и начинать сбор можно только в городе'; end if;
    if order35='back' then
      if current35.mode='rally' and current35.raid=mid35 then
        for mate35 in select a.id from kv.march35 a where a.mode='rally' and a.raid=mid35 loop
          perform kv.back35(mate35,t);
        end loop;
      else
        perform kv.back35(mid35,t);
      end if;
      return;
    end if;
    if current35.mode not in ('walk','idle','guard','farm') or current35.raid<>0
      then raise exception 'До конца боя или сбора доступен только возврат'; end if;
    frac35:=case when current35.mode='walk' then
      greatest(0,least(1,(t-current35.started)::numeric/greatest(1,current35.eta-current35.started))) else 1 end;
    ox35:=round(current35.x+frac35*(current35.tx-current35.x));
    oy35:=round(current35.y+frac35*(current35.ty-current35.y));
    if order35='stop' then
      land35:=kv.land35(ox35,oy35);
      if coalesce(land35,-1)<0 or kv.open35(me35.land,land35,t) is not true
        then raise exception 'Остановиться можно только на доступной суше'; end if;
      update kv.march35 a set x=ox35,y=oy35,tx=ox35,ty=oy35,started=t,eta=t,
        mode='idle',op='move',target=0 where a.id=mid35;
      return;
    end if;
    q35:=current35.q; h35:=current35.heroes;
  else
    if order35 in ('back','stop') then raise exception 'Сначала выберите отряд'; end if;
    if (select count(*) from kv.march35 a where a.pid=who)>=2
      then raise exception 'Оба отряда заняты'; end if;
    if jsonb_typeof(p->'q') is distinct from 'array' or jsonb_typeof(p->'heroes') is distinct from 'array'
      then raise exception 'Выберите войска и полководцев'; end if;
    if jsonb_array_length(p->'q')<>20 or jsonb_array_length(p->'heroes') not between 1 and 2
      then raise exception 'Проверьте состав отряда'; end if;
    if exists(select from jsonb_array_elements(p->'q') j(v)
         where jsonb_typeof(v)<>'number' or v::text !~ '^[0-9]{1,6}$')
       or exists(select from jsonb_array_elements(p->'heroes') j(v)
         where jsonb_typeof(v)<>'number' or v::text !~ '^[0-3]$')
      then raise exception 'Проверьте бойцов и полководцев'; end if;
    q35:=array(select v::int from jsonb_array_elements_text(p->'q') with ordinality j(v,i) order by i);
    h35:=array(select v::int from jsonb_array_elements_text(p->'heroes') with ordinality j(v,i) order by i);
    if h35[1]=h35[2] or exists(select from kv.march35 a where a.pid=who and a.heroes && h35)
      then raise exception 'Полководец уже занят'; end if;
    if exists(select from generate_series(1,20) i where q35[i]>coalesce(me35.stock[i],-1))
      then raise exception 'В городе не хватает войск'; end if;
  end if;

  select sum(v) into total35 from unnest(q35) v;
  if coalesce(total35,0)<1 or total35>caps35[h35[1]+1]
    then raise exception 'Нужен непустой отряд в пределах вместимости'; end if;
  if order35='join' then
    raid35:=(p->>'raid')::int;
    select a.* into leader35 from kv.march35 a
      where a.id=raid35 and a.raid=a.id and a.mode='rally' and a.eta>t and a.team=me35.team;
    if not found then raise exception 'Сбор закрыт или принадлежит другой стороне'; end if;
    if exists(select from kv.march35 a where a.pid=who and a.raid=raid35)
      then raise exception 'Вы уже участвуете в сборе'; end if;
    if (select count(*) from kv.march35 a where a.raid=raid35 and a.mode='rally')>=8
      then raise exception 'Сбор уже полон'; end if;
    if dest35 is not null and dest35<>leader35.target then raise exception 'Цель сбора изменилась'; end if;
    dest35:=leader35.target; action35:=leader35.op;
    mode35:='rally'; eta35:=leader35.eta;
  elsif order35='rally' then
    wait35:=(p->>'delay')::int;
    if wait35 is null or wait35 not in (30,60,180,300) then raise exception 'Выберите время сбора'; end if;
    mode35:='rally'; eta35:=t+1000*wait35;
  end if;

  if order35='move' then
    if coalesce(dest35,0)<>0 then raise exception 'Выберите точку на карте'; end if;
    dest35:=0; tx35:=(p->>'x')::int; ty35:=(p->>'y')::int;
    if tx35 is null or ty35 is null or tx35 not between 0 and 36000 or ty35 not between 0 and 18000
      then raise exception 'Точка за пределами карты'; end if;
    land35:=kv.land35(tx35,ty35);
    if coalesce(land35,-1)<0 then raise exception 'Выберите участок суши'; end if;
  elsif dest35<0 then
    select l.* into city35 from kv.lord35 l where l.id=-dest35 and l.id<>who;
    if not found then raise exception 'Выберите другой город'; end if;
    tx35:=city35.x; ty35:=city35.y; land35:=city35.land;
    if order35='rally' then action35:='attack'; end if;
    if action35='attack' then
      if city35.team=me35.team then raise exception 'Нельзя атаковать союзника'; end if;
      if city35.shield>t then raise exception 'Город под защитой'; end if;
      siege35:=true;
    elsif action35<>'aid' or city35.team<>me35.team
      then raise exception 'Подкрепить можно только союзный город'; end if;
  elsif dest35>0 then
    select s.* into place35 from kv.site35 s where s.id=dest35;
    if not found then raise exception 'Цель не найдена'; end if;
    tx35:=place35.x; ty35:=place35.y; land35:=place35.land;
    if place35.until_ms>t then raise exception 'Цель пока недоступна'; end if;
    if order35='rally' then action35:=case when place35.type='camp' then 'attack' else 'capture' end; end if;
    if action35='capture' and place35.type in ('capital','throne','beacon','fort') then
      if place35.owner=me35.team then raise exception 'Объект уже принадлежит вашей стороне'; end if;
      siege35:=true;
    elsif (action35='attack' and place35.type='camp')
          or (action35='gather' and place35.type in ('grain','timber','gold','stone','metal')) then
      siege35:=false;
    else raise exception 'Этот приказ не подходит для выбранной цели'; end if;
  else raise exception 'Укажите цель'; end if;
  if kv.open35(me35.land,land35,t) is not true then raise exception 'Границы ещё закрыты'; end if;
  if order35='join' and (leader35.tx<>tx35 or leader35.ty<>ty35)
    then raise exception 'Цель сбора переместилась'; end if;

  -- T1 to T5, one or two commander affinities, siege modifier and slowest class.
  select min(pace35[cls+1]),greatest(1,round(sum(n*(0.28+0.18*tier)*
      (1+case when types35[h35[1]+1]=cls then 0.15 else 0 end
        +case when types35[h35[2]+1]=cls then 0.10 else 0 end)*
      (case when cls<>3 then 1 when siege35 then 1.6 else 0.4 end))))::int
    into speed35,power35
    from (select q35[i] as n,(i-1)/5 as cls,(i-1)%5+1 as tier
          from generate_series(1,20) i where q35[i]>0) units;
  if mode35='walk' then
    eta35:=t+1000*greatest(2,ceil(sqrt((tx35-ox35)^2+(ty35-oy35)^2)/speed35)::bigint);
  end if;
  if mid35 is null then
    update kv.lord35 l set stock=array(select l.stock[i]-q35[i] from generate_series(1,20) i order by i)
      where l.id=who;
    insert into kv.march35(pid,team,target,op,mode,x,y,tx,ty,started,eta,heroes,q,power,speed,raid)
      values(who,me35.team,dest35,action35,mode35,ox35,oy35,tx35,ty35,t,eta35,h35,q35,power35,speed35,raid35)
      returning id into mid35;
    if order35='rally' then update kv.march35 a set raid=mid35 where a.id=mid35; end if;
  else
    update kv.march35 a set target=dest35,op=action35,mode='walk',x=ox35,y=oy35,tx=tx35,ty=ty35,
      started=t,eta=eta35,power=power35,speed=speed35 where a.id=mid35;
  end if;
  if dest35<0 and action35='attack' and me35.shield>t then
    update kv.lord35 l set shield=0 where l.id=who;
  end if;
end
$function$;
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
 'kind',(select (i-1)/5 from generate_series(1,20) i group by (i-1)/5 order by sum(m.q[i]) desc,(i-1)/5 limit 1)) order by m.id),'[]'::jsonb) from kv.march35 m where l.id is not null),
 'log',(select coalesce(jsonb_agg(to_jsonb(h)),'[]'::jsonb) from (select at_ms,body from kv.log35 where pid=l.id order by at_ms desc limit 24) h),
 'chat',(select coalesce(jsonb_agg(to_jsonb(d) order by id),'[]'::jsonb) from (select c.id,c.pid,p.nick,c.body,c.at_ms from kv.chat35 c join kv.lord35 p on c.pid=p.id where c.team=l.team order by c.id desc limit 40) d));
 return result35;
end $function$;
revoke all on function kv.resolve35(bigint),kv.turn35(int,jsonb,bigint) from public,anon,authenticated;
revoke all on function public.world35(jsonb) from public,anon,authenticated;
grant execute on function public.world35(jsonb) to authenticated;
