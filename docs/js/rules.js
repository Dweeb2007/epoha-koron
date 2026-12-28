/* «Небесный караван» — правила игры (этап М1 технического задания).
   Чистые функции над состоянием S: одинаково работают в браузере и в Node (тесты в tests/).
   Команды названы как в ТЗ (стр. 34): trip.dispatch, run.tether, run.board, run.pickup, dock.repair, run.land,
   build.start, radio.install, shipyard.restore, scout.send … Время всегда передаётся снаружи (мс, UTC). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.KVR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = 'm1-1';
  const RES = ['wood', 'metal', 'crystal'];

  /* ---------- баланс (стр. 9, 11, 14, 15 ТЗ; числа для теста) ---------- */
  const BAL = {
    start: [600, 400, 60],
    cap0: [1000, 800, 100],            // до склада
    capWh: [5000, 4000, 600],          // склад уровня L: × L
    prod: { sawmill: ['wood', 120], quarry: ['metal', 90], mine: ['crystal', 6] },   // в час × уровень
    prodCapMs: 8 * 3600e3,             // за одно отсутствие — не больше 8 часов
    build: { normal: { c: [100, 60, 0], t: 60 }, hall: { c: [250, 160, 10], t: 180 }, shipyard: { c: [160, 100, 10], t: 120 } },
    tut: { pier: { c: [60, 20, 0], t: 10 }, warehouse: { c: [100, 30, 0], t: 20 }, shipyard: { c: [150, 80, 10], t: 30 }, mast: { t: 5 } },
    landWood: 120,
    ship: [null,
      { name: 'Почтовик', hp: 600, dmg: 40, arm: 15, spd: 14, cargo: 100 },
      { name: 'Курьер', hp: 850, dmg: 60, arm: 25, spd: 16, cargo: 160, c: [250, 120, 10], min: 2 },
      { name: 'Караванщик', hp: 1200, dmg: 85, arm: 35, spd: 18, cargo: 240, c: [600, 300, 35], min: 5 },
      { name: 'Броненосец', hp: 1500, dmg: 110, arm: 45, spd: 20, cargo: 300, c: [1200, 650, 80], min: 15 },
      { name: 'Флагман', hp: 2000, dmg: 145, arm: 60, spd: 22, cargo: 400, c: [2400, 1300, 160], min: 45 }],
    mine: { total: 600, per: 20, every: 5000, regen: 600000 },
    seats: 6
  };

  /* ---------- карта demo_01 (стр. 14): узлы и рёбра с длинами; x,y — только для рисования ---------- */
  const MAP = {
    id: 'demo_01',
    nodes: {
      H: { name: 'Тихая Гавань', x: 330, y: 690 },
      B: { name: 'Сигнальный буй', x: 760, y: 500 },
      K: { name: 'Станция «Кромка»', x: 1180, y: 300 },
      M: { name: 'Рудник', x: 1130, y: 800 }
    },
    edges: [['H', 'B', 140], ['B', 'K', 140], ['H', 'M', 210], ['M', 'K', 210]]
  };

  /* ---------- 18 участков порта (стр. 7–8): у участка одна функция. Радиомачта стоит отдельно, на якоре Radio острова ---------- */
  const KIND = {
    sawmill: { slot: 'P01', hall: 1, active: 1 }, farm: { slot: 'P02', hall: 2 }, windmill: { slot: 'P03', hall: 2 },
    quarry: { slot: 'P04', hall: 1, active: 1 }, mast: { slot: 'Radio', hall: 1 }, tower: { slot: 'P05', hall: 2 }, warehouse: { slot: 'P06', hall: 1, active: 1 },
    academy: { slot: 'P07', hall: 2 }, hall: { slot: 'P08', hall: 1, active: 1 }, generator: { slot: 'P09', hall: 3 },
    mine: { slot: 'P10', hall: 2, active: 1 }, infirmary: { slot: 'P11', hall: 2 }, market: { slot: 'P12', hall: 2 },
    alliance: { slot: 'P13', hall: 2 }, command: { slot: 'P14', hall: 2 }, workshop: { slot: 'P15', hall: 2 },
    tavern: { slot: 'P16', hall: 3 }, post: { slot: 'P17', hall: 1 }, shipyard: { slot: 'P18', hall: 1, active: 1 }
  };
  const MAXLV = 5;

  /* ---------- состояние ---------- */
  function newState(uid, name, school, now) {
    return {
      kv: 1, rules: VERSION, uid: uid || '', name: name || 'Капитан', school: school || 'blue', chapter: 1, rev: 1, seq: 0, ts: now, born: now,
      w: { wood: BAL.start[0], metal: BAL.start[1], crystal: BAL.start[2] }, frac: { wood: 0, metal: 0, crystal: 0 }, prodAt: now,
      b: { hall: 1, mast: 1, shipyard: 0 },      // уровень по виду здания; верфь 0 — повреждена
      pier: 0, job: null, mj: null,
      ship: { tier: 1, hp: BAL.ship[1].hp, at: 'H', trip: null, load: null, upg: null, pilot: null, hold: { wood: 0, metal: 0, crystal: 0 } },
      run: { id: 'run-1', engine: 'aboard', aboard: 0, rescued: 0, carrier: null, docked: false },
      mine: { left: BAL.mine.total, regen: null },
      crew: ['nika'], items: {}, fl: {}, seen: {}, log: [],
      mail: [{ id: 'bram', t: now, read: 0 }], rc: {}, rcq: []
    };
  }
  function ok(S) { return !!(S && S.kv === 1 && S.w && S.b && S.ship && S.run); }

  /* ---------- склад и цены ---------- */
  const ri = r => RES.indexOf(r);
  function cap(S, r) { const L = S.b.warehouse | 0; return L ? BAL.capWh[ri(r)] * L : BAL.cap0[ri(r)]; }
  function canPay(S, c) { return S.w.wood >= c[0] && S.w.metal >= c[1] && S.w.crystal >= c[2]; }
  function pay(S, c) { S.w.wood -= c[0]; S.w.metal -= c[1]; S.w.crystal -= c[2]; }
  function cost(S, kind, to) {
    if (kind === 'pier') return BAL.tut.pier;
    if (kind === 'warehouse' && to === 1 && !S.fl.wh1) return BAL.tut.warehouse;
    if (kind === 'shipyard' && to === 1) return BAL.tut.shipyard;
    const b = BAL.build[kind === 'hall' ? 'hall' : kind === 'shipyard' ? 'shipyard' : 'normal'], m = Math.pow(2, to - 1);
    return { c: b.c.map(x => x * m), t: b.t * m };
  }
  function holdSum(S) { const h = S.ship.hold; return h.wood + h.metal + h.crystal; }
  function unload(S) {   // груз из трюма в склад, сколько помещается
    let moved = 0; for (const r of RES) { const n = Math.max(0, Math.min(S.ship.hold[r], cap(S, r) - S.w[r])); S.w[r] += n; S.ship.hold[r] -= n; moved += n; } return moved;
  }

  /* ---------- события журнала ---------- */
  function E(S, t, type, p) { const e = { seq: ++S.seq, t, type, p: p || {} }; S.log.push(e); if (S.log.length > 120) S.log.splice(0, S.log.length - 120); return e; }
  function addMail(S, id, t) { if (!S.mail.some(m => m.id === id)) S.mail.push({ id, t, read: 0 }); }
  function addCrew(S, id) { if (S.crew.indexOf(id) < 0) S.crew.push(id); }

  /* ---------- маршрут (стр. 14): минимум времени по открытым рёбрам, при равенстве — по порядку ID ---------- */
  function speed(S) { return Math.max(1, BAL.ship[S.ship.tier].spd); }
  function route(from, to, v) {
    let best = null;
    (function walk(at, path, ms, legs) {
      if (at === to) { const key = path.join('>'); if (!best || ms < best.ms || (ms === best.ms && key < best.key)) best = { path: path.slice(), ms, legs: legs.slice(), key }; return; }
      for (const e of MAP.edges) {
        const nx = e[0] === at ? e[1] : e[1] === at ? e[0] : null; if (!nx || path.indexOf(nx) >= 0) continue;
        const leg = Math.ceil(1000 * e[2] / v); path.push(nx); legs.push(leg); walk(nx, path, ms + leg, legs); path.pop(); legs.pop();
      }
    })(from, [from], 0, []);
    return best;
  }
  function dist(from, to) { let d = 0; const r = route(from, to, 1); if (!r) return 0; for (let i = 1; i < r.path.length; i++) { const a = r.path[i - 1], b = r.path[i]; d += MAP.edges.find(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))[2]; } return d; }
  function startTrip(S, to, kind, t) {
    const r = route(S.ship.at, to, speed(S)); const ts = [t]; for (const l of r.legs) ts.push(ts[ts.length - 1] + l);
    S.ship.trip = { id: 'trip-' + (S.seq + 1), kind, route: r.path, t: ts }; return S.ship.trip;
  }
  function shipPos(S, now) {   // где корабль сейчас: {x,y,moving,dir}
    const tr = S.ship.trip; if (!tr) { const n = MAP.nodes[S.ship.at]; return { x: n.x, y: n.y, moving: false, at: S.ship.at, dir: 1 }; }
    let i = 0; while (i < tr.t.length - 2 && now >= tr.t[i + 1]) i++;
    const a = MAP.nodes[tr.route[i]], b = MAP.nodes[tr.route[i + 1]], k = Math.min(1, Math.max(0, (now - tr.t[i]) / (tr.t[i + 1] - tr.t[i])));
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, moving: true, at: null, dir: b.x >= a.x ? 1 : -1, hx: b.x - a.x, hy: b.y - a.y, eta: tr.t[tr.t.length - 1] };
  }

  /* ---------- течение времени: производство и всё, что завершается по сроку ---------- */
  function accrue(S, t, budget) {
    let dt = t - S.prodAt; if (dt <= 0) { S.prodAt = Math.min(S.prodAt, t); return budget; }
    const use = Math.min(dt, budget); S.prodAt = t;
    for (const k in BAL.prod) {
      const L = S.b[k] | 0; if (!L) continue; const r = BAL.prod[k][0], c = cap(S, r);
      if (S.w[r] >= c) { S.frac[r] = 0; continue; }          // склад полон — излишек сгорает
      const x = BAL.prod[k][1] * L * use / 3600e3 + S.frac[r], whole = Math.floor(x + 1e-9);
      S.frac[r] = x - whole; S.w[r] = Math.min(c, S.w[r] + whole); if (S.w[r] >= c) S.frac[r] = 0;
    }
    return budget - use;
  }
  function nextDue(S) {
    let t = Infinity, what = null; const sh = S.ship;
    const c = (x, w) => { if (x != null && x < t) { t = x; what = w; } };
    c(S.job && S.job.end, 'job'); c(S.mj && S.mj.end, 'mast'); c(sh.upg && sh.upg.end, 'upg');
    c(sh.trip && sh.trip.t[sh.trip.t.length - 1], 'trip'); c(sh.load && sh.load.next, 'load'); c(S.mine.regen, 'regen');
    return { t, what };
  }
  function arrive(S, t, ev) {
    const tr = S.ship.trip, at = tr.route[tr.route.length - 1]; S.ship.at = at; S.ship.trip = null;
    ev.push(E(S, t, 'trip.arrived', { at, kind: tr.kind }));
    if (at === 'K' && S.run.engine === 'aboard' && !S.run.docked) { S.run.docked = true; ev.push(E(S, t, 'station.adrift')); }
    if (at === 'H') {
      if (S.run.engine === 'carried' && (!S.run.carrier || S.run.carrier === S.uid)) { S.run.engine = 'port'; S.run.carrier = null; ev.push(E(S, t, 'engine.delivered')); }   // свой груз; чужой помощник доставляет сам
      if (holdSum(S)) { const n = unload(S); if (n) ev.push(E(S, t, 'cargo.unloaded', { n })); }
    }
    if (at === 'B' && tr.kind === 'scout') { S.fl.clocks = 1; ev.push(E(S, t, 'scout.arrived')); startTrip(S, 'H', 'home', t); }   // Ника осмотрела причалы и сама идёт домой
    if (at === 'M' && tr.kind === 'mine') S.ship.load = { next: t + BAL.mine.every };
  }
  function loadTick(S, t, ev) {
    const free = BAL.ship[S.ship.tier].cargo - holdSum(S), take = Math.max(0, Math.min(BAL.mine.per, S.mine.left, free));
    S.ship.hold.metal += take; S.mine.left -= take;
    if (S.mine.left <= 0 && !S.mine.regen) S.mine.regen = t + BAL.mine.regen;
    if (free - take <= 0 || S.mine.left <= 0) { S.ship.load = null; startTrip(S, 'H', 'home', t); ev.push(E(S, t, 'mine.loaded', { metal: S.ship.hold.metal })); }
    else S.ship.load.next = t + BAL.mine.every;
  }
  function advance(S, now) {
    const ev = []; let budget = BAL.prodCapMs;
    for (let g = 0; g < 20000; g++) {
      const d = nextDue(S); if (!d.what || d.t > now) break;
      budget = accrue(S, d.t, budget);
      if (d.what === 'job') {
        const j = S.job; S.job = null;
        if (j.k === 'pier') { S.pier = 1; ev.push(E(S, d.t, 'dock.repaired')); }
        else if (j.k === 'restore') { S.b.shipyard = 1; addMail(S, 'nika', d.t); ev.push(E(S, d.t, 'shipyard.restored')); }
        else {
          S.b[j.kind] = j.to; if (j.kind === 'warehouse' && j.to === 1) { S.fl.wh1 = 1; if (S.run.engine === 'tethered') addMail(S, 'bram2', d.t); }
          ev.push(E(S, d.t, 'build.done', { kind: j.kind, to: j.to }));
        }
      } else if (d.what === 'mast') { S.mj = null; S.run.engine = 'installed'; S.fl.mast = 1; addCrew(S, 'bram'); ev.push(E(S, d.t, 'radio.installed')); }
      else if (d.what === 'upg') { const u = S.ship.upg; S.ship.upg = null; S.ship.tier = u.to; S.ship.hp = BAL.ship[u.to].hp; ev.push(E(S, d.t, 'ship.upgraded', { to: u.to })); }
      else if (d.what === 'trip') arrive(S, d.t, ev);
      else if (d.what === 'load') loadTick(S, d.t, ev);
      else if (d.what === 'regen') { S.mine.left = BAL.mine.total; S.mine.regen = null; }
    }
    accrue(S, now, budget);
    return ev;
  }

  /* ---------- команды ---------- */
  const H = {};
  H['letter.read'] = (S, a) => { const m = S.mail.find(x => x.id === a.id); if (!m) return 'BAD_STATE'; m.read = 1; if (a.id === 'bram') S.fl.bram = 1; return null; };
  H['scene.seen'] = (S, a) => { const ids = a.ids || (a.id ? [a.id] : []); if (!ids.length) return 'BAD_STATE'; for (const i of ids) S.seen[i] = 1; return null; };
  H['crew.assign'] = (S, a, now, ev) => {   // в М1 корабль ведёт только штурман
    if (S.crew.indexOf(a.id) < 0 || a.id !== 'nika' || S.ship.trip) return 'BAD_STATE'; S.ship.pilot = a.id; ev.push(E(S, now, 'crew.assigned', { id: a.id })); return null;
  };
  H['trip.dispatch'] = (S, a, now, ev) => {
    const sh = S.ship, to = a.to, R = S.run;
    if (sh.trip || sh.load || !sh.pilot) return 'BAD_STATE'; if (sh.upg) return 'QUEUE_BUSY';
    if (!MAP.nodes[to] || to === sh.at) return 'BAD_STATE';
    let kind;
    if (to === 'H') { if (sh.at === 'K' && R.rescued < BAL.seats && R.aboard < BAL.seats) return 'BAD_STATE'; kind = R.aboard ? 'return' : 'home'; }
    else if (sh.at !== 'H') return 'BAD_STATE';
    else if (to === 'K') {
      if (R.aboard) return 'CARGO_FULL';
      if (R.rescued < BAL.seats) { if (!S.fl.bram) return 'BAD_STATE'; kind = 'run'; }
      else if (R.engine === 'tethered') kind = 'fetch';
      else return 'WINDOW_CLOSED';
    } else if (to === 'B') { if ((S.b.shipyard | 0) < 1) return 'BAD_STATE'; if (S.fl.clocks) return 'WINDOW_CLOSED'; kind = 'scout'; }
    else if (to === 'M') {
      if (S.chapter < 4) return 'BAD_STATE'; if (S.mine.left <= 0) return 'WINDOW_CLOSED';
      if (holdSum(S) >= BAL.ship[sh.tier].cargo) return 'CARGO_FULL'; kind = 'mine';
    } else return 'BAD_STATE';
    const tr = startTrip(S, to, kind, now); ev.push(E(S, now, 'trip.started', { to, kind, eta: tr.t[tr.t.length - 1] })); return null;
  };
  H['trip.return'] = (S, a, now, ev) => H['trip.dispatch'](S, { to: 'H' }, now, ev);
  H['scout.send'] = (S, a, now, ev) => H['trip.dispatch'](S, { to: 'B' }, now, ev);
  const atK = S => S.ship.at === 'K' && !S.ship.trip;
  H['run.tether'] = (S, a, now, ev) => { if (!atK(S) || !S.run.docked || S.run.engine !== 'aboard') return 'BAD_STATE'; S.run.engine = 'tethered'; ev.push(E(S, now, 'run.tethered')); return null; };
  H['run.board'] = (S, a, now, ev) => {
    const R = S.run; if (!atK(S) || !R.docked) return 'BAD_STATE'; if (R.engine === 'aboard') return 'CARGO_FULL';
    if (R.aboard >= BAL.seats || R.rescued >= BAL.seats) return 'BAD_STATE';
    const n = Math.max(1, Math.min(BAL.seats, (a.n | 0) || BAL.seats)); R.aboard = Math.min(BAL.seats, R.aboard + n);
    ev.push(E(S, now, 'run.boarded', { aboard: R.aboard }));
    if (R.aboard === BAL.seats && S.chapter < 2) { S.chapter = 2; ev.push(E(S, now, 'chapter', { n: 2 })); }
    return null;
  };
  H['run.pickup'] = (S, a, now, ev) => {
    const R = S.run; if (!atK(S) || R.engine !== 'tethered') return 'BAD_STATE'; if (R.aboard) return 'CARGO_FULL';
    R.engine = 'carried'; R.carrier = S.uid; ev.push(E(S, now, 'run.pickup')); return null;
  };
  /* общее небо: двигатель с троса забрал другой капитан, вернул на трос или доставил в порт (решает сервер, сюда приходит итог) */
  H['run.assist'] = (S, a, now, ev) => {
    const R = S.run; if (R.engine !== 'tethered' || !a.by || a.by === S.uid) return 'BAD_STATE';
    R.engine = 'carried'; R.carrier = a.by; R.helper = String(a.name || 'Капитан').slice(0, 20); ev.push(E(S, now, 'run.assist', { name: R.helper })); return null;
  };
  H['run.assist.back'] = (S, a, now, ev) => {
    const R = S.run; if (R.engine !== 'carried' || !R.carrier || R.carrier === S.uid) return 'BAD_STATE';
    R.engine = 'tethered'; R.carrier = null; ev.push(E(S, now, 'run.assist.back')); return null;
  };
  H['run.delivered'] = (S, a, now, ev) => {
    const R = S.run; if (!(R.engine === 'tethered' || (R.engine === 'carried' && R.carrier && R.carrier !== S.uid))) return 'BAD_STATE';
    R.engine = 'port'; R.carrier = null; R.helper = String(a.name || R.helper || 'Капитан').slice(0, 20); addMail(S, 'helper', now);
    ev.push(E(S, now, 'engine.delivered', { by: R.helper })); return null;
  };
  H['dock.repair'] = (S, a, now, ev) => {
    if (S.pier) return 'BAD_STATE'; if (S.job) return 'QUEUE_BUSY'; const c = BAL.tut.pier; if (!canPay(S, c.c)) return 'NOT_ENOUGH';
    pay(S, c.c); S.job = { k: 'pier', end: now + c.t * 1000, t0: now }; ev.push(E(S, now, 'dock.repair.started')); return null;
  };
  H['run.land'] = (S, a, now, ev) => {
    const R = S.run; if (S.ship.at !== 'H' || S.ship.trip || R.aboard !== BAL.seats || !S.pier) return 'BAD_STATE';
    R.aboard = 0; R.rescued = BAL.seats; S.w.wood += BAL.landWood; addCrew(S, 'tikhon'); S.items.ticket = 1; addMail(S, 'leya', now);
    ev.push(E(S, now, 'run.landed', { rescued: BAL.seats }));
    if (S.chapter < 3) { S.chapter = 3; ev.push(E(S, now, 'chapter', { n: 3 })); }
    return null;
  };
  function buildCheck(S, kind) {   // можно ли начать стройку или улучшение; возвращает {code,why} или {to,c,t}
    const K = KIND[kind], lv = S.b[kind]; if (!K) return { code: 'BAD_STATE', why: 'none' };
    if (!K.active) return { code: 'BAD_STATE', why: 'later' };
    if (kind === 'shipyard' && lv === 0) return { code: 'BAD_STATE', why: 'restore' };
    const to = (lv | 0) + 1; if (to > MAXLV) return { code: 'BAD_STATE', why: 'max' };
    if (kind === 'warehouse' && to === 1) { if (S.run.rescued !== BAL.seats) return { code: 'BAD_STATE', why: 'story' }; }
    else if ((S.b.shipyard | 0) < 1) return { code: 'BAD_STATE', why: 'shipyard' };          // до запуска верфи — только сюжетные расходы
    if (to === 1 && K.hall > S.b.hall) return { code: 'BAD_STATE', why: 'hall', need: K.hall };
    if (kind === 'hall') { if ((S.b.warehouse | 0) < lv || (S.b.shipyard | 0) < lv) return { code: 'BAD_STATE', why: 'hallreq', need: lv }; }
    else if (to > S.b.hall) return { code: 'BAD_STATE', why: 'hall', need: to };
    const c = cost(S, kind, to);
    if (S.job) return { code: 'QUEUE_BUSY', why: 'busy', to, c: c.c, t: c.t };
    if (kind === 'shipyard' && S.ship.upg) return { code: 'QUEUE_BUSY', why: 'slip', to, c: c.c, t: c.t };
    if (!canPay(S, c.c)) return { code: 'NOT_ENOUGH', why: 'res', to, c: c.c, t: c.t };
    return { to, c: c.c, t: c.t };
  }
  function build(S, a, now, ev) {
    const kind = a.kind, x = buildCheck(S, kind); if (x.code) return x.code;
    pay(S, x.c); S.job = { k: 'build', kind, to: x.to, end: now + x.t * 1000, t0: now }; ev.push(E(S, now, 'build.started', { kind, to: x.to })); return null;
  }
  H['build.start'] = (S, a, now, ev) => (S.b[a.kind] != null ? 'BAD_STATE' : build(S, a, now, ev));
  H['build.upgrade'] = (S, a, now, ev) => (!S.b[a.kind] ? 'BAD_STATE' : build(S, a, now, ev));
  H['radio.install'] = (S, a, now, ev) => {
    if (S.run.engine !== 'port' || (S.b.warehouse | 0) < 1) return 'BAD_STATE'; if (S.mj) return 'QUEUE_BUSY';
    S.mj = { end: now + BAL.tut.mast.t * 1000, t0: now }; ev.push(E(S, now, 'radio.install.started')); return null;
  };
  H['shipyard.restore'] = (S, a, now, ev) => {
    if (S.b.shipyard !== 0 || S.run.engine !== 'installed') return 'BAD_STATE'; if (S.job) return 'QUEUE_BUSY';
    const c = BAL.tut.shipyard; if (!canPay(S, c.c)) return 'NOT_ENOUGH';
    pay(S, c.c); S.job = { k: 'restore', end: now + c.t * 1000, t0: now }; ev.push(E(S, now, 'shipyard.restore.started')); return null;
  };
  H['radio.listen'] = (S, a, now, ev) => {
    if (!S.fl.clocks || S.fl.mira) return 'BAD_STATE'; S.fl.mira = 1; addMail(S, 'mira', now); ev.push(E(S, now, 'radio.message'));
    if (S.chapter < 4) { S.chapter = 4; ev.push(E(S, now, 'chapter', { n: 4 })); }
    if (S.ship.at === 'B' && !S.ship.trip) startTrip(S, 'H', 'home', now);
    return null;
  };
  function shipCheck(S) {
    const sh = S.ship, to = sh.tier + 1; if (to > 5) return { code: 'BAD_STATE', why: 'max' };
    const d = BAL.ship[to];
    if (S.chapter < 4) return { code: 'BAD_STATE', why: 'story', to, c: d.c, t: d.min * 60 };
    if ((S.b.shipyard | 0) < to) return { code: 'BAD_STATE', why: 'yard', need: to, to, c: d.c, t: d.min * 60 };
    if (sh.at !== 'H' || sh.trip || sh.load) return { code: 'BAD_STATE', why: 'away', to, c: d.c, t: d.min * 60 };
    if (sh.hp < BAL.ship[sh.tier].hp) return { code: 'BAD_STATE', why: 'hp', to, c: d.c, t: d.min * 60 };
    if (sh.upg || (S.job && S.job.kind === 'shipyard')) return { code: 'QUEUE_BUSY', why: 'slip', to, c: d.c, t: d.min * 60 };
    if (!canPay(S, d.c)) return { code: 'NOT_ENOUGH', why: 'res', to, c: d.c, t: d.min * 60 };
    return { to, c: d.c, t: d.min * 60 };
  }
  H['ship.upgrade'] = (S, a, now, ev) => {
    const x = shipCheck(S); if (x.code) return x.code;
    pay(S, x.c); S.ship.upg = { to: x.to, end: now + x.t * 1000, t0: now }; ev.push(E(S, now, 'ship.upgrade.started', { to: x.to })); return null;
  };

  /* одна команда — одна выдача (стр. 35): повтор с тем же id возвращает прежний ответ и ничего не меняет */
  function cmd(S, c, now) {
    c = c || {};
    if (c.id && S.rc[c.id]) return Object.assign({ repeat: true, events: [] }, S.rc[c.id]);
    const pre = advance(S, now);
    const fail = code => ({ ok: false, code, currentRev: S.rev, retryable: code === 'STALE_REV' || code === 'QUEUE_BUSY', events: pre });
    if (c.expectedRev != null && c.expectedRev !== S.rev) return fail('STALE_REV');
    const h = H[c.type]; if (!h) return fail('BAD_STATE');
    const ev = [], err = h(S, c.args || {}, now, ev); if (err) return fail(err);
    S.rev++; S.ts = now;
    if (c.id) { S.rc[c.id] = { ok: true, id: c.id, rev: S.rev, seq: S.seq }; S.rcq.push(c.id); while (S.rcq.length > 40) delete S.rc[S.rcq.shift()]; }
    return { ok: true, id: c.id || null, rev: S.rev, seq: S.seq, events: pre.concat(ev) };
  }

  /* ---------- задания глав 1–3 (стр. 5 и 22) ---------- */
  const CHAPTERS = { 1: 'Посылка для «Кромки»', 2: 'Обратный билет', 3: 'Три дня тишины', 4: 'Два рассвета' };
  function objectives(S) {
    const R = S.run, b = S.b, tr = S.ship.trip, six = BAL.seats, L = [];
    const o = (id, text, done) => L.push({ id, text, done: !!done });
    if (S.chapter <= 1) {
      o('nika', 'Назначить Нику на рейс', S.ship.pilot);
      o('letter', 'Открыть письмо Брама', S.fl.bram);
      o('fly', 'Вылететь к станции «Кромка»', R.docked || (tr && tr.kind === 'run'));
      o('tether', 'Повесить двигатель на страховочный трос', R.engine !== 'aboard');
      o('board', 'Принять на борт шесть человек', R.aboard === six || R.rescued === six);
    } else if (S.chapter === 2) {
      o('home', 'Вернуться в Тихую Гавань', R.rescued === six || (S.ship.at === 'H' && !tr));
      o('pier', 'Починить причал', S.pier);
      o('land', 'Высадить людей', R.rescued === six);
    } else if (S.chapter === 3) {
      o('ticket', 'Открыть билет Леи', S.mail.some(m => m.id === 'leya' && m.read));
      o('wh', 'Построить склад', (b.warehouse | 0) >= 1);
      o('engine', 'Вернуть двигатель с «Кромки»', R.engine === 'port' || R.engine === 'installed');
      o('mast', 'Поставить двигатель на радиомачту', R.engine === 'installed');
      o('yard', 'Запустить верфь', (b.shipyard | 0) >= 1);
      o('scout', 'Отправить Нику к пустым причалам у буя', S.fl.clocks);
      o('radio', 'Включить приёмник', S.fl.mira);
    } else {
      o('saw', 'Построить лесопилку', (b.sawmill | 0) >= 1);
      o('quarry', 'Построить карьер', (b.quarry | 0) >= 1);
      o('hall2', 'Улучшить зал порта до уровня II', b.hall >= 2);
      o('ship2', 'Улучшить корабль до «Курьера»', S.ship.tier >= 2);
    }
    return { chapter: S.chapter, title: CHAPTERS[Math.min(4, S.chapter)], list: L, next: L.find(x => !x.done) || null };
  }
  /* итог этапа М1 (стр. 5): rescued = 6, engine = installed, warehouse = 1, shipyard = 1, chapter = 4 */
  function m1(S) { return { rescued: S.run.rescued, engine: S.run.engine, warehouse: S.b.warehouse | 0, shipyard: S.b.shipyard | 0, chapter: S.chapter }; }

  return { VERSION, RES, BAL, MAP, KIND, MAXLV, CHAPTERS, newState, ok, cap, cost, buildCheck, shipCheck, route, dist, speed, shipPos, holdSum, advance, cmd, objectives, m1 };
});
