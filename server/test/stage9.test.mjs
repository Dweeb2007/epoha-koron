import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql','karavan_18_wings.sql','karavan_19_battle.sql','karavan_20_tactics.sql','karavan_21_social.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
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
 const r=await ok(u,'wing_build',{},'wing-test-001');assert.equal(r.live.fleet.wing.count,200);
 assert((await ok(u,'wing_build',{},'wing-test-001')).repeat);
 for(const kind of ['jet','bomb','medic','guard','gun'])assert.equal((await ok(u,'wing_kind',{kind})).live.fleet.wing.kind,kind);
 for(const form of ['line','spread','arrow','shield','ring','wedge'])assert.equal((await ok(u,'wing_form',{form})).live.fleet.wing.form,form);
 assert.equal((await ok(u,'wing_aux',{kind:'bomb'})).live.fleet.wing.aux,'bomb');
 assert.equal((await ok(u,'maneuver',{x:'38',y:'35'})).live.fleet.wing.px,38);
 const port=(await view(x)).live.fleet.home;
 const social=async(id,kind,node='',text='')=>ok(id,'social',{kind,node,text});
 const mine=(await view(u)).live.social.me,ally=(await view(v)).live.social.me;
 await social(u,'world','','hello');
 await social(u,'guild','','private');
 await social(u,'pin',port,'target');
 assert.equal((await action(u,'social',{kind:'dm',node:ally,text:'no'})).code,'ONLY_FRIENDS');
 await social(u,'friend',ally);await social(v,'accept',mine);
 const inbox=(await social(u,'dm',ally,'secret')).live.social;
 assert(inbox.players.find(y=>y.port===ally).online);
 assert.equal((await view(v)).live.social.feed.length,4);
 assert.deepEqual((await view(x)).live.social.feed.map(y=>y.text),['hello']);
 assert.equal((await view(w)).live.social.feed.length,0);
 await social(u,'scout',port);
 assert.equal((await action(u,'social',{kind:'scout',node:port,text:''})).code,'SCOUT_WAIT');
 await social(u,'remove',ally);
 assert.equal((await action(v,'social',{kind:'dm',node:mine,text:'blocked'})).code,'ONLY_FRIENDS');
 console.log('PASS presence, requests, channels, worlds, scout, pin');
 assert(!(await action(u,'move',{node:port})).ok);
 assert(!(await action(u,'social',{kind:'pin',node:port,text:'Сбор на осаду'})).ok);
 await sql("insert into kv.s5_wars(a,b,created,begins,ends,status) select m.alliance_id,d.alliance_id,kv.map_ms(),kv.map_ms(),kv.map_ms()+86400000,'active' from kv.map_members m,kv.map_members d where m.user_id=$1 and d.user_id=$2",[u,x]);
 await social(u,'pin',port,'Сбор на осаду');await social(x,'pin',port,'Нужны подкрепления');assert((await view(v)).live.social.feed.some(e=>e.text==='Сбор на осаду'));assert(!(await view(v)).live.social.feed.some(e=>e.text==='Нужны подкрепления'));
 await ok(u,'move',{node:port});await warp(u);
 assert(!(await action(x,'siege')).ok);
 await ok(v,'move',{node:port});await warp(v);const helper=ids[4];await ok(helper,'alliance_join',{tag:'RIV'});await ok(helper,'move',{node:port});await warp(helper);
 const siege=await ok(u,'siege');assert(siege.live.fort.hp<3000);await warp(u);
 const mail=(await view(x)).live.social.mail;assert.equal(mail[0].detail.guards,1);assert.equal(mail[0].detail.support,1);assert(mail.some(e=>e.kind==='incoming'));assert.equal((await social(x,'read')).live.social.seen,mail[0].id);
 console.log('PASS siege',siege.damage);
 const node='home_01:nw_fortress';
 for(const id of [u,v,x]){await ok(id,'move',{node});await warp(id);await ok(id,'capture')}
 const e=(await view(x)).live.fleet,friend=(await view(v)).live.fleet;
 assert.equal((await action(u,'attack_player',{home:friend.home})).code,'FRIENDLY');
 await ok(u,'wing_power',{power:'boost'});assert.equal((await action(u,'wing_power',{power:'shield'})).code,'FLEET_BUSY');
 const hit=await ok(u,'attack_player',{home:e.home},'salvo-test-001');assert(hit.damage>0&&hit.live.fleet.wing.count<200);
 assert((await ok(u,'attack_player',{home:e.home},'salvo-test-001')).repeat);
 assert((await view(x)).live.fleet.wing.count<100);
 console.log('PASS service role, five classes, six formations, three players, ally protection, loss, power cooldown, repeat');
}finally{await db.close()}
