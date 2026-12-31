-- Stage 47: one persistent roster for land battles, reuses the existing commander progress.
alter table kv.s4_captains add column if not exists skills47 int[] not null default array[1,0,0,0] check(cardinality(skills47)=4 and 0<=all(skills47) and 5>=all(skills47));
alter table kv.march35 add column if not exists hero_mod47 int[] not null default array[0,0,0,0,0], add column if not exists hero_aff47 int[] not null default array[]::int[];
create table kv.commander47_catalog(idx int primary key, id text unique not null references kv.s4_captain_catalog(id), affinity int not null check(affinity between 0 and 3), specialty text not null, unlock int not null, cost int not null);
alter table kv.commander47_catalog enable row level security;
revoke all on kv.commander47_catalog from public,anon,authenticated;
insert into kv.s4_captain_catalog(id,name,role,bonus,price,rarity,chapter,branches) values
('roland','Роланд','Рыцарь','attack',0,4,1,array[0, 1, 2]),
('eira','Эйра','Лучница','speed',0,4,1,array[4, 0, 2]),
('orhan','Орхан','Всадник','attack',0,4,1,array[0, 4, 1]),
('astrid','Астрид','Защитница','armor',0,4,1,array[1, 2, 0]) on conflict(id) do nothing;
insert into kv.commander47_catalog values
(0,'roland',0,'Наступление',1,0),
(1,'eira',2,'Манёвр',1,0),
(2,'orhan',1,'Наступление',1,0),
(3,'astrid',0,'Оборона',1,0),
(4,'nika',1,'Манёвр',1,360),
(5,'tikhon',0,'Стойкость',2,400),
(6,'bram',3,'Снабжение',2,400),
(7,'iva',3,'Оборона',3,440),
(8,'sky7',3,'Наступление',3,440),
(9,'sky8',0,'Оборона',3,440),
(10,'sky9',1,'Манёвр',3,560),
(11,'klim',2,'Наступление',3,440),
(12,'sky10',3,'Снабжение',3,560),
(13,'sky11',2,'Наступление',3,560),
(14,'sky12',0,'Оборона',3,560),
(15,'sky13',0,'Стойкость',4,600),
(16,'sky14',3,'Наступление',4,600),
(17,'sky15',1,'Манёвр',4,600),
(18,'sky16',3,'Снабжение',4,600),
(19,'sky17',3,'Наступление',4,600),
(20,'sky18',0,'Оборона',5,640),
(21,'sky19',1,'Манёвр',5,760),
(22,'sky20',3,'Снабжение',5,760),
(23,'sky21',2,'Наступление',5,760),
(24,'sky22',0,'Оборона',5,760),
(25,'mira',1,'Манёвр',6,560),
(26,'sky23',0,'Стойкость',6,800),
(27,'sky24',3,'Наступление',6,800),
(28,'sky25',1,'Манёвр',6,800),
(29,'sky26',3,'Снабжение',6,800),
(30,'sky27',3,'Наступление',6,800),
(31,'sky28',0,'Оборона',7,840),
(32,'sky29',1,'Манёвр',7,840),
(33,'sky30',3,'Снабжение',7,840),
(34,'sky31',2,'Наступление',7,960),
(35,'sky32',0,'Оборона',7,960),
(36,'sky33',0,'Стойкость',8,1000),
(37,'sky34',3,'Наступление',8,1000),
(38,'sky35',1,'Манёвр',8,1000),
(39,'sky36',3,'Снабжение',8,1000),
(40,'sky37',3,'Наступление',8,1000),
(41,'sky38',0,'Оборона',9,1040),
(42,'sky39',1,'Манёвр',9,1040),
(43,'sky40',3,'Снабжение',9,1040),
(44,'sky41',2,'Наступление',9,1040),
(45,'sky42',0,'Оборона',9,1040),
(46,'maren',0,'Стойкость',10,1200),
(47,'yara',3,'Наступление',10,1200),
(48,'sky45',1,'Манёвр',10,1200),
(49,'sky46',3,'Снабжение',10,1200),
(50,'sky47',3,'Наступление',10,1200),
(51,'sky48',0,'Оборона',11,1240),
(52,'sky49',1,'Манёвр',11,1240),
(53,'sky50',3,'Снабжение',11,1240),
(54,'realm1',2,'Наступление',18,1400),
(55,'realm2',0,'Оборона',18,1400),
(56,'realm3',2,'Наступление',18,1400),
(57,'realm4',2,'Наступление',18,1400),
(58,'realm5',0,'Оборона',18,1400),
(59,'realm6',0,'Оборона',18,1400),
(60,'realm7',2,'Наступление',18,1400),
(61,'realm8',0,'Оборона',18,1400);

