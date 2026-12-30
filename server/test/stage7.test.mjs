import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
 const sql=async(q,args=[]) =>(await db.query(q,args)).rows;
 const val=async(q,args=[]) =>(await sql(q,args))[0].r;
 for(const [i,id] of ids.entries()){
  await sql('insert into auth.users values($1)',[id]);let s=R.newState(id,'Test '+(i+1),'blue',Date.now());s.chapter=i===0?19:11;s.b={hall:5,warehouse:5,shipyard:5,command:3,tavern:5,market:5,alliance:5,academy:5};s.ship.tier=5;s.w={wood:17500,metal:14000,crystal:2000};s.crew=['nika','bram','iva','tikhon','klim','mira'];s.items=Object.fromEntries(Object.keys(R.GD.ITEM).map(k=>[k,40]));await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[id,JSON.stringify(s)]);
  if(id===w)await sql("update kv.map_city_slots set user_id=$1 where world_id='world_02' and slot_id=(select slot_id from kv.map_city_slots where world_id='world_02' and school='blue' order by ordinal limit 1)",[id]);
  await sql('select public.kv_map_snapshot($1)',[id]);
 }
 const action=async(id,act=null,args={},receipt=act?'stage5-'+String(++seq).padStart(8,'0'):null)=>{await sql("update kv.map_play_rate set at=clock_timestamp()-interval '11 seconds' where user_id=$1",[id]);return val('select public.kv_season_play($1,$2,$3,$4) r',[id,act,receipt,JSON.stringify(args)])};
 const ok=async(...args)=>{const r=await action(...args);assert(r.ok,JSON.stringify(r).slice(0,300));return r};
 const view=id=>ok(id);
 const state=id=>val('select state r from kv.authority_states where user_id=$1',[id]);
 const warp=async id=>{await sql("update kv.map_fleets set until_ms=kv.map_ms()-1 where user_id=$1 and fleet_no=1 and status not in ('idle','capture','season')",[id]);return view(id)};
 const go=async(id,node)=>{await ok(id,'move',{node});return warp(id)};
 const home=async id=>{await ok(id,'return');return warp(id)};

 await ok(u,'alliance_create',{tag:'AAA',name:'Alpha'});await ok(v,'alliance_create',{tag:'BBB',name:'Bravo'});
 const other=(await view(u)).live.stage7.partners[0].id;
 async function trade(){
  const {offer}=await ok(v,'trade_offer',{scope:'world',give:'wood',giveQty:'30',ask:'metal',askQty:'20'});
  const voyage=await ok(u,'trade_accept',{offer});
  assert.equal(voyage.duration,voyage.live.fleet.path.at(-1).ms);
  await sql("update kv.s4_trade set eta=kv.map_ms()-1 where id=$1",[offer]);await warp(u);
  return voyage.duration;
 }
 const baseline=await trade();
 await ok(u,'pact_offer',{alliance:other});
 const src=(await view(v)).live.stage7.partners[0];assert(src.incoming);
 await ok(v,'pact_accept',{alliance:src.id});
 assert((await view(u)).live.stage7.partners[0].active);
 assert.equal(await trade(),Math.floor(baseline*.8));console.log('PASS partner trade duration, route and arrival');
 assert.equal((await action(u,'war_invite',{alliance:other})).code,'PACT_WAR');
 await ok(u,'pact_end',{alliance:other});await ok(u,'war_invite',{alliance:other});
 const monday=Number(await val("select (kv.s5_week(kv.map_ms())*7-3)*86400000 r"));
 for(const [day,teams] of [[0,[1,1,1,1]],[5,[2,1,2,1]],[6,[2,2,2,1]]]){
 const tm=monday+day*86400000+1000;
 const m=await val('insert into kv.s5_arena(practice,created,ends,last_ms,finished,winner,season_no) values(false,$1,$1,$1,$1,1,1) returning id r',[tm]);
 for(let i=0;i<4;i++)await sql("insert into kv.s5_arena_player(match_id,slot,user_id,team,name,damage,is_bot) values($1,$2,$3,$4,'Tester',$5,false)",[m,i+1,ids[i],teams[i],100-i]);
 }
 const bracket=await val('select kv.s7_cup($1) r',[monday+7*86400000-1]);assert.equal(bracket.length,4);assert.equal(bracket.find(x=>x.place===1).seed,4);
 await sql("insert into kv.s5_navigation_vote values(1,$1,'world_01','dispatcher',1)",[u]);
 assert.equal(Number(await val("select kv.s7_delay('world_01',1801008001000) r")),59000);
 await db.exec('set role service_role');assert((await val('select public.kv_season_play($1) r',[u])).live.stage7);
 console.log('PASS playoff upset, dispatcher timing, real service permissions');
 console.log('PASS pact, war exclusion, termination');
}finally{await db.close()}
