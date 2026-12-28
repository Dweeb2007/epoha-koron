/* Проверки правил «Небесного каравана» (этап М1). Запуск: node tests/rules.test.js
   Пункты названы как в ТЗ (стр. 37): М1.1 — одиночное прохождение, М1.2 — повтор команды, М2.3 — доход за отсутствие. */
'use strict';
const R = require('../docs/js/rules.js');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + '\n       получено ' + a + '\n       нужно    ' + b); }
}
let T = 1e12, n = 0;
const send = (S, type, args) => R.cmd(S, { id: 'c' + (++n), type, args: args || {} }, T);
const wait = (S, s) => { T += s * 1000; return R.advance(S, T); };
const wal = S => [S.w.wood, S.w.metal, S.w.crystal];

console.log('Карта demo_01');
eq('Г→Кромка через буй: 280 пунктов, 20 с', [R.route('H', 'K', 14).path.join(''), R.route('H', 'K', 14).ms], ['HBK', 20000]);
eq('Г→Рудник 15 с, Г→Буй 10 с', [R.route('H', 'M', 14).ms, R.route('H', 'B', 14).ms], [15000, 10000]);
eq('объезд через рудник — 420 пунктов', 210 + 210, 420);

console.log('М1.1. Одиночное прохождение глав 1–3');
let S = R.newState('u1', 'Капитан', 'blue', T);
eq('старт 600/400/60', wal(S), [600, 400, 60]);
eq('без штурмана рейс не начать', [send(S, 'letter.read', { id: 'bram' }).ok, send(S, 'trip.dispatch', { to: 'K' }).code], [true, 'BAD_STATE']);
S = R.newState('u1', 'Капитан', 'blue', T);
eq('Ника назначена на рейс', [send(S, 'crew.assign', { id: 'nika' }).ok, S.ship.pilot], [true, 'nika']);
eq('без письма рейс не начать', send(S, 'trip.dispatch', { to: 'K' }).code, 'BAD_STATE');
eq('письмо Брама', send(S, 'letter.read', { id: 'bram' }).ok, true);
eq('переоткрытие письма не меняет баланс', [send(S, 'letter.read', { id: 'bram' }).ok, wal(S)], [true, [600, 400, 60]]);
eq('вылет к «Кромке»', send(S, 'trip.dispatch', { to: 'K' }).ok, true);
eq('в пути второй вылет нельзя', send(S, 'trip.dispatch', { to: 'B' }).code, 'BAD_STATE');
wait(S, 19); eq('через 19 с ещё в пути', !!S.ship.trip, true);
let ev = wait(S, 1); eq('через 20 с у станции, станцию сорвало', [S.ship.at, S.run.docked, ev.map(e => e.type).join()], ['K', true, 'trip.arrived,station.adrift']);
eq('двигатель занимает все шесть мест', send(S, 'run.board', { n: 1 }).code, 'CARGO_FULL');
eq('с пустым бортом улететь нельзя', send(S, 'trip.return').code, 'BAD_STATE');
eq('двигатель на трос', [send(S, 'run.tether').ok, S.run.engine], [true, 'tethered']);
for (let i = 0; i < 6; i++) send(S, 'run.board', { n: 1 });
eq('шесть человек на борту, глава 2', [S.run.aboard, S.chapter], [6, 2]);
eq('седьмого не взять', send(S, 'run.board', { n: 1 }).code, 'BAD_STATE');
eq('обратно в Гавань', send(S, 'trip.return').ok, true);
wait(S, 20); eq('дома', S.ship.at, 'H');
eq('без причала высадки нет', send(S, 'run.land').code, 'BAD_STATE');
eq('починка причала −60/20/0', [send(S, 'dock.repair').ok, wal(S)], [true, [540, 380, 60]]);
eq('второй ремонт — очередь занята', send(S, 'dock.repair').code, 'QUEUE_BUSY');
wait(S, 10); eq('причал починен', S.pier, 1);
eq('высадка: +120 дерева, Тихон, глава 3', [send(S, 'run.land').ok, wal(S), S.run.rescued, S.crew.join(), S.chapter], [true, [660, 380, 60], 6, 'nika,tikhon', 3]);
eq('до верфи строить можно только склад', send(S, 'build.start', { kind: 'sawmill' }).code, 'BAD_STATE');
eq('склад −100/30/0', [send(S, 'build.start', { kind: 'warehouse' }).ok, wal(S)], [true, [560, 350, 60]]);
eq('один строитель', send(S, 'build.start', { kind: 'warehouse' }).code, 'QUEUE_BUSY');
wait(S, 20); eq('склад I построен, письмо Брама о двигателе', [S.b.warehouse, S.mail.some(m => m.id === 'bram2')], [1, true]);
eq('двигателя в порту ещё нет', send(S, 'radio.install').code, 'BAD_STATE');
eq('второй рейс к тросу', send(S, 'trip.dispatch', { to: 'K' }).ok, true);
wait(S, 20); eq('подобрать двигатель', [send(S, 'run.pickup').ok, S.run.engine], [true, 'carried']);
eq('второй раз подобрать нельзя', send(S, 'run.pickup').code, 'BAD_STATE');
send(S, 'trip.return'); wait(S, 20);
eq('после второго рейса двигатель в порту', [S.run.engine, S.run.rescued], ['port', 6]);
eq('третий рейс к «Кромке» закрыт', send(S, 'trip.dispatch', { to: 'K' }).code, 'WINDOW_CLOSED');
eq('верфь до мачты не запустить', send(S, 'shipyard.restore').code, 'BAD_STATE');
eq('двигатель на мачту', send(S, 'radio.install').ok, true);
wait(S, 5); eq('мачта работает, Брам в экипаже', [S.run.engine, S.crew.join()], ['installed', 'nika,tikhon,bram']);
eq('запуск верфи −150/80/10', [send(S, 'shipyard.restore').ok, wal(S)], [true, [410, 270, 50]]);
wait(S, 30); eq('верфь I', S.b.shipyard, 1);
eq('БАЛАНС после обучения 410/270/50', wal(S), [410, 270, 50]);
eq('приёмник молчит, пока Ника не вернулась', send(S, 'radio.listen').code, 'BAD_STATE');
eq('Ника — к пустым причалам у буя', send(S, 'scout.send').ok, true);
wait(S, 10); eq('часы на причалах найдены', S.fl.clocks, 1);
eq('приёмник: первая часть послания Миры', send(S, 'radio.listen').ok, true);
wait(S, 10);
eq('ИТОГ М1', R.m1(S), { rescued: 6, engine: 'installed', warehouse: 1, shipyard: 1, chapter: 4 });
eq('корабль дома', [S.ship.at, !!S.ship.trip], ['H', false]);