create or replace function kv.seed47(u uuid) returns void language sql set search_path='' as $$
 insert into kv.s4_captains(user_id,id,xp) select u,k.id,(array[177000,132600,154000,122500])[k.idx+1] from kv.commander47_catalog k where k.idx<4 on conflict(user_id,id) do nothing
$$;
create or replace function kv.bonus47(c kv.s4_captains,k kv.s4_captain_catalog) returns int[] language plpgsql immutable set search_path='' as $$
declare b int[]:=kv.cap_bonus(c,k); i int; ix int;
begin
 for i in 1..4 loop
  ix:=case i when 1 then array_position(array['attack','armor','hp','speed','cargo'],k.bonus) when 2 then 2 when 3 then 4 else 1 end;
  if c.stars>=i then b[ix]:=b[ix]+coalesce(c.skills47[i],0)*12;end if;
 end loop;
 if c.stars=6 and kv.s4_caplevel(c.xp)=60 and (select min(v) from unnest(c.skills47) v)=5 then b[1]:=b[1]+60;b[3]:=b[3]+60;end if;
 return b;
end $$;
create or replace function kv.roster47(u uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('idx',m.idx,'id',m.id,'name',k.name,'affinity',m.affinity,'specialty',m.specialty,'unlock',m.unlock,'cost',m.cost,'rarity',k.rarity,'branches',k.branches,'owned',c.id is not null,'level',coalesce(kv.s4_caplevel(c.xp),1),'xp',coalesce(c.xp,0),'stars',coalesce(c.stars,0),'talents',coalesce(c.talents,array[0,0,0]),'gear',coalesce(c.gear,array_fill(0,array[6])),'skills',coalesce(c.skills47,array[1,0,0,0]),'books',coalesce(c.books,0),'shards',coalesce(c.shards,0),'plans',coalesce(c.plans,0),'sets',coalesce(c.sets24,array_fill(0,array[6])),'polish',coalesce(c.polish24,array_fill(0,array[6])),'gems',coalesce(c.gems24,array_fill(0,array[6])),'relic',coalesce(c.relic24,0),'bonus',case when c.id is not null then kv.bonus47(c,k) else array[0,0,0,0,0] end,'busy',exists(select from kv.march35 a join kv.lord35 l on l.id=a.pid where l.uid=u and m.idx=any(a.heroes))) order by m.idx),'[]'::jsonb)
 from kv.commander47_catalog m join kv.s4_captain_catalog k on k.id=m.id left join kv.s4_captains c on c.id=m.id and c.user_id=u
