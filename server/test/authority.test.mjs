/* PostgreSQL in WASM (same engine as existing SQL tests); test accounts only in memory. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { createRequire } from 'node:module';
import rules from '../../supabase/functions/kv-game/rules.generated.mjs';
import { play, validate } from '../../supabase/functions/kv-game/core.mjs';
const require = createRequire(import.meta.url), browserRules = require('../../docs/js/rules.js');
const db = new PGlite();
let count = 0;
function check(name, a, b) { assert.deepEqual(a,b,name); console.log('ok', ++count, name); }
const a = '00000000-0000-0000-0000-000000000001', b = '00000000-0000-0000-0000-000000000002';
try {
  await db.exec(`create schema auth; create table auth.users(id uuid primary key);
    create role anon; create role authenticated; create role service_role bypassrls;
    create table public.saves(user_id uuid primary key, data jsonb);
    insert into auth.users values ('${a}'),('${b}');
    insert into public.saves values ('${a}', '{"legacy": true, "wood": 999999}');`);
  const sql = readFileSync(new URL('../sql/karavan_2_authority.sql',import.meta.url),'utf8');
  await db.exec(sql); await db.exec(sql);
  check('Повторная миграция не меняет старые данные', (await db.query('select data from public.saves')).rows[0].data, {legacy:true,wood:999999});
  for (const role of ['anon','authenticated']) {
    await db.exec('set role ' + role);
    await assert.rejects(db.query('select public.kv_authority_load($1::uuid,null)',[a]), /permission denied/);
    await assert.rejects(db.query('select public.kv_authority_commit($1::uuid,0,null,null,null,null)',[a]), /permission denied/);
    await assert.rejects(db.query('select * from kv.authority_states'), /permission denied/);
    await db.exec('reset role');
    check('RPC и таблица недоступны ' + role,true,true);
  }
  await db.exec('set role service_role');
  const query = async (s, p) => (await db.query(s,p)).rows[0].r;
  let clock;
  const repo = {
    load: async (uid,id) => {
      const h = await query('select public.kv_authority_load($1::uuid,$2) r',[uid,id]);
      // Исключительно в тесте: искусственно двигаем серверное время, не часы клиента.
      if (clock !== undefined) h.now = clock;
      return h;
    },
    commit: async x => query('select public.kv_authority_commit($1::uuid,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb) r',
      [x.uid,x.expected,x.id,x.request === null ? null : JSON.stringify(x.request),JSON.stringify(x.state),JSON.stringify(x.result)])
  };
  const call = (uid,request) => play({rules,repo,uid,request});
  const start = (uid,id) => call(uid,{op:'create',id,name:'Капитан',school:'blue'});
  check('Начальные правила сервера идентичны клиентским',rules.newState(a,'Капитан','blue',1000),browserRules.newState(a,'Капитан','blue',1000));
  check('Запрос без авторизованного uid', (await call('',{op:'sync'})).code,'NO_ACCESS');
  check('Нет порта другого игрока', (await call(b,{op:'sync'})).state,null);
  check('Время приходит из SQL',Number.isSafeInteger((await repo.load(a,null)).now),true);
  clock = Date.now();
  let S = await start(a,'create-0001');
  check('Стартовый баланс с сервера (не из старого сохранения)',S.state.w,{wood:600,metal:400,crystal:60});
  check('Создание повторно не сбрасывает порт',(await start(a,'create-0002')).code,'ALREADY_CREATED');
  check('Повтор создания возвращает квитанцию',(await start(a,'create-0001')).repeat,true);
  let B = await start(b,'create-0001');
  check('Одинаковый ID команды у двух игроков независим',B.state.uid,b);
  check('Попытка передать чужой uid в JSON',(await call(b,{op:'sync',uid:a})).code,'BAD_REQUEST');
  for (const payload of [
    {op:'sync',now:9e15},{op:'create',id:'create-dup',name:'Тест',school:'blue',state:{w:99999}},
    {op:'command',id:'attack-001',revision:1,type:'run.delivered',args:{name:'Подделка'}},
    {op:'command',id:'attack-002',revision:1,type:'build.start',args:{kind:'constructor'}},
    {op:'command',id:'attack-003',revision:1,type:'run.board',args:{n:999999}},
    {op:'command',id:'attack-004',revision:1,type:'ship.upgrade',args:{resources:999999}},
    {op:'command',id:'attack-005',revision:1,type:'scene.seen',args:{ids:['__proto__']}}
  ]) check('Невалидные данные: ' + (payload.id || payload.op),validate(payload),null);
  let num = 0;
  const send = async(type,args={}) => {
    S = await call(a,{op:'command',id:'action-'+String(++num).padStart(5,'0'),revision:S.revision,type,args});
    return S;
  };
  const wait = async sec => { clock += sec*1000; S = await call(a,{op:'sync'}); return S; };
  const go = async (type,args={}) => check(type,(await send(type,args)).ok,true);
  await go('crew.assign',{id:'nika'}); await go('letter.read',{id:'bram'});
  const staleRev = S.revision - 1;
  check('Старая версия не выполняется',(await call(a,{op:'command',id:'stale-0001',revision:staleRev,type:'dock.repair',args:{}})).code,'STALE_REV');
  await go('trip.dispatch',{to:'K'});
  check('Без ожидания рейс не завершён',(await send('run.tether')).code,'BAD_STATE');
  await wait(20); await go('run.tether'); for(let i=0;i<6;i++){ await go('run.board',{n:1}); clock+=500; } await go('trip.return'); await wait(20);
  const repair = {op:'command',id:'repair-0001',revision:S.revision,type:'dock.repair',args:{}};
  S = await call(a,repair);
  check('Сервер списал цену ремонта',S.state.w,{wood:540,metal:380,crystal:60});
  const duplicate = await call(a,repair);
  check('Повтор закупки не списывает деньги',[duplicate.repeat,duplicate.state.w,duplicate.events],[true,S.state.w,[]]);
  check('Один ID, другая команда',(await call(a,{...repair,type:'trip.return'})).code,'ID_REUSED');
  const prev = S.revision;
  check('CAS не перезаписывает актуальное сохранение',(await repo.commit({uid:a,expected:prev-1,id:null,request:null,state:S.state,result:{ok:true}})).conflict,true);
  check('Чужой порт не изменён',(await call(b,{op:'sync'})).state.w,B.state.w);
  await wait(10); await go('run.land'); await go('build.start',{kind:'warehouse'}); await wait(20);
  await go('trip.dispatch',{to:'K'}); await wait(20); await go('run.pickup'); await go('trip.return'); await wait(20);
  await go('radio.install'); await wait(5); await go('shipyard.restore'); await wait(30);
  await go('scout.send'); await wait(10); await go('radio.listen'); await wait(10);
  check('Полное серверное обучение до главы 4',rules.m1(S.state),{rescued:6,engine:'installed',warehouse:1,shipyard:1,chapter:4});
  check('Баланс совпадает с оригинальным после обучения',S.state.w,{wood:410,metal:270,crystal:50});
  await go('build.start',{kind:'sawmill'}); await wait(60);
  const before = S.state.w.wood;
  await wait(12*3600);
  check('Производство за отсутствие ограничено 8 часами',S.state.w.wood-before,960);
  const w = S.state.w.wood; await wait(0); check('Синхронизация не удваивает доход',S.state.w.wood,w);
  // Double-submit two intents on the same revision: exactly one write.
  const v = S.revision, head = await repo.load(a,null);
  const payload = {uid:a,expected:v,request:{op:'command',type:'letter.read',args:{id:'bram'}},state:head.state,result:{ok:true}};
  const r1 = await repo.commit({...payload,id:'concur-0001'});
  const r2 = await repo.commit({...payload,id:'concur-0002'});
  check('Две записи одной версии: вторая отклонена',[r1.revision,r2.conflict],[v+1,true]);
  await db.exec('reset role');
  check('Старое сохранение не менялось даже после прохождения',(await db.query('select data from public.saves')).rows[0].data,{legacy:true,wood:999999});
  console.log(count + ' проверок пройдено');
} finally { await db.close(); }
