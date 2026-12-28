/* Сюжет глав 4–21: проверка данных (docs/js/story.js) и полное прохождение командами правил (docs/js/rules.js).
   node tests/story.test.js
   Ресурсы в прохождении выдаются прямо в состояние: здесь проверяется ход сюжета, а не хозяйство (оно в rules.test.js).
   Условия глав сверяются с таблицей chapter_objectives: правила сообщают событием objective, какой шаг какое условие закрыл. */
const fs = require('fs'), path = require('path');
const R = require('../docs/js/rules.js'), ST = require('../docs/js/story.js'), GD = require('../docs/js/gd.js');
let pass = 0, fail = 0;
function ok(name, cond, got) { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (got !== undefined ? '  → ' + JSON.stringify(got).slice(0, 300) : '')); } }
const DOCS = path.join(__dirname, '../docs');

/* ---------- данные ---------- */
console.log('Данные сюжета');
const models = JSON.parse(fs.readFileSync(path.join(DOCS, 'kv3d/models.json'), 'utf8'));
const WHO = ['', 'nika', 'bram', 'tikhon', 'iva', 'mira', 'leya', 'klim', 'maren', 'yara', 'baker', 'cap'];
const FX = ['buoys', 'tug', 'raiders', 'klim', 'allies', 'storm'];   // что умеет показать сцена места (app.js, sceneSite)
const KNOWN = ['win', 'lose', 's5', 's3', 's0', 'mill', 'nomill', 'reef', 'noreef', 'vdisp', 'vdirect', 'vmixed'];
const pic = p => fs.existsSync(path.join(DOCS, 'kv', p + '.webp'));
const bad = [];
for (let n = ST.FIRST; n <= ST.LAST; n++) {
  const C = ST.CH[n]; if (!C) { bad.push('нет главы ' + n); continue; }
  const opts = [].concat(...C.steps.filter(s => s.k === 'pick').map(s => s.opts.map(o => o.id)));
  if (new Set(opts).size !== opts.length) bad.push(n + ': повтор имени выбора');
  const tagOk = w => !w || opts.concat(KNOWN).indexOf(w.replace(/^!/, '')) >= 0;
  if (!C.t || !C.in || !C.in.length || !C.out || !C.out.length) bad.push(n + ': нет названия, вступления или завершения');
  if (C.steps[C.steps.length - 1].k !== 'home') bad.push(n + ': глава должна кончаться возвращением домой');
  for (const k in C.nodes) { if (!ST.SLOTS[k]) bad.push(n + ': нет места ' + k); if (!models[C.nodes[k].m]) bad.push(n + ': нет модели ' + C.nodes[k].m); if (!pic('map/' + C.nodes[k].m2)) bad.push(n + ': нет рисунка ' + C.nodes[k].m2); }
  C.steps.forEach((s, i) => {
    const at = n + '/' + i;
    if (!s.t) bad.push(at + ': нет текста задания');
    if (s.at && !C.nodes[s.at]) bad.push(at + ': место ' + s.at + ' не объявлено');
    if (!tagOk(s.when)) bad.push(at + ': неизвестная ветка ' + s.when);
    if (s.who && WHO.indexOf(s.who) < 0) bad.push(at + ': кто ' + s.who);
    if (s.crew && !GD.CAPTAIN[s.crew]) bad.push(at + ': нет капитана ' + s.crew);
    if (s.fx && FX.indexOf(s.fx) < 0) bad.push(at + ': сцена ' + s.fx);
    if (s.ic && !pic(s.ic)) bad.push(at + ': нет значка ' + s.ic);
    if ((s.k === 'work' && !s.auto || s.k === 'pay' || s.k === 'ports') && !s.b) bad.push(at + ': нет подписи кнопки');
    if (s.k === 'work' && !(s.sec > 0)) bad.push(at + ': нет срока');
    if (s.k === 'craft' && (R.CRAFTS.indexOf(s.item) < 0 || !(s.n > 0))) bad.push(at + ': нет рецепта ' + s.item);
    if (s.k === 'pay') { if (!s.mat || s.c) bad.push(at + ': плата задаётся деталями (mat), цену дают рецепты'); for (const k in (s.mat || {})) if (!GD.RECIPE[k]) bad.push(at + ': нет рецепта ' + k); }
    if (s.k === 'ports' && ['eq', 'tow'].indexOf(s.mode) < 0) bad.push(at + ': портам нужен режим eq или tow');
    for (const k in (s.use || {})) { if (!R.ITEM[k] || !GD.RECIPE[k]) bad.push(at + ': нет детали ' + k); if (GD.RECIPE[k] && GD.RECIPE[k].ch > n) bad.push(at + ': рецепт ' + k + ' откроется только в главе ' + GD.RECIPE[k].ch); }
    for (const e of [].concat(s.ev || [])) if (!(GD.OBJ[n] || []).some(o => o[0] === e)) bad.push(at + ': нет условия ' + e + ' в таблице');
    for (const l of (s.say || [])) { if (WHO.indexOf(l[0]) < 0) bad.push(at + ': реплика — кто ' + l[0]); if (!tagOk(l[2])) bad.push(at + ': реплика — ветка ' + l[2]); }
  });
  for (const o of GD.OBJ[n]) if (!C.steps.some(s => [].concat(s.ev || []).indexOf(o[0]) >= 0)) bad.push(n + ': условие ' + o[0] + ' не закрывает ни один шаг');
  for (const l of C.in.concat(C.out)) { if (WHO.indexOf(l[0]) < 0) bad.push(n + ': реплика — кто ' + l[0]); if (!tagOk(l[2])) bad.push(n + ': реплика — ветка ' + l[2]); }
  for (const r of [C.reward].concat(C.rw || [])) for (const k in ((r && r.items) || {})) if (!R.ITEM[k]) bad.push(n + ': награда — нет предмета ' + k);
  if (!pic('x/story/ch' + (n < 10 ? '0' : '') + n)) bad.push(n + ': нет иллюстрации главы');
}
ok('главы 4–21 описаны без ошибок: места, модели, ветки, реплики, детали, значки', !bad.length, bad.slice(0, 8));
const noPic = Object.keys(R.ITEM).filter(k => !pic(R.ITEM[k].ic)); ok('у каждого из 60 предметов таблицы есть картинка', Object.keys(R.ITEM).length === 60 && !noPic.length, noPic);
const app = fs.readFileSync(path.join(DOCS, 'js/app.js'), 'utf8');
ok('каждую сцену из данных умеет показать экран места', FX.every(f => f === 'storm' ? /fx === 'storm'/.test(app) : app.indexOf("if (fx === '" + f + "')") >= 0), FX.filter(f => app.indexOf("fx === '" + f + "'") < 0));
const GUEST = ['ships/pirate_frigate', 'ships/repair_tug', 'ships/repair_tug_t3', 'ships/frigate_t1', 'props/sensor_buoy', 'props/tow_cable', 'decor/storm_cloud', 'decor/cloud_bank'];
ok('модели гостей в сценах есть в наборе', GUEST.every(m => models[m]), GUEST.filter(m => !models[m]));
ok('глав в игре 21, названия совпадают с таблицей chapters', Object.keys(R.CHAPTERS).length === 21 && Object.keys(R.CHAPTERS).every(n => R.CHAPTERS[n] === GD.CHAPTER[n].n), Object.keys(R.CHAPTERS).filter(n => R.CHAPTERS[n] !== GD.CHAPTER[n].n));
/* стр. 21 ТЗ: до главы 10 продолжение записи Миры скрыто даже в подсказках и заданиях */
const early = JSON.stringify([4, 5, 6, 7, 8, 9].map(n => ST.CH[n])) + app.split('mira2:')[0];
ok('до главы 10 продолжение записи Миры нигде не встречается', !/возьмите города на буксир|звёзды за фронтом|один обратный рейс/i.test(early));
ok('в главе 10 продолжение записи звучит дословно', JSON.stringify(ST.CH[10]).indexOf('«…Но сначала возьмите города на буксир. Мы нашли звёзды за фронтом. Оставьте нам один обратный рейс»') >= 0);
ok('рецепты как в ТЗ (стр. 26): линза 80 металла и 20 кристаллов, лебёдка 150 древесины и 90 металла, по 3 минуты', JSON.stringify([GD.RECIPE.beacon_lens.c, GD.RECIPE.beacon_lens.sec, GD.RECIPE.winch.c, GD.RECIPE.winch.sec]) === JSON.stringify([[0, 80, 20], 180, [150, 90, 0], 180]));
ok('мастерская делает только то, что нужно сюжету', R.CRAFTS.slice().sort().join() === 'beacon_lens,bread_basket,fuel_drum,gearbox,medicine_box,repair_kit,winch,wind_fuel', R.CRAFTS);

