import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();let count=0,seq=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);console.log('ok',++count,label)};
const ids=Array.from({length:4},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1));
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql']){
 console.log('migration',n);await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));
 }
 const sql=async(q,args=[])=> (await db.query(q,args)).rows;
 const one=async(q,args=[])=> (await sql(q,args))[0];
 const action=async(u,act=null,args={},id=act?'action-'+String(++seq).padStart(8,'0'):null)=>{
  // Accelerated test clock; production uses actual database times.
  await sql("update kv.map_play_rate set at=clock_timestamp()-interval '11 seconds' where user_id=$1",[u]);
  return (await one('select public.kv_map_play($1,$2,$3,$4) r',[u,act,id,JSON.stringify(args)])).r;
 };
 const ok=async(u,act,args={},id)=>{let r=await action(u,act,args,id);assert(r.ok,JSON.stringify(r).slice(0,400));return r};
 const advance=async(u)=>{await sql("update kv.map_fleets set started=1,until_ms=2 where user_id=$1 and status not in ('idle','capture')",[u]);return ok(u,null)};
 const state=async u=>(await one('select state from kv.authority_states where user_id=$1',[u])).state;
 const port=async u=>(await one('select node_id,world_id from kv.map_city_slots where user_id=$1',[u]));
 for (const [i,u] of ids.entries()){
 await sql('insert into auth.users values($1)',[u]);
 const s=R.newState(u,'Test '+i,'blue',Date.now());s.chapter=i===0?1:8;s.b.warehouse=1;s.ship.tier=i===3?1:5;s.w={wood:100,metal:100,crystal:10};
 await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[u,JSON.stringify(s)]);
 if(i)await sql('select public.kv_map_snapshot($1)',[u]);
 }
 eq((await action(ids[0])).code,'OPEN_MAP_FIRST','при обучении не создаёт флот');
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(action(ids[1]),/permission denied/);await assert.rejects(sql('select * from kv.map_fleets'),/permission denied/);await db.exec('reset role');eq(true,true,role+' не читает и не меняет флот')}
 const u=ids[1],v=ids[2],w=ids[3];
 let x=await ok(u,null);eq(x.live.fleet.tier,5,'уровень экспедиционного флота от серверной верфи');
 let a=await port(u),b=await port(v);
 eq((await action(u,'move',{node:b.node_id})).code,'BAD_TARGET','чужой город защищён');
 const resource=(await one("select n.id from kv.map_nodes n join kv.map_targets t on t.node_id=n.id where t.kind='resource' and n.id like 'home_01:nw_p01%' and t.config->>'resource'='wood' order by n.id limit 1")).id;
 const move=await ok(u,'move',{node:resource},'move-unique001');
 eq(move.live.fleet.status,'travel','реальный маршрут');
 eq(move.live.fleet.path.at(-1).node,resource,'маршрут до цели');
 eq((await action(u,'move',{node:resource},'move-unique001')).repeat,true,'повтор не отправляет дважды');
 eq((await action(u,'move',{node:a.node_id},'move-unique001')).code,'ID_REUSED','нельзя поменять payload команды');
 eq((await action(u,'gather')).code,'FLEET_BUSY','добыча в пути запрещена');
 x=await advance(u);eq(x.live.fleet.node,resource,'прибытие по серверному таймеру');
 eq(x.live.targets.some(t=>t.node===resource),true,'узел виден в радиусе флота');
 x=await ok(u,'gather');eq(x.live.fleet.status,'gather','добыча с таймером');
 x=await advance(u);eq(x.live.fleet.cargo.wood,400,'трюм по таблице баланса');
 eq((await state(u)).w.wood,100,'до возвращения ресурсы в трюме');
 eq(x.live.research.season.points,20,'20 эфирных знаков за добычу 400');
 await ok(u,'return');x=await advance(u);eq((await state(u)).w.wood,500,'автоматическая выгрузка в порт');
 eq(x.live.fleet.cargo.wood,0,'груз не дублируется');
 x=await ok(u,null);eq((await state(u)).w.wood,500,'повторный sync не выдаёт ресурсы');
 eq(x.live.research.season.points,20,'эфирные знаки за добычу начисляются один раз');
 const pirate=(await one("select node_id from kv.map_targets where node_id='home_01:nw_pirate_1'")).node_id;
 await ok(u,'move',{node:pirate});await advance(u);
 x=await ok(u,'attack',{},'attack-000001');assert(x.damage>0);
 eq((await action(u,'attack',{},'attack-000001')).repeat,true,'повтор залпа не наносит урон');
 for(let i=0;i<10 && x.enemyHp>0;i++){await advance(u);x=await ok(u,'attack')}
 eq(x.enemyHp,0,'пират побеждён');
 await advance(u);eq((await action(u,'attack')).code,'RESPAWNING','нельзя фармить поверженного врага');
 await ok(u,'return');await advance(u);
 eq((await state(u)).w.metal,180,'награда пирата один раз');
 eq((await state(u)).w.crystal,15,'кристаллы пирата');
 assert((await ok(u,null)).live.research.season.points>20,'эфирные знаки за доставленные призы');
 await ok(u,'repair');x=await advance(u);eq(x.live.fleet.hp,x.live.fleet.maxHp,'ремонт за металл');
 const create=await ok(u,'alliance_create',{tag:'SKY',name:'Sky Test'});eq(create.live.alliance.tag,'SKY','создание альянса');
 await ok(v,'alliance_join',{tag:'SKY'});eq((await ok(u,null)).live.alliance.count,2,'реальные участники');
 await ok(w,'alliance_create',{tag:'RIV',name:'Rival Test'});eq((await action(u,'alliance_leave')).code,'TRANSFER_LEADERSHIP','лидер не бросает участников');
 const claim='home_01:nw_fortress';
 await ok(u,'move',{node:claim});await advance(u);
 await ok(w,'move',{node:claim});await advance(w);
 await ok(u,'capture');await ok(w,'capture');
 x=await ok(u,'attack_player',{home:(await port(w)).node_id});eq(x.code,'PVP_SALVO','PvP разных альянсов на активном участке');
 eq((await action(u,'attack_player',{home:(await port(v)).node_id})).ok,false,'союзник не атакуется');
 await sql("update kv.map_capture set ends_ms=kv.map_ms()-1,last_ms=kv.map_ms()-180001,scores=jsonb_build_object((select alliance_id::text from kv.map_members where user_id=$1),180000) where world_id=$2 and node_id=$3",[u,a.world_id,claim]);
 x=await ok(u,null);eq(x.live.claims.find(c=>c.node===claim).owner,'SKY','контроль участка записан альянсу');
 eq(x.live.fleet.status,'idle','после окна контроль завершён');
 await sql('update kv.map_fleets set until_ms=0 where user_id=$1',[u]);
 const beacon='home_01:nw_stop_storm_gate';
 await ok(u,'move',{node:beacon});await advance(u);await ok(u,'capture');
 await sql("update kv.map_capture set ends_ms=kv.map_ms()-1,last_ms=kv.map_ms()-180001 where world_id=$1 and node_id=$2",[a.world_id,beacon]);
 x=await ok(u,null);const bb=x.live.beacons.find(b=>b.node===beacon);eq(bb.owner,'SKY','маяк захвачен');
 assert(bb.voteUntil>0);await ok(u,'beacon_vote',{beacon:bb.id,node:bb.candidates[1]});
 await sql('update kv.map_beacons set vote_until=kv.map_ms()-1 where world_id=$1 and id=$2',[a.world_id,bb.id]);
 x=await ok(u,null);eq(x.live.beacons.find(b=>b.id===bb.id).towTarget,bb.candidates[1],'голосование выбирает новую стоянку');
 x=await action(u,'beacon_tow',{beacon:bb.id});console.log('tow result',x.code);
 if(x.ok){await advance(u);eq((await ok(u,null)).live.beacons.find(b=>b.id===bb.id).node,bb.candidates[1],'перенос маяка атомарный')}
 else eq(x.code,'TOW_TOO_LATE','неудачная буксировка не меняет стоянку');
 // Two contributors, actual boss phase and shared exact reward pool.
 const boss='home_01:storm_dragon';
 await advance(u); x=await ok(u,null);
 if(x.live.fleet.node!==x.live.fleet.home){await ok(u,'return');await advance(u)}
 if((await ok(u,null)).live.fleet.hp<2000){await ok(u,'repair');await advance(u)}
 await ok(u,'move',{node:boss});await advance(u);
 await ok(v,'move',{node:boss});await advance(v);
 // Only TEST fixture changes initial boss health so the end of a group encounter is reachable quickly.
 await sql("insert into kv.map_target_state(world_id,node_id,remaining,generation) values($1,$2,900,1) on conflict(world_id,node_id) do update set remaining=900",[a.world_id,boss]);
 let z=await ok(u,'attack');eq(z.code,'SALVO','босс принимает вклад первой флотилии');assert(z.enemyHp>0);
 z=await ok(v,'attack');eq(z.enemyHp,0,'вторая флотилия завершает общий бой');
 const pool=await one('select sum(wood)::int wood,sum(metal)::int metal,sum(crystal)::int crystal,sum(xp)::int xp,count(*)::int contributors from kv.map_prizes where node_id=$1',[boss]);
 eq(pool,{wood:750,metal:500,crystal:45,xp:100,contributors:2},'пул босса делится точно между участниками');
 const hidden=(await ok(w,null)).live.targets.find(t=>t.node===boss);eq(hidden,undefined,'чужое здоровье босса за пределами обзора скрыто');
 eq((await action(v,'move',{node:'home_01:nw_p01_city_01',x:666})).code,'BAD_REQUEST','клиент не передаёт координаты');
 await sql("update kv.map_play_rate set n=18,at=clock_timestamp() where user_id=$1",[u]);
 eq((await one("select public.kv_map_play($1,null,null,'{}'::jsonb) r",[u])).r.code,'RATE_LIMIT','сервер ограничивает спам запросов');
 eq((await state(u)).chapter,8,'сюжетная глава не меняется');
 eq((await state(u)).ship.tier,5,'сюжетный корабль не меняется');
 console.log('EXPEDITION PASS',count);
}finally{await db.close()}