$$;
create or replace function kv.commander_action47(who int,p jsonb) returns void language plpgsql set search_path='' as $$
declare l kv.lord35;k kv.commander47_catalog;c kv.s4_captains; a text:=p->>'action'; i int; lv int; g int:=0; f int:=0; w int:=0; mt int:=0; st int:=0; n int; choice int;
begin
 if jsonb_typeof(p->'hero') is distinct from 'number' or p->>'hero' !~ '^[0-9]{1,2}$' then raise exception 'Выберите полководца';end if;
 if p ? 'slot' then
  if jsonb_typeof(p->'slot') is distinct from 'number' or p->>'slot' !~ '^[1-6]$' then raise exception 'Неверная ячейка';end if;
  i:=(p->>'slot')::int;
 end if;
 if p ? 'choice' then
  if jsonb_typeof(p->'choice') is distinct from 'number' or p->>'choice' !~ '^[1-5]$' then raise exception 'Неверный вариант';end if;
  choice:=(p->>'choice')::int;
 end if;
 select * into strict l from kv.lord35 where id=who for update;
 select * into k from kv.commander47_catalog where idx=(p->>'hero')::int;
 if not found then raise exception 'Полководец не найден';end if;
 select * into c from kv.s4_captains where user_id=l.uid and id=k.id for update;
 if a='hire' then
  if c.id is not null or l.level<k.unlock then raise exception 'Полководец уже открыт или нужен выше уровень города';end if;
  g:=k.cost;f:=100;w:=100;
 else
  if c.id is null then raise exception 'Сначала наймите полководца';end if;
  if exists(select from kv.march35 m where m.pid=who and k.idx=any(m.heroes)) then raise exception 'Полководец в походе. Верните армию';end if;
  lv:=kv.s4_caplevel(c.xp);
  case a
   when 'book' then g:=80;f:=100;c.books:=c.books+1;
   when 'read' then if c.books<1 or lv>=60 then raise exception 'Нет книги или достигнут максимум';end if;c.books:=c.books-1;c.xp:=least(177000,c.xp+1000);
   when 'shard' then g:=140;mt:=70;c.shards:=c.shards+1;
   when 'star' then n:=c.stars*3;if c.stars>=6 or lv<c.stars*10 or c.shards<n then raise exception 'Нужны уровень и знаки отличия';end if;c.shards:=c.shards-n;c.stars:=c.stars+1;
   when 'talent' then if i is null or i>3 or c.talents[i]>=30 or (select sum(v) from unnest(c.talents)v)>=lv-1 then raise exception 'Нет свободных очков талантов';end if;c.talents[i]:=c.talents[i]+1;
   when 'reset' then g:=100;c.talents:=array[0,0,0];
   when 'skill' then if i is null or i>4 or c.stars<i or c.skills47[i]>=5 then raise exception 'Навык закрыт или максимален';end if;n:=1+c.skills47[i];if c.shards<n then raise exception 'Не хватает знаков отличия';end if;c.shards:=c.shards-n;c.skills47[i]:=c.skills47[i]+1;
   when 'plan' then g:=100;w:=100;c.plans:=c.plans+1;
   when 'gear' then if i is null or c.gear[i]>=5 or c.plans<1 then raise exception 'Нужен чертёж или уже максимум';end if;n:=c.gear[i]+1;g:=n*100;mt:=n*120;w:=n*50;c.gear[i]:=n;c.plans:=c.plans-1;
   when 'polish' then if i is null or c.gear[i]<2 or c.polish24[i]>=5 then raise exception 'Нужно снаряжение II и свободный уровень заточки';end if;mt:=120*(c.polish24[i]+1);g:=80;c.polish24[i]:=c.polish24[i]+1;
   when 'gem' then if i is null or c.gear[i]<3 or choice is null or c.gems24[i]=choice then raise exception 'Нужно снаряжение III и свободный самоцвет';end if;g:=180;st:=120;c.gems24[i]:=choice;
   when 'set' then if i is null or c.gear[i]<3 or choice is null or choice>3 or c.sets24[i]=choice then raise exception 'Нужно снаряжение III и свободный уровень комплекта';end if;g:=200;mt:=200;c.sets24[i]:=choice;
   when 'relic' then if c.stars<4 or choice is null or choice>3 or c.relic24=choice then raise exception 'Артефакт доступен с четырёх звёзд';end if;g:=1500;st:=1000;c.relic24:=choice;
   else raise exception 'Неизвестное улучшение';
  end case;
 end if;
 if l.gold<g or l.grain<f or l.timber<w or l.metal<mt or l.stone<st then raise exception 'Недостаточно ресурсов';end if;
 update kv.lord35 set gold=gold-g,grain=grain-f,timber=timber-w,metal=metal-mt,stone=stone-st where id=who;
 if a='hire' then insert into kv.s4_captains(user_id,id) values(l.uid,k.id);
 else update kv.s4_captains set xp=c.xp,stars=c.stars,talents=c.talents,gear=c.gear,books=c.books,shards=c.shards,plans=c.plans,skills47=c.skills47,sets24=c.sets24,polish24=c.polish24,gems24=c.gems24,relic24=c.relic24 where user_id=l.uid and id=k.id;end if;