/* ---------- прохождение ---------- */
let T0 = 1800000000000, seq = 0;
function fresh() {   // состояние после глав 1–3
  let t = T0; const S = R.newState('u1', 'Тест', 'blue', t), c = (type, args) => R.cmd(S, { id: 'm' + (++seq), type, args }, t), w = s => { t += s * 1000; R.advance(S, t); };
  c('crew.assign', { id: 'nika' }); c('letter.read', { id: 'bram' }); c('trip.dispatch', { to: 'K' }); w(21); c('run.tether'); c('run.board', { n: 6 }); c('trip.return'); w(21);
  c('dock.repair'); w(11); c('run.land'); c('letter.read', { id: 'leya' }); c('build.start', { kind: 'warehouse' }); w(21); c('trip.dispatch', { to: 'K' }); w(21); c('run.pickup'); c('trip.return'); w(21);
  c('radio.install'); w(6); c('shipyard.restore'); w(31); c('scout.send'); w(11); w(11); c('radio.listen');
  return { S, ev: [], get t() { return t; }, set t(v) { t = v; } };
}
/* пройти сюжет до конца или до главы opt.until. opt.ports — какие порты оснастить в главе 11; opt.tow — какие из них вести в главе 12 (по умолчанию все оснащённые) */
function play(G, picks, opt) {
  const S = G.S, log = [], seen = {}; opt = opt || {};
  const keep = r => { for (const e of (r.events || r)) G.ev.push(e); return r; };
  const c = (type, args) => keep(R.cmd(S, { id: 'p' + (++seq), type, args }, G.t)), w = s => { G.t += Math.ceil(s * 1000); return keep(R.advance(S, G.t)); };
  const rich = () => { S.w.wood = 4000; S.w.metal = 3000; S.w.crystal = 400; };
  const craft = (item, n) => { while ((S.items[item] | 0) < n) { rich(); const r = c('craft.start', { item }); if (!r.ok) throw new Error('craft ' + item + ' ' + r.code + ' гл.' + S.chapter); w(GD.RECIPE[item].sec + 1); } };
  for (let g = 0; g < 4000 && S.chapter <= ST.LAST && S.chapter < (opt.until || 99); g++) {
    const v = R.story(S), s = v.step; if (!s) { w(1); continue; }
    if (opt.stop && opt.stop(v)) break;
    const key = S.chapter + ':' + v.i; seen[key] = (seen[key] | 0) + 1; if (seen[key] > 60) throw new Error('шаг не движется: ' + key + ' ' + s.k);
    if (s.k === 'build') { rich(); const r = c(S.b[s.kind] ? 'build.upgrade' : 'build.start', { kind: s.kind }); if (!r.ok && r.code !== 'QUEUE_BUSY') throw new Error('build ' + s.kind + ' ' + r.code); w(400); }
    else if (s.k === 'craft') craft(s.item, s.n);
    else if (s.k === 'go' || s.k === 'home') { const to = s.k === 'home' ? 'H' : s.at; if (!S.ship.trip) { const r = c('trip.dispatch', { to }); if (!r.ok) throw new Error('fly ' + to + ' ' + r.code + ' гл.' + S.chapter + ' at ' + S.ship.at); } w(1); while (S.ship.trip) w(5); }
    else if (s.k === 'work') { if (s.auto) w(s.sec + 1); else { if (s.use) for (const k in s.use) craft(k, s.use[k]); if (!v.job) { const r = c('story.do'); if (!r.ok) throw new Error('work ' + r.code + ' гл.' + S.chapter + ' шаг ' + v.i); } w(s.sec + 1); } }
    else if (s.k === 'pick') { const o = (picks[S.chapter] || []).find(x => s.opts.some(y => y.id === x)) || s.opts[0].id; const r = c('story.do', { opt: o }); if (!r.ok) throw new Error('pick ' + r.code); log.push(S.chapter + ':' + o); }
    else if (s.k === 'pay') { rich(); const r = c('story.do'); if (!r.ok) throw new Error('pay ' + r.code); }
    else if (s.k === 'ports') {
      if (s.mode === 'eq') for (const id of (opt.ports || [])) { craft('beacon_lens', 1); craft('winch', 1); const r = c('story.do', { port: id }); if (!r.ok) throw new Error('eq ' + id + ' ' + r.code); }
      else for (const id of (opt.tow || S.pe.slice())) { const r = c('story.do', { port: id }); if (!r.ok) throw new Error('tow ' + id + ' ' + r.code); w(GD.SEASON.window + 1); }
      const r = c('story.do', { done: 1 }); if (!r.ok) throw new Error('ports done ' + r.code);
    }
  }
  return log;
}
const said = (S, n, part) => R.lines(S, n, part === 'out' ? ST.CH[n].out : part === 'in' ? ST.CH[n].in : [].concat(...ST.CH[n].steps.map(s => s.say || []))).map(l => l[1]).join(' | ');
/* условия глав по событиям: чего не хватило до целей таблицы */
function objMiss(G) {
  const got = {}, miss = [], S = G.S; for (const e of G.ev) if (e.type === 'objective') { const k = e.p.ch + ':' + e.p.ev; got[k] = (got[k] | 0) + e.p.n; }
  for (let n = ST.FIRST; n < Math.min(S.chapter, ST.LAST + 1); n++) for (const o of GD.OBJ[n]) {
    if (o[0] === 'temporary_harbors_restored_all' && S.ports.length === 6) continue;   // временных пристаней нет — восстанавливать нечего
    if ((got[n + ':' + o[0]] | 0) < o[1]) miss.push(n + ':' + o[0] + ' ' + (got[n + ':' + o[0]] | 0) + '/' + o[1]);
  }
  return miss;
}
const ALL = GD.PORT.map(p => p.id);

