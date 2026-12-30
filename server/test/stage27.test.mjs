import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql','karavan_18_wings.sql','karavan_19_battle.sql','karavan_20_tactics.sql','karavan_21_social.sql','karavan_22_frontiers.sql','karavan_23_captains.sql','karavan_24_shipyard.sql','karavan_25_siege.sql','karavan_26_guilds.sql','karavan_27_skies.sql','karavan_28_throne.sql','karavan_29_kvk.sql','karavan_30_volley.sql','karavan_31_realms.sql','karavan_32_social.sql','karavan_33_inventory.sql','karavan_34_festival.sql','karavan_35_raids.sql','karavan_36_forge.sql','karavan_37_market.sql','karavan_38_capital.sql','karavan_39_journal.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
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
 const data=JSON.parse(fs.readFileSync('docs/js/book27.js','utf8').trim().slice('window.Book27='.length,-1));
 const defs=await sql('select * from kv.goals27 order by id');
 assert.equal(defs.length,506);
 defs.forEach(({id,cat,metric,need,r,prev,k})=>assert.deepEqual([cat,data.metrics.findIndex(z=>z[0]===metric),need,r,prev,k],data.rows[id-1]));
 const day=String((await view(u)).live.festival.day);
 const args=(op,id)=>({op,id:String(id),day});
 const get=async(op,id,key)=>(await ok(u,'journal',args(op,id),key)).journal;
 const deny=async(op,id)=>assert(!(await action(u,'journal',args(op,id))).ok);
 const init=await get('view',0);
 assert(init.owned.includes('nika'));assert.equal(init.life.hall,5);
 await deny('take',2);await deny('title',1);await deny('take',501);
 await get('take',1,'journal-first-27');await get('take',1,'journal-first-27');
 await deny('take',1);await deny('take',507);
 await get('take',401);assert.equal((await get('title',1)).title,1);
 await deny('title',8);
 const bag={op:'daily',kind:'5',rank:'1',qty:'1',target:''};
 await ok(u,'inventory',bag);await ok(u,'inventory',{...bag,op:'use'});
 await get('take',206);
 await sql("insert into kv.s5_metrics select $1,kv.map_ms()/86400000,m,'any',1000 from unnest(array['flight_completed','resource_gathered','contract_delivered']) m on conflict do nothing",[u]);
 for(const id of [2,201,202,231,232,233,241,242,501,504,281])assert((await get('take',id)).reward);
 await deny('take',501);
 assert(!(await action(v,'journal',args('take',501))).ok);
 assert(!(await action(u,'journal',{...args('take',211),day:String(+day-1)})).ok);
 const maxed=await state(v);
 maxed.chapter=21;maxed.academyLv=25;
 maxed.city26={levels:Object.fromEntries(Object.keys(R.KIND).map(k=>[k,25])),workers:{mine:10,sawmill:10,quarry:10},wall:5};
 await sql('update kv.authority_states set state=$2 where user_id=$1',[v,JSON.stringify(maxed)]);
 await sql("insert into kv.s4_captains(user_id,id) select $1,id from kv.s4_captain_catalog on conflict do nothing",[v]);
 await sql("update kv.s4_captains set stars=6,gear='{5,5,5,5,5,5}' where user_id=$1",[v]);
 await sql("insert into kv.wings(user_id,fleet_no) values($1,1) on conflict do nothing",[v]);
 for(const kind of ['guard','jet','gun','bomb','medic','scout','haul','board'])for(let rank=1;rank<=5;rank++)await sql('update kv.wings set kind=$2,grade=$3 where user_id=$1',[v,kind,rank]);
 await sql("insert into kv.s5_metrics select distinct $1::uuid,kv.map_ms()/86400000,metric,'fixture',999999 from kv.goals27 where id between 301 and 400",[v]);
 const stamp=await val('select kv.map_ms() r');
 const read=async(ms,op,id)=>val("select kv.journal27($1,$2,state,$3)->'journal' r from kv.authority_states where user_id=$1",[v,ms,JSON.stringify({op,id:String(id),day:String(Math.floor(Number(ms)/86400000))})]);
 let report=await read(stamp,'view',0);
 assert.equal(report.ships.length,40);
 for(let i=1;i<=506;i++){
  try{report=await read(stamp,'take',i)}catch(err){throw Error('goal '+i+' '+JSON.stringify(defs[i-1])+' '+err.message)}
 }
 assert.equal(report.done.length,506);
 assert.equal((await read(stamp,'title',8)).title,8);
 const next=await read(Number(stamp)+7*86400000,'view',0);
 assert.equal(next.done.length,420);assert.equal(next.today.flight_completed,0);
 assert.equal((await read(stamp,'view',0)).life.caps>=50,true);
 console.log('PASS journal 506, next week, album, titles');
}finally{await db.close()}
