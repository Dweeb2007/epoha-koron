/* Таблицы баланса (shared/balance/v1_0_0_beta_1, набор SkyCaravan_GameData 1.0.0-beta.1) против правил игры.
   node tests/gamedata.test.js
   Правила считают по своим формулам; здесь проверяется, что результат совпадает с таблицами, из которых потом будет читать сервер.
   Контрольные примеры набора (test_vectors.json) прогоняются для тех систем, которые в игре уже есть. */
const fs = require('fs'), path = require('path');
const R = require('../docs/js/rules.js'), GD = require('../docs/js/gd.js');
const DIR = path.join(__dirname, '../shared/balance/v1_0_0_beta_1'), T = n => JSON.parse(fs.readFileSync(path.join(DIR, n + '.json'), 'utf8'));
let pass = 0, fail = 0;
function ok(name, cond, got) { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (got !== undefined ? '  → ' + JSON.stringify(got).slice(0, 320) : '')); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('Снимок для клиента');
{
  const built = fs.readFileSync(path.join(__dirname, '../docs/js/gd.js'), 'utf8');
  ok('версия правил 1.0.0-beta.1', GD.VER === '1.0.0-beta.1' && T('settings').find(s => s.id === 'server.default_rules_version').value === GD.VER);
  ok('в снимке нет противников и боссов', !/boss|enem|pirate/i.test(built));
  ok('предметов 60, рецептов 41, глав 21, условий 50, сюжетных выдач 16, портов 6, уровней 50', Object.keys(GD.ITEM).length === 60 && Object.keys(GD.RECIPE).length === 41 && Object.keys(GD.CHAPTER).length === 21 && Object.values(GD.OBJ).reduce((a, b) => a + b.length, 0) === 50 && GD.GRANT.length === 16 && GD.PORT.length === 6 && GD.XP.length === 50);
  const items = T('items'); ok('названия предметов в игре — из таблицы items', items.every(x => R.ITEM[x.id] && R.ITEM[x.id].n === x.name_ru && x.icon_id === 'pngx/04_inventory/' + x.id));
}

console.log('Хозяйство порта');
{
  const res = T('resources'), by = {}; res.forEach(r => { by[r.id] = r; });
  ok('стартовый склад, вместимость без склада и на уровень склада', eq(R.BAL.start, R.RES.map(r => by[r].initial)) && eq(R.BAL.cap0, R.RES.map(r => by[r].initial_capacity)) && eq(R.BAL.capWh, R.RES.map(r => by[r].warehouse_capacity_per_level)), R.BAL);
  ok('производство в час на уровень: лесопилка, карьер, шахта', eq([R.BAL.prod.sawmill[1], R.BAL.prod.quarry[1], R.BAL.prod.mine[1]], R.RES.map(r => by[r].production_per_level_h)));
  ok('за одно отсутствие — не больше 8 часов', R.BAL.prodCapMs === T('settings').find(s => s.id === 'economy.offline_cap_s').value * 1000);
  /* цены и сроки зданий: формула правил против каждой строки таблицы для зданий, которые уже строятся */
  const MAP = { sawmill: 'sawmill', quarry: 'stone_quarry', warehouse: 'warehouse', hall: 'town_hall', mine: 'crystal_mine', workshop: 'repair_workshop', shipyard: 'shipyard' }, lv = T('building_levels'), diff = [];
  const S = R.newState('u', 'T', 'blue', 0); S.fl.wh1 = 1;
  for (const k in MAP) for (const row of lv.filter(x => x.building_id === MAP[k])) {
    if (row.level > (R.KIND[k].max || R.MAXLV)) continue;
    if (k === 'hall' && row.level === 1) continue;                    // зал I стоит с начала
    if (k === 'shipyard' && row.level === 1) continue;                // верфь I запускается сюжетом по цене обучения
    const c = R.cost(S, k, row.level); if (!eq(c.c, [row.cost_wood, row.cost_metal, row.cost_crystal]) || c.t !== row.duration_s) diff.push([k, row.level, c, [row.cost_wood, row.cost_metal, row.cost_crystal, row.duration_s]]);
  }
  ok('цены и сроки зданий по уровням совпадают с таблицей building_levels', !diff.length, diff.slice(0, 3));
  const b = T('buildings'), slots = Object.keys(MAP).filter(k => { const x = b.find(y => y.id === MAP[k]); return !x || x.slot_id !== R.KIND[k].slot || (k !== 'hall' && x.hall_min !== R.KIND[k].hall); });
  ok('участки и нужный уровень зала у этих зданий — как в таблице buildings', !slots.length, slots);
  const hall2 = lv.find(x => x.building_id === 'town_hall' && x.level === 2); ok('зал II требует склад I и верфь I', hall2.required_storage_level === 1 && hall2.required_shipyard_level === 1);
  const tut = T('tutorial_economy'), g = id => tut.find(x => x.id === id);
  ok('цены обучения: причал, высадка, склад I, двигатель на мачту, верфь I', eq(R.BAL.tut.pier, { c: [60, 20, 0], t: g('dock_repair').time_s }) && g('dock_repair').delta_wood === -60 && R.BAL.landWood === g('land_six').delta_wood
    && eq(R.BAL.tut.warehouse.c, [-g('warehouse_t1').delta_wood, -g('warehouse_t1').delta_metal, 0]) && R.BAL.tut.warehouse.t === g('warehouse_t1').time_s && R.BAL.tut.mast.t === g('radio_install').time_s
    && eq(R.BAL.tut.shipyard.c, [-g('shipyard_restore').delta_wood, -g('shipyard_restore').delta_metal, -g('shipyard_restore').delta_crystal]) && R.BAL.tut.shipyard.t === g('shipyard_restore').time_s);
}