console.log('Глава 4: шаги, наёмные экипажи, награда');
{
  const G = fresh(), S = G.S; ok('после главы 3 идёт глава 4', S.chapter === 4 && R.objectives(S).title === 'Два рассвета');
  ok('сюжетные предметы глав 1–3 выданы по таблице: письмо, левая половина билета, билет спасения, часы 03:17', JSON.stringify(Object.keys(S.items).sort()) === JSON.stringify(['clock_0317', 'glass_ticket_left', 'postal_letter', 'rescue_ticket']) && Object.keys(S.items).every(k => S.items[k] === 1), S.items);
  ok('после обучения на складе 410 древесины, 270 металла, 50 кристаллов (контрольное значение таблиц)', S.w.wood === 410 && S.w.metal === 270 && S.w.crystal === 50, S.w);
  ok('на карте появилась мерная станция, путь к ней — через буй', !!R.nodes(S).X2 && R.nodes(S).X2.name === 'Мерная станция' && R.route('H', 'X2', 14, S).path.join('>') === 'H>B>X2' && R.dist('H', 'X2', S) === 230, R.route('H', 'X2', 14, S));
  ok('первое задание — лесопилка', R.objectives(S).next.text === 'Построить лесопилку');
  ok('к месту главы можно вылететь в любой момент главы', R.cmd(S, { type: 'trip.dispatch', args: { to: 'X2' } }, G.t).ok === true);
  G.t += 60000; R.advance(S, G.t); ok('корабль у станции, но шаг «вылететь» ещё не подошёл — сначала стройка', S.ship.at === 'X2' && R.story(S).step.k === 'build');
  ok('работа на месте не начинается, пока шаг другой', R.cmd(S, { type: 'story.do' }, G.t).code === 'BAD_STATE');
  R.cmd(S, { type: 'trip.dispatch', args: { to: 'H' } }, G.t); G.t += 60000; R.advance(S, G.t);
  S.w.wood = 600; S.w.metal = 500;
  R.cmd(S, { type: 'build.start', args: { kind: 'sawmill' } }, G.t); G.t += 61000; R.advance(S, G.t); R.cmd(S, { type: 'build.start', args: { kind: 'quarry' } }, G.t); G.t += 61000; R.advance(S, G.t);
  ok('после лесопилки и карьера — вылет к станции', R.story(S).step.k === 'go', R.story(S).step);
  R.cmd(S, { type: 'trip.dispatch', args: { to: 'X2' } }, G.t); G.t += 17000; R.advance(S, G.t);
  let v = R.story(S); ok('на месте: поставить три буя', v.step.t === 'Поставить три буя' && v.here && v.need === 3 && v.cnt === 0, v);
  const r1 = R.cmd(S, { id: 'buoy-1', type: 'story.do' }, G.t), rev = S.rev, r2 = R.cmd(S, { id: 'buoy-1', type: 'story.do' }, G.t);
  ok('повтор той же команды ничего не меняет', r1.ok && r2.repeat === true && S.rev === rev);
  ok('пока буй ставится, вторая работа не начинается, улететь нельзя', R.cmd(S, { type: 'story.do' }, G.t).code === 'QUEUE_BUSY' && R.cmd(S, { type: 'trip.dispatch', args: { to: 'H' } }, G.t).code === 'QUEUE_BUSY');
  G.t += 12500; R.advance(S, G.t); ok('первый буй стоит: 1 из 3', R.story(S).cnt === 1 && /1 из 3/.test(R.objectives(S).next.text), R.objectives(S).next);
  ok('пока буёв меньше трёх, Ивы в экипаже нет', S.crew.indexOf('iva') < 0);
  for (let i = 0; i < 2; i++) { R.cmd(S, { type: 'story.do' }, G.t); G.t += 12500; G.ev.push(...R.advance(S, G.t)); }
  v = R.story(S); ok('три буя стоят — наёмный экипаж Брама сам начал крепить станцию', v.step.auto === 1 && v.step.who === 'bram' && !!v.job, v);
  ok('Ива пришла в экипаж после трёх буёв (таблица captains: three_buoys_accepted)', S.crew.indexOf('iva') >= 0 && G.ev.some(e => e.type === 'objective' && e.p.ev === 'buoy_distinct_accepted' && e.p.n === 3));
  ok('работу наёмного экипажа игрок не запускает', R.cmd(S, { type: 'story.do' }, G.t).code === 'BAD_STATE');
  G.t += 46000; R.advance(S, G.t); v = R.story(S); ok('через 45 секунд обе работы наёмных экипажей закончены, очередь игрока — налётчики', v.step.t === 'Отогнать налётчиков' && !v.job, v);
  S.w.wood = 100; S.w.metal = 100; S.w.crystal = 10; G.ev.length = 0; play(G, {}, { until: 5 });
  const rw = G.ev.find(e => e.type === 'chapter.reward');
  ok('глава 4 закрыта: открыт ремонтный причал, выдано разрешение на швартовку', S.chapter === 5 && S.fl.repairDock === 1 && S.items.mooring_pass === 1, [S.chapter, S.items]);
  ok('награда главы 4 из таблицы: +180 древесины, +120 металла, +9 кристаллов, +100 опыта', !!rw && rw.p.n === 4 && JSON.stringify(rw.p.c) === '[180,120,9]' && JSON.stringify(rw.p.got) === '[180,120,9]' && S.w.wood >= 280 && S.w.metal >= 220 && S.w.metal <= 225 && S.w.crystal === 19 && S.xp === 100, [rw && rw.p, S.w, S.xp]);   // пока корабль летел домой, карьер и лесопилка добавили пару единиц
  ok('мерная станция с карты ушла, на её месте — три буя', R.nodes(S).X2.name === 'Три буя');
  const xp = S.xp, n1 = G.ev.filter(e => e.type === 'chapter.reward').length; play(G, {}, { until: 5 }); ok('награда главы выдана один раз', S.xp === xp && G.ev.filter(e => e.type === 'chapter.reward').length === n1 && S.items.mooring_pass === 1 && S.crew.filter(x => x === 'iva').length === 1);
}

