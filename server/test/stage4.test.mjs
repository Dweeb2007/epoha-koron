import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:4},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql']){console.log('migration',n);await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));}
 const sql=async(q,args=[]) =>(await db.query(q,args)).rows;
 const val=async(q,args=[]) =>(await sql(q,args))[0].r;
 for(const [i,id] of ids.entries()){
   await sql('insert into auth.users values($1)',[id]);let s=R.newState(id,'Test '+i,'blue',Date.now());s.chapter=11;s.b={hall:5,warehouse:5,shipyard:5,command:3,tavern:5,market:5,alliance:5,academy:5};s.ship.tier=5;s.w={wood:17500,metal:14000,crystal:2000};s.crew=['nika','bram'];s.items=Object.fromEntries(Object.keys(R.GD.ITEM).map(k=>[k,40]));await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[id,JSON.stringify(s)]);
   if(id===x){await sql("update kv.map_city_slots set user_id=$1 where world_id='world_02' and slot_id=(select slot_id from kv.map_city_slots where world_id='world_02' and school='blue' order by ordinal limit 1)",[id]);}
   await sql('select public.kv_map_snapshot($1)',[id]);
 }
 const action=async(id,act=null,args={},receipt=act?'stage4-'+String(++seq).padStart(8,'0'):null)=>{
  await sql("update kv.map_play_rate set at=clock_timestamp()-interval '11 seconds' where user_id=$1",[id]);
  return val('select public.kv_map_play($1,$2,$3,$4) r',[id,act,receipt,JSON.stringify(args)]);
 };
 const ok=async(...args)=>{const r=await action(...args);assert(r.ok,JSON.stringify(r).slice(0,300));return r};
 const state=id=>val('select state r from kv.authority_states where user_id=$1',[id]);
 const warp=async(id,n=1)=>{await sql("update kv.map_fleets set started=kv.map_ms()-50000,until_ms=kv.map_ms()-1 where user_id=$1 and fleet_no=$2 and status not in ('idle','capture','season')",[id,n]);return ok(id,null,{fleet:String(n)});};
 const go=async(id,node,n=1)=>{await ok(id,'move',{node,fleet:String(n)});return warp(id,n);};
 const home=async(id,n=1)=>{await ok(id,'return',{fleet:String(n)});return warp(id,n);};
 const view=(id,n=1)=>ok(id,null,{fleet:String(n)});
 let r=await view(u);assert.equal(r.live.fleets.length,1);assert.equal(r.live.fleet.no,1);assert.equal(r.live.stage4.slots,3);assert.equal(r.live.stage4.captains.filter(c=>c.owned).length,2);
 let before=(await state(u)).w.wood;
 r=await ok(u,'fleet_build',{},'fleet-build-second');assert.equal(r.live.fleets.length,2);assert.equal(r.live.fleets[1].status,'building');
 assert.equal((await state(u)).w.wood,before-300);
 assert((await ok(u,'fleet_build',{},'fleet-build-second')).repeat);
 assert.equal((await state(u)).w.wood,before-300);
 assert.equal((await action(u,'fleet_build')).code,'SHIP_QUEUE');
 r=await warp(u,2);assert.equal(r.live.fleet.no,2);assert.equal(r.live.fleet.hp,600);
 await ok(u,'fleet_build',{fleet:'1'});r=await warp(u,3);assert.equal(r.live.fleets.length,3);
 assert.equal((await action(u,'fleet_build')).code,'FLEET_SLOT_LOCKED');
 await ok(u,'fleet_upgrade',{fleet:'2'});r=await warp(u,2);assert.equal(r.live.fleet.tier,2);assert.equal(r.live.fleets[0].tier,5);
 assert.equal((await action(v,null,{fleet:'2'})).code,'FLEET_MISSING');
 await ok(u,'captain_hire',{captain:'klim'});assert.equal((await action(u,'captain_hire',{captain:'klim'})).code,'CAPTAIN_OWNED');
 await ok(u,'captain_assign',{fleet:'2',captain:'klim'});
 assert.equal((await action(u,'captain_assign',{fleet:'1',captain:'klim'})).code,'CAPTAIN_ASSIGNED');
 await ok(u,'crew_train',{fleet:'2',crew:'marines'});r=await ok(u,'crew_train',{fleet:'2',crew:'marines'});
 assert.equal(r.live.fleet.crewLevel,2);assert(r.live.fleet.attack>60);
 console.log('PASS 3 paid fleets, independent tier/slot, exclusive captains, real crew buffs and duplicate receipt');
 const resource=await val("select n.id r from kv.map_nodes n join kv.map_targets t on t.node_id=n.id where t.kind='resource' and n.id like 'home_01:nw_p01%' and t.config->>'resource'='wood' order by n.id limit 1");
 await go(u,resource,2);await ok(u,'gather',{fleet:'2'});r=await warp(u,2);assert(r.live.fleet.cargo.wood>0);
 assert.equal(r.live.fleets[0].cargo.wood,0);assert(r.live.stage4.captains.find(c=>c.id==='klim').xp>0);
 await home(u,2);
 const pirate='home_01:nw_pirate_1';await go(u,pirate);
 for(let i=0;i<10;i++){r=await ok(u,'attack');await warp(u);if(r.enemyHp===0)break;}assert.equal(r.enemyHp,0);
 let pending=await val('select coalesce(sum(xp),0)::int r from kv.map_prizes where user_id=$1 and fleet_no=1',[u]);assert(pending>0);await view(u,2);
 assert.equal(await val('select coalesce(sum(xp),0)::int r from kv.map_prizes where user_id=$1 and fleet_no=1',[u]),pending);
 await home(u);assert.equal(await val('select coalesce(sum(xp),0)::int r from kv.map_prizes where user_id=$1 and fleet_no=1',[u]),0);
 console.log('PASS selected fleet moves/harvests while other ships remain docked; rewards require correct ship return');
 await ok(u,'alliance_create',{tag:'SKY',name:'Sky test'});await ok(v,'alliance_join',{tag:'SKY'});await ok(w,'alliance_create',{tag:'RIV',name:'Rival'});
 before=(await state(v)).w.wood;
 r=await ok(v,'trade_offer',{scope:'alliance',give:'wood',giveQty:'30',ask:'metal',askQty:'20'});const offer=r.offer;
 assert.equal((await state(v)).w.wood,before-30);
 assert.equal((await action(w,'trade_accept',{offer})).code,'TRADE_MISSING');
 let buyer=(await state(u)).w;let seller=(await state(v)).w;
 r=await ok(u,'trade_accept',{offer,fleet:'2'},'trade-accept-111');assert.equal(r.live.fleet.status,'trade');assert(r.live.fleet.path.length>=4);assert.equal(r.live.fleet.path.at(-1).node,r.live.fleet.home);
 assert.equal((await state(u)).w.metal,buyer.metal-20);assert.equal((await state(v)).w.metal,seller.metal);
 assert((await ok(u,'trade_accept',{offer,fleet:'2'},'trade-accept-111')).repeat);
 await warp(u,2);assert.equal((await state(u)).w.wood,buyer.wood+30);await view(v);assert.equal((await state(v)).w.metal,seller.metal+20);
 await view(u);await view(v);assert.equal((await state(v)).w.metal,seller.metal+20);
 r=await ok(v,'trade_offer',{scope:'world',give:'wood',giveQty:'10',ask:'crystal',askQty:'1'});let cancel=r.offer;await ok(v,'trade_cancel',{offer:cancel});assert.equal((await action(u,'trade_accept',{offer:cancel})).code,'TRADE_MISSING');
 console.log('PASS physical barter voyage, guild restriction, escrow, repeat and refund');
 const contract='alliance_contract_postal_t1';assert.equal((await view(u)).live.stage4.contracts.length,50);
 before=(await state(u)).items.mail_crate;let xp=(await state(u)).xp;
 r=await ok(u,'contract_start',{contract,fleet:'2'});assert.equal(r.live.fleet.status,'contract');assert.equal((await state(u)).items.mail_crate,before-2);
 assert.equal((await action(v,'contract_start',{contract})).code,'CONTRACT_DONE');
 await warp(u,2);assert.equal((await state(u)).xp,xp+15);await view(u);assert.equal((await state(u)).xp,xp+15);
 console.log('PASS original 50 alliance contracts, two real stops, goods debit, one award');
 const claim=await val("select node_id r from kv.map_targets where kind='claim' and node_id like 'home_01:%' order by node_id limit 1");
 const stage=resource,target=await val("select node_id r from kv.map_targets where kind='pirate' and node_id like 'home_01:%' and node_id<>$1 order by node_id limit 1",[pirate]);
 await go(u,stage);await go(v,stage);
 r=await ok(u,'rally_create',{node:target});const rally=r.rally;
 assert.equal((await action(u,'rally_launch',{rally})).code,'RALLY_NEED_TWO');
 await ok(v,'rally_join',{rally});assert.equal((await action(v,'move',{node:target})).code,'RALLY_MEMBER');
 r=await ok(u,'rally_launch',{rally});assert.equal(r.live.fleet.status,'travel');
 await warp(v);r=await warp(u);assert.equal(r.live.stage4.rallies.find(z=>z.id===rally).status,'battle');
 r=await ok(u,'rally_strike',{rally});assert(r.damage>0);assert(r.ships>=1);assert.equal((await val('select count(*)::int r from kv.map_contrib where node_id=$1',[target]))>=1,true);
 // End any surviving PvE rally, wait for cooldown and move both members to the contested claim.
 if((await view(u)).live.stage4.rallies.some(z=>z.id===rally))await ok(u,'rally_leave',{rally});
 await warp(u);await warp(v);
 await go(u,claim);await go(v,claim);await go(w,claim);await ok(w,'capture');
 r=await ok(u,'rally_create',{node:claim});const war=r.rally;await ok(v,'rally_join',{rally:war});await ok(u,'rally_launch',{rally:war});
 r=await ok(u,'rally_capture',{rally:war});assert.equal(r.ships,2);
 r=await ok(u,'rally_strike',{rally:war});assert(r.damage>0);assert((await view(w)).live.fleet.hp<2000);
 await ok(u,'rally_leave',{rally:war});await sql("update kv.map_fleets set status='idle',until_ms=0 where user_id in ($1,$2,$3) and fleet_no=1",[u,v,w]);await home(u);
 console.log('PASS shared timed rally, leader and membership checks, real NPC damage and PvP territorial attack');
 // Cross-world deployment: x belongs to world 2. Use fixture-only clock advancement, not live data.
 assert.equal((await view(x)).live.world,'world_02');
 await ok(u,'front_deploy',{site:'north',fleet:'2'});
 let t=await val('select kv.map_ms() r');
 await sql("update kv.s4_season_deploy set arrival_ms=$1::bigint-65000 where user_id=$2",[t,u]);await sql("update kv.s4_season_clock set last_ms=$1::bigint-65000 where site='north'",[t]);
 r=await view(u,2);assert(r.live.stage4.front.personal[0].score>=60000);assert.equal(r.live.fleet.status,'season');assert.equal((await action(u,'move',{fleet:'2',node:resource})).code,'FLEET_BUSY');
 const cycle=String(r.live.stage4.front.cycle);
 r=await ok(u,'front_claim',{cycle,fleet:'2'});assert(r.points>=20);assert.equal((await action(u,'front_claim',{cycle,fleet:'2'})).code,'FRONT_REWARD');
 await ok(x,'front_deploy',{site:'north'});await sql("update kv.s4_season_deploy set arrival_ms=kv.map_ms()-1 where user_id=$1",[x]);
 r=await view(u,2);const foe=r.live.stage4.front.sites.find(z=>z.id==='north').enemies[0];assert(foe&&foe.world==='world_02');
 r=await ok(u,'front_attack',{fleet:'2',enemy:foe.id});assert(r.damage>0);assert((await view(x)).live.fleet.hp<2000);assert.equal((await action(u,'front_attack',{fleet:'2',enemy:foe.id})).code,'FLEET_BUSY');
 await ok(u,'front_return',{fleet:'2'});await sql("update kv.s4_season_deploy set return_ms=kv.map_ms()-1 where user_id=$1",[u]);r=await view(u,2);assert.equal(r.live.fleet.status,'idle');
 assert.deepEqual(r.live.stage4.front.ranking.map(z=>z.world).sort(),['world_01','world_02','world_03','world_04']);
 console.log('PASS four-world front, six ports, real control score, cross-world combat, return and one reward');
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(sql('select * from kv.s4_captains'),/permission denied/);await assert.rejects(sql('select kv.s4_season_tick(1)'),/permission denied/);await db.exec('reset role');}
 console.log('STAGE4 PASS');
}finally{await db.close();}
