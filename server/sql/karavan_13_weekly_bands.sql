-- Preserve the original weekly bands at every town hall level (1–2, 3–4, 5).
begin;
create or replace function kv.s5_catalog_visible(c kv.s5_catalog,s jsonb,t bigint) returns boolean language sql stable security invoker set search_path='' as $$
 select (s->>'chapter')::int>=c.chapter_min and coalesce((s->'b'->>'hall')::int,1)>=c.hall_min and
 case c.kind when 'daily' then c.band=least(5,greatest(1,coalesce((s->'b'->>'hall')::int,1)))
 when 'weekly' then c.band=case when coalesce((s->'b'->>'hall')::int,1)>=5 then 3 when coalesce((s->'b'->>'hall')::int,1)>=3 then 2 else 1 end
 when 'rotating' then c.band=5+mod(kv.s5_week(t)-kv.s5_week(1798588800000)+110000,11)
 else true end
$$;
commit;