console.log('Ветки и полное прохождение');
{
  const A = fresh(); A.S.ship.tier = 1; const la = play(A, { 5: ['board'], 6: ['fight'], 7: ['wall'], 9: ['tower'], 11: ['fight', 'dockG'], 13: ['parts'], 15: ['deal'], 16: ['convoy'], 21: ['disp'] }, { ports: [] });
  const S = A.S;
  ok('путь А пройден до конца: глава 22, сюжет закрыт', S.chapter === 22 && R.objectives(S).end === true && R.objectives(S).next === null, [S.chapter, la]);
  ok('путь А: каждое условие каждой главы закрыто шагом (таблица chapter_objectives)', !objMiss(A).length, objMiss(A).slice(0, 6));
  ok('глава 5, абордаж: журнал и сложенный чертёж у нас, проводника нет; Клим в экипаже', S.items.logbook === 1 && S.items.folded_blueprint === 1 && S.fl.boarded === 1 && !S.fl.guide && S.crew.indexOf('klim') >= 0, [S.items, S.fl]);
  ok('глава 6, бой на «Почтовике» проигран: показан путь к запасному якорю; пластина найдена', /запасному якорю — встанем там/.test(said(S, 6, 'out')) && !/Стоянка наша/.test(said(S, 6, 'out')) && S.items.beacon_plate === 1, said(S, 6, 'out'));
  ok('глава 7: форма отливки, серебряная монета, журнал Совета и рецепты', S.items.glass_mold === 1 && S.items.silver_coin === 1 && S.fl.council === 1 && S.fl.recipes === 1);
  ok('глава 8: линза потрачена на маяк Соляной Пристани', (S.items.beacon_lens | 0) === 0 && S.fl.tow === 1 && S.b.workshop >= 1 && S.b.hall >= 2);
  ok('глава 9: ремонт и топливо отданы малым союзам', (S.items.repair_kit | 0) === 0 && S.fl.lead === 1);
  ok('глава 10: звёздная карта, Мира в экипаже, вторая часть записи в почте', S.items.star_chart === 1 && S.crew.indexOf('mira') >= 0 && S.mail.some(m => m.id === 'mira2'));
  ok('глава 11 без деталей: шесть коротких гудков; глава 12: ни одного порта на буксире — сцена с корпусом флагмана', S.pe.length === 0 && S.ports.length === 0 && /корпус флагмана/.test(said(S, 12)) && !/готовым путям|раскладывает карточки/.test(said(S, 12)), said(S, 12));
  ok('глава 12: топливо для Аурии отдано', (S.items.fuel_drum | 0) === 0 && S.fl.season1 === 1);
  ok('глава 13 без Тихого Рифа: подъёмник из двух лебёдок, запчасти — два редуктора; корзина с лампой', la.indexOf('13:parts') >= 0 && /Спуск придётся собрать самим/.test(said(S, 13)) && (S.items.winch | 0) === 0 && (S.items.gearbox | 0) === 0 && S.items.lamp_basket === 1, S.items);
  ok('глава 15: линза ветра и измеритель; глава 16: договор Меридиана; глава 19: правая половина билета', S.items.wind_lens === 1 && S.items.weather_gauge === 1 && S.items.meridian_contract === 1 && S.items.glass_ticket_right === 1, S.items);
  ok('глава 17: хлеб довезён', (S.items.bread_basket | 0) === 0 && S.fl.tables === 1);
  ok('глава 21 без своих портов: все воздержались — смешанный режим', /Смешанный режим/.test(said(S, 21)) && !/Выбрана диспетчерская/.test(said(S, 21)), said(S, 21));
  ok('финал: реплики Миры и капитана как в ТЗ', /У вас ведь почтовый рейс\?/.test(said(S, 21, 'out')) && /Обратно — пассажирский\./.test(said(S, 21, 'out')));
  ok('опыт за главы 4–21 по таблице: 3330, уровень профиля 7', S.xp === 3330 && R.level(S).lv === 7 && R.level(S).next === 4200, R.level(S));
  ok('все 15 сюжетных предметов выданы по одному (двигатель — груз рейса, не предмет)', GD.GRANT.filter(g => g[0] !== 'spare_engine').every(g => S.items[g[0]] === 1), GD.GRANT.filter(g => g[0] !== 'spare_engine' && S.items[g[0]] !== 1));

  const B = fresh(); B.S.ship.tier = 3; const lb = play(B, { 5: ['trade'], 6: ['pact'], 7: ['arm'], 9: ['talk'], 11: ['winch', 'dockW'], 13: ['meds'], 15: ['fuel'], 16: ['post'], 21: ['direct'] }, { ports: ALL });
  const Q = B.S;
  ok('путь Б пройден до конца, условия всех глав закрыты', Q.chapter === 22 && !objMiss(B).length, [Q.chapter, lb, objMiss(B).slice(0, 6)]);
  ok('глава 5, обмен: проводник и приём троса на ходу; журнал и чертёж Клим отдал сам', Q.fl.guide === 1 && Q.fl.towCatch === 1 && !Q.fl.boarded && Q.items.logbook === 1 && Q.items.folded_blueprint === 1);
  ok('глава 6, договор: врачи первыми, боя не было', /врачи прошли первыми/.test(said(Q, 6, 'out')) && !/якор/.test(said(Q, 6, 'out')));
  ok('глава 11, обход: обе лебёдки поставлены; все шесть портов получили длинный гудок', /Обход открыт/.test(said(Q, 11, 'out')) && Q.pe.length === 6 && (Q.items.winch | 0) === 0 && (Q.items.beacon_lens | 0) === 0, [Q.pe, Q.items]);
  ok('глава 12: все шесть портов на буксире — готовые пути и мельница', Q.ports.length === 6 && /готовым путям/.test(said(Q, 12)) && Q.fl.season1 === 1);
  ok('глава 13 с Тихим Рифом: готовый спуск, лебёдки не нужны; лекарства отданы', /Хорошо, что риф уцелел/.test(said(Q, 13)) && !R.tags(Q, 13).noreef && (Q.items.medicine_box | 0) === 0);
  ok('глава 15, договор сорван: ветровое топливо отвезено', /возим топливо сами/.test(said(Q, 15, 'out')) && (Q.items.wind_fuel | 0) === 0);
  ok('глава 20: временных пристаней нет — шаг восстановления пропущен', R.tags(Q, 20).s5 === 1 && !B.ev.some(e => e.type === 'objective' && e.p.ev === 'temporary_harbors_restored_all'));
  ok('глава 21: порты игрока голосуют за прямые договоры', /Выбраны прямые договоры/.test(said(Q, 21)), said(Q, 21));

  const C = fresh(); C.S.ship.tier = 2; const three = ['port_orchard', 'port_salt', 'port_letters'];
  play(C, { 6: ['fight'], 11: ['fight'] }, { ports: three, stop: v => v.n === 20 && v.step.n === 'lost' && v.here });
  const v20 = R.story(C.S); ok('глава 20 с тремя потерянными портами: восстановить три пристани', v20.need === 3 && /0 из 3/.test(R.objectives(C.S).next.text), [v20.need, R.objectives(C.S).next.text]);
  play(C, { 6: ['fight'], 11: ['fight'] }, {});
  ok('три порта из шести: сцена с карточками улиц; бой на «Курьере» выигран', C.S.ports.length === 3 && /раскладывает карточки/.test(said(C.S, 12)) && /Стоянка наша/.test(said(C.S, 6, 'out')), said(C.S, 6, 'out'));
  ok('и этот путь дошёл до конца, условия глав закрыты', C.S.chapter === 22 && !objMiss(C).length, objMiss(C).slice(0, 6));

  const D = fresh(); play(D, {}, { ports: ['port_orchard', 'port_windmill', 'port_glass', 'port_reef'], tow: ['port_windmill', 'port_reef'] });
  ok('оснащены четыре порта, доведены два: исход считает доведённые — временная площадь', D.S.pe.length === 4 && D.S.ports.join() === 'port_windmill,port_reef' && /корпус флагмана/.test(said(D.S, 12)) && R.tags(D.S, 13).reef === 1 && R.tags(D.S, 12).mill === 1, [D.S.pe, D.S.ports]);
}

