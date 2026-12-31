create table kv.s4_captain_catalog(id text primary key,name text not null,role text not null,bonus text not null,price int not null,rarity int not null,chapter int not null,branches int[] not null);
create table kv.s4_captains(user_id uuid references auth.users(id), id text references kv.s4_captain_catalog(id),xp int not null default 0 check(xp between 0 and 177000),stars int not null default 1 check(stars between 1 and 6),talents int[] not null default array[0,0,0],gear int[] not null default array_fill(0,array[6]),shards int not null default 0,books int not null default 1,plans int not null default 1,merit int not null default 0,sets24 int[] not null default array_fill(0,array[6]),polish24 int[] not null default array_fill(0,array[6]),gems24 int[] not null default array_fill(0,array[6]),relic24 int not null default 0 check(relic24 between 0 and 3),primary key(user_id,id));
insert into kv.s4_captain_catalog values
('bram','Брам Рук','Буксирщик','cargo',130,1,3,array[9, 1, 6]),
('iva','Ива Рен','Механик','armor',150,1,4,array[1, 3, 8]),
('klim','Клим','Резчик','attack',170,1,5,array[0, 2, 7]),
('maren','Ирма Марен','Спасатель','hp',610,5,18,array[2, 8, 1]),
('mira','Мира','Радистка','speed',200,1,10,array[8, 0, 5]),
('nika','Ника Вейл','Штурман','speed',100,1,1,array[4, 6, 1]),
('realm1','Элиан Вос','Адмирал · Солнечная Лига','attack',0,4,999,array[0, 5, 2]),
('realm2','Сигне Фрост','Адмирал · Северные фьорды','armor',0,4,999,array[1, 5, 3]),
('realm3','Линь Шао','Адмирал · Нефритовый двор','attack',0,4,999,array[0, 4, 4]),
('realm4','Тайра Марис','Адмирал · Лазурные острова','attack',0,4,999,array[0, 4, 5]),
('realm5','Оррик Брасс','Адмирал · Медная кузня','armor',0,4,999,array[1, 5, 6]),
('realm6','Айла Вереск','Адмирал · Сады Эфира','armor',0,4,999,array[1, 5, 7]),
('realm7','Зара Надир','Адмирал · Багряный султанат','attack',0,4,999,array[0, 5, 8]),
('realm8','Кассиан Нокс','Адмирал · Звёздная Арка','armor',0,4,999,array[1, 4, 9]),
('sky10','Рой Флинт','Купец','cargo',265,2,5,array[9, 1, 6]),
('sky11','Нора Таль','Канонир','attack',270,2,5,array[0, 3, 7]),
('sky12','Ян Мост','Защитник','armor',275,2,5,array[1, 4, 8]),
('sky13','Вера Риф','Спасатель','hp',280,2,6,array[2, 5, 9]),
('sky14','Томас Грей','Артиллерист','attack',285,2,6,array[3, 6, 0]),
('sky15','Кира Блик','Пилот','speed',290,2,7,array[4, 7, 1]),
('sky16','Леон Фарос','Добытчик','cargo',295,2,7,array[5, 8, 2]),
('sky17','Тая Ключ','Осадник','attack',300,2,7,array[6, 9, 3]),
('sky18','Макс Шквал','Командор','armor',305,2,8,array[7, 0, 4]),
('sky19','Ада Зорька','Корсар','speed',370,3,8,array[8, 1, 5]),
('sky20','Густав Гром','Купец','cargo',375,3,9,array[9, 2, 6]),
('sky21','Рита Маяк','Канонир','attack',380,3,9,array[0, 4, 8]),
('sky22','Эрик Сокол','Защитник','armor',385,3,9,array[1, 5, 9]),
('sky23','Соня Снег','Спасатель','hp',390,3,10,array[2, 6, 0]),
('sky24','Омар Ветер','Артиллерист','attack',395,3,10,array[3, 7, 1]),
('sky25','Лина Вольт','Пилот','speed',400,3,11,array[4, 8, 2]),
('sky26','Дан Кварц','Добытчик','cargo',405,3,11,array[5, 9, 3]),
('sky27','Эва Заря','Осадник','attack',410,3,11,array[6, 0, 4]),
('sky28','Сай Туман','Командор','armor',415,3,12,array[7, 1, 5]),
('sky29','Лора Фокс','Корсар','speed',420,3,12,array[8, 2, 6]),
('sky30','Марко Луч','Купец','cargo',425,3,13,array[9, 3, 7]),
('sky31','Кай Орлов','Канонир','attack',490,4,13,array[0, 5, 8]),
('sky32','Айша Лунная','Защитник','armor',495,4,13,array[1, 6, 9]),
('sky33','Виктор Сталь','Спасатель','hp',500,4,14,array[2, 7, 0]),
('sky34','Энни Искра','Артиллерист','attack',505,4,14,array[3, 8, 1]),
('sky35','Руна Белая','Пилот','speed',510,4,15,array[4, 9, 2]),
('sky36','Кассия Норд','Добытчик','cargo',515,4,15,array[5, 0, 3]),
('sky37','Феликс Крей','Осадник','attack',520,4,15,array[6, 1, 4]),
('sky38','Селена Вега','Командор','armor',525,4,16,array[7, 2, 5]),
('sky39','Рей Янтарь','Корсар','speed',530,4,16,array[8, 3, 6]),
('sky40','Нильс Ворон','Купец','cargo',535,4,17,array[9, 4, 7]),
('sky41','Лейла Пламя','Канонир','attack',540,4,17,array[0, 6, 9]),
('sky42','Дарио Лазурь','Защитник','armor',545,4,17,array[1, 7, 0]),
('sky45','Астрид Рассвет','Пилот','speed',620,5,19,array[4, 0, 3]),
('sky46','Рагнар Буря','Добытчик','cargo',625,5,19,array[5, 1, 4]),
('sky47','Злата Солнце','Осадник','attack',630,5,19,array[6, 2, 5]),
('sky48','Адриан Небесный','Командор','armor',635,5,20,array[7, 3, 6]),
('sky49','Илана Бездна','Корсар','speed',640,5,20,array[8, 4, 7]),
('sky50','Орион','Купец','cargo',645,5,21,array[9, 5, 8]),
('sky7','Сэм Парус','Осадник','attack',190,1,4,array[6, 8, 3]),
('sky8','Элли Роса','Командор','armor',195,1,4,array[7, 9, 4]),
('sky9','Грета Штиль','Корсар','speed',260,2,4,array[8, 0, 5]),
('tikhon','Тихон Лис','Судовой врач','hp',120,1,2,array[2, 4, 9]),
('yara','Яра','Артиллерист','attack',615,5,18,array[3, 9, 2]);
CREATE OR REPLACE FUNCTION kv.s4_caplevel(x integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 select least(60,floor((1+sqrt(1+8*greatest(0,x)::numeric/100))/2)::int)
$function$;
CREATE OR REPLACE FUNCTION kv.bonus24(c kv.s4_captains)
 RETURNS integer[]
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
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
end $function$;
CREATE OR REPLACE FUNCTION kv.cap_bonus(c kv.s4_captains, k kv.s4_captain_catalog)
 RETURNS integer[]
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare b int[]:='{0,0,0,0,0}'; idx int; i int; lv int:=kv.s4_caplevel(c.xp); m int;
begin
 for i in 1..3 loop
  idx:=(array[1,2,3,1,4,5,1,2,4,5])[k.branches[i]+1];
  b[idx]:=b[idx]+c.talents[i]*3;
  if c.stars>=i+1 then b[idx]:=b[idx]+10+k.rarity*2;end if;
 end loop;
 idx:=array_position(array['attack','armor','hp','speed','cargo'],k.bonus);
 b[idx]:=b[idx]+25+4*lv+3*k.rarity+5*(c.stars-1);
 if c.stars>=5 then b[3]:=b[3]+30;end if;
 if c.stars=6 and lv=60 then b[idx]:=b[idx]+60;end if;
 for i in 1..6 loop
 idx:=(array[2,3,1,5,4,1])[i]; b[idx]:=b[idx]+c.gear[i]*6;
 end loop;
 select min(v) into m from unnest(c.gear) v;
 return array(select v+m*4+z from unnest(b,kv.bonus24(c)) as q(v,z));
end $function$;