end $$;
create or replace function kv.commander_xp47(who int,heroes int[],n int) returns void language sql set search_path='' as $$
 update kv.s4_captains c set xp=least(177000,c.xp+n), shards=shards+(merit+n)/100-merit/100,books=books+(merit+n)/500-merit/500,plans=plans+(merit+n)/250-merit/250,merit=merit+n from kv.lord35 l,kv.commander47_catalog k where l.id=who and c.user_id=l.uid and c.id=k.id and k.idx=any(heroes) and n>0
$$;
create or replace function kv.hero_mod47(u uuid,h int[]) returns int[] language sql stable set search_path='' as $$
 select array(select least(1500,coalesce(sum(b[i]*case when ord=1 then 2 else 1 end/2),0))::int from generate_series(1,5)i left join (select kv.bonus47(c,k) b, ord from unnest(h) with ordinality j(idx,ord) join kv.commander47_catalog m on m.idx=j.idx join kv.s4_captain_catalog k on k.id=m.id join kv.s4_captains c on c.id=k.id and c.user_id=u)z on true group by i order by i)
$$;
CREATE OR REPLACE FUNCTION kv.power47(q integer[], heroes integer[], foe integer[], mods int[], aff int[])
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 with mix as (select array[
  coalesce((select sum(foe[i]) from generate_series(1,5) i),0),
  coalesce((select sum(foe[i]) from generate_series(6,10) i),0),
  coalesce((select sum(foe[i]) from generate_series(11,15) i),0),
  coalesce((select sum(foe[i]) from generate_series(16,20) i),0)] f),
 units as (select q[i] n,(i-1)/5 cls,(i-1)%5+1 tier from generate_series(1,20) i), typ as (select array[0,2,1,0] a)
 select coalesce(sum(n*(.28+.18*tier)
   *(1+case when coalesce(aff[1],a[heroes[1]+1])=cls then .15 else 0 end+case when coalesce(aff[2],a[heroes[2]+1])=cls then .10 else 0 end)
   *case when cls=3 then .45 else 1+(.28*f[case cls when 0 then 2 when 1 then 3 else 1 end]-.18*f[case cls when 0 then 3 when 1 then 1 else 2 end]+.08*f[4])/greatest(1,f[1]+f[2]+f[3]+f[4]) end*(1+mods[1]/1000.0)*(1+(mods[2]+mods[3])/2000.0)),0)
 from units,mix,typ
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
  enemy46 kv.march35;
  field46 int:=0;
  point46 int[];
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
  cap35 int; mods47 int[]; aff47 int[];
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
     order35 not in ('attack','capture','aid','gather','move','rally','join','back','stop','field')
    then raise exception 'Неизвестный приказ'; end if;
  foreach field35 in array array['mid','target','raid','x','y','delay','enemy'] loop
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
        mode='idle',op='move',target=0,field_enemy=0,pursuit46=0 where a.id=mid35;
      return;
    end if;
    q35:=current35.q; h35:=current35.heroes;
    mods47:=current35.hero_mod47; aff47:=current35.hero_aff47;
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
         where jsonb_typeof(v)<>'number' or v::text !~ '^[0-9]{1,2}$')
      then raise exception 'Проверьте бойцов и полководцев'; end if;
    q35:=array(select v::int from jsonb_array_elements_text(p->'q') with ordinality j(v,i) order by i);
    h35:=array(select v::int from jsonb_array_elements_text(p->'heroes') with ordinality j(v,i) order by i);
    perform kv.seed47(me35.uid);
    if (select count(*) from kv.commander47_catalog m join kv.s4_captains c on c.id=m.id and c.user_id=me35.uid where m.idx=any(h35))<>cardinality(h35) then raise exception 'Полководец не открыт';end if;
    mods47:=kv.hero_mod47(me35.uid,h35);
    aff47:=array(select m.affinity from unnest(h35) with ordinality j(idx,ord) join kv.commander47_catalog m on m.idx=j.idx order by ord);
    if h35[1]=h35[2] or exists(select from kv.march35 a where a.pid=who and a.heroes && h35)
      then raise exception 'Полководец уже занят'; end if;
    if exists(select from generate_series(1,20) i where q35[i]>coalesce(me35.stock[i],-1))
      then raise exception 'В городе не хватает войск'; end if;
  end if;

  select sum(v) into total35 from unnest(q35) v;
  select 60000+1000*kv.s4_caplevel(c.xp) into cap35 from kv.commander47_catalog m join kv.s4_captains c on c.id=m.id and c.user_id=me35.uid where m.idx=h35[1];
  if coalesce(total35,0)<1 or (mid35 is null and total35>coalesce(cap35,0))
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

  if order35='field' then
    if coalesce(dest35,0)<>0 then raise exception 'Выберите вражеский отряд';end if;
    field46:=(p->>'enemy')::int;
    enemy46:=kv.enemy46(who,me35.team,me35.land,field46,t);
    if enemy46.id is null then raise exception 'Отряд недоступен для полевого боя';end if;
    point46:=kv.pos46(enemy46,t);tx35:=point46[1];ty35:=point46[2];land35:=kv.land35(tx35,ty35);dest35:=0;
  elsif order35='move' then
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
      (1+case when coalesce(aff47[1],types35[h35[1]+1])=cls then 0.15 else 0 end
        +case when coalesce(aff47[2],types35[h35[2]+1])=cls then 0.10 else 0 end)*
      (case when cls<>3 then 1 when siege35 then 1.6 else 0.4 end))))::int
    into speed35,power35
    from (select q35[i] as n,(i-1)/5 as cls,(i-1)%5+1 as tier
          from generate_series(1,20) i where q35[i]>0) units;
  speed35:=speed35*(1+mods47[4]/1000.0);
  power35:=greatest(1,round(power35*(1+mods47[1]/1000.0)*(1+(mods47[2]+mods47[3])/2000.0)))::int;
  if mode35='walk' then
    eta35:=t+1000*greatest(2,ceil(sqrt((tx35-ox35)^2+(ty35-oy35)^2)/speed35)::bigint);
  end if;
  if mid35 is null then
    update kv.lord35 l set stock=array(select l.stock[i]-q35[i] from generate_series(1,20) i order by i)
      where l.id=who;
    insert into kv.march35(pid,team,target,op,mode,x,y,tx,ty,started,eta,heroes,q,power,speed,raid,field_enemy,hero_mod47,hero_aff47)
      values(who,me35.team,dest35,action35,mode35,ox35,oy35,tx35,ty35,t,eta35,h35,q35,power35,speed35,raid35,coalesce(field46,0),mods47,aff47)
      returning id into mid35;
    if order35='rally' then update kv.march35 a set raid=mid35 where a.id=mid35; end if;
  else
    update kv.march35 a set target=dest35,op=action35,mode='walk',x=ox35,y=oy35,tx=tx35,ty=ty35,
      started=t,eta=eta35,power=power35,speed=speed35,field_enemy=coalesce(field46,0),pursuit46=0 where a.id=mid35;
  end if;
  if ((dest35<0 and action35='attack') or action35='field') and me35.shield>t then
    update kv.lord35 l set shield=0 where l.id=who;
  end if;
