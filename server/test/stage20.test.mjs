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
 const radio=(id,op,value='',target='',body='',loc='',ref='')=>action(id,'radio',{op,value,target,body,loc,ref});
 const run=async(...args)=>{const r=await radio(...args);assert(r.ok,r.code+args[1]);return r};
 const me=async id=>{const j=(await view(id)).live.social;return j.players.find(a=>a.rel==='me')};
 const a=await me(u),b=await me(v),c=await me(w);
 await run(u,'profile','21','','hello');
 const m=await run(u,'send','global','','@Test 3','home_01:nw_fortress');
 assert((await view(w)).live.radio20.messages.some(z=>z.id===m.messageId));
 await ok(u,'social',{kind:'friend',node:b.port,text:''});await ok(v,'social',{kind:'accept',node:a.port,text:''});
 await run(u,'send','dm',b.token,'secret');
 const room=(await run(u,'create','','','team')).room;
 await run(u,'add',room,b.token);
 await run(v,'send','group',room,'go');
 assert(!(await radio(x,'send','group',room,'outsider')).ok);
 assert(!(await view(x)).live.radio20.messages.some(z=>z.text==='go'));
 await run(v,'block','',a.token);
 assert(!(await view(v)).live.radio20.messages.some(z=>z.id===m.messageId));
 await run(v,'unblock','',a.token);
 await run(w,'flag',String(m.messageId),'','spam');
 await db.exec('reset role');await sql('insert into kv.s6_admins values($1) on conflict do nothing',[x]);await db.exec('set role service_role');
 assert((await view(x)).live.radio20.flags.length);
 await run(x,'mute',String(m.messageId));
 assert(!(await radio(u,'send','global','','spam')).ok);
 assert(!(await action(u,'social',{kind:'world',text:'spam',node:''})).ok);
 await run(v,'reward','1');assert(!(await radio(v,'reward','1')).ok);
 await ok(u,'kvk',{op:'invite',tag:'RIV',value:''});await ok(x,'kvk',{op:'accept',tag:'SEA',value:''});
 await run(x,'send','coal','','join');assert((await view(v)).live.radio20.messages.some(z=>z.text==='join'));
 await ok(u,'kvk',{op:'leave',tag:'RIV',value:''});assert(!(await view(v)).live.radio20.messages.some(z=>z.text==='join'));
 assert(!(await radio(v,'send','coal','','forbidden')).ok);
 await run(v,'leave',room);assert(!(await radio(v,'send','group',room,'forbidden')).ok);
 const ref=await val("insert into kv.s9_log(world,src,dst,kind,loc,tm,detail) values('world_01',$1,$2,'intercept','home_01:nw_fortress',kv.map_ms(),jsonb_build_object('damage',123,'lost',35,'enemyLeft',0)) returning id::text r",[v,x]);
 assert(!(await radio(x,'send','world','','fake','',ref)).ok);
 const report=await run(v,'send','world','','report','home_01:nw_fortress',ref);
 assert(report.live.social.feed.some(m=>m.report?.damage===123&&m.loc==='home_01:nw_fortress'));
 assert(!(await radio(w,'mute',String(report.messageId))).ok);
 assert(!(await radio(v,'send','world','','test','missing')).ok);
 console.log('PASS radio, report, coal, leave, moderation');
}finally{await db.close()}
