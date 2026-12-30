begin;
alter table kv.map_alliances add column wood bigint default 0 not null check(wood>=0), add column metal bigint default 0 not null check(metal>=0),
 add column seats int default 30 not null check(seats between 30 and 150),add column workshop int default 0 not null check(workshop between 0 and 5);
alter table kv.map_members add column grade int default 1 not null check(grade between 1 and 5),add column medals int default 0 not null check(medals>=0),
 add column day14 bigint default 0 not null, add column effort int default 0 not null;
update kv.map_members set grade=case role when 'leader' then 5 when 'officer' then 4 else 1 end;
create function kv.g14_role() returns trigger language plpgsql set search_path='' as $$
begin new.grade:=case new.role when 'leader' then 5 when 'officer' then 4 else least(new.grade,3) end;return new;end $$;
create trigger g14_rank before insert or update of role,grade on kv.map_members for each row execute function kv.g14_role();
create table kv.g14_log(id bigint generated always as identity primary key,g uuid references kv.map_alliances on delete cascade,tm bigint,actor text,op text,detail text);
create index g14_events on kv.g14_log(g,id desc);
create table kv.g14_posts(id bigint generated always as identity primary key,g uuid references kv.map_alliances on delete cascade,author text,kind text,body text,loc text,starts bigint,expires bigint);
create index g14_feed on kv.g14_posts(g,expires);
create table kv.g14_votes(post bigint references kv.g14_posts on delete cascade,u uuid references auth.users on delete cascade,choice boolean,primary key(post,u));
create table kv.g14_help(target uuid references auth.users on delete cascade,job text,started bigint,helper uuid references auth.users on delete cascade,primary key(target,job,started,helper));
create table kv.g14_salary(u uuid primary key references auth.users on delete cascade,paid bigint);
create table kv.g14_links(id bigint generated always as identity primary key,src uuid references kv.map_alliances on delete cascade,dst uuid references kv.map_alliances on delete cascade,kind text,loc text,expires bigint,active boolean default false,check(src<>dst),unique(src,dst,kind,loc));
create index g14_dst on kv.g14_links(dst);
create unique index g14_parent on kv.g14_links(dst) where active and kind in('league','vassal');
-- Never reuse a pending territory grant after capture or a change of ownership.
create function kv.g14_expire_land() returns trigger language plpgsql set search_path='' as $$
begin
 delete from kv.g14_links where src=old.owner and kind='land' and loc=old.node_id;
 return new;
end $$;
create trigger g14_land after update of owner on kv.map_claims for each row when (new.owner is distinct from old.owner) execute function kv.g14_expire_land();
create function kv.g14_root(g uuid) returns uuid language sql stable set search_path='' as $$
 select coalesce((select src from kv.g14_links where active and dst=g and kind in('league','vassal')),g)
$$;
create or replace function kv.s7_friend(a uuid,b uuid,t bigint) returns boolean language sql stable set search_path='' as $$
 select coalesce((a<>b and kv.g14_root(a)=kv.g14_root(b)),false) or exists(select from kv.s7_pacts where active and expires>t and ((src=a and dst=b) or (src=b and dst=a)))
 or exists(select from kv.g14_links where kind='peace' and expires>t and a in(src,dst) and b in(src,dst) and a<>b)
$$;
create function kv.g14_note(team uuid,tm bigint,who text,k text,info text) returns void language sql set search_path='' as $$
 insert into kv.g14_log(g,tm,actor,op,detail) values(team,tm,left(who,32),k,left(info,220))
$$;
create function kv.g14_award(me uuid,tm bigint) returns void language sql set search_path='' as $$
 update kv.map_members set medals=medals+5,effort=case when day14=tm/86400000 then effort+1 else 1 end,day14=tm/86400000 where user_id=me
