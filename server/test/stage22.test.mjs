import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql','karavan_18_wings.sql','karavan_19_battle.sql','karavan_20_tactics.sql','karavan_21_social.sql','karavan_22_frontiers.sql','karavan_23_captains.sql','karavan_24_shipyard.sql','karavan_25_siege.sql','karavan_26_guilds.sql','karavan_27_skies.sql','karavan_28_throne.sql','karavan_29_kvk.sql','karavan_30_volley.sql','karavan_31_realms.sql','karavan_32_social.sql','karavan_33_inventory.sql','karavan_34_festival.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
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
 const day=(await view(u)).live.festival.day;
 const claim=(op,id=u)=>ok(id,'festival',{op,day:String(day)});
 await ok(u,'alliance_create',{tag:'SEA',name:'Sky Team'});await ok(v,'alliance_join',{tag:'SEA'});await ok(x,'alliance_create',{tag:'RIV',name:'Rival'});
 await claim('login');
 assert(!(await action(u,'festival',{op:'login',day:String(day)})).ok);
 assert(!(await action(u,'festival',{op:'event',day:String(day)})).ok);
 const args={kind:'5',rank:'1',qty:'1',target:''};
 for(const id of [u,v,x]){
 await ok(id,'inventory',{...args,op:'daily'});
 await ok(id,'inventory',{...args,op:'use'},'open-test22');
 await ok(id,'inventory',{...args,op:'use'},'open-test22');
 assert.equal((await view(id)).live.festival.counts[3],1);
 }
 assert.equal((await claim('q4')).prize,'5.1');
 const boards=(await claim('board')).boards;
 assert.equal(boards[1].top[0].name,'SEA');assert.equal(boards[1].top[1].rank,2);
 assert.equal(boards[0].rank,1);
 const receipt=async(act,success=true,damage=0)=>sql('insert into kv.map_receipts(user_id,id,request,result) values($1,$2,$3,$4)',[u,'fixture-'+(++seq),JSON.stringify({action:act}),JSON.stringify({ok:success,damage})]);
 await receipt('attack',true,0);await receipt('move',false);
 assert(!(await action(u,'festival',{op:'q3',day:String(day)})).ok);
 assert(!(await action(u,'festival',{op:'login',day:String(day-1)})).ok);
 for(let i=0;i<7;i++)await receipt('move');
 await receipt('attack',true,5);await receipt('gather');await receipt('mission_start');
 const f=(await view(u)).live.festival;
 assert.deepEqual(f.counts,[5,1,1,1,1]);
 assert.equal(f.points,37+[10,6,8,3,10][day%5]);
 for(const q of ['q1','q2','q3','q5'])await claim(q);
 assert.equal((await claim('event')).prize,'25.2');
 assert(!(await action(u,'festival',{op:'event',day:String(day)})).ok);
 await db.exec("update kv.race22 set wk=wk-7");
 assert.equal((await claim('team')).prize,'6.5');
 assert.equal((await claim('solo',u)).prize,'7.5');
 assert(!(await action(u,'festival',{op:'team',day:String(day)})).ok);
 assert(!(await action(w,'festival',{op:'solo',day:String(day)})).ok);
 console.log('PASS festival');
}finally{await db.close()}