end
$function$;
CREATE OR REPLACE FUNCTION kv.field_round46(bid integer, t bigint)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare b kv.battle46;m kv.march35;qa int[];qb int[];pa numeric;pb numeric;ra numeric;rb numeric;
 rate numeric;newq int[];n int;lost int;la int:=0;lb int:=0;next_round int;remain_a int;remain_b int;
begin
 select * into b from kv.battle46 where id=bid and ended=0;
 if b.id is null then return;end if;
 if t<b.next_at then
  update kv.march35 set eta=b.next_at where battle46=bid;return;
 end if;
 select array(select coalesce(sum(a.q[i]),0)::int from generate_series(1,20) i left join kv.march35 a on a.battle46=bid and a.team=b.team_a group by i order by i),
        array(select coalesce(sum(a.q[i]),0)::int from generate_series(1,20) i left join kv.march35 a on a.battle46=bid and a.team=b.team_b group by i order by i)
  into qa,qb;
 select coalesce(sum(kv.power47(a.q,a.heroes,qb,a.hero_mod47,a.hero_aff47)),0) into pa from kv.march35 a where a.battle46=bid and a.team=b.team_a;
 select coalesce(sum(kv.power47(a.q,a.heroes,qa,a.hero_mod47,a.hero_aff47)),0) into pb from kv.march35 a where a.battle46=bid and a.team=b.team_b;
 if pa=0 or pb=0 then perform kv.field_finish46(bid,t,case when pa>pb then b.team_a when pb>pa then b.team_b else 0 end);return;end if;
 -- Same pre-round strength for both sides. Every lost unit moves exactly once
 -- to the correct class and tier in its owner's hospital, never disappears.
 ra:=least(.14,greatest(.012,.045*pb/pa));rb:=least(.14,greatest(.012,.045*pa/pb));
 for m in select * from kv.march35 where battle46=bid order by id loop
  rate:=(case when m.team=b.team_a then ra else rb end)/(1+(m.hero_mod47[2]+m.hero_mod47[3])/2000.0);
  select array_agg(greatest(0,v-ceil(v*rate)::int) order by ord),coalesce(sum(v),0) into newq,n from unnest(m.q) with ordinality u(v,ord);
  select n-coalesce(sum(v),0) into lost from unnest(newq) v;
  update kv.march35 set q=newq,field_lost=field_lost+lost,
   power=case when n<=lost then 0 else greatest(1,power::bigint*(n-lost)/n)::int end where id=m.id;
  update kv.lord35 l set wounded=wounded+lost,
   infirmary=array(select l.infirmary[i]+m.q[i]-newq[i] from generate_series(1,20) i order by i) where l.id=m.pid;
  perform kv.commander_xp47(m.pid,m.heroes,least(250,greatest(1,lost/10)));
  if m.team=b.team_a then la:=la+lost;else lb:=lb+lost;end if;
 end loop;
 next_round:=b.round+1;
 select coalesce(sum(v) filter(where a.team=b.team_a),0),coalesce(sum(v) filter(where a.team=b.team_b),0) into remain_a,remain_b
  from kv.march35 a cross join lateral unnest(a.q) v where a.battle46=bid;
 update kv.battle46 set round=next_round,next_at=t+4000,loss_a=loss_a+la,loss_b=loss_b+lb,left_a=remain_a,left_b=remain_b where id=bid;
 if next_round>=8 or remain_a=0 or remain_b=0 then
  select array(select coalesce(sum(a.q[i]),0)::int from generate_series(1,20) i left join kv.march35 a on a.battle46=bid and a.team=b.team_a group by i order by i),
         array(select coalesce(sum(a.q[i]),0)::int from generate_series(1,20) i left join kv.march35 a on a.battle46=bid and a.team=b.team_b group by i order by i) into qa,qb;
  select coalesce(sum(kv.power47(a.q,a.heroes,qb,a.hero_mod47,a.hero_aff47)),0) into pa from kv.march35 a where a.battle46=bid and a.team=b.team_a;
  select coalesce(sum(kv.power47(a.q,a.heroes,qa,a.hero_mod47,a.hero_aff47)),0) into pb from kv.march35 a where a.battle46=bid and a.team=b.team_b;
  perform kv.field_finish46(bid,t,case when pa>pb*1.03 then b.team_a when pb>pa*1.03 then b.team_b else 0 end);
 else update kv.march35 set eta=t+4000 where battle46=bid;
 end if;
