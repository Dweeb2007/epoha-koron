import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql','karavan_18_wings.sql','karavan_19_battle.sql','karavan_20_tactics.sql','karavan_21_social.sql','karavan_22_frontiers.sql','karavan_23_captains.sql','karavan_24_shipyard.sql','karavan_25_siege.sql','karavan_26_guilds.sql','karavan_27_skies.sql','karavan_28_throne.sql','karavan_29_kvk.sql','karavan_30_volley.sql','karavan_31_realms.sql','karavan_32_social.sql','karavan_33_inventory.sql','karavan_34_festival.sql','karavan_35_raids.sql','karavan_36_forge.sql','karavan_37_market.sql','karavan_38_capital.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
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
 let t=Date.now();let s=await state(u);
 s.run.engine='installed';s.b.mast=1;s.b.sawmill=1;
 const run=(type,args)=>R.cmd(s,{type,args},t);
 const civic=(op,key='x',value='x')=>run('capital.manage',{op,key,value});
 const build=kind=>run(s.b[kind]?'build.upgrade':'build.start',{kind});
 assert(civic('boards').ok);s.b.workshop=1;
 assert(civic('blocks').ok);assert(civic('wall').ok);
 assert(!civic('wall').ok);assert(civic('move','hall','farm').ok);
 assert.equal(R.plots26(s,'farm'),'P08');
 assert(!civic('move','mast','hall').ok);
 assert(civic('worker','sawmill','add').ok);
 assert(R.production(s,'sawmill')>120);
 assert(build('sawmill').ok&&build('farm').ok);
 assert(!build('sawmill').ok&&!build('tower').ok);
 t+=1e6;R.advance(s,t);assert.equal(s.b.sawmill,2);assert.equal(s.b.farm,1);
 for(const k of Object.keys(R.KIND))s.b[k]=5;
 s.academyLv=25;
 for(let i=6;i<=25;i++){
  for(const k of Object.keys(R.KIND).sort((x,y)=>Number(y==='hall')-Number(x==='hall'))){
   if(k==='academy')continue;
   for(const r of R.RES)s.w[r]=R.cap(s,r);
   assert(build(k).ok,k+' '+i);
   t=s.job.end;R.advance(s,t);assert.equal(R.cityLevel(s,k),i);
  }
 }
 assert(!build('hall').ok);
 assert(civic('boards').ok&&civic('blocks').ok&&civic('boards').ok&&civic('blocks').ok&&civic('turrets').ok);
 await sql('update kv.authority_states set state=$2 where user_id=$1',[u,JSON.stringify(s)]);
 assert.equal(await val("select kv.city_cap(state,'wood') r from kv.authority_states where user_id=$1",[u]),R.cap(s,'wood'));
 const d=(await view(u)).live.defense;
 assert.equal(d.wall26,1);assert.equal(d.turrets26,1);
 console.log('PASS capital');
}finally{await db.close()}
