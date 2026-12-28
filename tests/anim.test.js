/* Движения моделей: библиотека из набора SkyCaravan_Animations (docs/kv3d/anim.json), модели с меняющейся сеткой (docs/kv3d/live),
   и всё, что игра просит проиграть, должно существовать. Портреты вне наборов (shared/art-extra) — на месте и те же, что в списке.
   Как это выглядит, проверяют снимки tests/browser/anim.py.  node tests/anim.test.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..');
let pass = 0, fail = 0; const ok = (n, c, g) => { if (c) pass++; else { fail++; console.log('  FAIL ' + n + (g === undefined ? '' : '  → ' + JSON.stringify(g).slice(0, 400))); } };
const A = JSON.parse(fs.readFileSync(path.join(root, 'docs/kv3d/anim.json'), 'utf8')), C = A.clips, ids = Object.keys(C);
const M = JSON.parse(fs.readFileSync(path.join(root, 'docs/kv3d/models.json'), 'utf8')), app = fs.readFileSync(path.join(root, 'docs/js/app.js'), 'utf8'), rules = fs.readFileSync(path.join(root, 'docs/js/rules.js'), 'utf8');
const BONES = ['Hips', 'Chest', 'Head', 'Thigh_R', 'Shin_R', 'Foot_R', 'Thigh_L', 'Shin_L', 'Foot_L', 'Shoulder_R', 'Forearm_R', 'Hand_R', 'Shoulder_L', 'Forearm_L', 'Hand_L'];
const grp = p => ids.filter(i => i.startsWith(p)).length;

ok('в библиотеке 44 движения: корабль 16, люди 20, здания и механизмы 6, окружение 2', ids.length === 44 && [grp('ship_'), grp('crew_'), grp('env_')].join() === '16,20,2' && ids.length - grp('ship_') - grp('crew_') - grp('env_') === 6, ids.length);
const bad = [];
for (const id of ids) {
  const c = C[id], seen = new Set();
  if (!(c.n >= 2 && c.d > .3 && c.d < 10 && M[c.m])) bad.push(id + ': кадры, длительность или исходная модель');
  for (const [node, kind, v] of c.tr) {
    const st = kind === 'q' ? 4 : 3, key = node + '.' + kind;
    if (!'pqs'.includes(kind) || v.length !== c.n * st) bad.push(id + ': длина дорожки ' + key);
    if (seen.has(key)) bad.push(id + ': дорожка дважды ' + key); seen.add(key);
    if (v.some(x => typeof x !== 'number' || !isFinite(x))) bad.push(id + ': не число в ' + key);
    if (kind === 'q') for (let i = 0; i < v.length; i += 4) if (Math.abs(Math.hypot(v[i], v[i + 1], v[i + 2], v[i + 3]) - 1) > 2e-3) { bad.push(id + ': поворот не единичной длины ' + key); break; }
    if (c.loop) for (let k = 0; k < st; k++) {   // кольцо: последний кадр совпадает с первым (поворот — с точностью до знака)
      const a = v[k], b = v[v.length - st + k], same = Math.abs(a - b) < .03 || (kind === 'q' && Math.abs(a + b) < .03);
      if (!same) { bad.push(id + ': кольцо не замкнуто ' + key); break; }
    }
  }
  for (const e of c.ev || []) if (!(e[0] >= 0 && e[0] <= c.d && typeof e[1] === 'string')) bad.push(id + ': отметка события вне движения');
}
ok('у каждого движения дорожки нужной длины, повороты единичные, кольца замкнуты, отметки событий внутри', !bad.length, bad.slice(0, 6));
const crew = ids.filter(i => i.startsWith('crew_'));
ok('движения людей: есть высота таза исходной фигурки, двигаются только пятнадцать общих костей', crew.every(i => C[i].hips > .3 && C[i].hips < .7 && C[i].tr.every(t => BONES.includes(t[0]) && (t[1] === 'q' || t[0] === 'Hips'))), crew.filter(i => !C[i].hips));
ok('у всех людей в наборе моделей те же пятнадцать костей', Object.keys(M).filter(k => k.startsWith('characters/')).every(k => M[k].b === 15));
const ship = ids.filter(i => i.startsWith('ship_'));
ok('движения кораблей: корпус целиком и винты', ship.every(i => C[i].tr.every(t => ['', 'Propeller', 'PortRotor', 'StarboardRotor'].includes(t[0]))) && ship.every(i => C[i].tr.some(t => t[0] === '')));
ok('движения «всей модели» годятся любой модели: рост и оседание здания, туча, вихрь', ['building_rise', 'building_upgrade_settle', 'shipyard_reveal', 'env_storm_breathe', 'env_cloud_vortex'].every(i => C[i] && C[i].tr.every(t => t[0] === '')));
ok('взлёт начинается, а посадка кончается на 0,75 м ниже обычной высоты — корабль у причала стоит в позе конца посадки', (() => { const y = (id, last) => { const t = C[id].tr.find(x => x[0] === '' && x[1] === 'p')[2]; return last ? t[t.length - 2] : t[1]; }; return y('ship_takeoff', 0) === -.75 && y('ship_landing', 1) === -.75 && y('ship_takeoff', 1) === 0 && y('ship_landing', 0) === 0; })());

/* модели с меняющейся сеткой */
const live = Object.keys(M).filter(k => k.startsWith('live/'));
ok('четыре модели с меняющейся сеткой: флаги, фонтан, дерево, водопад — файлы на месте, движение названо', live.sort().join() === 'live/fountain,live/tree_deciduous,live/waterfall,live/wind_flags' && live.every(k => M[k].c && M[k].c.length === 1 && /^env_/.test(M[k].c[0]) && fs.readFileSync(path.join(root, 'docs/kv3d', k + '.glb')).slice(0, 4).toString() === 'glTF' && M['decor/' + k.slice(5)]), live);
ok('в папке live нет лишних файлов', fs.readdirSync(path.join(root, 'docs/kv3d/live')).sort().join() === 'fountain.glb,tree_deciduous.glb,waterfall.glb,wind_flags.glb');

