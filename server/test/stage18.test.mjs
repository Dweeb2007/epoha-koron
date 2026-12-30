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
 const node='home_01:nw_fortress',id=ids[5];
 const vacant=await val("select node_id r from kv.map_city_slots where world_id='world_01' and school='blue' and user_id is null order by ordinal limit 1");
 assert.equal((await ok(id,'relocate',{node:vacant})).live.fleet.home,vacant);
 assert.equal((await action(id,'relocate',{node:vacant})).code,'MOVE_WAIT');
 await ok(u,'move',{node});await warp(u);await ok(u,'capture');
 await sql("update kv.map_capture set last_ms=kv.map_ms()-180001,ends_ms=kv.map_ms()-1");
 assert((await view(v)).live.claims.some(c=>c.mine&&c.node===node));
 await ok(u,'fortify');
 assert.equal((await ok(u,'fortify')).live.vision.zones[0].level,2);
 assert(!(await action(u,'fortify')).ok);
 const point={x:'-2190',z:'-2191',node:''};
 await ok(u,'course',point);
 await ok(u,'course',{...point,x:'-2200'});
 await ok(x,'move',{node});await warp(x);
 const args={node:(await view(u)).live.fleet.home,enemyFleet:'1'};
 assert.equal((await action(x,'intercept',args)).code,'WAR_NEEDED');
 await sql("insert into kv.s5_wars(a,b,created,begins,ends,status) select m.alliance_id,d.alliance_id,kv.map_ms(),kv.map_ms(),kv.map_ms()+86400000,'active' from kv.map_members m,kv.map_members d where m.user_id=$1 and d.user_id=$2",[u,x]);
 const third=ids[7];await ok(third,'alliance_join',{tag:'SEA'});await ok(third,'course',point);
 await ok(v,'move',{node});await warp(v);await ok(v,'course',point);
 const ally=ids[6];await ok(ally,'alliance_join',{tag:'RIV'});
 await ok(ally,'course',point);await ok(x,'course',point);
 await ok(x,'wing_form',{form:'line'});
 for(const [id,dx] of [[x,-25],[ally,25],[u,0],[v,8],[third,15]]){
 const path=[0,600000].map(ms=>({x:-2190+dx,z:-2191,ms,node}));
 await sql("update kv.map_fleets set path=$2,started=kv.map_ms()-1000,until_ms=kv.map_ms()+599000 where user_id=$1",[id,JSON.stringify(path)]);
 }
 const r=await ok(x,'broadside',args);console.log(r.targets18,r.flank18,r.live.shots18);
 assert.equal(r.targets18,3);assert(r.flank18);assert.equal(r.live.shots18.length,3);
 assert.equal((await action(x,'intercept',args)).code,'SALVO_WAIT');
 assert((await ok(ally,'intercept',args)).damage>0);
 await ok(x,'course',{...point,x:'-2210'});
 assert.equal((await action(x,'broadside',args)).code,'SALVO_WAIT');
 console.log('PASS stage18');
}finally{await db.close()}
