import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import rules from '../../supabase/functions/kv-game/rules.generated.mjs';
import {play} from '../../supabase/functions/kv-game/core.mjs';
const db=new PGlite();
const U=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
const [A,B,C,D]=[1,2,3,4].map(U);
let checks=0;
const eq=(label,a,b)=>{assert.deepEqual(a,b,label);console.log('ok',++checks,label);};
try{
 await db.exec(`create schema auth;create table auth.users(id uuid primary key);
 create role anon;create role authenticated;create role service_role bypassrls;
 create table public.saves(user_id uuid primary key,data jsonb);
 insert into auth.users values ('${A}'),('${B}'),('${C}'),('${D}');
 insert into public.saves values ('${A}','{"kv":1,"wood":999999}');`);
 for(const name of ['karavan_2_authority.sql','karavan_3_world.sql']) {
   const sql=readFileSync(new URL('../sql/'+name,import.meta.url),'utf8');await db.exec(sql);await db.exec(sql);
 }
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role);
  await assert.rejects(db.query('select public.kv_world_load($1,null,null,null)',[A]),/permission denied/);
  await assert.rejects(db.query('select public.kv_world_commit($1,0,null,null,null,null,null,null)',[A]),/permission denied/);
  for(const table of ['authority_runs','authority_helpers','authority_archive','authority_rate']){
   await assert.rejects(db.query('select * from kv.'+table),/permission denied/);
  }
  await db.exec('reset role');eq(role+' не может читать/писать игровые данные',true,true);
 }
 await db.exec('set role service_role');
 const query=async(s,p)=>(await db.query(s,p)).rows[0].r;
 let clock=Date.now(), seq=0;
 const repo={
  load:async(uid,id,req={})=>{
    const h=await query('select public.kv_world_load($1::uuid,$2,$3::uuid,$4) r',[uid,id,req.op==='world'&&req.type==='party.join'?req.args.run??null:null,req.op==='world'&&req.type==='party.join'?req.args.code??null:null]);h.now=clock;return h;
  },
  commit:async x=>query('select public.kv_world_commit($1::uuid,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb,$7::jsonb,$8) r',
    [x.uid,x.expected,x.id,x.request==null?null:JSON.stringify(x.request),JSON.stringify(x.state),JSON.stringify(x.result),x.run==null?null:JSON.stringify(x.run),x.membership??null])
 };
 const p=(uid,request)=>play({rules,repo,uid,request});
 const states={};
 const sync=async uid=>states[uid]=await p(uid,{op:'sync'});
 const create=async(uid,confirmLegacy=false)=>states[uid]=await p(uid,{op:'create',id:'create-'+String(++seq).padStart(6,'0'),name:'Капитан '+uid.slice(-1),school:'blue',confirmLegacy});
 const send=async(uid,type,args={},op='command',id='action-'+String(++seq).padStart(6,'0'))=>{const r=await p(uid,{op,id,revision:states[uid].revision,type,args});if(r.state)states[uid]=r;return r};
 const go=async(uid,type,args={},op='command')=>{const r=await send(uid,type,args,op);eq(type+' '+uid.slice(-1),r.ok,true);return r};
 const wait=async(sec,...users)=>{clock+=sec*1000;for(const u of users)await sync(u);};
 eq('Архив обнаружен',(await sync(A)).legacy,true);
 eq('Без согласия старый порт не заменяется',(await create(A)).code,'LEGACY_CONFIRM');
 eq('Новый защищённый баланс',(await create(A,true)).state.w,{wood:600,metal:400,crystal:60});
 for(const u of [B,C,D])eq('Создание порта '+u.slice(-1),(await create(u)).ok,true);
 eq('Открытые карты не содержат чужих ресурсов',Object.hasOwn((await sync(B)).sky.sky[0],'w'),false);
 await go(A,'crew.assign',{id:'nika'});await go(A,'letter.read',{id:'bram'});
 const r=await go(A,'party.create',{open:false},'world'), rid=r.sky.run.id, code=r.sky.run.code;
 eq('Закрытый зов по ID недоступен',(await send(B,'party.join',{run:rid},'world')).code,'WINDOW_CLOSED');
 await go(B,'party.join',{code},'world');await go(C,'party.join',{code},'world');
 eq('Код не раскрывается помощнику',states[B].sky.assist.code,null);
 eq('Чужой игрок не подбирает двигатель',(await send(D,'run.pickup',{run:rid},'world')).code,'NO_ACCESS');
 await go(A,'trip.dispatch',{to:'K'});await wait(20,A,B,C);
 await go(A,'run.tether');eq('Попытка забрать все места сразу',(await send(A,'run.board',{n:6})).code,'BAD_STATE');
 for(let i=0;i<6;i++){await go(A,'run.board',{n:1});clock+=500;}
 await go(A,'trip.return');await wait(20,A,B,C);
 // A helper and another helper compete. Both read the same run, but first transaction wins.
 const bh=await repo.load(B,null,{op:'sync'}),ch=await repo.load(C,null,{op:'sync'});
 eq('Оба видят одну версию двигателя',bh.assist.revision,ch.assist.revision);
 let rb=await go(B,'run.pickup',{run:rid},'world');
 eq('Второй помощник получает отказ',(await send(C,'run.pickup',{run:rid},'world')).code,'BAD_STATE');
 eq('На сервере только один перевозчик',(await sync(A)).state.run.carrier,B);
 await go(B,'trip.return',{run:rid},'world');
 const before=A;
 await wait(20,A);eq('Доставка без активного помощника',states[A].state.run.engine,'port');
 eq('Один раз зачтена помощь',(await sync(B)).sky.assists,1);
 eq('Второй помощник не получил награду',(await sync(C)).sky.assists,0);
 await sync(A);eq('Доставка не повторяется',states[A].state.log.filter(e=>e.type==='engine.delivered').length,1);
 eq('Незаконное серверное событие от клиента',(await send(D,'run.delivered',{name:'fake'})).code,'BAD_REQUEST');
 await go(A,'dock.repair');await wait(10,A);await go(A,'run.land');await go(A,'build.start',{kind:'warehouse'});await wait(20,A);await go(A,'radio.install');await wait(5,A);await go(A,'shipyard.restore');await wait(30,A);await go(A,'scout.send');await wait(10,A);await go(A,'radio.listen');
 eq('Совместное обучение довело владельца до главы 4',states[A].state.chapter,4);
 eq('Правильный баланс совместного обучения',states[A].state.w,{wood:410,metal:270,crystal:50});
 await db.exec('reset role');
 eq('Старое сохранение не затронуто',(await db.query('select data from public.saves')).rows[0].data,{kv:1,wood:999999});
 eq('Защищённая резервная копия неизменна',(await db.query('select data from kv.authority_archive')).rows[0].data,{kv:1,wood:999999});
 console.log(checks+' проверок общего неба пройдено');
}finally{await db.close();}