/* что просит игра */
const part = app.slice(app.indexOf('/* ---------- движения моделей'), app.indexOf('/* ---------- аккаунты')), own = new Set(Object.keys(M).flatMap(k => M[k].c || []));
const asked = new Set([...app.matchAll(/'((?:ship|crew|env|building|shipyard|windmill|generator)_[a-z_]+)'/g)].map(m => m[1]).filter(x => C[x] || own.has(x) || /^(ship_(takeoff|landing|hover|bank|accelerate|brake|tow|cannon|docking)|crew_|env_|building_)/.test(x)));
const lost = [...asked].filter(x => !C[x] && !own.has(x) && !fs.existsSync(path.join(root, 'docs/snd', x + '.mp3')) && !fs.existsSync(path.join(root, 'docs/fx', x + '.webp')));
ok('каждое движение, которое просит игра, есть в библиотеке или у самой модели', asked.size >= 18 && !lost.length, lost.length ? lost : asked.size);
const used = [...asked].filter(x => C[x]);
ok('в игре занято не меньше 18 движений библиотеки', used.length >= 18, used.length);
const bcl = /const BCL = (\{[^}]+\})/.exec(app), BCL = bcl ? new Function('return ' + bcl[1])() : {}, B3 = new Function('return ' + /const B3 = (\{[^}]+\})/.exec(app)[1])();
ok('здания с механизмом: движение есть у модели каждого из пяти уровней', Object.keys(BCL).length === 4 && Object.keys(BCL).every(k => [1, 2, 3, 4, 5].every(l => (M['buildings/' + (B3[k] || k) + '_t' + l].c || []).includes(BCL[k]))), BCL);
const deco = [...part.matchAll(/\[[012], '[a-z0-9]+', '([a-z_]+\/[a-z_]+)', \[[-\d., ]+\], -?\d+, [\d.]+(?:, '([a-z_]+)')?\]/g)];
ok('убранство порта: модели есть, движение каждой — её собственное', deco.length >= 8 && deco.every(m => M[m[1]] && (!m[2] || (M[m[1]].c || []).includes(m[2]))), deco.map(m => m[1]));
const evs = [...part.slice(part.indexOf('function evAnim'), part.indexOf('function clipEv')).matchAll(/t === '([a-z_.]+)'/g)].map(m => m[1]), noEv = evs.filter(k => !rules.includes("'" + k + "'"));
ok('у каждого события с движением есть источник в правилах', evs.length >= 10 && !noEv.length, noEv.length ? noEv : evs.length);
ok('игра без 3D о движениях не вспоминает: все вызовы идут через проверку G3', /function evAnim\(e\) \{[^\n]*\n\s*if \(!G3\) return;/.test(part) && /function anq\([^)]*\) \{ if \(G3\)/.test(part));
const sw = fs.readFileSync(path.join(root, 'docs/sw.js'), 'utf8');
ok('офлайн-кэш знает о библиотеке движений', sw.includes("'kv3d/anim.json'"));

/* портреты */
const cap = new Function('return ' + /const CAP = (\{[\s\S]*?\n\});/.exec(app)[1])(), noImg = Object.keys(cap).filter(k => !cap[k].img || !fs.existsSync(path.join(root, 'docs/kv', cap[k].img + '.webp')));
ok('у каждого, кто говорит в сюжете, есть портрет, и все портреты рисованные (папка kv/cap)', !noImg.length && Object.keys(cap).length === 10 && Object.keys(cap).every(k => /^cap\//.test(cap[k].img)), noImg);
const ext = JSON.parse(fs.readFileSync(path.join(root, 'shared/art-extra/list.json'), 'utf8')).items;
ok('картинки вне наборов: исходники те же, что в списке, в игре лежат готовые', ext.length === 4 && ext.every(it => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'shared/art-extra', it.file))).digest('hex') === it.sha256 && fs.existsSync(path.join(root, 'docs/kv', it.to + '.webp'))));
ok('снимков 3D-фигурок вместо портретов больше нет', !fs.existsSync(path.join(root, 'docs/kv/x/cap')) && !app.includes('x/cap/'));

console.log(pass + ' проверок пройдено, ' + fail + ' не пройдено'); process.exit(fail ? 1 : 0);
