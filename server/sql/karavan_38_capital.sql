begin;
do $patch$
declare src text;
begin
 src:=pg_get_functiondef('kv.city_cap(jsonb,text)'::regprocedure);
 src:=replace(src,'coalesce((s->''b''->>''warehouse'')::int,0) w','greatest(coalesce((s->''b''->>''warehouse'')::int,0),(s#>>''{city26,levels,warehouse}'')::int) w');
 if strpos(src,'city26')=0 then raise exception 'warehouse';end if;execute src;
 src:=pg_get_functiondef('kv.port_status(uuid,bigint)'::regprocedure);
 src:=replace(src,'500+500*coalesce', $x$coalesce((a.state#>>'{city26,wall}')::int,0) rampart,
 coalesce((a.state#>>'{city26,turrets}')::int,0) towers26,
 greatest(0,coalesce((a.state#>>'{city26,levels,tower}')::int,0)-5) extra26,
 500+250*coalesce((a.state#>>'{city26,wall}')::int,0)+500*coalesce$x$);
 src:=replace(src,'''counter'',100+12*tower','''wall26'',rampart,''turrets26'',towers26,''counter'',100+20*towers26+2*extra26+12*tower');
 if strpos(src,'wall26')=0 or strpos(src,'city26')=0 then raise exception 'defense';end if;execute src;
 src:=pg_get_functiondef('public.kv_wing_play(uuid,text,text,jsonb)'::regprocedure);
 src:=replace(src,'.04*(guard13->>''tower'')::int','.04*(guard13->>''tower'')::int+.05*(guard13->>''wall26'')::int');
 if strpos(src,'wall26')=0 then raise exception 'siege';end if;execute src;
end $patch$;
commit;
