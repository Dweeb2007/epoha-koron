import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql','karavan_18_wings.sql','karavan_19_battle.sql','karavan_20_tactics.sql','karavan_21_social.sql','karavan_22_frontiers.sql','karavan_23_captains.sql','karavan_24_shipyard.sql','karavan_25_siege.sql','karavan_26_guilds.sql','karavan_27_skies.sql','karavan_28_throne.sql','karavan_29_kvk.sql','karavan_30_volley.sql','karavan_31_realms.sql','karavan_32_social.sql','karavan_33_inventory.sql','karavan_34_festival.sql','karavan_35_raids.sql','karavan_36_forge.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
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
 const cmd=(op,site='ice',room='')=>({op,day:String(day),site,room});
 const act=(id,...a)=>ok(id,'raid',cmd(...a));
 const list=(await view(u)).live.raids;
 assert.equal(list.length,7);
 const {room}=await act(u,'create');
 assert(room);
 assert(!(await action(w,'raid',cmd('join','ice',room))).ok);
 await act(v,'join','ice',room);
 assert(!(await action(x,'raid',cmd('hit','ice',room))).ok);
 assert(!(await action(u,'raid',cmd('hit','ice',room))).ok);
 const land=async(id,site)=>sql("update kv.map_fleets set until_ms=0,status='idle',node_id=(select node from kv.sites23 where id=$2) where user_id=$1 and fleet_no=1",[id,site]);
 await land(u,'ice');await land(v,'ice');
 const hit=await act(u,'hit','ice',room);
 assert(hit.damage>0&&hit.lost>0);
 assert.equal(hit.live.festival.counts[2],1);
 assert(!(await action(u,'raid',cmd('hit','ice',room))).ok);
 assert.equal((await act(v,'hit','ice',room)).bonus,12);
 for(let i=1;i<=3;i++){
 await db.exec("update kv.run23 set hp=1 where site='ice'");
 await land(u,'ice');const result=await act(u,'hit','ice',room);
 assert.equal(result.cleared,i===3);
 }
 assert.equal((await act(v,'claim','ice',room)).prize,'6.5');
 assert(!(await action(v,'raid',cmd('claim','ice',room))).ok);
 for(const id of ['boss','nw']){
 await land(u,id);await act(u,'hit',id);
 await sql('update kv.run23 set hp=1 where site=$1',[id]);
 await land(v,id);await act(v,'hit',id);
 assert.equal((await act(u,'claim',id)).prize,id==='boss'?'7.5':'7.3');
 assert(!(await action(x,'raid',cmd('claim',id))).ok);
 }
 let won=false;
 for(let n=0;n<32&&!won;n++){
  const id=n%2?x:v;
  await land(id,'ne');
  const round=await act(id,'hit','ne');
  won=round.cleared;
 }
 assert(won);

 assert(!(await action(x,'raid',{...cmd('hit','ne'),day:String(day-1)})).ok);
 const relic=day%3+1;
 const get=async()=> (await view(u)).live.stage4.captains.find(c=>c.id==='nika').growth;
 const ship=async()=>val("select to_jsonb(kv.s4_ship($1,1,5,state,kv.tech_extras($1,kv.map_ms()))) r from kv.authority_states where user_id=$1",[u]);
 const tr=(kind,i,captain='nika',receipt)=>ok(u,'captain_train',{kind,slot:String(i),captain},receipt);
 const deny=async(kind,i)=>assert(!(await action(u,'captain_train',{kind,slot:String(i),captain:'nika'})).ok);
 assert.equal((await view(u)).live.bag.relics24[relic-1],1);
 await deny('relic',relic);
 await db.exec("update kv.map_fleets set node_id=home,status='idle',until_ms=0");
 await ok(u,'captain_assign',{captain:'nika'});
 await deny('polish',1);
 const before=await ship();
 await tr('relic',relic);
 const stat=['','attack','armor','hp'][relic];
 assert((await ship())[stat]>before[stat]);
 await deny('relic',relic%3+1);
 await tr('relic',0);await tr('relic',relic,'bram');
 assert.equal((await view(u)).live.bag.relics24[relic-1],0);
 await deny('relic',relic);
 await sql("update kv.s4_captains set stars=5,plans=40 where user_id=$1 and id='nika'",[u]);
 for(let i=1;i<=6;i++){
  for(let j=1;j<=5;j++)await tr('forge',i);
  const last=(await get()).stats[0];
  await tr('set1',i);
  assert.equal((await get()).stats[0]-last,[0,0,15,0,20,0,30][i]);
 }
 await deny('forge',1);
 const base=(await get()).stats[0];
 for(let i=1;i<=10;i++)await tr('polish',3);
 await deny('polish',3);
 await tr('gem1',3,'nika','gem-test24');
 assert((await tr('gem1',3,'nika','gem-test24')).repeat);
 assert.equal((await get()).stats[0],base+30);
 await tr('gem2',3);assert.equal((await get()).stats[0],base+20);
 await deny('gem6',1);await deny('set1',1);
 console.log('PASS forge');
}finally{await db.close()}
