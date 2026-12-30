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
 const cmd=(op,k=1,r=1,n=1,target='')=>({op,kind:String(k),rank:String(r),qty:String(n),target});
 const use=(...a)=>ok(u,'inventory',cmd(...a));
 const first=await ok(u,'inventory',cmd('daily'),'daily-21-A');
 await ok(u,'inventory',cmd('daily'),'daily-21-A');
 assert(!(await action(u,'inventory',cmd('daily'))).ok);
 assert.equal(Object.keys(first.live.bag.stock).length,25);
 assert.equal((await use('merge',5)).live.bag.stock['5.2'],1);
 await use('use',5,1,2);
 assert(!(await action(u,'inventory',cmd('use',5))).ok);
 assert((await use('use',13)).live.fleet.attack>first.live.fleet.attack);
 assert(!(await action(u,'inventory',cmd('use',8))).ok);
 assert.equal((await view(u)).live.bag.stock['8.1'],3);
 await sql("update kv.authority_states set state=jsonb_set(state,'{job}',jsonb_build_object('k','build','end',kv.map_ms()+300000)) where user_id=$1",[u]);
 assert.equal((await use('use',8,1,2)).saved,120000);
 await use('use',17,1,1,'nika');await use('use',18,1,1,'nika');await use('use',19,1,1,'nika');await use('use',24,1,1,'nika');
 await use('use',25,1,1,'20');assert.equal((await use('use',20,1,2)).live.bag.plans,2);
 await sql("update kv.wings set damaged=5,jobs=jsonb_build_array(jsonb_build_object('op','repair','qty',5,'end',kv.map_ms()+9000)) where user_id=$1",[u]);
 await use('use',10);
 await sql("update kv.map_fleets set hp=10 where user_id=$1",[u]);
 assert.equal((await use('use',23)).live.fleet.hp,110);
 const slot=await val("select node_id r from kv.map_city_slots where world_id='world_01' and school='blue' and user_id is null order by ordinal limit 1");
 assert.equal((await use('use',22,1,1,slot)).live.fleet.home,slot);
 assert((await use('use',21)).live.defense.dome>0);
 console.log('PASS inventory');
}finally{await db.close()}
