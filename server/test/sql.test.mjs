/* Проверки server/sql/karavan_1.sql. Запуск: npm install && node sql.test.mjs
   Пункты ТЗ: М1.2 (два запроса на один двигатель, повтор commandId), М1.3 (доставка завершается по расписанию), М1.4 (NO_ACCESS). */
import { open, U } from './db.mjs';
const S = await open(); let pass = 0, fail = 0, n = 0;
const eq = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + '\n       получено ' + a + '\n       нужно    ' + b); } };
const id = () => 'cmd-' + String(++n).padStart(6, '0');
const A = U(1), B = U(2), C = U(3), D = U(4), E = U(5);
for (let i = 1; i <= 20; i++) await S.user(U(i));
const prof = (name, school) => ({ name, school, hall: 1, tier: 1, chapter: 1 });

console.log('Общее небо: много капитанов');
eq('без входа — NO_ACCESS', [(await S.sync('', prof('X', 'blue'))).code, (await S.cmd('', id(), 'party.create', {})).code], ['NO_ACCESS', 'NO_ACCESS']);
await S.sync(A, prof('Александр', 'blue')); await S.sync(B, prof('Борис', 'green')); await S.sync(C, prof('Вера', 'red'));
let s = await S.sync(D, { ...prof('Дана', 'amber'), trip: { r: ['H', 'B', 'K'], left: 12000, total: 20000 } });
eq('Дана видит троих других, в игре четверо', [s.sky.length, s.online, s.sky.map(x => x.name).sort()], [3, 4, ['Александр', 'Борис', 'Вера']]);
s = await S.sync(A, prof('Александр', 'blue'));
const dana = s.sky.find(x => x.name === 'Дана');
eq('рейс Даны виден остальным: маршрут и 12 с до прибытия', [dana.trip.r.join(''), dana.trip.b - dana.trip.a, Math.round((dana.trip.b - s.now) / 1000)], ['HBK', 20000, 12]);
eq('имя обрезается до 20 знаков, школа проверяется', await S.sync(E, { name: '  ' + 'Я'.repeat(40), school: 'pirates' }).then(async () => (await S.sql('select length(name) n, school from kv.players where user_id = $1', [E]))[0]), { n: 20, school: 'blue' });

console.log('Зов на помощь и места');
let r = await S.cmd(A, id(), 'party.create', { engine: 'aboard' }); const run = r.run.id;
eq('рейс создан: код из 6 знаков на 10 минут, двигатель на борту', [r.ok, r.run.code.length, Math.round(r.run.code_ms / 60000), r.run.engine], [true, 6, 10, 'aboard']);
eq('у владельца один рейс: повтор возвращает тот же', (await S.cmd(A, id(), 'party.create', { engine: 'aboard' })).run.id, run);
eq('зов виден другим капитанам', (await S.sync(B)).calls.map(c => [c.name, c.engine]), [['Александр', 'aboard']]);
eq('владелец в свой рейс не вступает', (await S.cmd(A, id(), 'party.join', { run })).code, 'BAD_STATE');
eq('Борис летит на зов', (await S.cmd(B, id(), 'party.join', { run })).ok, true);
r = await S.cmd(C, id(), 'party.join', { code: r.run.code.toLowerCase() });
eq('Вера входит по коду: помощников двое, до станции 20 с', [r.ok, r.run.members.length, Math.round(r.run.members[1].eta_ms / 1000)], [true, 2, 20]);
eq('неверный код — WINDOW_CLOSED', (await S.cmd(D, id(), 'party.join', { code: 'ZZZZZZ' })).code, 'WINDOW_CLOSED');
for (let i = 6; i <= 15; i++) { await S.sync(U(i), prof('Капитан ' + i, 'blue')); await S.cmd(U(i), id(), 'party.join', { run }); }
eq('мест двенадцать: тринадцатому — CARGO_FULL', [(await S.sync(A)).run.members.length, (await S.sync(D, prof('Дана', 'amber')), await S.cmd(D, id(), 'party.join', { run })).code], [12, 'CARGO_FULL']);

