import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let seq=0;const ids=Array.from({length:8},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1)),[u,v,w,x]=ids;
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql']){await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));console.log('migration',n)}
 const sql=async(q,args=[]) =>(await db.query(q,args)).rows;
 const val=async(q,args=[]) =>(await sql(q,args))[0].r;
 for(const [i,id] of ids.entries()){
  await sql('insert into auth.users values($1)',[id]);let s=R.newState(id,'Test '+(i+1),'blue',Date.now());s.chapter=i===0?19:11;s.b={hall:5,warehouse:5,shipyard:5,command:3,tavern:5,market:5,alliance:5,academy:5};s.ship.tier=5;s.w={wood:17500,metal:14000,crystal:2000};s.crew=['nika','bram','iva','tikhon','klim','mira'];s.items=Object.fromEntries(Object.keys(R.GD.ITEM).map(k=>[k,40]));await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[id,JSON.stringify(s)]);
  if(id===w)await sql("update kv.map_city_slots set user_id=$1 where world_id='world_02' and slot_id=(select slot_id from kv.map_city_slots where world_id='world_02' and school='blue' order by ordinal limit 1)",[id]);
  await sql('select public.kv_map_snapshot($1)',[id]);
 }
 const action=async(id,act=null,args={},receipt=act?'stage5-'+String(++seq).padStart(8,'0'):null)=>{await sql("update kv.map_play_rate set at=clock_timestamp()-interval '11 seconds' where user_id=$1",[id]);return val('select public.kv_map_play($1,$2,$3,$4) r',[id,act,receipt,JSON.stringify(args)])};
 const ok=async(...args)=>{const r=await action(...args);assert(r.ok,JSON.stringify(r).slice(0,300));return r};
 const view=id=>ok(id);
 const state=id=>val('select state r from kv.authority_states where user_id=$1',[id]);
 const warp=async id=>{await sql("update kv.map_fleets set until_ms=kv.map_ms()-1 where user_id=$1 and fleet_no=1 and status not in ('idle','capture','season')",[id]);return view(id)};
 const go=async(id,node)=>{await ok(id,'move',{node});return warp(id)};
 const home=async id=>{await ok(id,'return');return warp(id)};
 const resource=await val("select n.id r from kv.map_nodes n join kv.map_targets t on t.node_id=n.id where t.kind='resource' and n.id like 'home_01:nw_p01%' and t.config->>'resource'='wood' order by n.id limit 1");
 let r=await view(u);assert.equal(await val("select count(*)::int r from kv.s5_catalog"),195);assert.equal(await val("select count(*)::int r from kv.s5_skill_catalog"),24);
 assert.equal(r.live.stage5.goals.filter(z=>z.id.startsWith('daily_')).length,10);assert.equal(r.live.stage5.goals.filter(z=>z.id.startsWith('weekly_')).length,10);
 for(let hall=1;hall<=5;hall++){let s=await state(u);s.b.hall=hall;assert.equal(await val("select count(*)::int r from kv.s5_catalog c where c.kind='weekly' and kv.s5_catalog_visible(c,$1::jsonb,kv.map_ms())",[JSON.stringify(s)]),10)}
 assert.equal(r.live.stage5.goals.filter(z=>z.id.startsWith('achievement_')||z.id.startsWith('alliance_')).length,100);
 const before=(await state(u)).w.wood;
 await ok(u,'login_claim',{},'stage5-login-001');const after=(await state(u)).w.wood;assert(after>before);assert((await ok(u,'login_claim',{},'stage5-login-001')).repeat);assert.equal((await state(u)).w.wood,after);assert.equal((await action(u,'login_claim')).code,'REWARD_CLAIMED');
 await go(u,resource);await ok(u,'gather');r=await warp(u);assert(r.live.fleet.cargo.wood>0);
 assert(r.live.stage5.goals.find(z=>z.id==='daily_gather_wood_b5').n>0);
 await home(u);r=await view(u);assert(r.live.stage5.goals.find(z=>z.id==='achievement_first_flight_t1').n>=1);
 await ok(u,'goal_claim',{id:'achievement_first_flight_t1'},'stage5-achieve-001');
 assert((await ok(u,'goal_claim',{id:'achievement_first_flight_t1'},'stage5-achieve-001')).repeat);
 assert.equal((await action(u,'goal_claim',{id:'achievement_first_flight_t1'})).code,'REWARD_CLAIMED');
 assert.equal((await action(u,'goal_claim',{id:'achievement_first_flight_t5'})).code,'REWARD_PREVIOUS');
 // Proof of server-side city events, not client-supplied counters.
 let s=await state(u);s.seq+=1;s.log.push({seq:s.seq,t:Date.now(),type:'research.done',p:{id:'fast_slipway'}});await sql('update kv.authority_states set state=$2 where user_id=$1',[u,JSON.stringify(s)]);
 r=await view(u);assert(r.live.stage5.goals.find(z=>z.id==='achievement_researcher_t1')?.n>=1||r.live.stage5.goals.some(z=>z.id.startsWith('daily_research')&&z.n>=1));
 console.log('PASS 195 goals/events, real gathering and city events, achievement chain, login reward once, original balance');
 await ok(u,'alliance_create',{tag:'SKY',name:'Sky team'});await ok(v,'alliance_join',{tag:'SKY'});await ok(w,'alliance_create',{tag:'RIV',name:'Rivals'});
 r=await ok(u,'mission_start',{kind:'rescue'});assert.equal(r.live.fleet.status,'mission');assert(r.live.fleet.path.length>=3);r=await warp(u);assert(r.live.stage5.goals.find(z=>z.id==='achievement_rescuer_t1')?.n>=6||r.live.stage5.goals.some(z=>z.id.includes('rescue')&&z.n>=6));
 for(const kind of ['scout','storm','auria','help']){r=await ok(u,'mission_start',{kind});assert.equal(r.live.fleet.status,'mission');r=await warp(u);assert.equal(r.live.fleet.status,'idle')}
 assert(r.live.stage5.reports.length>=1);assert.equal(await val("select count(*)::int r from kv.s5_missions where user_id=$1 and completed is not null",[u]),5);
 console.log('PASS 5 actual mission routes, passenger rescue, alliance reconnaissance/report, storm, Auria delivery and help');
 await ok(u,'captain_assign',{captain:'nika'});r=await ok(u,'move',{node:resource});let until=r.live.fleet.until;
 r=await ok(u,'captain_skill',{skill:'nika_quiet_passage',target:'',targetFleet:'1'},'stage5-skill-001');assert(r.live.fleet.until<until);assert((await ok(u,'captain_skill',{skill:'nika_quiet_passage',target:'',targetFleet:'1'},'stage5-skill-001')).repeat);
 assert.equal((await action(u,'captain_skill',{skill:'nika_quiet_passage',target:'',targetFleet:'1'})).code,'SKILL_COOLDOWN');
 assert.equal((await action(u,'captain_skill',{skill:'nika_hidden_star',target:'',targetFleet:'1'})).code,'SKILL_LOCKED');
 await warp(u);await home(u);await ok(u,'captain_assign',{captain:'iva'});await go(u,resource);
 await sql("update kv.map_fleets set hp=400 where user_id=$1",[u]);r=await ok(u,'captain_skill',{skill:'iva_field_repair',target:'',targetFleet:'1'});assert(r.healed>0);assert(r.live.fleet.hp>400);
 await home(u);
 // All 12 active skills, on valid server contexts. Test-only captain XP/HP controls are never deployed.
 await sql('update kv.s4_captains set xp=15300 where user_id=$1',[u]);
 const skill=async id=>ok(u,'captain_skill',{skill:id,target:'',targetFleet:'1'});
 await ok(u,'captain_assign',{captain:'nika'});await go(u,resource);await skill('nika_hidden_star');assert((await val("select kv.s5_sight($1,1,kv.map_ms()) r",[u]))>=95);await home(u);
 await ok(u,'captain_assign',{captain:'bram'});await go(u,resource);await sql('select kv.map_rescue_slot($1,kv.map_ms(),1)',[u]);let until1=(await view(u)).live.fleet.until;await skill('bram_tow_boost');assert((await view(u)).live.fleet.until<until1);await skill('bram_station_guard');await warp(u);await ok(u,'repair');await warp(u);
 await ok(u,'captain_assign',{captain:'iva'});await go(u,resource);await sql('update kv.map_fleets set hp=400 where user_id=$1',[u]);r=await skill('iva_hull_patch');assert(r.healed>0);await home(u);
 await ok(u,'captain_assign',{captain:'tikhon'});r=await ok(u,'mission_start',{kind:'rescue'});until1=r.live.fleet.until;await skill('tikhon_rescue_launch');assert((await view(u)).live.fleet.until<until1);await warp(u);await go(u,resource);await sql('update kv.map_fleets set hp=400 where user_id=$1',[u]);r=await skill('tikhon_triage');assert(r.healed>0);await home(u);
 await ok(u,'captain_assign',{captain:'klim'});r=await ok(u,'move',{node:resource});until1=r.live.fleet.until;await skill('klim_intercept');assert((await view(u)).live.fleet.until<until1);await warp(u);let armor=(await view(u)).live.fleet.armor;await skill('klim_decoy');assert((await view(u)).live.fleet.armor>armor);await home(u);
 await ok(u,'captain_assign',{captain:'mira'});await go(u,resource);await skill('mira_signal');await skill('mira_echo');assert((await val("select kv.s5_sight($1,1,kv.map_ms()) r",[u]))>=90);await home(u);
 console.log('PASS all 12 active skills, real travel/HP/armor/visibility effects, lock levels, cooldown and duplicate receipt');
 let wallet=(await state(u)).w;
 r=await ok(u,'arena_practice');assert(r.live.stage5.arena.match.practice);assert.equal(r.live.stage5.arena.match.players.filter(z=>z.bot).length,7);
 let match=r.live.stage5.arena.match.id;await ok(u,'arena_move',{station:'1'});
 await sql("update kv.s5_arena set last_ms=kv.map_ms()-6000 where id=$1",[match]);await sql("update kv.s5_arena_player set arrival=kv.map_ms()-1 where match_id=$1 and slot=1",[match]);r=await view(u);assert.equal(r.live.stage5.arena.match.players[0].station,1);
 await sql("update kv.s5_arena_player set station=1,arrival=0,ready=0 where match_id=$1 and slot=5",[match]);r=await ok(u,'arena_attack',{slot:'5'});assert(r.damage>0);assert.equal((await state(u)).w.wood,wallet.wood);
 await ok(u,'arena_leave');assert.equal(await val("select count(*)::int r from kv.s5_arena_rating"),0);
 for(const id of ids)await ok(id,'arena_queue');
 r=await view(u);assert.equal(r.live.stage5.arena.match.practice,false);assert.equal(r.live.stage5.arena.match.players.length,8);assert.equal(r.live.stage5.arena.match.players.filter(z=>z.bot).length,0);
 match=r.live.stage5.arena.match.id;
 await sql("update kv.s5_arena set score_a=30000,score_b=10000,ends=kv.map_ms()-1,last_ms=kv.map_ms()-3000 where id=$1",[match]);r=await view(u);assert(r.live.stage5.arena.match.finished);assert.equal(await val("select count(*)::int r from kv.s5_arena_rating"),8);
 await view(u);assert.equal(await val("select sum(wins+losses+draws)::int r from kv.s5_arena_rating"),8);
 assert.equal(r.live.stage5.arena.cup.length,8);console.log('PASS practice isolated, actual 8-player queue, movement/shot, 10-minute end, ranking and weekly cup awarded once');
 let foe=await val("select id::text r from kv.map_alliances where tag='RIV'");r=await ok(u,'war_invite',{alliance:foe});let war=r.live.stage5.warList[0].id;assert.equal((await action(v,'war_accept',{war})).code,'LEADER_ONLY');
 await ok(w,'war_accept',{war});
 await ok(u,'front_deploy',{site:'north'});await sql("update kv.s4_season_deploy set arrival_ms=kv.map_ms()-1 where user_id=$1",[u]);
 r=await ok(u,'port_supply');assert.equal(r.work,20);assert(r.live.stage5.portWork.some(z=>z.site==='north'&&z.work===20));
 await ok(w,'front_deploy',{site:'north'});await sql("update kv.s4_season_deploy set arrival_ms=kv.map_ms()-1 where user_id=$1",[w]);
 r=await view(u);assert.equal((await action(u,'port_supply')).code,'PORT_CONTESTED');let enemy=r.live.stage4.front.sites.find(z=>z.id==='north').enemies[0];
 r=await ok(u,'front_attack',{enemy:enemy.id});assert(r.damage>0);assert(r.live.stage5.warList[0].scoreA>0);
 await ok(u,'war_truce',{war});r=await ok(w,'war_truce',{war});assert.equal(r.live.stage5.warList[0].status,'finished');
 r=await ok(u,'navigation_vote',{choice:'dispatcher'});assert.equal(r.live.stage5.vote.choice,'dispatcher');assert.equal((await action(u,'navigation_vote',{choice:'direct'})).code,'VOTE_CAST');
 console.log('PASS mutual alliance war, actual rival hit scored, contested port work, mutual truce and once-per-cycle world vote');
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(sql('select * from kv.s5_metrics'),/permission denied/);await assert.rejects(sql("select kv.s5_add('"+u+"',1,'resource_gathered','wood',1,null)"),/permission denied/);await db.exec('reset role')}
 console.log('STAGE5 PASS');
}finally{await db.close();}
