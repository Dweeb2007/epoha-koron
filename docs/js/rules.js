/* «Небесный караван» — правила игры (этап М1 технического задания).
   Чистые функции над состоянием S: одинаково работают в браузере и в Node (тесты в tests/).
   Команды названы как в ТЗ (стр. 34): trip.dispatch, run.tether, run.board, run.pickup, dock.repair, run.land,
   build.start, radio.install, shipyard.restore, scout.send … Время всегда передаётся снаружи (мс, UTC). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./story.js'), require('./gd.js')); else root.KVR = factory(root.KVS, root.KVG);
})(typeof self !== 'undefined' ? self : this, function (ST, GD) {
  'use strict';
  const VERSION = 'm4-fleets';   // m1-3: сюжет глав 4–21 (story.js) по таблицам баланса (gd.js): награды глав, сюжетные предметы, рецепты, узлы сбора
  const RES = ['wood', 'metal', 'crystal'];

  /* ---------- баланс (стр. 9, 11, 14, 15 ТЗ). Те же числа лежат в таблицах shared/balance; сверку ведёт tests/gamedata.test.js ---------- */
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
      { name: 'Дозорный отряд', hp: 600, dmg: 40, arm: 15, spd: 14, cargo: 100 },
      { name: 'Конный разъезд', hp: 850, dmg: 60, arm: 25, spd: 16, cargo: 160, c: [250, 120, 10], min: 2 },
      { name: 'Походный отряд', hp: 1200, dmg: 85, arm: 35, spd: 18, cargo: 240, c: [600, 300, 35], min: 5 },
      { name: 'Тяжёлый отряд', hp: 1500, dmg: 110, arm: 45, spd: 20, cargo: 300, c: [1200, 650, 80], min: 15 },
      { name: 'Королевская гвардия', hp: 2000, dmg: 145, arm: 60, spd: 22, cargo: 400, c: [2400, 1300, 160], min: 45 }],
    node: {   // узлы сбора (таблица resource_nodes, первый уровень): что дают, сколько всего, сколько за раз, как часто, когда восстановятся; st — где хранится остаток
      M: Object.assign({ r: 'metal', st: 'mine' }, GD.NODE.metal), F: Object.assign({ r: 'wood', st: 'grove' }, GD.NODE.wood)
    },
    seats: 6
  };

  /* ---------- карта demo_01 (стр. 14): узлы и рёбра с длинами; x,y — только для рисования ---------- */
  const MAP = {
    id: 'demo_01',
    nodes: {
      H: { name: 'Столица', x: 330, y: 690 },
      B: { name: 'Сторожевой пост', x: 760, y: 500 },
      K: { name: 'Застава «Кромка»', x: 1180, y: 300 },
      M: { name: 'Рудник', x: 1130, y: 800 },
      F: { name: 'Дубовая роща', x: 130, y: 560 }
    },
    edges: [['H', 'B', 140], ['B', 'K', 140], ['H', 'M', 210], ['M', 'K', 210], ['H', 'F', 80]]
  };

  /* ---------- 18 участков порта (стр. 7–8): у участка одна функция. Радиомачта стоит отдельно, на якоре Radio острова ---------- */
  const KIND = {
    sawmill: { slot: 'P01', hall: 1, active: 1 }, farm: { slot: 'P02', hall: 2, active: 1, ch: 4 }, windmill: { slot: 'P03', hall: 2, active: 1, ch: 4 },
    quarry: { slot: 'P04', hall: 1, active: 1 }, mast: { slot: 'Radio', hall: 1 }, tower: { slot: 'P05', hall: 2, active: 1, ch: 4 }, warehouse: { slot: 'P06', hall: 1, active: 1 },
    academy: { slot: 'P07', hall: 2, active: 1, ch: 4 }, hall: { slot: 'P08', hall: 1, active: 1 }, generator: { slot: 'P09', hall: 3, active: 1, ch: 7 },
    mine: { slot: 'P10', hall: 2, active: 1 }, infirmary: { slot: 'P11', hall: 2, active: 1, ch: 4 }, market: { slot: 'P12', hall: 2, active: 1, ch: 4 },
    alliance: { slot: 'P13', hall: 2, active: 1, ch: 6 }, command: { slot: 'P14', hall: 2, active: 1, ch: 6 }, workshop: { slot: 'P15', hall: 2, active: 1 },   // дополнительные места очереди производства
    tavern: { slot: 'P16', hall: 3, active: 1, ch: 6 }, post: { slot: 'P17', hall: 1, active: 1, ch: 4 }, shipyard: { slot: 'P18', hall: 1, active: 1 }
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
      mine: { left: BAL.node.M.total, regen: null }, grove: { left: BAL.node.F.total, regen: null },
      st: { i: 0, cnt: 0, job: null, pick: {}, res: {} }, pe: [], ports: [], cj: null, cq: [],
      xp: 0, owed: [0, 0, 0], gr: {}, tech: {}, techJob: null, marketJobs: [], marketDay: {}, itemFrac: {},
      crew: ['nika'], items: {}, fl: {}, seen: {}, log: [],
      mail: [{ id: 'bram', t: now, read: 0 }], rc: {}, rcq: []
    };
  }
  function ok(S) { return !!(S && S.kv === 1 && S.w && S.b && S.ship && S.run); }

  /* ---------- склад и цены ---------- */
  const ri = r => RES.indexOf(r);
  const techLevel=(S,id)=>Math.max(0,Math.min(GD.TECH[id]?.max||0,Number((S.tech||{})[id])|0));
  const rankValue=(d,lv)=>lv>0?d.value+(lv-1)*(d.step||0):0;
  const bonus=(S,k)=>Math.min(GD.EFFECTS[k]?.cap||0,Object.entries(GD.TECH).reduce((n,[id,x])=>n+(x.effect===k?rankValue(x,techLevel(S,id)):0),0));
  // Old visual academy I–V maps to 1/6/11/16/21; existing studies are never lost.
  const academyLevel=S=>Math.min(25,Math.max(S.academyLv|0,S.b.academy?((S.b.academy|0)-1)*5+1:0));
  const academyVisual=n=>Math.ceil(n/5);
  const academyCost=(S,n)=>{const era=academyVisual(n),step=(n-1)%5,m=2**(era-1),factor=1+step*.16;
    return {c:[Math.ceil(100*m*factor*(1-bonus(S,'build_cost_wood_reduction'))),Math.ceil(60*m*factor*(1-bonus(S,'build_cost_metal_reduction'))),0],t:reduced(Math.ceil(60*m*factor),bonus(S,'build_time_reduction'))};};
  const techGate=(d,rank)=>Math.min(25,d.gate+Math.ceil((rank-1)*(25-d.gate)/Math.max(1,d.max-1)));
  const academyEfficiency=S=>Math.max(0,(academyLevel(S)-1)*.01);
  const techProgress=S=>Object.keys(GD.TECH).reduce((n,id)=>n+techLevel(S,id),0);
  const reduced = (t,b) => Math.max(t===0?0:1,Math.ceil(t*Math.max(.25,1-b)));
  // Keep the original story tiers in b. Later levels are additional capital development.
  const cityLevel=(S,k)=>k==='academy'?academyLevel(S):Math.max(S.b[k]|0,S.city26?.levels?.[k]|0);
  const jobFor=(S,k)=>[S.job,S.job2].find(j=>j?.kind===k);
  const crews26=S=>S.chapter>=4&&S.b.hall>=2?2:1;
  const full26=(S,k)=>!!jobFor(S,k)||!!(S.job&&(crews26(S)===1||S.job2));
  const plots26=(S,k)=>S.city26?.plots?.[k]||KIND[k].slot;
  const population26=S=>5*cityLevel(S,'hall')+3*cityLevel(S,'farm')+10*(S.city26?.land||0);
  const used26=S=>Object.values(S.city26?.workers||{}).reduce((a,b)=>a+b,0);
  const prestige26=S=>Object.keys(KIND).reduce((a,k)=>a+Math.max(0,cityLevel(S,k)-5),0);
  const rate26=(S,k)=>1+((S.city26?.workers?.[k]||0)*3+Math.floor(prestige26(S)/10)+Math.max(0,cityLevel(S,'hall')-5)+(S.city26?.decor?1:0))/100;
  const upgrades26={land:[3,400,250,5,2],wall:[5,220,150,3,1],turrets:[3,300,200,5,2]};
  function civic26(S,{op,key,value},now,ev){
    if(S.chapter<4||!S.b.shipyard)return 'BAD_STATE';
    const c=S.city26||{levels:{},plots:{},workers:{},land:0,wall:0,turrets:0,decor:0,boards:0,blocks:0};
    const spend=cost=>{if(!canPay(S,cost))return false;pay(S,cost);return true};
    if(op==='move'){
      if(![key,value].every(k=>Object.hasOwn(KIND,k)&&k!=='mast'&&!jobFor(S,k))||key===value||!S.b[key])return 'BAD_STATE';
      const prev=plots26(S,key);c.plots[key]=plots26(S,value);c.plots[value]=prev;
    }else if(op==='worker'){
      if(!['sawmill','quarry','mine','farm','generator'].includes(key)||!S.b[key]||!['add','remove'].includes(value))return 'BAD_STATE';
      const n=(c.workers[key]||0)+(value==='add'?1:-1);
      if(n<0||n>10||value==='add'&&used26(S)>=population26(S))return 'BAD_STATE';
      c.workers[key]=n;
    }else if(op==='boards'){
      if(!S.b.sawmill||c.boards>=99)return 'BAD_STATE';
      if(!spend([60,0,0]))return 'NOT_ENOUGH';c.boards++;
    }else if(op==='blocks'){
      if(!S.b.workshop||!c.boards||c.blocks>=99)return 'BAD_STATE';
      if(!spend([0,35,0]))return 'NOT_ENOUGH';c.boards--;c.blocks++;
    }else if(op==='decor'){
      if(!/^[0-3]$/.test(key)||c.decor===+key)return 'BAD_STATE';
      if(+key&&!spend([50,20,0]))return 'NOT_ENOUGH';c.decor=+key;
    }else if(Object.hasOwn(upgrades26,op)){
      const [max,w,m,g,b]=upgrades26[op],n=c[op]+1;
      if(n>max||c.blocks<b||op==='turrets'&&(!S.b.tower||n>c.wall))return 'BAD_STATE';
      if(!spend([w*n,m*n,g*n]))return 'NOT_ENOUGH';c.blocks-=b;c[op]=n;
    }else return 'BAD_STATE';
    S.city26=c;ev.push(E(S,now,'capital.updated',{op,key}));return null;
  }
  const production = (S,k,lv=S.b[k]|0) => BAL.prod[k][1]*(lv+Math.max(0,cityLevel(S,k)-5))*rate26(S,k)*(1+bonus(S,BAL.prod[k][0]+'_production_bonus'));
  const itemProduction = (S,k,lv=S.b[k]|0) => (lv+Math.max(0,cityLevel(S,k)-5))*rate26(S,k)*(k==='farm'?2*(1+bonus(S,'food_production_bonus')):(1+bonus(S,'aether_production_bonus')));
  const itemRoom = (S,id) => Math.max(0,GD.ITEM[id].max-(S.items[id]|0)-(S.cj?.item===id?1:0)-(S.cq||[]).filter(x=>x===id).length);
  function techCheck(S,id) {
    const d=Object.hasOwn(GD.TECH,id)?GD.TECH[id]:null;if(!d)return {code:'BAD_STATE',why:'none'};
    const level=techLevel(S,id),to=level+1,need=techGate(d,to),c=d.c.map((n,i)=>Math.ceil(n*(1+.32*level)*(1-(i===0?bonus(S,'research_cost_wood_reduction'):i===1?bonus(S,'research_cost_metal_reduction'):0))));
    const x={level,to,max:d.max,c,t:reduced(Math.ceil(d.sec*(1+.5*level)),bonus(S,'research_time_reduction')+academyEfficiency(S)),need};
    const no=(code,why,need)=>({...x,code,why,need});
    if(level>=d.max)return no('BAD_STATE','done');
    if(S.chapter<d.ch)return no('BAD_STATE','chapter',d.ch);
    if(academyLevel(S)<need)return no('BAD_STATE','academy',need);
    if(d.pre&&techLevel(S,d.pre)<1)return no('BAD_STATE','prerequisite',d.pre);
    if(S.techJob)return no('QUEUE_BUSY','research_busy');
    if(!canPay(S,c))return no('NOT_ENOUGH','res');return x;
  }
  const marketSlots=S=> (S.b.market|0) ? (S.b.market|0)+bonus(S,'market_slot_bonus') : 0;
  function contractCheck(S,id,t) {
    const d=Object.hasOwn(GD.CONTRACT,id)?GD.CONTRACT[id]:null;if(!d)return {code:'BAD_STATE',why:'none'};
    const x={t:reduced(60*d.tier,bonus(S,'market_delivery_reduction')+(GD.RECIPE[d.item]?.b==='post_office'?.05*Math.max(0,(S.b.post|0)-1):0))};
    const no=(code,why)=>({...x,code,why});
    if(S.chapter<d.ch||S.b.hall<d.hall||!marketSlots(S))return no('BAD_STATE','locked');
    if((S.marketJobs||[]).some(j=>j.id===id))return no('QUEUE_BUSY','active');
    if(Math.floor(t/86400000)===(S.marketDay||{})[id])return no('BAD_STATE','today');
    if((S.marketJobs||[]).length>=marketSlots(S))return no('QUEUE_BUSY','slots');
    if((S.items[d.item]|0)<d.qty)return no('NOT_ENOUGH','cargo');
    return x;
  }
  function cap(S, r) { const L = cityLevel(S,'warehouse'); return Math.floor((L ? BAL.capWh[ri(r)] * L : BAL.cap0[ri(r)])*(1+bonus(S,'capacity_bonus'))+1e-8); }
  function canPay(S, c) { return S.w.wood >= c[0] && S.w.metal >= c[1] && S.w.crystal >= c[2]; }
  function pay(S, c) { S.w.wood -= c[0]; S.w.metal -= c[1]; S.w.crystal -= c[2]; }
  function cost(S, kind, to) {
    if (kind === 'pier') return BAL.tut.pier;
    if (kind === 'warehouse' && to === 1 && !S.fl.wh1) return BAL.tut.warehouse;
    if (kind === 'shipyard' && to === 1) return BAL.tut.shipyard;
    const b = BAL.build[kind === 'hall' ? 'hall' : kind === 'shipyard' ? 'shipyard' : 'normal'], m = to>5?16+4*(to-5):Math.pow(2, to - 1);
    return { c: b.c.map((x,i) =>Math.ceil(x*m*(1-(i===0?bonus(S,'build_cost_wood_reduction'):i===1?bonus(S,'build_cost_metal_reduction'):0)))), t: reduced(b.t * m,bonus(S,'build_time_reduction')) };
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
  function speed(S) { return Math.max(1, BAL.ship[S.ship.tier].spd*(1+bonus(S,'base_speed_bonus')+bonus(S,'peaceful_route_speed_bonus'))); }
  /* карта для этого игрока: постоянные узлы и места текущей главы (story.js, SLOTS) */
  function nodes(S) { const N = Object.assign({}, MAP.nodes), C = S && ST.CH[S.chapter]; if (C && C.nodes) for (const k in C.nodes) N[k] = { name: C.nodes[k].n, x: ST.SLOTS[k].x, y: ST.SLOTS[k].y, story: C.nodes[k] }; return N; }
  function edges(S) { const Ed = MAP.edges.slice(), C = S && ST.CH[S.chapter]; if (C && C.nodes) for (const k in C.nodes) for (const e of ST.SLOTS[k].e) Ed.push([k, e[0], Math.round(e[1] * (C.nodes[k].far || 1))]); return Ed; }
  const isSlot = id => !!ST.SLOTS[id];
  function route(from, to, v, S) {
    const Ed = edges(S); let best = null;
    (function walk(at, path, ms, legs) {
      if (at === to) { const key = path.join('>'); if (!best || ms < best.ms || (ms === best.ms && key < best.key)) best = { path: path.slice(), ms, legs: legs.slice(), key }; return; }
      for (const e of Ed) {
        const nx = e[0] === at ? e[1] : e[1] === at ? e[0] : null; if (!nx || path.indexOf(nx) >= 0) continue;
        const leg = Math.ceil(1000 * e[2] / v); path.push(nx); legs.push(leg); walk(nx, path, ms + leg, legs); path.pop(); legs.pop();
      }
    })(from, [from], 0, []);
    return best;
  }
  function dist(from, to, S) { let d = 0; const r = route(from, to, 1, S), Ed = edges(S); if (!r) return 0; for (let i = 1; i < r.path.length; i++) { const a = r.path[i - 1], b = r.path[i]; d += Ed.find(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))[2]; } return d; }
  function startTrip(S, to, kind, t) {
    const r = route(S.ship.at, to, speed(S), S); const ts = [t]; for (const l of r.legs) ts.push(ts[ts.length - 1] + l);
    S.ship.trip = { id: 'trip-' + (S.seq + 1), kind, route: r.path, t: ts }; return S.ship.trip;
  }
  function shipPos(S, now) {   // где корабль сейчас: {x,y,moving,dir}
    const N = nodes(S), tr = S.ship.trip; if (!tr) { const n = N[S.ship.at] || N.H; return { x: n.x, y: n.y, moving: false, at: S.ship.at, dir: 1 }; }
    let i = 0; while (i < tr.t.length - 2 && now >= tr.t[i + 1]) i++;
    const a = N[tr.route[i]] || N.H, b = N[tr.route[i + 1]] || N.H, k = Math.min(1, Math.max(0, (now - tr.t[i]) / (tr.t[i + 1] - tr.t[i])));
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, moving: true, at: null, dir: b.x >= a.x ? 1 : -1, hx: b.x - a.x, hy: b.y - a.y, eta: tr.t[tr.t.length - 1] };
  }

  /* ---------- течение времени: производство и всё, что завершается по сроку ---------- */
  function accrue(S, t, budget) {
    let dt = t - S.prodAt; if (dt <= 0) { S.prodAt = Math.min(S.prodAt, t); return budget; }
    const use = Math.min(dt, budget); S.prodAt = t;
    for (const k in BAL.prod) {
      const L = S.b[k] | 0; if (!L) continue; const r = BAL.prod[k][0], c = cap(S, r);
      if (S.w[r] >= c) { S.frac[r] = 0; continue; }          // склад полон — излишек сгорает
      const x = production(S,k,L) * use / 3600e3 + S.frac[r], whole = Math.floor(x + 1e-9);
      S.frac[r] = x - whole; S.w[r] = Math.min(c, S.w[r] + whole); if (S.w[r] >= c) S.frac[r] = 0;
    }
    for (const [k,id] of [['farm','food_crate'],['generator','aether_cell']]) {
      if(!(S.b[k]|0))continue; const room=itemRoom(S,id);
      if(!room){S.itemFrac[id]=0;continue;}
      const x=itemProduction(S,k)*use/3600e3+(S.itemFrac[id]||0), whole=Math.floor(x+1e-9);
      S.items[id]=(S.items[id]|0)+Math.min(room,whole);S.itemFrac[id]=whole>=room?0:Math.max(0,x-whole);
    }
    return budget - use;
  }
  function nextDue(S) {
    let t = Infinity, what = null; const sh = S.ship;
    const c = (x, w) => { if (x != null && x < t) { t = x; what = w; } };
    c(S.job && S.job.end, 'job'); c(S.job2?.end,'job2'); c(S.mj && S.mj.end, 'mast'); c(sh.upg && sh.upg.end, 'upg');
    c(sh.trip && sh.trip.t[sh.trip.t.length - 1], 'trip'); c(sh.load && sh.load.next, 'load'); c(S.mine.regen, 'regen'); c(S.grove && S.grove.regen, 'regrow');
    c(S.st && S.st.job && S.st.job.end, 'sjob'); c(S.cj && S.cj.end, 'craft');
    c(S.techJob?.end,'research');
    for(const j of S.marketJobs||[])c(j.end,'contract');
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
    if (BAL.node[at] && tr.kind === 'mine') S.ship.load = { next: t + BAL.node[at].every };
  }
  function loadTick(S, t, ev) {   // сбор: не больше порции, остатка узла и свободного трюма (formulas: gather)
    const N = BAL.node[S.ship.at] || BAL.node.M, r = N.r, src = S[N.st];
    const free = BAL.ship[S.ship.tier].cargo - holdSum(S), take = Math.max(0, Math.min(N.per, src.left, free));
    S.ship.hold[r] += take; src.left -= take;
    if (src.left <= 0 && !src.regen) src.regen = t + N.regen;
    if (free - take <= 0 || src.left <= 0) { S.ship.load = null; startTrip(S, 'H', 'home', t); ev.push(E(S, t, 'mine.loaded', { r, n: S.ship.hold[r], metal: S.ship.hold.metal })); }
    else S.ship.load.next = t + N.every;
  }
  function advance(S, now) {
    const ev = []; let budget = BAL.prodCapMs; stEnsure(S);
    for (let g = 0; g < 20000; g++) {
      const d = nextDue(S); if (!d.what || d.t > now) break;
      budget = accrue(S, d.t, budget);
      if (d.what === 'job'||d.what==='job2') {
        const j = S[d.what]; S[d.what] = null;
        if(!S.job&&S.job2){S.job=S.job2;S.job2=null}
        if (j.k === 'pier') { S.pier = 1; ev.push(E(S, d.t, 'dock.repaired')); }
        else if (j.k === 'restore') { S.b.shipyard = 1; addMail(S, 'nika', d.t); ev.push(E(S, d.t, 'shipyard.restored')); }
        else {
          S.b[j.kind] = Math.min(5,j.to);
          if(j.to>5){S.city26??={levels:{},plots:{},workers:{},land:0,wall:0,turrets:0,decor:0,boards:0,blocks:0};S.city26.levels[j.kind]=j.to;} if(j.kind==='academy'){S.academyLv=j.academyTo||((j.to-1)*5+1);ev.push(E(S,d.t,'academy.level',{to:S.academyLv}));} if (j.kind === 'warehouse' && j.to === 1) { S.fl.wh1 = 1; if (S.run.engine === 'tethered') addMail(S, 'bram2', d.t); }
          ev.push(E(S, d.t, 'build.done', { kind: j.kind, to: j.to }));
        }
      } else if (d.what === 'mast') { S.mj = null; S.run.engine = 'installed'; S.fl.mast = 1; addCrew(S, 'bram'); ev.push(E(S, d.t, 'radio.installed')); }
      else if (d.what === 'upg') { const u = S.ship.upg; S.ship.upg = null; S.ship.tier = u.to; S.ship.hp = BAL.ship[u.to].hp; ev.push(E(S, d.t, 'ship.upgraded', { to: u.to })); }
      else if (d.what === 'trip') arrive(S, d.t, ev);
      else if (d.what === 'load') loadTick(S, d.t, ev);
      else if (d.what === 'regen') { S.mine.left = BAL.node.M.total; S.mine.regen = null; }
      else if (d.what === 'regrow') { S.grove.left = BAL.node.F.total; S.grove.regen = null; }
      else if (d.what === 'sjob') stJobDone(S, d.t, ev);
      else if (d.what === 'craft') {   // готова одна деталь; следующая из очереди начинается в ту же секунду
        const j = S.cj, nx = S.cq.shift(); S.items[j.item] = (S.items[j.item] | 0) + 1; ev.push(E(S, d.t, 'craft.done', { item: j.item }));
        S.cj = nx ? { item: nx, end: d.t + craftSeconds(S,nx) * 1000, t0: d.t } : null;
      } else if (d.what==='research') {
        const j=S.techJob;S.techJob=null;S.tech[j.id]=Math.min(GD.TECH[j.id].max,j.to||1);ev.push(E(S,d.t,'research.done',{id:j.id,level:S.tech[j.id]}));
      } else if (d.what==='contract') {
        const i=S.marketJobs.findIndex(j=>j.end===d.t),j=S.marketJobs.splice(i,1)[0],def=GD.CONTRACT[j.id];
        const got=gain(S,def.reward),xp=Math.floor(def.xp*(1+bonus(S,'market_xp_bonus'))+1e-8);S.xp+=xp;ev.push(E(S,d.t,'market.done',{id:j.id,got,xp}));
      }
      stRun(S, d.t, ev);
    }
    accrue(S, now, budget); stRun(S, now, ev);
    return ev;
  }


  /* ---------- сюжет глав 4–21: шаги, ветки, работа на месте, награды (данные — story.js) ---------- */
  function stEnsure(S) {   // сохранения прежних версий не знают этих полей
    if (!S.st) S.st = { i: 0, cnt: 0, job: null, pick: {}, res: {} }; if (!S.st.pick) S.st.pick = {}; if (!S.st.res) S.st.res = {};
    if (!S.ports) S.ports = []; if (!S.pe) S.pe = []; if (!S.grove) S.grove = { left: BAL.node.F.total, regen: null }; if (S.cj === undefined) S.cj = null; if (!S.cq) S.cq = []; if (!S.items) S.items = {};
    if (!S.tech) S.tech={}; if(S.academyLv===undefined)S.academyLv=academyLevel(S); if (S.techJob===undefined) S.techJob=null; if(!S.marketJobs)S.marketJobs=[]; if(!S.marketDay)S.marketDay={}; if(!S.itemFrac)S.itemFrac={};
    if (S.xp == null) S.xp = 0; if (!S.owed) S.owed = [0, 0, 0]; if (!S.gr) S.gr = {};
    if (S.items.ticket) delete S.items.ticket;   // прежнее имя левой половины билета; сам предмет вернёт grants() под именем из таблицы
    if (isSlot(S.ship.at) && !S.ship.trip && !(ST.CH[S.chapter] && ST.CH[S.chapter].nodes[S.ship.at])) S.ship.at = 'H';   // места сюжета у этой главы нет (сохранение из другой версии) — корабль дома
    return S.st;
  }
  /* ---------- предметы, рецепты, награды (таблицы баланса, gd.js) ---------- */
  const ITEM = {}; for (const k in GD.ITEM) ITEM[k] = { n: GD.ITEM[k].n, ic: 'x/item/' + k, kind: GD.ITEM[k].k, max: GD.ITEM[k].max };
  const BLD = { repair_workshop: 'workshop', post_office: 'post' };   // здание рецепта в таблице → здание порта
  const mat = m => { const c = [0, 0, 0]; for (const k in m) GD.RECIPE[k].c.forEach((x, i) => { c[i] += x * m[k]; }); return c; };   // стоимость материалов набора деталей
  const payOf = s => s.c || mat(s.mat);
  /* что мастерская делает сейчас: только детали, которые нужны сюжету (кнопок без применения ТЗ не допускает) */
  const USED = (() => { const u = { beacon_lens: 1, winch: 1 }; for(const d of Object.values(GD.CONTRACT))u[d.item]=1; for (const n in ST.CH) for (const s of ST.CH[n].steps) { if (s.k === 'craft') u[s.item] = 1; for (const k in (s.use || {})) u[k] = 1; } return Object.keys(u).filter(k => GD.RECIPE[k]); })();
  /* рецепт открыт: по главе из таблицы; линзу и лебёдку открывает условие главы 7 lens_recipe_unlocked */
  const recipeOpen = (S, item) => !!GD.RECIPE[item] && (ITEM[item].kind === 'story_component' ? !!S.fl.recipes : S.chapter >= GD.RECIPE[item].ch);
  function grants(S, now, ev) {   // сюжетные предметы (таблица story_grants): один раз на игрока; так же получают своё и прежние сохранения
    for (const g of GD.GRANT) {
      const id = g[0]; if (S.gr[id] || id === 'spare_engine') continue;   // двигатель — единственный груз рейса (S.run), а не предмет в сумке
      if (g[2] !== 'first_run_open' && S.chapter <= g[1]) continue;
      S.gr[id] = 1; S.items[id] = Math.min(ITEM[id].max, (S.items[id] | 0) + 1); ev.push(E(S, now, 'item.granted', { id }));
    }
  }
  function gain(S, c) {   // ресурсы награды: что не поместилось на склад, ждёт на почте и не сгорает (settings: economy.overflow_to_mail_rewards)
    const got = [0, 0, 0]; RES.forEach((r, i) => { const fit = Math.max(0, Math.min(c[i], cap(S, r) - S.w[r])); S.w[r] += fit; got[i] = fit; S.owed[i] += c[i] - fit; }); return got;
  }
  function level(S) { const x = S.xp | 0; let l = 1; while (l < GD.XP.length && x >= GD.XP[l]) l++; return { lv: l, xp: x, base: GD.XP[l - 1], next: l < GD.XP.length ? GD.XP[l] : null }; }   // уровень профиля (таблица player_levels)
  const lost = S => GD.PORT.length - (S.ports || []).length;                 // сколько портов осталось временными пристанями
  function tags(S, n) {   // признаки для веток шагов и реплик главы n
    const t = {}, st = S.st || {}, p = (st.pick && st.pick[n]) || [], k = (S.ports || []).length;
    for (const o of p) t[o] = 1;
    if (st.res && st.res[n]) t[st.res[n]] = 1;
    t[k >= 5 ? 's5' : k >= 3 ? 's3' : 's0'] = 1;
    t[(S.ports || []).indexOf('port_windmill') >= 0 ? 'mill' : 'nomill'] = 1; t[(S.ports || []).indexOf('port_reef') >= 0 ? 'reef' : 'noreef'] = 1;
    if (n === ST.LAST && p.length) t['v' + (k > 0 ? p[p.length - 1] : 'mixed')] = 1;   // голосуют только порты, которые довёл игрок; иначе все воздержались
    return t;
  }
  const tagOK = (T, w) => !w || (w[0] === '!' ? !T[w.slice(1)] : !!T[w]);
  const need = (S, s) => s.n === 'lost' ? lost(S) : (s.n || 1);
  const stSkip = (S, s, T) => !tagOK(T, s.when) || (s.n === 'lost' && lost(S) === 0);
  function stCur(S) {   // текущий шаг; шаги чужой ветки пропускаются
    const C = ST.CH[S.chapter]; if (!C) return null; const st = stEnsure(S), T = tags(S, S.chapter);
    while (st.i < C.steps.length) { if (!stSkip(S, C.steps[st.i], T)) return C.steps[st.i]; st.i++; st.cnt = 0; }
    return null;
  }
  function stDone(S, s) {
    const sh = S.ship;
    if (s.k === 'build') return (S.b[s.kind] | 0) >= s.lv;
    if (s.k === 'craft') return (S.items[s.item] | 0) >= s.n;
    if (s.k === 'go') return sh.at === s.at && !sh.trip;
    if (s.k === 'home') return sh.at === 'H' && !sh.trip;
    if (s.k === 'work') return S.st.cnt >= need(S, s);
    return false;   // pick, pay, ports закрывает команда story.do
  }
  function stNext(S, now, ev) {   // шаг закрыт; у шага может быть свой итог: Ива приходит в экипаж после трёх буёв (таблица captains: three_buoys_accepted)
    const st = S.st, s = ST.CH[S.chapter].steps[st.i]; if (s && s.crew) addCrew(S, s.crew);
    if (s && s.ev) for (const e of [].concat(s.ev)) ev.push(E(S, now, 'objective', { ch: S.chapter, ev: e, n: s.evn || (s.k === 'work' ? need(S, s) : 1) }));   // условие главы из таблицы chapter_objectives
    ev.push(E(S, now, 'story.step', { ch: S.chapter, i: st.i })); st.i++; st.cnt = 0;
  }
  function stFinish(S, now, ev) {   // глава закрыта: награда выдаётся один раз, потому что номер главы растёт один раз
    const n = S.chapter, C = ST.CH[n], T = tags(S, n);
    for (const r of [C.reward].concat((C.rw || []).filter(x => tagOK(T, x.when)))) {
      if (!r) continue;
      (r.crew || []).forEach(c => addCrew(S, c)); (r.mail || []).forEach(m => addMail(S, m, now));
      for (const k in (r.items || {})) S.items[k] = (S.items[k] | 0) + r.items[k];
      for (const k in (r.fl || {})) S.fl[k] = r.fl[k];
    }
    const cr = GD.CHREW[n];   // награда главы из таблицы rewards: ресурсы и опыт профиля
    if (cr) {
      const got = gain(S, cr); S.xp += cr[3];
      if (S.owed.some(x => x > 0)) { const m = S.mail.find(x => x.id === 'owed'); if (m) { m.read = 0; m.t = now; } else addMail(S, 'owed', now); }
      ev.push(E(S, now, 'chapter.reward', { n, c: cr.slice(0, 3), xp: cr[3], got }));
    }
    for (const k in GD.CAPTAIN) if (GD.CAPTAIN[k].ev === 'chapter_' + (n < 10 ? '0' : '') + n + '_complete') addCrew(S, k);   // Клим — после главы 5, Мира — после главы 10
    S.chapter = n + 1; S.st.i = 0; S.st.cnt = 0; S.st.job = null; ev.push(E(S, now, 'chapter', { n: n + 1 }));
  }
  function stRun(S, now, ev) {   // продвинуть сюжет, пока шаги закрываются сами; наёмный экипаж начинает свою работу без команды
    for (let g = 0; g < 80; g++) {
      grants(S, now, ev);
      if (S.chapter < ST.FIRST || S.chapter > ST.LAST) return;
      const s = stCur(S), st = S.st;
      if (!s) { stFinish(S, now, ev); continue; }
      if (stDone(S, s)) { stNext(S, now, ev); continue; }
      if (s.k === 'work' && s.auto && !st.job && S.ship.at === s.at && !S.ship.trip) { st.job = { end: now + s.sec * 1000, t0: now }; ev.push(E(S, now, 'story.work.started', { i: st.i })); }
      return;
    }
  }
  function stJobDone(S, t, ev) {
    const st = S.st, j = st.job, s = stCur(S); st.job = null; if (!j) return;
    if (j.port) { if (S.ports.indexOf(j.port) < 0) S.ports.push(j.port); ev.push(E(S, t, 'port.saved', { id: j.port, n: S.ports.length })); return; }
    st.cnt++; if (s && s.fight) st.res[S.chapter] = S.ship.tier >= s.fight ? 'win' : 'lose';
    ev.push(E(S, t, 'story.work', { i: st.i, cnt: st.cnt }));
  }
  /* что сейчас показывает глава: для журнала, подсказок и экрана места */
  function story(S) {
    const n = S.chapter, C = ST.CH[n]; if (!C) return null; const st = S.st || { i: 0, cnt: 0, pick: {}, res: {} }, T = tags(S, n);
    let i = st.i; while (i < C.steps.length && stSkip(S, C.steps[i], T)) i++;
    const s = C.steps[i] || null;
    return { n, title: C.t, i, step: s, cnt: st.cnt | 0, need: s ? need(S, s) : 0, job: st.job || null, tags: T, here: !!s && (!s.at || (S.ship.at === s.at && !S.ship.trip)) };
  }
  function lines(S, n, list) { const T = tags(S, n); return (list || []).filter(l => tagOK(T, l[2])); }   // реплики с учётом веток

  /* ---------- команды ---------- */
  const H = {'capital.manage':civic26};
  H['letter.read'] = (S, a) => { const m = S.mail.find(x => x.id === a.id); if (!m) return 'BAD_STATE'; m.read = 1; if (a.id === 'bram') S.fl.bram = 1; return null; };
  H['scene.seen'] = (S, a) => { const ids = a.ids || (a.id ? [a.id] : []); if (!ids.length) return 'BAD_STATE'; for (const i of ids) S.seen[i] = 1; return null; };
  H['crew.assign'] = (S, a, now, ev) => {   // в М1 корабль ведёт только штурман
    if (S.crew.indexOf(a.id) < 0 || a.id !== 'nika' || S.ship.trip) return 'BAD_STATE'; S.ship.pilot = a.id; ev.push(E(S, now, 'crew.assigned', { id: a.id })); return null;
  };
  H['trip.dispatch'] = (S, a, now, ev) => {
    const sh = S.ship, to = a.to, R = S.run;
    if (sh.trip || sh.load || !sh.pilot) return 'BAD_STATE'; if (sh.upg) return 'QUEUE_BUSY';
    if (!nodes(S)[to] || to === sh.at) return 'BAD_STATE';
    if (S.st && S.st.job) return 'QUEUE_BUSY';   // на месте сюжета идёт работа — сначала дождаться
    let kind;
    if (isSlot(to)) { if (sh.at !== 'H' && !isSlot(sh.at)) return 'BAD_STATE'; kind = 'story'; }
    else if (to === 'H') { if (sh.at === 'K' && R.rescued < BAL.seats && R.aboard < BAL.seats) return 'BAD_STATE'; kind = R.aboard ? 'return' : 'home'; }
    else if (sh.at !== 'H') return 'BAD_STATE';
    else if (to === 'K') {
      if (R.aboard) return 'CARGO_FULL';
      if (R.rescued < BAL.seats) { if (!S.fl.bram) return 'BAD_STATE'; kind = 'run'; }
      else if (R.engine === 'tethered') kind = 'fetch';
      else return 'WINDOW_CLOSED';
    } else if (to === 'B') { if ((S.b.shipyard | 0) < 1) return 'BAD_STATE'; if (S.fl.clocks) return 'WINDOW_CLOSED'; kind = 'scout'; }
    else if (BAL.node[to]) {
      if (S.chapter < 4) return 'BAD_STATE'; if (S[BAL.node[to].st].left <= 0) return 'WINDOW_CLOSED';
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
    R.aboard = 0; R.rescued = BAL.seats; S.w.wood += BAL.landWood; addCrew(S, 'tikhon'); addMail(S, 'leya', now);   // половину билета и билет спасения выдаёт grants(), когда глава 2 закрыта
    ev.push(E(S, now, 'run.landed', { rescued: BAL.seats }));
    if (S.chapter < 3) { S.chapter = 3; ev.push(E(S, now, 'chapter', { n: 3 })); }
    return null;
  };
  function buildCheck(S, kind) {   // можно ли начать стройку или улучшение; возвращает {code,why} или {to,c,t}
    const K = KIND[kind], lv = cityLevel(S,kind); if (!K) return { code: 'BAD_STATE', why: 'none' };
    if (!K.active && !(kind==='mast'&&S.chapter>=4&&S.run.engine==='installed')) return { code: 'BAD_STATE', why: 'later' };
    if(K.ch&&S.chapter<K.ch)return {code:'BAD_STATE',why:'chapter',need:K.ch};
    if (kind === 'shipyard' && lv === 0) return { code: 'BAD_STATE', why: 'restore' };
    if(kind==='academy'){
      const to=academyLevel(S)+1,visualTo=academyVisual(to);if(to>25)return {code:'BAD_STATE',why:'max'};
      const c=academyCost(S,to),x={to,visualTo,c:c.c,t:c.t};const need=Math.max(2,visualTo);
      if(S.b.shipyard<1)return {...x,code:'BAD_STATE',why:'shipyard'};
      if(S.b.hall<need)return {...x,code:'BAD_STATE',why:'hall',need};
      if(full26(S,kind))return {...x,code:'QUEUE_BUSY',why:'busy'};
      if(!canPay(S,x.c))return {...x,code:'NOT_ENOUGH',why:'res'};return x;
    }
    const to = (lv | 0) + 1; if (to > (K.max || 25)) return { code: 'BAD_STATE', why: K.max ? 'cap' : 'max' };
    if (kind === 'warehouse' && to === 1) { if (S.run.rescued !== BAL.seats) return { code: 'BAD_STATE', why: 'story' }; }
    else if ((S.b.shipyard | 0) < 1) return { code: 'BAD_STATE', why: 'shipyard' };          // до запуска верфи — только сюжетные расходы
    if (to === 1 && K.hall > S.b.hall) return { code: 'BAD_STATE', why: 'hall', need: K.hall };
    if (kind === 'hall') { if (cityLevel(S,'warehouse') < lv || cityLevel(S,'shipyard') < lv) return { code: 'BAD_STATE', why: 'hallreq', need: lv }; }
    else if (to > cityLevel(S,'hall')) return { code: 'BAD_STATE', why: 'hall', need: to };
    const c = cost(S, kind, to);
    if (full26(S,kind)) return { code: 'QUEUE_BUSY', why: 'busy', to, c: c.c, t: c.t };
    if (kind === 'shipyard' && S.ship.upg) return { code: 'QUEUE_BUSY', why: 'slip', to, c: c.c, t: c.t };
    if (!canPay(S, c.c)) return { code: 'NOT_ENOUGH', why: 'res', to, c: c.c, t: c.t };
    return { to, c: c.c, t: c.t };
  }
  function build(S, a, now, ev) {
    const kind = a.kind, x = buildCheck(S, kind); if (x.code) return x.code;
    pay(S, x.c); S[S.job?'job2':'job'] = { k:'build',kind,to:kind==='academy'?x.visualTo:x.to,...(kind==='academy'?{academyTo:x.to}:{}),end:now+x.t*1000,t0:now }; ev.push(E(S, now, 'build.started', { kind, to: x.to })); return null;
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
    const base = BAL.ship[to], d={...base,c:base.c.map((n,i)=>i===0?Math.ceil(n*(1-bonus(S,'ship_upgrade_cost_wood_reduction'))):i===1?Math.ceil(n*(1-bonus(S,'ship_upgrade_cost_metal_reduction'))):n),min:reduced(base.min*60,bonus(S,'ship_upgrade_time_reduction'))/60};
    if (S.chapter < 4) return { code: 'BAD_STATE', why: 'story', to, c: d.c, t: d.min * 60 };
    if ((S.b.shipyard | 0) < to) return { code: 'BAD_STATE', why: 'yard', need: to, to, c: d.c, t: d.min * 60 };
    if (sh.at !== 'H' || sh.trip || sh.load) return { code: 'BAD_STATE', why: 'away', to, c: d.c, t: d.min * 60 };
    if (sh.hp < BAL.ship[sh.tier].hp) return { code: 'BAD_STATE', why: 'hp', to, c: d.c, t: d.min * 60 };
    if (sh.upg || jobFor(S,'shipyard')) return { code: 'QUEUE_BUSY', why: 'slip', to, c: d.c, t: d.min * 60 };
    if (!canPay(S, d.c)) return { code: 'NOT_ENOUGH', why: 'res', to, c: d.c, t: d.min * 60 };
    return { to, c: d.c, t: d.min * 60 };
  }
  H['ship.upgrade'] = (S, a, now, ev) => {
    const x = shipCheck(S); if (x.code) return x.code;
    pay(S, x.c); S.ship.upg = { to: x.to, end: now + x.t * 1000, t0: now }; ev.push(E(S, now, 'ship.upgrade.started', { to: x.to })); return null;
  };

  /* сюжет: действие текущего шага (работа на месте, выбор, плата, порт на буксир) */
  H['story.do'] = (S, a, now, ev) => {
    const s = stCur(S), st = S.st; if (!s || S.chapter > ST.LAST) return 'BAD_STATE';
    if (s.at && (S.ship.at !== s.at || S.ship.trip)) return 'BAD_STATE';
    if (s.k === 'pick') {
      const o = (s.opts || []).find(x => x.id === a.opt); if (!o) return 'BAD_STATE';
      (st.pick[S.chapter] = st.pick[S.chapter] || []).push(o.id); ev.push(E(S, now, 'story.pick', { ch: S.chapter, opt: o.id })); stNext(S, now, ev); return null;
    }
    if (s.k === 'pay') { const c = payOf(s); if (!canPay(S, c)) return 'NOT_ENOUGH'; pay(S, c); stNext(S, now, ev); return null; }
    if (s.k === 'work') {
      if (s.auto) return 'BAD_STATE'; if (st.job) return 'QUEUE_BUSY'; if (st.cnt >= need(S, s)) return 'BAD_STATE';
      if (s.use && st.cnt === 0) { for (const k in s.use) if ((S.items[k] | 0) < s.use[k]) return 'NOT_ENOUGH'; for (const k in s.use) S.items[k] -= s.use[k]; }
      st.job = { end: now + s.sec * 1000, t0: now }; ev.push(E(S, now, 'story.work.started', { i: st.i })); return null;
    }
    if (s.k === 'ports') {   // шесть общих портов (стр. 25): глава 11 записывает статус троса, глава 12 — исход
      if (st.job) return 'QUEUE_BUSY';
      if (a.done) { stNext(S, now, ev); return null; }
      const p = GD.PORT.find(x => x.id === a.port); if (!p) return 'BAD_STATE';
      if (s.mode === 'eq') {   // оснащение: одна линза и одна лебёдка — длинный гудок, трос готов
        if (S.pe.indexOf(p.id) >= 0) return 'BAD_STATE';
        if ((S.items.beacon_lens | 0) < 1 || (S.items.winch | 0) < 1) return 'NOT_ENOUGH';
        S.items.beacon_lens--; S.items.winch--; S.pe.push(p.id); ev.push(E(S, now, 'port.ready', { id: p.id, n: S.pe.length })); return null;
      }
      if (S.pe.indexOf(p.id) < 0 || S.ports.indexOf(p.id) >= 0) return 'BAD_STATE';   // на буксир идёт только порт с готовым тросом
      st.job = { end: now + GD.SEASON.window * 1000, t0: now, port: p.id }; ev.push(E(S, now, 'port.tow.started', { id: p.id })); return null;
    }
    return 'BAD_STATE';
  };
  /* мастерская: рецепты из таблицы recipes; одна работа идёт, до четырёх ждут в очереди. Цена списывается при заказе */
  const QMAX = 5;
  const craftSeconds=(S,item)=>reduced(GD.RECIPE[item].sec,bonus(S,'craft_time_reduction')+(({food_crate:bonus(S,'food_recipe_time_reduction')+.05*(S.b.windmill|0),aether_cell:bonus(S,'aether_cell_recipe_time_reduction'),beacon_lens:bonus(S,'lens_recipe_time_reduction'),wind_fuel:bonus(S,'wind_fuel_recipe_time_reduction')})[item]||0));
  H['research.start']=(S,a,now,ev)=>{const x=techCheck(S,a.id);if(x.code)return x.code;pay(S,x.c);S.techJob={id:a.id,to:x.to,t0:now,end:now+x.t*1000};ev.push(E(S,now,'research.started',{id:a.id}));return null;};
  H['market.start']=(S,a,now,ev)=>{const x=contractCheck(S,a.id,now);if(x.code)return x.code;const d=GD.CONTRACT[a.id];S.items[d.item]-=d.qty;S.marketDay[a.id]=Math.floor(now/86400000);S.marketJobs.push({id:a.id,t0:now,end:now+x.t*1000});ev.push(E(S,now,'market.started',{id:a.id}));return null;};
  function craftCheck(S, item) {
    const r = GD.RECIPE[item]; if (!r || USED.indexOf(item) < 0) return { code: 'BAD_STATE', why: 'none' };
    const q = (S.cj ? 1 : 0) + S.cq.length, mine = (S.cj && S.cj.item === item ? 1 : 0) + S.cq.filter(x => x === item).length, x = { c:r.c.map((n,i)=>Math.ceil(n*(1-(i===0?bonus(S,'craft_cost_wood_reduction'):i===1?bonus(S,'craft_cost_metal_reduction'):0)))),t:craftSeconds(S,item),q };
    if ((S.b[BLD[r.b]] | 0) < r.lv) return Object.assign(x, { code: 'BAD_STATE', why: 'workshop' });
    if (!recipeOpen(S, item)) return Object.assign(x, { code: 'BAD_STATE', why: 'story' });
    if ((S.items[item] | 0) + mine >= ITEM[item].max) return Object.assign(x, { code: 'CARGO_FULL', why: 'full' });
    if (q >= QMAX + Math.max(0,(S.b.workshop|0)-1)) return Object.assign(x, { code: 'QUEUE_BUSY', why: 'busy' });
    if (!canPay(S, x.c)) return Object.assign(x, { code: 'NOT_ENOUGH', why: 'res' });
    return x;
  }
  H['craft.start'] = (S, a, now, ev) => {
    const x = craftCheck(S, a.item); if (x.code) return x.code;
    pay(S, x.c); if (S.cj) S.cq.push(a.item); else S.cj = { item: a.item, end: now + x.t * 1000, t0: now };
    ev.push(E(S, now, 'craft.started', { item: a.item, q: S.cq.length })); return null;
  };
  /* награда, которая не поместилась на склад, ждёт на почте: забрать можно столько, сколько влезет */
  H['mail.claim'] = (S, a, now, ev) => {
    if (!S.owed.some(x => x > 0)) return 'BAD_STATE'; const c = S.owed.slice(); S.owed = [0, 0, 0]; const got = gain(S, c);
    if (!got.some(x => x > 0)) return 'CARGO_FULL'; ev.push(E(S, now, 'mail.claimed', { got })); return null;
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
    stRun(S, now, ev);
    S.rev++; S.ts = now;
    if (c.id) { S.rc[c.id] = { ok: true, id: c.id, rev: S.rev, seq: S.seq }; S.rcq.push(c.id); while (S.rcq.length > 40) delete S.rc[S.rcq.shift()]; }
    return { ok: true, id: c.id || null, rev: S.rev, seq: S.seq, events: pre.concat(ev) };
  }

  /* ---------- задания глав 1–3 (стр. 5 и 22) ---------- */
  const CHAPTERS = {}; ST.TITLES.forEach((t, i) => { if (t) CHAPTERS[i] = t; });
  function objectives(S) {
    if (S.chapter >= ST.FIRST) {   // главы 4–21 — из данных сюжета; после последней — свободный полёт
      const C = ST.CH[S.chapter]; if (!C) return { chapter: S.chapter, title: 'Свободный поход', list: [], next: null, end: true };
      const v = story(S), T = v.tags, L = [];
      C.steps.forEach((s, i) => {
        if (stSkip(S, s, T)) return; const nn = s.k === 'work' ? need(S, s) : 0, done = i < v.i;
        L.push({ id: 's' + i, text: s.t + (nn > 1 ? ' — ' + (done ? nn : i === v.i ? v.cnt : 0) + ' из ' + nn : ''), done, step: s });
      });
      return { chapter: S.chapter, title: C.t, list: L, next: L.find(x => !x.done) || null };
    }
    const R = S.run, b = S.b, tr = S.ship.trip, six = BAL.seats, L = [];
    const o = (id, text, done) => L.push({ id, text, done: !!done });
    if (S.chapter <= 1) {
      o('nika', 'Назначить Нику командиром отряда', S.ship.pilot);
      o('letter', 'Открыть письмо Брама', S.fl.bram);
      o('fly', 'Отправиться к заставе «Кромка»', R.docked || (tr && tr.kind === 'run'));
      o('tether', 'Спрятать запасной механизм у ворот', R.engine !== 'aboard');
      o('board', 'Принять шесть жителей в обоз', R.aboard === six || R.rescued === six);
    } else if (S.chapter === 2) {
      o('home', 'Вернуться в столицу', R.rescued === six || (S.ship.at === 'H' && !tr));
      o('pier', 'Восстановить городские ворота', S.pier);
      o('land', 'Принять спасённых жителей', R.rescued === six);
    } else if (S.chapter === 3) {
      o('ticket', 'Открыть билет Леи', S.mail.some(m => m.id === 'leya' && m.read));
      o('wh', 'Построить склад', (b.warehouse | 0) >= 1);
      o('engine', 'Забрать механизм из тайника «Кромки»', R.engine === 'port' || R.engine === 'installed');
      o('mast', 'Восстановить сигнальную башню', R.engine === 'installed');
      o('yard', 'Восстановить походную мастерскую', (b.shipyard | 0) >= 1);
      o('scout', 'Отправить Нику на разведку к сторожевому посту', S.fl.clocks);
      o('radio', 'Расшифровать донесение', S.fl.mira);
    }
    return { chapter: S.chapter, title: CHAPTERS[S.chapter], list: L, next: L.find(x => !x.done) || null };
  }
  /* итог этапа М1 (стр. 5): rescued = 6, engine = installed, warehouse = 1, shipyard = 1, chapter = 4 */
  function m1(S) { return { rescued: S.run.rescued, engine: S.run.engine, warehouse: S.b.warehouse | 0, shipyard: S.b.shipyard | 0, chapter: S.chapter }; }

  return { VERSION, RES, BAL, MAP, KIND, MAXLV, cityLevel,jobFor,crews26,plots26,population26,used26,prestige26,upgrades26, CHAPTERS, techCheck,techLevel,techGate,rankValue,techProgress,academyLevel,academyVisual,academyEfficiency,contractCheck, marketSlots, bonus, production, itemProduction, craftSeconds, STORY: ST, newState, ok, cap, cost, buildCheck, shipCheck, craftCheck, route, dist, speed, shipPos, holdSum, advance, cmd, objectives, m1, nodes, edges, isSlot, story, lines, tags, stepOn: (S, n, s) => !stSkip(S, s, tags(S, n)), GD, ITEM, CRAFTS: USED, recipeOpen, payOf, level };
});
