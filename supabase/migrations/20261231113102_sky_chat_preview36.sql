create function public.chat_preview36() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); t bigint:=kv.map_ms(); s jsonb; z jsonb;
begin
 if u is null or not kv.allow32(u) or not exists(select from kv.map_fleets where user_id=u) then return '[]';end if;
 s:=kv.s9_view(u,t);z:=kv.extra20(u,t);
 return (select coalesce(jsonb_agg(jsonb_build_object('kind',x->>'kind','text',left(x->>'text',110),'name',coalesce(x->>'nick',(select p->>'nick' from jsonb_array_elements(s->'players') p where p->>'port'=x->>'src' limit 1),'Капитан'),'peer',case when x->>'kind'='dm' then case when x->>'src'=s->>'me' then x->>'dst' else x->>'src' end when x->>'kind'='group' then x->>'room' else '' end) order by (x->>'id')::bigint),'[]') from (select x from jsonb_array_elements(coalesce(s->'feed','[]')||coalesce(z->'messages','[]')) x where x->>'kind' in ('world','global','guild','group','coal','dm') order by (x->>'id')::bigint desc limit 2) last_two);
end$$;
revoke all on function public.chat_preview36() from public,anon;
grant execute on function public.chat_preview36() to authenticated;
notify pgrst,'reload schema';