console.log('Шесть портов: гудки и буксир');
{
  const G = fresh(), S = G.S; play(G, { 11: ['fight'] }, { stop: v => v.n === 11 && v.step.k === 'ports' && v.here });
  let v = R.story(S); ok('глава 11 доходит до шести гудков у Мельничного', v.step.mode === 'eq' && S.ship.at === 'X2');
  ok('без линзы и лебёдки порт не оснастить', R.cmd(S, { type: 'story.do', args: { port: 'port_salt' } }, G.t).code === 'NOT_ENOUGH' && S.pe.length === 0);
  S.items.beacon_lens = 2; S.items.winch = 1;
  ok('оснащение: −1 линза, −1 лебёдка, порт в списке готовых; второй раз тот же порт не берётся', R.cmd(S, { type: 'story.do', args: { port: 'port_salt' } }, G.t).ok && S.items.beacon_lens === 1 && S.items.winch === 0 && S.pe.join() === 'port_salt' && R.cmd(S, { type: 'story.do', args: { port: 'port_salt' } }, G.t).code === 'BAD_STATE');
  ok('одной линзы без лебёдки мало', R.cmd(S, { type: 'story.do', args: { port: 'port_reef' } }, G.t).code === 'NOT_ENOUGH');
  ok('неизвестный порт не принимается', R.cmd(S, { type: 'story.do', args: { port: 'port_none' } }, G.t).code === 'BAD_STATE');
  R.cmd(S, { type: 'story.do', args: { done: 1 } }, G.t);
  play(G, {}, { stop: v => v.n === 12 && v.step.k === 'ports' && v.here });
  v = R.story(S); ok('глава 12: перед буксировкой Марен вывезла людей, шаг — вести порты', v.step.mode === 'tow' && G.ev.some(e => e.type === 'objective' && e.p.ev === 'all_people_safe'));
  ok('порт без готового троса на буксир не идёт', R.cmd(S, { type: 'story.do', args: { port: 'port_reef' } }, G.t).code === 'BAD_STATE');
  ok('порт с тросом: буксировка 90 секунд, второй порт в это время не взять, исход не записать', R.cmd(S, { type: 'story.do', args: { port: 'port_salt' } }, G.t).ok && S.st.job.end - S.st.job.t0 === 90000 && R.cmd(S, { type: 'story.do', args: { done: 1 } }, G.t).code === 'QUEUE_BUSY');
  G.t += 89000; R.advance(S, G.t); const mid = S.ports.length; G.t += 2000; R.advance(S, G.t);
  ok('через 90 секунд порт доведён; повторно его не взять', mid === 0 && S.ports.join() === 'port_salt' && R.cmd(S, { type: 'story.do', args: { port: 'port_salt' } }, G.t).code === 'BAD_STATE');
}

