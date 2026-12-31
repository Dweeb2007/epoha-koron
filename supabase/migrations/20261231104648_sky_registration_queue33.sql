create table guard31.requests33(email text primary key, created timestamptz not null default now());
revoke all on guard31.requests33 from public,anon,authenticated,service_role;
create function public.join33(mail text) returns boolean language plpgsql security definer set search_path='' as $$
declare m text:=lower(trim(mail));
begin
 if m is null or length(m)>254 or m !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}$' then return false;end if;
 perform pg_advisory_xact_lock(73133001);
 delete from guard31.requests33 where created<now()-interval '14 days';
 if (select count(*) from guard31.requests33 where created>now()-interval '1 minute')>=30 or (select count(*) from guard31.requests33)>=1500 then return false;end if;
 insert into guard31.requests33(email) values(m) on conflict do nothing;
 return true;
end$$;
create function public.queue33(done text default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from kv.s6_admins where user_id=auth.uid()) then raise exception 'DENIED';end if;
 if done is not null then delete from guard31.requests33 where email=lower(trim(done));end if;
 return coalesce((select jsonb_agg(x.email order by x.created) from (select * from guard31.requests33 where created>=now()-interval '14 days' order by created limit 30)x),'[]'::jsonb);
end$$;
revoke all on function public.join33(text),public.queue33(text) from public,anon,authenticated;
grant execute on function public.join33(text) to anon;
grant execute on function public.queue33(text) to authenticated;
notify pgrst,'reload schema';
