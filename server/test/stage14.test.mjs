import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql','karavan_18_wings.sql','karavan_19_battle.sql','karavan_20_tactics.sql','karavan_21_social.sql','karavan_22_frontiers.sql','karavan_23_captains.sql','karavan_24_shipyard.sql','karavan_25_siege.sql','karavan_26_guilds.sql','karavan_27_skies.sql','karavan_28_throne.sql','karavan_29_kvk.sql','karavan_30_volley.sql','karavan_31_realms.sql','karavan_32_social.sql','karavan_33_inventory.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
 const sql=async(q,args=[]) =>(await db.query(q,args)).rows;
 const val=async(q,args=[]) =>(await sql(q,args))[0].r;
 for(const [i,id] of ids.entries()){
  await sql('insert into auth.users values($1)',[id]);let s=R.newState(id,'Test '+(i+1),'blue',Date.now());s.chapter=i===0?19:11;s.b={hall:5,warehouse:5,shipyard:5,command:3,tavern:5,market:5,alliance:5,academy:5};s.ship.tier=5;s.w={wood:17500,metal:14000,crystal:2000};s.crew=['nika','bram','iva','tikhon','klim','mira'];s.items=Object.fromEntries(Object.keys(R.GD.ITEM).map(k=>[k,40]));await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[id,JSON.stringify(s)]);
  if(id===w)await sql("update kv.map_city_slots set user_id=$1 where world_id='world_02' and slot_id=(select slot_id from kv.map_city_slots where world_id='world_02' and school='blue' order by ordinal limit 1)",[id]);
  await sql('select public.kv_map_snapshot($1)',[id]);
 }
 const action=async(id,act=null,args={},receipt=act?'stage5-'+String(++seq).padStart(8,'0'):null)=>{await sql("update kv.map_play_rate set at=clock_timestamp()-interval '11 seconds' where user_id=$1",[id]);return val('select public.kv_wing_play($1,$2,$3,$4) r',[id,act,receipt,JSON.stringify(args)])};
 const ok=async(...args)=>{const r=await action(...args);assert(r.ok,JSON.stringify(r).slice(0,300));return r};
 const view=id=>ok(id);
 const state=id=>val('select state r from kv.authority_states where user_id=$1',[id]);
 const warp=async id=>{await sql("update kv.map_fleets set until_ms=kv.map_ms()-1 where user_id=$1 and fleet_no=1 and status not in ('idle','capture','season')",[id]);return view(id)};
 await db.exec('set role service_role');
 await ok(u,'alliance_create',{tag:'SEA',name:'Sky Team'});await ok(v,'alliance_join',{tag:'SEA'});await ok(x,'alliance_create',{tag:'RIV',name:'Rival'});
 const call=(id,op,target='',value='',body='')=>ok(id,'guild',{op,target,value,body});
 const bad=async(id,op,target='',value='',body='')=>assert(!(await action(id,'guild',{op,target,value,body})).ok,op);
 const get=async id=>(await view(id)).live.guild14;
 const home=(await view(v)).live.fleet.home,loc='home_01:nw_fortress';
 assert.equal((await get(u)).grade,5);
 await bad(v,'expand');await bad(v,'rank',home,'4');
 await call(u,'rank',home,'4');assert.equal((await get(v)).grade,4);
 await call(v,'notice','','','Сбор в порту');
 await call(v,'order',loc,'','Защитить маяк');
 await call(v,'event',loc,String(Date.now()+3600000),'Вылет');
 const poll=(await call(v,'poll','','','Летим?')).live.guild14.posts[0];
 await call(u,'vote',String(poll.id),'yes');await bad(u,'vote',String(poll.id),'yes');
 await call(v,'delete',String(poll.id));
 await call(u,'rank',home,'2');await bad(v,'notice','','','Проверка');
 await call(v,'give');await call(v,'give');await call(v,'salary');await bad(v,'salary');await call(v,'shop','','wood');
 await call(u,'gift',home);
 for(let i=0;i<10;i++)await call(u,'give');
 await call(u,'expand');await call(u,'lab');await call(u,'grant',home);
 assert.equal((await get(u)).seats,50);
 for(const key of ['job','techJob']){
  await sql("update kv.authority_states set state=jsonb_set(state,array[$2::text],jsonb_build_object('t0',kv.map_ms(),'end',kv.map_ms()+800000)) where user_id=$1",[v,key]);
  const end=(await state(v))[key].end;
  await call(u,'assist',home,key);await bad(u,'assist',home,key);
  assert.equal(end-(await state(v))[key].end,36000);
 }
 await call(u,'league','RIV');
 const link=(await get(x)).links[0];await call(x,'accept',String(link.id));
 assert.equal((await get(x)).root,'SEA');
 assert((await get(x)).posts.some(p=>p.kind==='order'));
 const foe=await val("select alliance_id r from kv.map_members where user_id=$1",[x]);
 assert(!(await action(u,'war_invite',{alliance:foe})).ok);
 await call(u,'end',String(link.id));
 await call(u,'vassal','RIV');await call(x,'accept',String((await get(x)).links[0].id));await call(u,'subsidy','RIV');
 await sql("insert into kv.map_claims(world_id,node_id,owner) select 'world_01',$1,alliance_id from kv.map_members where user_id=$2",[loc,u]);
 await call(u,'land','RIV','',loc);await call(x,'accept',String((await get(x)).links[0].id));
 assert.equal(await val('select owner r from kv.map_claims where node_id=$1',[loc]),foe);
 await call(x,'end',String((await get(x)).links[0].id));await ok(u,'war_invite',{alliance:foe});
 const war=await val("select id r from kv.s5_wars where status='invited'");
 await ok(x,'war_accept',{war});await ok(u,'war_truce',{war});await ok(x,'war_truce',{war});
 assert(!(await action(u,'war_invite',{alliance:foe})).ok);
 const funds=(await get(u)).wood;
 const req={op:'give',target:'',value:'',body:''};
 await ok(u,'guild',req,'deposit-once');assert((await ok(u,'guild',req,'deposit-once')).repeat);
 assert.equal((await get(u)).wood,funds+100);
 await sql("update kv.map_alliances set wood=5000,metal=5000 where tag='SEA'");
 for(let i=0;i<5;i++)await call(u,'expand');
 await bad(u,'expand');assert.equal((await get(u)).seats,150);
 await db.exec("reset role; insert into auth.users select ('40000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid from generate_series(1,147) i; set role service_role");
 await sql("insert into kv.map_members(user_id,alliance_id,role) select ('40000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid,g.id,'member' from generate_series(1,147) i cross join kv.map_alliances g where tag='SEA'");
 await sql("insert into kv.authority_states(user_id,revision,state) select mm.user_id,1,s.state from kv.map_members mm cross join kv.authority_states s where s.user_id=$1 and mm.user_id::text like '40000000-%'",[u]);
 await sql("with open as (select slot_id,row_number() over(order by ordinal) n from kv.map_city_slots where world_id='world_01' and school='blue' and user_id is null order by ordinal limit 147) update kv.map_city_slots h set user_id=('40000000-0000-0000-0000-'||lpad(open.n::text,12,'0'))::uuid from open where h.slot_id=open.slot_id and h.world_id='world_01'");
 assert.equal((await ok(ids[4],'alliance_join',{tag:'SEA'})).live.alliance.count,150);
 assert.equal((await get(u)).roster.length,150);
 assert.equal((await action(ids[5],'alliance_join',{tag:'SEA'})).code,'ALLIANCE_FULL');
 await ok(u,'alliance_transfer',{home});assert.equal((await get(v)).grade,5);assert.equal((await get(u)).grade,4);
 console.log('PASS guild roles, 150 seats, idempotent treasury, payroll, shop, help, council, alliances, war, truce');
}finally{await db.close()}