$$;
create function kv.g14_view(me uuid,team uuid,tm bigint) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('grade',m.grade,'wood',g.wood,'metal',g.metal,'seats',g.seats,'workshop',g.workshop,'medals',m.medals,
 'effort',case when m.day14=tm/86400000 then m.effort else 0 end,'paid',exists(select from kv.g14_salary where u=me and paid=tm/86400000),
 'root',(select tag from kv.map_alliances where id=kv.g14_root(team)),
 'roster',(select jsonb_agg(jsonb_build_object('name',left(s.state->>'name',32),'home',h.node_id,'grade',mm.grade,'self',mm.user_id=me,
 'job',coalesce((s.state->'job'->>'end')::bigint>tm and not exists(select from kv.g14_help where target=mm.user_id and helper=me and job='job' and started=(s.state->'job'->>'t0')::bigint),false),
 'tech',coalesce((s.state->'techJob'->>'end')::bigint>tm and not exists(select from kv.g14_help where target=mm.user_id and helper=me and job='techJob' and started=(s.state->'techJob'->>'t0')::bigint),false)) order by mm.grade desc,h.node_id)
 from kv.map_members mm join kv.map_city_slots h using(user_id) join kv.authority_states s using(user_id) where mm.alliance_id=team),
 'posts',coalesce((select jsonb_agg(z) from (select p.id,p.kind,p.body,p.author,p.loc,p.starts,p.expires,b.tag,
 (select count(*) from kv.g14_votes where post=p.id and choice) yes,(select count(*) from kv.g14_votes where post=p.id and not choice) no,
 (select choice from kv.g14_votes where post=p.id and u=me) voted
 from kv.g14_posts p join kv.map_alliances b on b.id=p.g where p.expires>tm and (p.g=team or (p.kind='order' and kv.g14_root(p.g)=kv.g14_root(team))) order by p.id desc limit 40)z),'[]'),
 'links',coalesce((select jsonb_agg(z) from (select l.id,a.tag src,b.tag dst,l.kind,l.loc,l.active,l.expires from kv.g14_links l join kv.map_alliances a on a.id=l.src join kv.map_alliances b on b.id=l.dst
 where (team in(l.src,l.dst) or (l.active and l.src=kv.g14_root(team))) and (l.expires>tm or l.active) order by l.id desc)z),'[]'),
 'events',coalesce((select jsonb_agg(z) from (select tm14.tm,actor,op,detail from kv.g14_log tm14 where tm14.g=team order by id desc limit 60) z),'[]'))
 from kv.map_alliances g join kv.map_members m on m.alliance_id=g.id and m.user_id=me where g.id=team
