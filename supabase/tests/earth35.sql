-- Run as a single transaction. All test records are rolled back, sequences may advance.
begin;
select pg_advisory_xact_lock(350035);
do $test$
declare
  t35 bigint:=kv.map_ms();
  when35 bigint;
  p1 int;
  p2 int;
  fort int;
  farm int;
  rid int;
  mid int;
  q1 int[]:=array_fill(0,array[20]);
  q2 int[]:=array_fill(0,array[20]);
  startstock int[]:=array_fill(0,array[20]);
  base_gold bigint;
  base_grain bigint;
  o1 jsonb;
  o2 jsonb;
  failure text;
  c int;
  free_x int;
  free_y int;
  bad35 jsonb;
  saved35 int[];
  purse35 bigint;
begin
  if exists (select from kv.march35) then
    raise exception 'Test skipped: campaign already has active armies';
  end if;
  -- Pick an unoccupied four-point fixture in land 3.
  select xx,yy into strict free_x,free_y
    from generate_series(21187,21307,30) xx,generate_series(4002,4122,30) yy
    where kv.land35(xx,yy)=3 and kv.land35(xx+6,yy)=3 and kv.land35(xx+24,yy+18)=3
      and kv.land35(xx+6,yy+18)=3 and kv.land35(xx+12,yy)=3 and kv.land35(xx+3,yy)=3
      and not exists (select from kv.lord35 l where l.x between xx and xx+24 and l.y between yy and yy+24)
      and not exists (select from kv.site35 s where s.x between xx and xx+24 and s.y between yy and yy+24)
    limit 1;
  startstock[4]:=60000;
  startstock[9]:=60000;
  q1[4]:=44000;
  q2[9]:=44000;
  insert into kv.lord35(nick,land,x,y,team,stock)
    values ('Тест Один',3,free_x,free_y,0,startstock) returning id into p1;
  insert into kv.lord35(nick,land,x,y,team,stock)
    values ('Тест Два',3,free_x+6,free_y,p1,startstock) returning id into p2;
  update kv.lord35 set team=p1 where id=p1;
  insert into kv.site35(type,land,name,x,y,hp,maxhp)
    values ('fort',3,'Тестовый форт',free_x+24,free_y+18,70000,70000) returning id into fort;
  insert into kv.site35(type,land,name,x,y,hp,maxhp)
    values ('grain',3,'Тестовое поле',free_x+6,free_y+18,1,1) returning id into farm;
  o1:=jsonb_build_object('q',q1,'heroes',jsonb_build_array(0,1));
  o2:=jsonb_build_object('q',q2,'heroes',jsonb_build_array(2,3));
  select sum(l.gold) into base_gold from kv.lord35 l where l.id in (p1,p2);

  -- Rejected dispatches must not reserve units or change the map.
  foreach bad35 in array array[
    jsonb_build_object('q',array_fill(0,array[20])),
    jsonb_build_object('q',startstock,'heroes',jsonb_build_array(3)),
    '{"heroes":[0,0]}'::jsonb, '{"heroes":[4]}'::jsonb, '{"heroes":[null]}'::jsonb,
    '{"heroes":[]}'::jsonb, '{"q":null}'::jsonb,
    jsonb_set(o1,'{q,3}','-2'),jsonb_set(o1,'{q,3}','61000'),
    jsonb_set(o1,'{q,3}','null'),jsonb_set(o1,'{q,3}','2.5'),
    '{"target":0}'::jsonb, '{"target":null}'::jsonb,
    '{"op":"rally","delay":31}'::jsonb, '{"op":"gather"}'::jsonb,
    '{"op":"move","target":0,"x":50000,"y":8000}'::jsonb,
    jsonb_build_object('op','attack','target',-p2)
  ] loop
    failure:=null;
    begin
      perform kv.turn35(p1,o1||jsonb_build_object('op','capture','target',fort)||bad35,t35);
    exception when raise_exception then failure:=sqlerrm;
    end;
    if failure is null then raise exception 'Invalid dispatch accepted %',bad35; end if;
  end loop;

  -- No friend may issue orders against another participant's reserved troops.
  perform kv.turn35(p1,o1||jsonb_build_object('op','rally','target',fort,'delay',30),t35);
  select id,eta into strict rid,when35 from kv.march35 where pid=p1 and mode='rally';
  if when35 is distinct from t35+30000 or (select stock[4] from kv.lord35 where id=p1)<>16000
    then raise exception 'Reservation or deadline failed';end if;
  failure:=null;
  begin
    perform kv.turn35(p2,jsonb_build_object('op','back','mid',rid),t35+1000);
  exception when raise_exception then failure:=sqlerrm;
  end;
  if failure is null then raise exception 'Foreign recall unexpectedly allowed';end if;
  perform kv.turn35(p2,o2||jsonb_build_object('op','join','raid',rid),t35+2000);
  perform kv.resolve35(when35-1);
  if (select count(*) from kv.march35 where mode='rally' and raid=rid)<>2
    then raise exception 'Synchronized gathering failed';end if;
  perform kv.resolve35(when35);
  if not exists (select from kv.march35 where raid=rid and mode='walk' and started=when35
                 group by x,y,tx,ty,eta having count(*)=2)
    then raise exception 'Shared route or departure failed';end if;
  select max(eta) into t35 from kv.march35;
  perform kv.resolve35(t35);
  if (select count(*) from kv.march35 where mode='fight')<>2 then raise exception 'Joint battle not started';end if;
  perform kv.resolve35(t35+7999);
  if (select owner from kv.site35 where id=fort)<>0 then raise exception 'Premature capture';end if;
  perform kv.resolve35(t35+8000);
  if (select owner from kv.site35 where id=fort) is distinct from p1
    or (select count(*) from kv.march35 where mode='back')<>2
    or (select count(*) from kv.lord35 where id in(p1,p2) and wounded>0)<>2
    then raise exception 'Capture, casualties or return failed';end if;
  t35:=t35+120000;
  perform kv.resolve35(t35);
  perform kv.resolve35(t35);
  if exists(select from kv.march35) or exists(select from kv.lord35 l where id in(p1,p2)
      and ((select sum(v) from unnest(l.stock) v)+l.wounded<>120000 or cardinality(l.stock)<>20
           or l.wounded<>(select sum(v) from unnest(l.infirmary) v)
           or array(select l.stock[i]+l.infirmary[i] from generate_series(1,20) i order by i)<>startstock))
      or (select sum(gold) from kv.lord35 where id in(p1,p2)) is distinct from base_gold+2000
    then raise exception 'Return failed or rewards counted more than once';end if;

  -- Concurrent harvest, shared depletion and exactly one payout.
  q1[4]:=10000;q2[9]:=10000;
  o1:=jsonb_set(o1,'{q}',to_jsonb(q1));
  o2:=jsonb_set(o2,'{q}',to_jsonb(q2));
  select sum(grain) into base_grain from kv.lord35 where id in(p1,p2);
  perform kv.turn35(p1,o1||jsonb_build_object('op','gather','target',farm),t35);
  perform kv.turn35(p2,o2||jsonb_build_object('op','gather','target',farm),t35);
  t35:=t35+120000;
  perform kv.resolve35(t35);
  if exists(select from kv.march35)
    or (select sum(grain) from kv.lord35 where id in(p1,p2)) is distinct from base_grain+5000
    then raise exception 'Harvest race incorrectly resolved';end if;

  -- Voluntary recall before arrival must not pay a harvest.
  perform kv.turn35(p1,o1||jsonb_build_object('op','gather','target',farm),t35);
  select id into strict mid from kv.march35 where pid=p1;
  perform kv.turn35(p1,jsonb_build_object('op','back','mid',mid),t35+1000);
  t35:=t35+60000;
  perform kv.resolve35(t35);
  if exists(select from kv.march35)
    or (select sum(grain) from kv.lord35 where id in(p1,p2)) is distinct from base_grain+5000
    then raise exception 'Recall before harvest failed';end if;

  -- A guard remains in the allied city until recalled.
  perform kv.turn35(p1,o1||jsonb_build_object('op','aid','target',-p2),t35);
  t35:=t35+120000;
  perform kv.resolve35(t35);
  select id into strict mid from kv.march35 where pid=p1 and mode='guard' and target=-p2;
  perform kv.turn35(p1,jsonb_build_object('op','back','mid',mid),t35);
  t35:=t35+60000;
  perform kv.resolve35(t35);
  -- A gathering without any allies must cancel rather than execute a solo raid.
  update kv.site35 set owner=0,until_ms=0 where id=fort;
  perform kv.turn35(p1,o1||jsonb_build_object('op','rally','target',fort,'delay',30),t35);
  perform kv.resolve35(t35+120000);
  if exists(select from kv.march35) or exists(select from kv.lord35 l where id in(p1,p2)
    and (select sum(v) from unnest(l.stock) v)+l.wounded<>120000)
    then raise exception 'Guard or cancelled rally failed to restore units';end if;
  -- A stop uses the interpolated location and a redirect cannot change reserved troops.
  t35:=t35+120000;
  perform kv.turn35(p1,o1||jsonb_build_object('op','move','x',free_x+12,'y',free_y),t35);
  select id into strict mid from kv.march35 where pid=p1;
  select stock into strict saved35 from kv.lord35 where id=p1;
  perform kv.turn35(p1,jsonb_build_object('op','stop','mid',mid),t35+1000);
  if not exists(select from kv.march35 where pid=p1 and mode='idle' and x=free_x+3 and y=free_y)
    then raise exception 'Interpolation failed'; end if;
  failure:=null;
  begin
    perform kv.turn35(p1,o2||jsonb_build_object('op','gather','target',farm,'mid',mid),t35+2000);
  exception when raise_exception then failure:=sqlerrm;
  end;
  if failure is null then raise exception 'Changed composition outside the city';end if;
  perform kv.turn35(p1,jsonb_build_object('op','gather','target',farm,'mid',mid),t35+2000);
  if not exists(select from kv.march35 a where a.pid=p1 and a.q=q1 and a.heroes=array[0,1] and a.x=free_x+3)
    or (select stock from kv.lord35 where id=p1)<>saved35
    then raise exception 'Redirect deducted troops twice or changed composition';end if;
  t35:=t35+120000;
  perform kv.resolve35(t35);

  -- PvP raid transfers gold, removes attacker protection and shields the defeated city.
  update kv.lord35 set team=p2 where id=p2;
  update kv.lord35 set shield=t35+300000 where id=p1;
  select sum(l.gold) into purse35 from kv.lord35 l where l.id in(p1,p2);
  select l.gold into base_gold from kv.lord35 l where l.id=p1;
  q1[4]:=44000;
  o1:=jsonb_set(o1,'{q}',to_jsonb(q1));
  perform kv.turn35(p1,o1||jsonb_build_object('op','attack','target',-p2),t35);
  t35:=t35+120000;
  perform kv.resolve35(t35);
  if exists(select from kv.march35) or (select shield from kv.lord35 where id=p2)<=t35
    or (select shield from kv.lord35 where id=p1)>t35
    or (select sum(gold) from kv.lord35 where id in(p1,p2))<>purse35
    or (select gold from kv.lord35 where id=p1)<=base_gold then raise exception 'PvP raid failed'; end if;
  failure:=null;
  begin
    perform kv.turn35(p1,o1||jsonb_build_object('op','attack','target',-p2),t35);
  exception when raise_exception then failure:=sqlerrm;
  end;
  if failure is null then raise exception 'Shield did not protect city';end if;
  select count(*) into c from kv.log35 l where l.pid in(p1,p2);
  if c<4 then raise exception 'Missing notifications';end if;
  perform set_config('test35.result',jsonb_build_object('tests','passed','reports',c,'rollback',true)::text,true);
end
$test$;
select current_setting('test35.result')::jsonb as checks;
rollback;
