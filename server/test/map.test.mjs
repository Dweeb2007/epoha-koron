import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const db=new PGlite();
const ids=Array.from({length:4},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1));
let checks=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);console.log('ok',++checks,label)};
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const name of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql']){
  const sql=fs.readFileSync(new URL('../sql/'+name,import.meta.url),'utf8');await db.exec(sql);
 }
 const query=async(q,args=[])=> (await db.query(q,args)).rows[0];
 const map=async uid=>(await query('select public.kv_map_snapshot($1) r',[uid])).r;
 for (const [i,uid] of ids.entries()){
  await db.query('insert into auth.users values($1)',[uid]);const s=R.newState(uid,'Captain '+i,i===3?'green':'blue',Date.now());
  s.chapter=i===0?1:6;
  await db.query('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[uid,JSON.stringify(s)]);
 }
 eq((await query('select count(*)::int n from kv.map_city_slots')).n,2880,'4 мира × 720 участков');
 eq((await map(ids[0])).code,'MAP_LOCKED','до главы 4 карта закрыта');
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role);
  await assert.rejects(map(ids[1]),/permission denied/);
  await assert.rejects(db.query('select * from kv.map_nodes'),/permission denied/);
  await db.exec('reset role');eq(true,true,role+' не читает карту напрямую');
 }
 await db.exec('set role service_role');
 const a=await map(ids[1]);eq(a.ok,true,'карта доступна после главы 3');
 const b=await map(ids[2]);eq(b.ok,true,'второй город');
 eq(a.world,b.world,'один мир');
 eq(a.home===b.home,false,'уникальные участки');
 eq((await map(ids[1])).home,a.home,'повтор не даёт новый город');
 const c=await map(ids[3]);eq(c.ok,true,'другая школа');
 const own=a.cities.find(c=>c.own);eq(own.name,'Captain 1','реальный ник');
 eq(own.school,'blue','школа из серверного порта');
 eq(c.cities.find(c=>c.own).school,'green','зелёная школа');
 eq(a.nodes.some(n=>n.kind==='boss_arena'),false,'боссы из будущих глав скрыты');
 eq(a.nodes.some(n=>n.kind==='pirate_base'),true,'пираты доступны для просмотра');
 eq(a.nodes.some(n=>n.kind==='resource'),true,'ресурсы на карте');
 eq(a.nodes.some(n=>n.kind==='beacon_stop'),true,'стоянки маяков');
 eq(a.edges.every(([p,q])=>a.nodes.some(n=>n.id===p)&&a.nodes.some(n=>n.id===q)),true,'нет рёбер к скрытым объектам');
 eq(a.cities.every(c=>!('id' in c)&&!('wallet' in c)),true,'нет приватных профилей');
 await db.exec('reset role');
 eq((await query('select count(*)::int n from kv.map_city_slots where user_id is not null')).n,3,'три реальных назначения');
 const saved=(await query('select state from kv.authority_states where user_id=$1',[ids[1]])).state;eq(saved.chapter,6,'карта не изменяет кампанию');
 // Idempotent static seed must not replace existing slots.
 await db.exec(fs.readFileSync(new URL('../sql/karavan_6_map_seed.sql',import.meta.url),'utf8'));
 eq((await map(ids[1])).home,a.home,'повторный seed не сбрасывает город');
 console.log('MAP PASS',checks);
}finally{await db.close()}
