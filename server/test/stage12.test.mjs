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
  await sql('insert into auth.users values($1)',[id]);let s=R.newState(id,'Test '+(i+1),'blue',Date.now());s.chapter=i===0?19:11;s.b={hall:5,warehouse:5,shipyard:5,command:3,tavern:5,market:5,alliance:5,academy:5};s.ship.tier=5;s.w={wood:80000,metal:80000,crystal:8000};s.crew=['nika','bram','iva','tikhon','klim','mira'];s.items=Object.fromEntries(Object.keys(R.GD.ITEM).map(k=>[k,40]));await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[id,JSON.stringify(s)]);
  if(id===w)await sql("update kv.map_city_slots set user_id=$1 where world_id='world_02' and slot_id=(select slot_id from kv.map_city_slots where world_id='world_02' and school='blue' order by ordinal limit 1)",[id]);
  await sql('select public.kv_map_snapshot($1)',[id]);
 }
 const action=async(id,act=null,args={},receipt=act?'stage5-'+String(++seq).padStart(8,'0'):null)=>{await sql("update kv.map_play_rate set at=clock_timestamp()-interval '11 seconds' where user_id=$1",[id]);return val('select public.kv_wing_play($1,$2,$3,$4) r',[id,act,receipt,JSON.stringify(args)])};
 const ok=async(...args)=>{const r=await action(...args);assert(r.ok,JSON.stringify(r).slice(0,300));return r};
 const view=id=>ok(id);
 const state=id=>val('select state r from kv.authority_states where user_id=$1',[id]);
 const warp=async id=>{await sql("update kv.map_fleets set until_ms=kv.map_ms()-1 where user_id=$1 and fleet_no=1 and status not in ('idle','capture','season')",[id]);return view(id)};
 await db.exec('set role service_role');
 const yard=(op,v=0)=>ok(u,'yard',{op,value:String(v)});
 const fleet=async()=> (await view(u)).live;
 assert.equal((await fleet()).yard.max,4);
 assert(!(await action(u,'yard',{op:'grade',value:'5'})).ok);
 await sql("update kv.authority_states set state=jsonb_set(state,'{academyLv}','25') where user_id=$1",[u]);
 assert.equal((await fleet()).fleet.wing.cap,200000);
 const ref=await fleet();
 for(const kind of ['scout','haul','board','jet','medic','gun','bomb','guard']){
  await ok(u,'wing_kind',{kind});
  for(let i=1;i<=5;i++){
   const l=(await yard('grade',i)).live;
   assert.equal(l.fleet.wing.tier,i);assert.equal(l.fleet.wing.kind,kind);
   if(kind==='scout')assert(l.vision.range>ref.vision.range);
  }
 }
 console.log('PASS all 40');
 await ok(u,'wing_aux',{kind:'board'});await yard('save',2);await ok(u,'wing_kind',{kind:'haul'});
 assert.equal((await yard('use',2)).live.fleet.wing.aux,'board');
 const args={op:'build',value:'500'};
 const money=(await fleet()).wallet;
 await ok(u,'yard',args,'yard-once-001');
 assert((await ok(u,'yard',args,'yard-once-001')).repeat);
 const paid=(await fleet()).wallet;
 assert.equal(money.wood-paid.wood,500);assert.equal(money.metal-paid.metal,250);
 await yard('build',100);await yard('build',100);
 assert(!(await action(u,'yard',{op:'build',value:'100'})).ok);
 const finish=()=>sql("update kv.wings set jobs=(select jsonb_agg(j||'{\"end\":1}'::jsonb) from jsonb_array_elements(jobs) j) where user_id=$1 and fleet_no=1",[u]);
 await finish();assert.equal((await fleet()).yard.reserve,700);
 await yard('auto','on');assert.equal((await fleet()).fleet.wing.count,800);
 await sql("select kv.yard_hit($1,1,1000,2000,kv.map_ms(),'port','pvp',190)",[u]);
 const l=await fleet(),e=l.yard.log[0];
 assert(e.lost>0&&e.heavy>0&&e.light>0);
 assert.equal(l.fleet.wing.count+e.heavy+e.lost,800);
 await yard('repair',500);await finish();assert.equal((await fleet()).fleet.wing.count,800-e.lost);
 await sql("select kv.yard_hit($1,1,400,2000,kv.map_ms(),'port','pirate',125)",[u]);
 assert.equal((await fleet()).yard.log[0].lost,0);
 await sql("update kv.map_fleets set status='combat',until_ms=kv.map_ms()+100000 where user_id=$1",[u]);
 assert(!(await action(u,'yard',{op:'load',value:'0'})).ok);
 console.log('PASS production, repair, reports, presets');
}finally{await db.close()}