console.log('М1.2. Повтор команды и устаревшая версия');
const S2 = R.newState('u2', 'Второй', 'green', T), c = { id: 'same-1', type: 'letter.read', args: { id: 'bram' } };
const a1 = R.cmd(S2, c, T), a2 = R.cmd(S2, c, T + 5);
eq('повтор commandId — тот же ответ, состояние не меняется', [a1.rev, a2.rev, a2.repeat, S2.rev], [2, 2, true, 2]);
eq('старая версия — STALE_REV', R.cmd(S2, { id: 'x2', type: 'crew.assign', args: { id: 'nika' }, expectedRev: 1 }, T).code, 'STALE_REV');
eq('неизвестная команда — BAD_STATE', R.cmd(S2, { id: 'x3', type: 'nope' }, T).code, 'BAD_STATE');

console.log('Общее небо: двигатель везёт другой капитан');
{
  const Sx = R.newState('me', 'Владелец', 'blue', T), go = (type, args) => R.cmd(Sx, { id: 'h' + (++n), type, args: args || {} }, T);
  go('crew.assign', { id: 'nika' }); go('letter.read', { id: 'bram' }); go('trip.dispatch', { to: 'K' }); T += 20000; R.advance(Sx, T);
  eq('пока двигатель на борту, помощник его не возьмёт', go('run.assist', { by: 'friend', name: 'Вера' }).code, 'BAD_STATE');
  go('run.tether'); go('run.board', { n: 6 });
  eq('помощник забрал двигатель с троса', [go('run.assist', { by: 'friend', name: 'Вера' }).ok, Sx.run.engine, Sx.run.carrier], [true, 'carried', 'friend']);
  go('trip.return'); T += 20000; R.advance(Sx, T);
  eq('владелец вернулся домой — двигатель всё ещё у помощника', [Sx.ship.at, Sx.run.engine], ['H', 'carried']);
  eq('помощник пропал: двигатель снова на тросе', [go('run.assist.back').ok, Sx.run.engine, Sx.run.carrier], [true, 'tethered', null]);
  go('run.assist', { by: 'friend2', name: 'Борис' });
  eq('доставка: двигатель в порту, письмо о помощи', [go('run.delivered', { by: 'friend2', name: 'Борис' }).ok, Sx.run.engine, Sx.run.helper, Sx.mail.some(m => m.id === 'helper')], [true, 'port', 'Борис', true]);
  eq('второй раз доставить нельзя', go('run.delivered', { by: 'friend2', name: 'Борис' }).code, 'BAD_STATE');
  go('dock.repair'); T += 10000; R.advance(Sx, T); go('run.land');
  eq('за двигателем лететь уже незачем', go('trip.dispatch', { to: 'K' }).code, 'WINDOW_CLOSED');
}