console.log('М1.2. Один двигатель — один перевозчик');
eq('двигатель ещё на борту владельца — подобрать нельзя', (await S.cmd(B, id(), 'run.pickup', { run })).code, 'BAD_STATE');
eq('владелец повесил двигатель на трос', (await S.cmd(A, id(), 'run.report', { engine: 'tethered', aboard: 6, station: false })).run.engine, 'tethered');
eq('помощник ещё в пути — подобрать нельзя', (await S.cmd(B, id(), 'run.pickup', { run })).code, 'BAD_STATE');
eq('чужой капитан — NO_ACCESS (М1.4)', (await S.cmd(D, id(), 'run.pickup', { run })).code, 'NO_ACCESS');
await S.warp(21);
const pb = id(), [x1, x2] = await Promise.all([S.cmd(B, pb, 'run.pickup', { run }), S.cmd(C, id(), 'run.pickup', { run })]);
eq('два запроса сразу: Борис везёт, Вера получает отказ и видит перевозчика', [x1.ok, x1.run.carrier_name, x2.ok, x2.code, x2.run.carrier_name], [true, 'Борис', false, 'BAD_STATE', 'Борис']);
const x3 = await S.cmd(B, pb, 'run.pickup', { run });
eq('повтор того же commandId — тот же ответ', [x3.repeat, x3.run.rev, x3.run.carrier], [true, x1.run.rev, B]);
eq('тот же commandId с другим содержимым — ID_REUSED', (await S.cmd(B, pb, 'trip.return', { run })).code, 'ID_REUSED');
eq('не перевозчик вылет не подтверждает', (await S.cmd(C, id(), 'trip.return', { run })).code, 'BAD_STATE');

console.log('Перевозчик пропал до вылета');
await S.warp(31); s = await S.sync(A);
eq('через 30 с без связи двигатель снова на тросе', [s.run.engine, s.run.carrier], ['tethered', null]);
r = await S.cmd(C, id(), 'run.pickup', { run });
eq('теперь подбирает Вера', [r.ok, r.run.carrier_name], [true, 'Вера']);
await S.warp(20); await S.sync(C);
await S.warp(20); s = await S.sync(A);
eq('пока Вера на связи, груз остаётся у неё', [s.run.engine, s.run.carrier_name], ['carried', 'Вера']);

console.log('М1.3. Доставка по расписанию');
r = await S.cmd(C, id(), 'trip.return', { run });
eq('вылет подтверждён: 20 с до порта владельца', [r.ok, Math.round(r.run.home_ms / 1000)], [true, 20]);
eq('владелец не может закрыть рейс, пока двигатель везут', (await S.cmd(A, id(), 'run.close', {})).code, 'QUEUE_BUSY');
eq('Вера вышла из игры — доставка продолжается', [(await S.cmd(C, id(), 'party.leave', { run })).ok, (await S.sync(A)).run.engine], [true, 'carried']);
await S.warp(21); s = await S.sync(A);
eq('двигатель в порту владельца, доставила Вера', [s.run.engine, s.run.delivered_name, s.run.carrier], ['port', 'Вера', null]);
await S.sync(A); await S.sync(B);
eq('помощь записана один раз', (await S.sql('select name, assists from kv.players where assists > 0')).map(x => [x.name, x.assists]), [['Вера', 1]]);
eq('после доставки подобрать нельзя', (await S.cmd(B, id(), 'run.pickup', { run })).code, 'WINDOW_CLOSED');
eq('зов исчез из списка', (await S.sync(D)).calls.length, 0);
eq('владелец закрывает рейс', [(await S.cmd(A, id(), 'run.close', {})).ok, (await S.sync(A)).run], [true, null]);

console.log('Владелец забирает сам');
r = await S.cmd(D, id(), 'party.create', { engine: 'tethered', station: false, aboard: 6 }); const run2 = r.run.id;
eq('Борис свободен и летит ко второму рейсу', (await S.cmd(B, id(), 'party.join', { run: run2 })).ok, true);
eq('в двух рейсах сразу быть нельзя', [(await S.cmd(A, id(), 'party.create', { engine: 'tethered' })).ok, (await S.cmd(B, id(), 'party.join', { code: (await S.sync(A)).run.code })).code], [true, 'QUEUE_BUSY']);
r = await S.cmd(D, id(), 'run.pickup', { run: run2 });
eq('владелец подобрал сам', [r.ok, r.run.carrier], [true, D]);
await S.warp(21);
eq('помощник прилетел и видит, что двигатель забрали', (await S.cmd(B, id(), 'run.pickup', { run: run2 })).run.carrier_name, 'Дана');
await S.cmd(D, id(), 'trip.return', { run: run2 }); await S.warp(21); s = await S.sync(D);
eq('двигатель в порту, помощь никому не записана', [s.run.engine, s.run.delivered_by === D, (await S.sql('select sum(assists)::int n from kv.players'))[0].n], ['port', true, 1]);
eq('помощник видит итог чужого рейса', (await S.sync(B)).assist.engine, 'port');

console.log('Доступ');
const acl = await S.sql("select has_schema_privilege('authenticated', 'kv', 'usage') u, has_function_privilege('authenticated', 'public.kv_cmd(text,text,jsonb)', 'execute') f, has_function_privilege('anon', 'public.kv_sync(jsonb)', 'execute') an");
eq('таблицы закрыты, функции открыты только вошедшим', acl[0], { u: false, f: true, an: false });

console.log('\n' + pass + ' проверок пройдено, ' + fail + ' не пройдено');
process.exit(fail ? 1 : 0);
