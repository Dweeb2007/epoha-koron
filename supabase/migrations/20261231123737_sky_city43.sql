create table kv.gift43(sender uuid references auth.users on delete cascade, receipt uuid, recipient uuid references auth.users on delete cascade,wood int,metal int,crystal int,created timestamptz default now(),primary key(sender,receipt));
create table kv.marks43(owner_id uuid references auth.users on delete cascade,peer uuid references auth.users on delete cascade,primary key(owner_id,peer));
alter table kv.gift43 enable row level security;
alter table kv.marks43 enable row level security;
revoke all on kv.gift43,kv.marks43 from public,anon,authenticated;
create function public.city43(op text,target uuid default null,receipt_id uuid default null,wood int default 0,metal int default 0,crystal int default 0)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();other uuid;wid text;s jsonb;prev kv.gift43;
begin
 if me is null or not kv.allow32(me) then raise exception 'denied';end if;
 select world_id into wid from kv.map_city_slots where user_id=me;
 if wid is null then return '{"error":"WORLD"}';end if;
 if op='send' then perform pg_advisory_xact_lock(hashtextextended('kv_map_play:'||wid,0));end if;
 perform pg_advisory_xact_lock(hashtextextended('kv_authority:'||me::text,0));
 if op='list' then return jsonb_build_object('tokens',coalesce((select jsonb_agg(p.token) from kv.marks43 m join kv.s10_ports p on p.u=m.peer where m.owner_id=me),'[]'));end if;
 select p.u into other from kv.s10_ports p join kv.map_city_slots h on h.user_id=p.u where p.token=target and h.world_id=wid;
 if other is null or other=me then return '{"error":"TARGET"}';end if;
 if op='remove' then delete from kv.marks43 where owner_id=me and peer=other;return '{"ok":true}';end if;
 if op='mark' then insert into kv.marks43 values(me,other) on conflict do nothing;return '{"ok":true}';end if;
 if op is distinct from 'send' or receipt_id is null or wood is null or metal is null or crystal is null or least(wood,metal,crystal)<0 or greatest(wood,metal,crystal)=0 then return '{"error":"AMOUNT"}';end if;
 select * into prev from kv.gift43 where sender=me and receipt=receipt_id;
 if found then
 if (prev.recipient,prev.wood,prev.metal,prev.crystal) is distinct from (other,wood,metal,crystal) then return '{"error":"CONFLICT"}';end if;
 return '{"ok":true,"repeat":true}';end if;
 if kv.block20(me,other) or not (exists(select from kv.map_members a join kv.map_members b using(alliance_id) where a.user_id=me and b.user_id=other) or exists(select from kv.s9_friends where accepted and ((src=me and dst=other) or (src=other and dst=me)))) then return '{"error":"ALLY"}';end if;
 select state into strict s from kv.authority_states where user_id=me for update;
 if (s#>>'{w,wood}')::int<wood or (s#>>'{w,metal}')::int<metal or (s#>>'{w,crystal}')::int<crystal then return '{"error":"FUNDS"}';end if;
 insert into kv.gift43(sender,receipt,recipient,wood,metal,crystal) values(me,receipt_id,other,wood,metal,crystal);
 perform kv.s4_pay(me,s,wood,metal,crystal);
 if wood>0 then perform kv.s4_credit(other,'wood',wood);end if;
 if metal>0 then perform kv.s4_credit(other,'metal',metal);end if;
 if crystal>0 then perform kv.s4_credit(other,'crystal',crystal);end if;
 return '{"ok":true}';
end$$;
revoke all on function public.city43(text,uuid,uuid,int,int,int) from public,anon;
grant execute on function public.city43(text,uuid,uuid,int,int,int) to authenticated;
notify pgrst,'reload schema';