console.log('Корабль, карта, узлы сбора');
{
  const fr = T('ship_levels').filter(x => x.ship_class_id === 'frigate').sort((a, b) => a.tier - b.tier), diff = [];
  fr.forEach(x => { const m = R.BAL.ship[x.tier]; if (!(m.hp === x.hp && m.dmg === x.attack && m.arm === x.armor && m.spd === x.speed && m.cargo === x.cargo && eq(m.c || [0, 0, 0], [x.cost_wood, x.cost_metal, x.cost_crystal]) && (m.min || 0) * 60 === x.duration_s && x.required_shipyard_level === x.tier)) diff.push(x.id); });
  ok('пять ступеней фрегата: прочность, атака, броня, скорость, трюм, цена, срок', fr.length === 5 && !diff.length, diff);
  const ed = T('demo_edges'), bad = ed.filter(e => !R.MAP.edges.some(m => ((m[0] === e.from_node && m[1] === e.to_node) || (m[1] === e.from_node && m[0] === e.to_node)) && m[2] === e.length));
  ok('рёбра карты demo_01 и их длины', ed.length === 8 && !bad.length, bad);
  const n = T('resource_nodes'), w = n.find(x => x.id === 'wood_node_t1'), m = n.find(x => x.id === 'metal_node_t1');
  ok('Рудник и Лесной остров — узлы первого уровня из таблицы', eq([R.BAL.node.M.total, R.BAL.node.M.per, R.BAL.node.M.every, R.BAL.node.M.regen], [m.capacity, m.batch_units, m.tick_s * 1000, m.respawn_s * 1000]) && eq([R.BAL.node.F.total, R.BAL.node.F.per, R.BAL.node.F.every, R.BAL.node.F.regen], [w.capacity, w.batch_units, w.tick_s * 1000, w.respawn_s * 1000]));
}

console.log('Контрольные примеры набора');
{
  const V = {}; T('test_vectors').forEach(v => { V[v.id] = v.expected; });
  const S = R.newState('u', 'T', 'blue', 0);
  let r = R.route('H', 'K', R.BAL.ship[1].spd, S); ok('route_short: H → B → K, 280 единиц на скорости 14 — 20 секунд', eq(r.path, V.route_short.path) && r.ms === V.route_short.time_ms && R.dist('H', 'K', S) === V.route_short.length, r);
  const S2 = R.newState('u', 'T', 'blue', 0), cut = R.MAP.edges.findIndex(e => e[0] === 'B' && e[1] === 'K'), keep = R.MAP.edges[cut]; R.MAP.edges.splice(cut, 1);
  r = R.route('H', 'K', 14, S2); R.MAP.edges.splice(cut, 0, keep); ok('route_detour: в обход через Рудник 420 единиц — 30 секунд', eq(r.path, V.route_detour.path) && r.ms === V.route_detour.time_ms, r);
  const P = R.newState('u', 'T', 'blue', 0); P.b.sawmill = 1; P.b.warehouse = 1; P.w.wood = 0; R.advance(P, V.offline_12h.elapsed_s * 1000);
  ok('offline_12h: лесопилка I за 12 часов отсутствия даёт 960 (считаются 8 часов)', P.w.wood === V.offline_12h.credited, P.w.wood);
  const U = R.newState('u', 'T', 'blue', 0); U.chapter = 9; U.b = { hall: 4, mast: 1, warehouse: 3, shipyard: 4 }; U.ship.tier = 3; U.ship.hp = 1200; U.ship.pilot = 'nika'; U.w = { wood: V.upgrade_34.before[0], metal: V.upgrade_34.before[1], crystal: V.upgrade_34.before[2] };
  const x = R.cmd(U, { type: 'ship.upgrade' }, 1000); R.advance(U, 1000 + V.upgrade_34.time_s * 1000 - 1); const mid = U.ship.tier; R.advance(U, 1000 + V.upgrade_34.time_s * 1000);
  ok('upgrade_34: «Караванщик» → «Броненосец» за 1200/650/80 и 900 секунд, 1500 прочности, трюм 300', x.ok && mid === 3 && U.ship.tier === 4 && eq([U.w.wood, U.w.metal, U.w.crystal], V.upgrade_34.after) && R.BAL.ship[4].hp === V.upgrade_34.target_hp && R.BAL.ship[4].cargo === V.upgrade_34.target_cargo, [x, U.w]);
  ok('склад III вмещает 15 000 / 12 000 / 1 800 (README набора)', eq(R.RES.map(k => R.cap(U, k)), [15000, 12000, 1800]));
  const U0 = R.newState('u', 'T', 'blue', 0); R.advance(U0, 10);
  const done = ['tutorial_final', 'ore_empty', 'duplicate_delivery'], later = Object.keys(V).filter(k => ['route_short', 'route_detour', 'offline_12h', 'upgrade_34'].concat(done).indexOf(k) < 0);
  console.log('  —    в других тестах: tutorial_final и ore_empty (story.test.js), duplicate_delivery (rules.test.js и общее небо)');
  console.log('  —    НЕ проверяются, этих систем в игре ещё нет: ' + later.join(', '));
}