console.log('Мастерская, награды, почта');
{
  const G = fresh(), S = G.S; play(G, {}, { until: 5 });
  R.cmd(S, { type: 'trip.dispatch', args: { to: 'X2' } }, G.t); G.t += 30000; R.advance(S, G.t);
  ok('неизвестный выбор не принимается', R.cmd(S, { type: 'story.do', args: { opt: 'нет такого' } }, G.t).code === 'BAD_STATE' && R.story(S).step.k === 'pick');
  R.cmd(S, { type: 'story.do', args: { opt: 'trade' } }, G.t); S.w.wood = 10; const w0 = JSON.stringify(S.w), i0 = R.story(S).i;
  ok('цена «деталей» — материалы двух редукторов по таблице рецептов: 60 древесины и 40 металла', JSON.stringify(R.payOf(R.story(S).step)) === '[60,40,0]');
  ok('плата без ресурсов: NOT_ENOUGH, склад и шаг без изменений', R.cmd(S, { type: 'story.do' }, G.t).code === 'NOT_ENOUGH' && JSON.stringify(S.w) === w0 && R.story(S).i === i0);
  S.w.wood = 500; const m0 = S.w.metal; ok('плата проходит один раз: −60 древесины, −40 металла', R.cmd(S, { id: 'pay-1', type: 'story.do' }, G.t).ok && R.cmd(S, { id: 'pay-1', type: 'story.do' }, G.t).repeat === true && S.w.wood === 440 && S.w.metal === m0 - 40, S.w);
  ok('без мастерской ничего не изготовить', R.craftCheck(S, 'beacon_lens').why === 'workshop' && R.cmd(S, { type: 'craft.start', args: { item: 'beacon_lens' } }, G.t).code === 'BAD_STATE');
  ok('детали, которые сюжету не нужны, мастерская не предлагает', R.craftCheck(S, 'cannon_shell').why === 'none' && R.cmd(S, { type: 'craft.start', args: { item: 'cannon_shell' } }, G.t).code === 'BAD_STATE');
  play(G, {}, { until: 7 }); S.w.wood = 4000; S.w.metal = 3000; S.w.crystal = 400;
  R.cmd(S, { type: 'build.upgrade', args: { kind: 'hall' } }, G.t); G.t += 400000; R.advance(S, G.t); R.cmd(S, { type: 'build.start', args: { kind: 'workshop' } }, G.t); G.t += 70000; R.advance(S, G.t);
  ok('мастерская построена в главе 7: редуктор и топливо уже можно, линзу — только после главы 7', S.b.workshop === 1 && !R.craftCheck(S, 'gearbox').code && R.craftCheck(S, 'beacon_lens').why === 'story' && !R.craftCheck(S, 'fuel_drum').code, [R.craftCheck(S, 'gearbox'), R.craftCheck(S, 'beacon_lens')]);
  ok('хлеб и ветровое топливо таблица открывает с главы 13', R.craftCheck(S, 'bread_basket').why === 'story' && R.craftCheck(S, 'wind_fuel').why === 'story');
  ok('второго уровня у мастерской пока нет: кнопка улучшения не предлагается', R.buildCheck(S, 'workshop').why === 'cap' && R.cmd(S, { type: 'build.upgrade', args: { kind: 'workshop' } }, G.t).code === 'BAD_STATE');
  play(G, {}, { until: 8 });
  ok('после главы 7 рецепт линзы открыт', S.chapter === 8 && !R.craftCheck(S, 'beacon_lens').code, R.craftCheck(S, 'beacon_lens'));
  S.w.wood = 4000; S.w.metal = 3000; S.w.crystal = 400; S.items.beacon_lens = 0; S.items.winch = 0;
  const q = it => R.cmd(S, { type: 'craft.start', args: { item: it } }, G.t);
  q('beacon_lens'); ok('линза: −80 металла, −20 кристаллов', S.w.metal === 2920 && S.w.crystal === 380 && S.cj.item === 'beacon_lens');
  q('winch'); q('beacon_lens'); q('winch'); q('winch');
  ok('очередь мастерской: одна работа идёт, четыре ждут; цена списана при заказе', S.cq.join() === 'winch,beacon_lens,winch,winch' && S.w.wood === 4000 - 450 && S.w.metal === 3000 - 160 - 270 && S.w.crystal === 360, [S.cq, S.w]);
  const w6 = JSON.stringify(S.w); ok('шестой заказ не принимается, склад не тронут', q('winch').code === 'QUEUE_BUSY' && JSON.stringify(S.w) === w6);
  G.t += 179000; R.advance(S, G.t); const before = S.items.beacon_lens | 0; G.t += 2000; R.advance(S, G.t);
  ok('линза готова ровно через 3 минуты, следующая работа началась сама', before === 0 && S.items.beacon_lens === 1 && S.cj.item === 'winch' && S.cq.length === 3);
  G.t += 4 * 180000; R.advance(S, G.t); ok('вся очередь готова за 15 минут: 2 линзы и 3 лебёдки', S.items.beacon_lens === 2 && S.items.winch === 3 && !S.cj && !S.cq.length, S.items);
  /* награда главы и переполненный склад */
  const H = fresh(), s = H.S; play(H, {}, { stop: v => v.n === 4 && v.step.k === 'home' });
  s.w.wood = R.cap(s, 'wood') - 30; s.w.metal = 0; s.w.crystal = R.cap(s, 'crystal'); s.frac = { wood: 0, metal: 0, crystal: 0 }; H.ev.length = 0; play(H, {}, { until: 5 });   // дорога домой короче, чем нужно лесопилке на одну единицу
  ok('награда не сгорает на полном складе: 30 древесины приняты, 150 древесины и 9 кристаллов ждут на почте', s.w.wood === R.cap(s, 'wood') && s.w.metal >= 120 && s.w.metal <= 125 && JSON.stringify(s.owed) === '[150,0,9]' && s.mail.some(m => m.id === 'owed' && !m.read), [s.w, s.owed]);
  ok('пока места нет, забрать нечего: CARGO_FULL, долг прежний', R.cmd(s, { type: 'mail.claim' }, H.t).code === 'CARGO_FULL' && JSON.stringify(s.owed) === '[150,0,9]');
  s.w.wood -= 100; s.w.crystal -= 20; ok('освободилось место на 100 древесины: забрано 100 и все 9 кристаллов, 50 древесины ещё ждут', R.cmd(s, { id: 'cl-1', type: 'mail.claim' }, H.t).ok && R.cmd(s, { id: 'cl-1', type: 'mail.claim' }, H.t).repeat === true && JSON.stringify(s.owed) === '[50,0,0]' && s.w.wood === R.cap(s, 'wood') && s.w.crystal === R.cap(s, 'crystal') - 11, [s.owed, s.w]);
  s.w.wood = 0; R.cmd(s, { type: 'mail.claim' }, H.t); ok('остаток забран; больше забирать нечего', JSON.stringify(s.owed) === '[0,0,0]' && s.w.wood === 50 && R.cmd(s, { type: 'mail.claim' }, H.t).code === 'BAD_STATE');
}

