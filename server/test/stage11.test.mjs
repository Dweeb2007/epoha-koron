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
 const caps=async()=> (await view(u)).live.stage4.captains;
 const cap=async()=> (await caps()).find(c=>c.id==='nika');
 const tr=(kind,slot=0,captain='nika')=>ok(u,'captain_train',{captain,kind,slot:String(slot)});
 assert.equal((await caps()).length,50);
 const all=await caps();
 assert.deepEqual([1,2,3,4,5].map(i=>all.filter(c=>c.rarity===i).length),[8,10,12,12,8]);
 assert(all.every(c=>new Set(c.branches).size===3));
 await sql("update kv.s4_captains set xp=43500 where user_id=$1 and id='bram'",[u]);
 assert.equal((await caps()).find(c=>c.id==='bram').level,30);
 const ship=async()=>val("select to_jsonb(kv.s4_ship($1,1,5,state,kv.tech_extras($1,kv.map_ms()))) r from kv.authority_states where user_id=$1",[u]);
 const base=await ship();
 await ok(u,'captain_assign',{captain:'nika'});
 await ok(u,'captain_hire',{captain:'maren'});
 const solo=await ship();
 assert(solo.speed>base.speed);
 await tr('assist',0,'maren');
 assert((await ship()).hp>solo.hp);
 const args={kind:'plan',captain:'nika',slot:'0'};
 await ok(u,'captain_train',args,'test-once-only');
 assert((await ok(u,'captain_train',args,'test-once-only')).repeat);
 assert.equal((await cap()).growth.plans,2);
 assert(!(await action(u,'captain_train',{...args,kind:'star'})).ok);
 assert(!(await action(u,'captain_train',{...args,kind:'forge',slot:'9'})).ok);
 assert.equal((await caps()).find(c=>c.id==='maren').assistant,1);
 assert.equal((await action(u,'captain_assign',{captain:'maren'})).code,'PAIR_BUSY');
 await tr('talent',1);await tr('forge',1);await tr('read');
 await tr('plan');await tr('study');await tr('shard');
 await sql('select kv.s4_captain_xp($1,1,177000)',[u]);
 for(let i=1;i<6;i++)await tr('star');
 assert.equal((await cap()).level,60);assert.equal((await cap()).growth.stars,6);
 await tr('reset');await tr('remove',0,'maren');
 await ok(u,'captain_unassign');await sql("update kv.authority_states set state=jsonb_set(state,'{chapter}','21') where user_id=$1",[u]);
 for(const z of await caps()){
  if(!z.owned) await ok(u,'captain_hire',{captain:z.id});
  await ok(u,'captain_assign',{captain:z.id});
  const changed=await ship();
  assert(changed[z.bonus]>base[z.bonus],z.id+' '+z.bonus);
 }
 assert.equal((await caps()).filter(c=>c.owned).length,50);
 console.log('PASS stage 11, all 50');
}finally{await db.close()}
