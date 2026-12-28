/* Эффекты: список из набора SkyCaravan_VFX, листы на месте, а всё, что игра просит показать, в списке есть.
   Как это выглядит, проверяют снимки tests/browser/effects.py.  node tests/fx.test.js */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
let pass = 0, fail = 0; const ok = (n, c, g) => { if (c) pass++; else { fail++; console.log('  FAIL ' + n + (g === undefined ? '' : '  → ' + JSON.stringify(g).slice(0, 300))); } };
const w = {}; new Function('window', fs.readFileSync(path.join(root, 'docs/js/fxl.js'), 'utf8'))(w); new Function('window', fs.readFileSync(path.join(root, 'docs/js/sndl.js'), 'utf8'))(w);
const L = w.KVFL, ids = Object.keys(L), SL = w.KVSL.list, app = fs.readFileSync(path.join(root, 'docs/js/app.js'), 'utf8'), rules = fs.readFileSync(path.join(root, 'docs/js/rules.js'), 'utf8');

ok('в списке 50 эффектов: 38 лицом к камере, 8 на земле, 4 для интерфейса; колец 19', ids.length === 50 && ['b', 'g', 'u'].map(t => ids.filter(i => L[i][0] === t).length).join() === '38,8,4' && ids.filter(i => L[i][2]).length === 19);
ok('у каждого эффекта есть лист, лишних листов нет', ids.every(i => fs.existsSync(path.join(root, 'docs/fx', i + '.webp'))) && fs.readdirSync(path.join(root, 'docs/fx')).length === 50);
ok('частота кадров 10–34 в секунду, размер в метрах есть у всех, кроме интерфейсных', ids.every(i => L[i][1] >= 10 && L[i][1] <= 34 && (L[i][0] === 'u' ? L[i][3] === 0 : L[i][3] >= 1.5 && L[i][3] <= 7)));
ok('звук каждого эффекта есть в наборе звуков', ids.every(i => !L[i][4] || SL[L[i][4]]), ids.filter(i => L[i][4] && !SL[L[i][4]]));

const part = app.slice(app.indexOf('/* ---------- эффекты'), app.indexOf('/* ---------- движения моделей')), used = new Set();   // раздел движений идёт следом, у него своя проверка (tests/anim.test.js)
for (const m of part.matchAll(/'([a-z]+(?:_[a-z]+)+)'/g)) if (L[m[1]] || /^(ui|construction|cannon|impact|boarding|rescue|beacon|recon|storm|rain|map|cruise|takeoff|docking|cargo|forge|carpentry|research|captain|engine|building|ship)_/.test(m[1])) used.add(m[1]);
const miss = [...used].filter(i => !L[i]);
ok('каждый эффект, который просит игра, есть в наборе', used.size >= 22 && !miss.length, miss.length ? miss : used.size);
const evs = [...part.slice(part.indexOf('function evFx'), part.indexOf('function fxState')).matchAll(/t === '([a-z_.]+)'/g)].map(m => m[1]), noEv = evs.filter(k => !rules.includes("'" + k + "'"));
ok('у каждого события с эффектом есть источник в правилах', evs.length >= 28 && !noEv.length, noEv.length ? noEv : evs.length);
const html = fs.readFileSync(path.join(root, 'docs/index.html'), 'utf8');
ok('слои эффектов есть в порту, на карте, на сцене рейса и поверх экрана', ['id="pfx"', 'id="mfx"', 'id="xfx"', 'id="fxui"'].every(x => html.includes(x)));
ok('страница подключает список и движок эффектов раньше игры, офлайн-кэш о них знает', html.indexOf('js/fxl.js') > 0 && html.indexOf('js/fxl.js') < html.indexOf('js/fx.js') && html.indexOf('js/fx.js') < html.indexOf('js/app.js') && /js\/fxl\.js','js\/fx\.js/.test(fs.readFileSync(path.join(root, 'docs/sw.js'), 'utf8')));

console.log(pass + ' проверок пройдено, ' + fail + ' не пройдено'); process.exit(fail ? 1 : 0);