console.log('Прежние сохранения и узлы сбора');
{
  const old = fresh(), o = old.S; ['st', 'ports', 'pe', 'grove', 'cj', 'cq', 'xp', 'owed', 'gr'].forEach(k => delete o[k]); o.items = { ticket: 1 }; o.b.sawmill = 1; o.b.quarry = 1; R.advance(o, old.t + 1000);
  ok('сохранение версии 0.4 открывается: глава 4, стройка засчитана', o.chapter === 4 && R.story(o).step.k === 'go' && o.grove.left === 900 && o.xp === 0, R.story(o));
  ok('прежняя «половинка билета» заменена предметами таблицы, без дублей', !('ticket' in o.items) && o.items.glass_ticket_left === 1 && o.items.rescue_ticket === 1 && o.items.clock_0317 === 1 && o.items.postal_letter === 1, o.items);
  R.advance(o, old.t + 5000); ok('повторный вход ничего не выдаёт заново', o.items.glass_ticket_left === 1 && Object.keys(o.items).length === 4);
  const F = fresh(), s = F.S; s.w.wood = 0; R.cmd(s, { type: 'trip.dispatch', args: { to: 'F' } }, F.t); F.t += 6000; R.advance(s, F.t); F.t += 21000; R.advance(s, F.t); F.t += 10000; R.advance(s, F.t);
  ok('Лесной остров (таблица resource_nodes): 900 древесины, по 25 за 5 секунд; рейс привозит полный трюм — 100', R.BAL.node.F.total === 900 && R.BAL.node.F.per === 25 && s.w.wood === 100 && s.grove.left === 800 && s.ship.at === 'H', [s.w.wood, s.grove, s.ship.at]);
  const M = fresh(), m = M.S; m.mine.left = 12; m.ship.hold.metal = 92; m.ship.at = 'M'; m.ship.load = { next: M.t + 5000 }; R.advance(m, M.t + 5000);
  ok('сбор ограничен остатком узла и трюмом (контрольный пример ore_empty: остаток 12, свободно 8, порция 20 → 8)', m.ship.hold.metal === 100 && m.mine.left === 4, [m.ship.hold, m.mine]);
}
console.log('\n' + pass + ' проверок пройдено, ' + fail + ' не пройдено');
process.exit(fail ? 1 : 0);