$$;
create function kv.g14_do(me uuid,team uuid,s jsonb,tm bigint,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare k text:=args->>'op';dest text:=args->>'target';v text:=btrim(args->>'value');body text:=btrim(args->>'body');
 m kv.map_members;g kv.map_alliances;peer uuid;other_id uuid;other_tag text;nick text:=s->>'name';info text:='';jobstate jsonb;due bigint;start_at bigint;amt int;w int;iron int;cost int;link kv.g14_links;pid bigint;
begin
 select * into m from kv.map_members where user_id=me and alliance_id=team;
 if not found then perform kv.map_fail('JOIN_ALLIANCE');end if;
 select * into strict g from kv.map_alliances where id=team for update;
 if length(body)>160 or body~'[[:cntrl:]]' or length(dest)>120 or length(v)>32 then perform kv.map_fail('BAD_REQUEST');end if;
 if k in ('rank','gift','grant','assist') then
  select h.user_id,left(a.state->>'name',32) into peer,info from kv.map_city_slots h join kv.map_members mm using(user_id) join kv.authority_states a using(user_id) where mm.alliance_id=team and h.world_id=g.world_id and h.node_id=dest and h.user_id<>me;
  if not found then perform kv.map_fail('BAD_TARGET');end if;
 end if;
 if k in ('rank','expand','league','vassal','land','accept','end','subsidy') and m.grade<5 then perform kv.map_fail('LEADER_ONLY');end if;
 if k in ('grant','lab','notice','delete','event') and m.grade<4 then perform kv.map_fail('OFFICER_ONLY');end if;
 if k='rank' and v~'^[1-4]$' then
  update kv.map_members set grade=v::int,role=case when v='4' then 'officer' else 'member' end where user_id=peer;
  info:=info||' → R'||v;
 elsif k in ('give','gift') then
  perform kv.s4_pay(me,s,100,50,0);
  if k='give' then
   update kv.map_alliances set wood=wood+100,metal=metal+50 where id=team;
   perform kv.g14_award(me,tm);
  else perform kv.s4_credit(peer,'wood',100);perform kv.s4_credit(peer,'metal',50);end if;
  info:=info||' · 100 / 50';
 elsif k='assist' and v in ('job','techJob') then
  if not pg_try_advisory_xact_lock(hashtextextended('kv_authority:'||peer::text,0)) then perform kv.map_fail('PORT_BUSY');end if;
  select state into jobstate from kv.authority_states where user_id=peer for update;
  due:=(jobstate->v->>'end')::bigint;start_at:=(jobstate->v->>'t0')::bigint;
  if due is null or start_at is null or due<=tm or (select count(*) from kv.g14_help where target=peer and job=v and started=start_at)>=5 then perform kv.map_fail('HELP_DONE');end if;
  insert into kv.g14_help values(peer,v,start_at,me) on conflict do nothing;
  if not found then perform kv.map_fail('HELP_DONE');end if;
  amt:=least(30000+6000*g.workshop,ceil((due-tm)*.1)::int);
  update kv.authority_states set state=jsonb_set(state,array[v,'end'],to_jsonb(due-amt)),revision=revision+1,updated_at=clock_timestamp() where user_id=peer;
  perform kv.g14_award(me,tm);info:=info||' · −'||ceil(amt/1000.0)||' с';
 elsif k in ('shop','salary') then
  if k='salary' then
   if m.day14<>tm/86400000 or m.effort<2 then perform kv.map_fail('PAY_WAIT');end if;
   insert into kv.g14_salary as sal values(me,tm/86400000) on conflict(u) do update set paid=excluded.paid where sal.paid<excluded.paid;
   if not found then perform kv.map_fail('PAY_WAIT');end if;
   w:=60;iron:=30;cost:=0;
  else
   if v not in ('wood','metal','supply') then perform kv.map_fail('BAD_TARGET');end if;
   w:=case v when 'wood' then 70 when 'supply' then 100 else 0 end;
   iron:=case v when 'metal' then 35 when 'supply' then 50 else 0 end;
   cost:=case when v='supply' then 20 else 10 end;
  end if;
  if m.medals<cost or g.wood<w or g.metal<iron then perform kv.map_fail('GUILD_FUNDS');end if;
  update kv.map_members set medals=medals-cost where user_id=me;
  update kv.map_alliances set wood=wood-w,metal=metal-iron where id=team;
  perform kv.s4_credit(me,'wood',w);perform kv.s4_credit(me,'metal',iron);
  info:=w||' / '||iron;
 elsif k in ('expand','lab','grant') then
  if k='expand' and g.seats<150 then w:=500;iron:=250;
  elsif k='lab' and g.workshop<5 then w:=300*(g.workshop+1);iron:=w/2;
  elsif k='grant' then w:=100;iron:=50;
  else perform kv.map_fail('TECH_MAX');end if;
  if g.wood<w or g.metal<iron then perform kv.map_fail('GUILD_FUNDS');end if;
  update kv.map_alliances set wood=wood-w,metal=metal-iron,seats=seats+case when k='expand' then 20 else 0 end,workshop=workshop+case when k='lab' then 1 else 0 end where id=team;
  if k='grant' then perform kv.s4_credit(peer,'wood',w);perform kv.s4_credit(peer,'metal',iron);end if;
  info:=info||' · '||w||' / '||iron;
 elsif k in ('poll','notice','event','order') then
  if m.grade<2 or (m.grade<3 and k='order') then perform kv.map_fail('OFFICER_ONLY');end if;
  if length(body)<2 or (k in ('event','order') and not exists(select from kv.map_nodes where id=dest)) then perform kv.map_fail('BAD_TARGET');end if;
  if k='event' and v!~'^[0-9]{13}$' then perform kv.map_fail('BAD_REQUEST');end if;
  start_at:=case when k='event' then v::bigint else tm end;
  if start_at<tm or start_at>tm+2592000000 then perform kv.map_fail('DATE_INVALID');end if;
  if (select count(*) from kv.g14_posts where g14_posts.g=team and expires>tm)>=20 then perform kv.map_fail('BOARD_FULL');end if;
  insert into kv.g14_posts(g,author,kind,body,loc,starts,expires) values(team,nick,k,body,case when k in ('event','order') then dest end,start_at,start_at+case k when 'notice' then 604800000 when 'order' then 21600000 else 86400000 end);
  info:=body;
 elsif k='delete' then
  delete from kv.g14_posts where g14_posts.g=team and id::text=dest returning kv.g14_posts.body into info;
  if not found then perform kv.map_fail('BAD_TARGET');end if;
 elsif k='vote' and v in ('yes','no') then
  select id into pid from kv.g14_posts where g14_posts.g=team and id::text=dest and kind='poll' and expires>tm;
  if not found then perform kv.map_fail('BAD_TARGET');end if;
  insert into kv.g14_votes values(pid,me,v='yes') on conflict do nothing;
  if not found then perform kv.map_fail('VOTED');end if;
  return '{"ok":true,"code":"G14_OK"}';
 elsif k in ('league','vassal','land','accept','end','subsidy') then
  delete from kv.g14_links where not active and expires<=tm and team in(src,dst);
  if k in ('accept','end') then
   select * into link from kv.g14_links where id::text=dest and team in(src,dst) and kind<>'peace' for update;
   if not found or (k='accept' and (link.dst<>team or link.active)) then perform kv.map_fail('BAD_TARGET');end if;
   other_id:=case when link.src=team then link.dst else link.src end;
   select tag into other_tag from kv.map_alliances where id=other_id;
  else
   select id,tag into other_id,other_tag from kv.map_alliances where world_id=g.world_id and tag=upper(dest) and id<>team;
   if not found then perform kv.map_fail('BAD_TARGET');end if;
  end if;
  if k='end' then delete from kv.g14_links where id=link.id;
  elsif k='subsidy' then
   if not exists(select from kv.g14_links where active and kind='vassal' and team in(src,dst) and other_id in(src,dst)) then perform kv.map_fail('BAD_TARGET');end if;
   if g.wood<100 or g.metal<50 then perform kv.map_fail('GUILD_FUNDS');end if;
   update kv.map_alliances set wood=wood-100,metal=metal-50 where id=team;
   update kv.map_alliances set wood=wood+100,metal=metal+50 where id=other_id;
  else
   if exists(select from kv.s5_wars where status in ('active','invited') and (ends is null or ends>tm) and (team in(a,b) or other_id in(a,b))) then perform kv.map_fail('WAR_BUSY');end if;
   if k in ('league','vassal') and exists(select from kv.g14_links where kind in ('league','vassal') and src=team and dst=other_id) then perform kv.map_fail('LINK_BUSY');end if;
   if k='land' or link.kind='land' then
    if k='land' then
     if exists(select from kv.map_capture where world_id=g.world_id and node_id=body) then perform kv.map_fail('FLEET_BUSY');end if;
     if not exists(select from kv.map_claims where world_id=g.world_id and owner=team and node_id=body) then perform kv.map_fail('BAD_TARGET');end if;
    else
     if exists(select from kv.map_capture where world_id=g.world_id and node_id=link.loc) then perform kv.map_fail('FLEET_BUSY');end if;
     update kv.map_claims set owner=team where owner=other_id and world_id=g.world_id and node_id=link.loc;
     if not found then perform kv.map_fail('BAD_TARGET');end if;
     delete from kv.g14_links where src=other_id and kind='land' and loc=link.loc;
    end if;
   elsif k='accept' then
    if exists(select from kv.map_fleets f join kv.map_members mm using(user_id) where mm.alliance_id=team and f.status='capture') then perform kv.map_fail('FLEET_BUSY');end if;
    if kv.g14_root(other_id)<>other_id or kv.g14_root(team)<>team or exists(select from kv.g14_links where active and src=team) then perform kv.map_fail('LINK_BUSY');end if;
    update kv.g14_links set active=true where id=link.id;
    delete from kv.g14_links where not active and kind in ('league','vassal') and team in(src,dst);
   elsif kv.g14_root(team)<>team or kv.g14_root(other_id)<>other_id or exists(select from kv.g14_links where active and src=other_id) then perform kv.map_fail('LINK_BUSY');
   end if;
   if k<>'accept' then
    insert into kv.g14_links(src,dst,kind,loc,expires) values(team,other_id,k,case when k='land' then body else '' end,tm+86400000) on conflict do nothing;
    if not found then perform kv.map_fail('LINK_BUSY');end if;
   end if;
  end if;
  info:=coalesce(link.kind,k)||' '||coalesce(link.loc,body);
  perform kv.g14_note(other_id,tm,g.tag,k,info);
  info:=other_tag||' · '||info;
 else perform kv.map_fail('BAD_REQUEST');end if;
 perform kv.g14_note(team,tm,nick,k,info);
 return '{"ok":true,"code":"G14_OK"}';
end $$;
do $acl$
declare fn regprocedure;rel text;
begin
 foreach rel in array array['g14_log','g14_posts','g14_votes','g14_links','g14_salary','g14_help'] loop
  execute format('alter table kv.%I enable row level security',rel);
  execute format('revoke all on kv.%I from public,anon,authenticated',rel);
  execute format('grant select,insert,update,delete on kv.%I to service_role',rel);
 end loop;
 grant usage on sequence kv.g14_log_id_seq,kv.g14_posts_id_seq,kv.g14_links_id_seq to service_role;
 for fn in select oid::regprocedure from pg_proc where pronamespace='kv'::regnamespace and proname like 'g14%' loop
  execute format('revoke all on function %s from public,anon,authenticated',fn);
  execute format('grant execute on function %s to service_role',fn);
 end loop;
end $acl$;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.s8_map_live_slot(uuid,bigint,int)'::regprocedure);
 src:=replace(src,'''defense'',kv.port_status','''guild14'',kv.g14_view(p_user,a,t),''defense'',kv.port_status');
 src:=replace(src,'''tag'',g.tag,''name'',g.name,''count''','''tag'',g.tag,''name'',g.name,''seats'',g.seats,''count''');
 if strpos(src,'g14_view')=0 then raise exception 'view';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'action_args:=case p_action when',$a$action_args:=case p_action when 'guild' then array['op','target','value','body'] when$a$);
 src:=replace(src,'alliance_id=guild.id)>=30','alliance_id=guild.id)>=guild.seats');
 src:=replace(src,$a$if p_action='defense' then$a$,$b$if p_action='guild' then res:=kv.g14_do(p_user,a,s,t,p_args);
 elsif p_action='defense' then$b$);
 src:=replace(src,'if oa=a then perform kv.map_fail(''ALREADY_OWNED'');','if kv.s7_friend(a,oa,t) then perform kv.map_fail(''FRIENDLY'');end if; if oa=a then perform kv.map_fail(''ALREADY_OWNED'');');
 src:=replace(src,$a$if p_action in ('attack_player','siege','attack') then$a$,$b$
  if (res->>'ok')::boolean and a is not null then
   if p_action='alliance_transfer' then delete from kv.g14_links where src=a and not active and kind<>'peace';end if;
   if p_action='alliance_donate' then perform kv.g14_award(p_user,t);end if;
   if p_action in ('alliance_promote','alliance_transfer','alliance_research','war_invite','war_accept','war_decline','war_truce','pact_offer','pact_accept','pact_end') then
    perform kv.g14_note(a,t,s->>'name',p_action,coalesce(p_args->>'home',p_args->>'tech',p_args->>'war',p_args->>'alliance',''));
   end if;
  end if;
  if p_action in ('attack_player','siege','attack') then$b$);
 if strpos(src,'g14_do')=0 or strpos(src,'g14_award')=0 or strpos(src,'>=guild.seats')=0 then raise exception 'gateway';end if;execute src;
 src:=pg_get_functiondef('kv.s7_s5_war_command(uuid,bigint,jsonb,uuid,text,jsonb)'::regprocedure);
 src:=replace(src,'if exists(select from kv.s7_pacts',$a$if kv.s7_friend(p_a,foe,t) then perform kv.map_fail('PACT_WAR');end if;
  if exists(select from kv.s7_pacts$a$);
 src:=replace(src,'if w.truce_a and w.truce_b then',$a$if w.truce_a and w.truce_b then
   insert into kv.g14_links(src,dst,kind,loc,expires) values(w.a,w.b,'peace','',t+86400000)
   on conflict(src,dst,kind,loc) do update set expires=excluded.expires;$a$);
 if strpos(src,'g14_links')=0 or strpos(src,'kv.s7_friend')=0 then raise exception 'truce';end if;execute src;
end $patch$;
commit;