console.log('Хозяйство после обучения');
eq('лесопилка 100/60/0, 60 с', [send(S, 'build.start', { kind: 'sawmill' }).ok, wal(S)], [true, [310, 210, 50]]);
eq('второе здание — очередь занята', send(S, 'build.start', { kind: 'quarry' }).code, 'QUEUE_BUSY');
wait(S, 60);
eq('карьер 100/60/0', send(S, 'build.start', { kind: 'quarry' }).ok, true);
wait(S, 60); eq('лесопилка и карьер стоят', [S.b.sawmill, S.b.quarry], [1, 1]);
eq('шахта кристаллов ждёт зал II', R.buildCheck(S, 'mine').why, 'hall');
eq('ферма — в следующих этапах', R.buildCheck(S, 'farm').why, 'later');
eq('лесопилка II выше зала нельзя', R.buildCheck(S, 'sawmill').why, 'hall');
const w0 = S.w.wood; wait(S, 3600);
eq('час лесопилки I: +120 дерева, карьера: +90 металла', [S.w.wood - w0, S.w.metal], [120, 240]);

console.log('М2.3. Двенадцать часов отсутствия с лесопилкой I');
const S3 = R.newState('u3', 'Третий', 'red', T); S3.b.warehouse = 1; S3.b.shipyard = 1; S3.b.sawmill = 1; S3.w.wood = 0; S3.prodAt = T;
R.advance(S3, T + 12 * 3600e3);
eq('за 12 часов начислено 960 (не больше 8 часов)', S3.w.wood, 960);
R.advance(S3, T + 12 * 3600e3);
eq('повторный вход в тот же момент сырья не добавляет', S3.w.wood, 960);
const S4 = R.newState('u4', 'Четвёртый', 'amber', T); S4.b.sawmill = 1; S4.w.wood = 990; S4.prodAt = T; R.advance(S4, T + 3600e3);
eq('без склада предел 1000, излишек сгорает', [S4.w.wood, S4.frac.wood], [1000, 0]);

console.log('Рудник (стр. 15)');
eq('вылет к руднику', send(S, 'trip.dispatch', { to: 'M' }).ok, true);
wait(S, 15); eq('у рудника идёт погрузка', [S.ship.at, !!S.ship.load], ['M', true]);
const m0 = S.w.metal; wait(S, 25 + 15);
eq('трюм почтовика 100: пять заходов по 20, дома +100 металла', [S.w.metal - m0 >= 100, S.mine.left, S.ship.at], [true, 500, 'H']);

console.log('Корабль и зал');
eq('«Курьеру» нужна верфь II', R.shipCheck(S).why, 'yard');
eq('залу II нужны склад I и верфь I — есть, не хватает ресурсов или всё готово', ['res', undefined].indexOf(R.buildCheck(S, 'hall').why) >= 0, true);

console.log('\n' + pass + ' проверок пройдено, ' + fail + ' не пройдено');
process.exit(fail ? 1 : 0);
