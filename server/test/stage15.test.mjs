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
 const snap=await val('select public.kv_map_snapshot($1) r',[u]);
 const sites=snap.nodes.filter(o=>o.sky);
 console.log('sites',sites.length);
 assert.equal(sites.length,49);
 assert(!(await action(x,'move',{node:'home_01:sky_citadel'})).ok);
 const point=async code=>{let node=code==='citadel'?'home_01:sky_citadel':'home_01:nw_sky_'+code;
 const r=await ok(u,'move',{node});assert(r.duration>0);const s=(await warp(u)).live;assert.equal(s.fleet.node,node);return s};
 await point('trader');await ok(u,'sky_visit');assert.equal((await action(u,'sky_visit')).code,'SKY_USED');
 await point('yard');await sql('update kv.map_fleets set hp=500 where user_id=$1',[u]);assert.equal((await ok(u,'sky_visit')).live.fleet.hp,900);
 await point('vault');assert.equal((await action(u,'sky_visit')).code,'SKY_KEY');
 for(const k of ['maze','secret','vault']){await point(k);await ok(u,'sky_visit')}
 await point('citadel');await ok(u,'capture');
 await sql("update kv.map_capture set last_ms=kv.map_ms()-180001,ends_ms=kv.map_ms()-1");
 assert((await view(u)).live.claims.some(c=>c.mine&&c.node==='home_01:sky_citadel'));
 await point('capital');assert((await ok(u,'attack')).damage>0);await warp(u);
 await point('mine');await ok(u,'gather');await warp(u);
 console.log('PASS map, vault, citadel, pirate, crystal mine');
 await db.exec('reset role');
 const [cycle]=await sql("select count(distinct kv.sky_weather('world_01',i*1800000)) wx,count(distinct kv.sky_merchant(i*1800000)) stops from generate_series(0,5) i");
 assert.equal(Number(cycle.wx),6);assert.equal(Number(cycle.stops),4);
 for(const wx of [5,4]){
  await db.exec(`create or replace function kv.sky_weather(w text,tm bigint) returns int language sql immutable set search_path='' as $$select ${wx}$$`);
  const [r]=await sql("select kv.map_route('world_01','home_01:nw_sky_gate','home_01:sky_citadel',19,100) path");
  assert(wx===5?r.path.length===2:r.path.length>2);
 }
 console.log('PASS forecast, merchant and storm detour');
}finally{await db.close()}