console.log('Сюжет и награды');
{
  const ch = T('chapters'), rw = T('rewards'), bad = ch.filter(c => { const r = rw.find(x => x.id === c.reward_id); return !r || !eq(GD.CHREW[c.chapter], [r.wood, r.metal, r.crystal, r.xp]); });
  ok('награды за главы в снимке — строки chapter_NN_completion таблицы rewards', !bad.length, bad.map(c => c.id));
  ok('главы 1–3 ресурсов и опыта не дают: там действует только экономика обучения', [1, 2, 3].every(n => eq(GD.CHREW[n], [0, 0, 0, 0])));
  const pl = T('player_levels'); ok('уровни профиля: 150, 450, 900 … 183 750 опыта', eq(GD.XP.slice(0, 4), [0, 150, 450, 900]) && GD.XP[49] === 183750 && pl.every(l => GD.XP[l.level - 1] === l.xp_total));
  const S = R.newState('u', 'T', 'blue', 0); S.xp = 449; const a = R.level(S).lv; S.xp = 450; ok('уровень растёт ровно на пороге', a === 2 && R.level(S).lv === 3 && R.level(S).next === 900);
  const cap = T('captains'); ok('капитаны: Ива — после трёх буёв главы 4, Клим — после главы 5, Мира — после главы 10', GD.CAPTAIN.iva.ev === 'three_buoys_accepted' && GD.CAPTAIN.klim.ev === 'chapter_05_complete' && GD.CAPTAIN.mira.ev === 'chapter_10_complete' && cap.length === 6);
  const so = T('season_outcomes'); ok('исходы сезона по числу спасённых портов: 0–2, 3–4, 5–6', eq(so.map(o => [o.min_ports, o.max_ports]).sort(), [[0, 2], [3, 4], [5, 6]]) && eq(GD.OUTCOME.map(o => o.id), ['temp_harbors', 'rebuilding', 'safe_paths']));
  const tg = (n) => { const Q = R.newState('u', 'T', 'blue', 0); Q.ports = GD.PORT.slice(0, n).map(p => p.id); const t = R.tags(Q, 12); return t.s5 ? 'safe_paths' : t.s3 ? 'rebuilding' : 'temp_harbors'; };
  ok('правила выбирают сцену финала по тем же границам', [0, 1, 2, 3, 4, 5, 6].every(n => tg(n) === so.find(o => n >= o.min_ports && n <= o.max_ports).id), [0, 1, 2, 3, 4, 5, 6].map(tg));
  ok('окно буксировки 90 секунд, на порт одна линза и одна лебёдка', GD.SEASON.window === 90 && T('port_stages').filter(s => s.stage === 'B').every(s => s.lens_qty === 1 && s.winch_qty === 1));
  ok('награды, не поместившиеся на склад, идут в почту (settings: economy.overflow_to_mail_rewards)', GD.OVERFLOW_TO_MAIL === true);
}
console.log('\n' + pass + ' проверок пройдено, ' + fail + ' не пройдено');
process.exit(fail ? 1 : 0);