end $function$;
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

    if ev.mode='fight' and ev.battle46>0 then
      perform kv.field_round46(ev.battle46,at35);continue;
    elsif ev.mode='walk' and ev.op='field' then
      perform kv.field_arrive46(ev.id,at35);continue;
    end if;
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
      award35:=least(30000,greatest(1,round(least(12000,size35/2)*(1+ev.hero_mod47[5]/1000.0))));
      update kv.lord35 l set
        gold=l.gold+case when fort35.type='gold' then award35 else 0 end,
        timber=l.timber+case when fort35.type='timber' then award35 else 0 end,
        grain=l.grain+case when fort35.type='grain' then award35 else 0 end,
        stone=l.stone+case when fort35.type='stone' then award35 else 0 end,
        metal=l.metal+case when fort35.type='metal' then award35 else 0 end
        where l.id=ev.pid;
      update kv.site35 s set until_ms=at35+30000 where s.id=ev.target;
      insert into kv.log35(pid,at_ms,body) values(ev.pid,at35,label35||' · добыто '||award35||'.');
      perform kv.commander_xp47(ev.pid,ev.heroes,least(200,award35/60));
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
      rate35:=rate35/(1+(m35.hero_mod47[2]+m35.hero_mod47[3])/2000.0);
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
      perform kv.commander_xp47(m35.pid,m35.heroes,least(500,greatest(1,lost35/10)+case when victory35 and m35.mode<>'guard' then 100 else 0 end));
      if m35.mode<>'guard' or victory35 or size35<=lost35 then
        perform kv.back35(m35.id,at35);
      end if;
    end loop;
  end loop;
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
 delete from kv.battle46 where ended>0 and ended<t-86400000;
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
  if act='commander' then
   perform kv.seed47(u);perform kv.commander_action47(l.id,payload);
  elsif act='heal' then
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
  elsif act in ('attack','capture','aid','gather','move','rally','join','back','stop','field') then
   perform kv.turn35(l.id,payload,t);
  else raise exception 'Приказ не распознан.';end if;
 end if;
 if l.id is not null then
  if not exists(select from kv.s4_captains where user_id=u and id='roland') then perform kv.seed47(u);end if;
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
 'marches',(select coalesce(jsonb_agg((to_jsonb(m)-'q'-'power'-'hero_mod47')||jsonb_build_object('bonuses',case when m.pid=l.id then m.hero_mod47 else null end,'count',(select sum(v) from unnest(m.q) v),
 'kind',(select (i-1)/5 from generate_series(1,20) i group by (i-1)/5 order by sum(m.q[i]) desc,(i-1)/5 limit 1),
 'formation',case when m.battle46>0 or m.mode='fight' then
   (select jsonb_agg(case when c.total>0 then 1 else 0 end order by c.cls) from
    (select (i-1)/5 cls,sum(m.q[i]) total from generate_series(1,20) i group by (i-1)/5)c) else null end,
 'composition',case when m.pid=l.id then
   (select jsonb_agg(c.total order by c.cls) from
      (select (i-1)/5 as cls,sum(m.q[i]) as total from generate_series(1,20) i group by (i-1)/5) c)
   else null end) order by m.id),'[]'::jsonb) from kv.march35 m where l.id is not null),
 'battle_version',46,'commander_version',47,'commanders',case when l.id is not null and (not partial35 or payload->>'commanders'='1') then kv.roster47(u) else null end,
 'battles',(select coalesce(jsonb_agg(to_jsonb(b) order by b.id),'[]'::jsonb) from kv.battle46 b where l.id is not null
    and (b.ended=0 or (b.ended>t-120000 and l.team in (b.team_a,b.team_b)))),
 'log',(select coalesce(jsonb_agg(to_jsonb(h)),'[]'::jsonb) from (select at_ms,body from kv.log35 where pid=l.id order by at_ms desc limit 24) h),
 'chat',(select coalesce(jsonb_agg(to_jsonb(d) order by id),'[]'::jsonb) from (select c.id,c.pid,p.nick,c.body,c.at_ms from kv.chat35 c join kv.lord35 p on c.pid=p.id where c.team=l.team order by c.id desc limit 40) d));
 return result35;
end $function$;

revoke all on function kv.seed47(uuid),kv.bonus47(kv.s4_captains,kv.s4_captain_catalog),kv.roster47(uuid),kv.commander_action47(int,jsonb),kv.commander_xp47(int,int[],int),kv.hero_mod47(uuid,int[]),kv.power47(int[],int[],int[],int[],int[]) from public,anon,authenticated;
