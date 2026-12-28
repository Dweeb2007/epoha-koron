/* Звук: список из набора SkyCaravan_Audio, файлы на месте, а всё, что игра просит сыграть, в списке есть.
   Как это звучит, здесь не проверяется — только то, что названия и события сходятся.  node tests/sound.test.js */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
let pass = 0, fail = 0; const ok = (n, c, g) => { if (c) pass++; else { fail++; console.log('  FAIL ' + n + (g === undefined ? '' : '  → ' + JSON.stringify(g).slice(0, 300))); } };
const win = {}; new Function('window', fs.readFileSync(path.join(root, 'docs/js/sndl.js'), 'utf8'))(win);
const D = win.KVSL, L = D.list, ids = Object.keys(L), app = fs.readFileSync(path.join(root, 'docs/js/app.js'), 'utf8'), rules = fs.readFileSync(path.join(root, 'docs/js/rules.js'), 'utf8');

ok('в списке 122 звука: 120 из набора (24 музыки, 20 фонов, 56 эффектов, 20 сигналов интерфейса) и два своих гудка', ids.length === 122 && ['m', 'a', 's', 'u'].map(t => ids.filter(i => L[i][0] === t).length).join() === '24,20,58,20' && !!L.ship_horn_long && !!L.ship_horn_short, ids.length);
const extra = JSON.parse(fs.readFileSync(path.join(root, 'shared/audio-extra/list.json'), 'utf8'));
ok('свои звуки: исходные файлы лежат в shared/audio-extra и сходятся со своим списком', extra.length === 2 && extra.every(e => require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root, 'shared/audio-extra', e.file))).digest('hex') === e.sha256 && L[e.id] && L[e.id][2] === e.volume_db), extra.map(e => e.id));
ok('гудки: длинный 2,5 с, короткий 0,6 с', L.ship_horn_long[1] === 120000 && L.ship_horn_short[1] === 28800);
ok('колец 42: вся музыка, кроме двух заставок, и все фоны', ids.filter(i => L[i][3]).length === 42 && ids.filter(i => L[i][0] === 'm' && !L[i][3]).sort().join() === 'battle_defeat,battle_victory');
ok('у каждого звука есть файл, лишних файлов нет', ids.every(i => fs.existsSync(path.join(root, 'docs/snd', i + '.mp3'))) && fs.readdirSync(path.join(root, 'docs/snd')).filter(f => f !== 'kv-cal.mp3').length === 122);
ok('калибровочный щелчок на месте', fs.existsSync(path.join(root, 'docs/snd/kv-cal.mp3')) && D.cal > 0 && D.pad > 0 && D.sr === 48000);
ok('длины правдоподобны: эффекты до 4 с, фоны около 15 с, музыка 20–50 с', ids.every(i => { const s = L[i][1] / D.sr, t = L[i][0]; return t === 'm' ? s >= 20 && s <= 50 : t === 'a' ? s > 14 && s < 16 : s > 0.05 && s <= 4; }), ids.filter(i => L[i][0] !== 'm' && L[i][0] !== 'a' && L[i][1] / D.sr > 4));

// всё, что игра называет по имени, есть в списке
const fw = {}; new Function('window', fs.readFileSync(path.join(root, 'docs/js/fxl.js'), 'utf8'))(fw); const FXL = fw.KVFL;   // названия эффектов похожи на названия звуков — их не считаем
ok('названия звуков и эффектов не пересекаются', !ids.some(i => FXL[i]));
const ANIM = JSON.parse(fs.readFileSync(path.join(root, 'docs/kv3d/anim.json'), 'utf8')).clips;   // и названия движений кораблей (ship_hover, ship_tow…): что есть только среди движений — не звук
const used = new Set(); for (const m of app.matchAll(/'((?:menu|city|world|battle|event|ui|ship|build|amb)_[a-z_]+)'/g)) if (!FXL[m[1]] && !(ANIM[m[1]] && !L[m[1]])) used.add(m[1]);
const miss = [...used].filter(i => !L[i]);
ok('каждый звук, который просит игра, есть в наборе', used.size >= 45 && !miss.length, miss);
ok('глава «Шесть гудков» играет оба гудка', used.has('ship_horn_long') && used.has('ship_horn_short') && /'port\.ready': 'ship_horn_long'/.test(app) && /function hornRoll/.test(app));
ok('музыка сцен — музыкальные дорожки, фон — дорожки окружения', ['menu_dawn', 'menu_starlight', 'city_morning', 'city_market', 'city_evening', 'city_workshop', 'world_clouds', 'world_frontier', 'world_frost', 'world_golden', 'event_rescue', 'event_storm', 'event_evacuation', 'event_lower', 'event_trade', 'event_final', 'battle_corsairs', 'battle_alliance', 'battle_beacon'].every(i => used.has(i) && L[i][0] === 'm' && L[i][3]) && ['amb_port_day', 'amb_port_night', 'amb_cloudsea', 'amb_storm', 'amb_high_altitude', 'amb_lighthouse', 'amb_market'].every(i => used.has(i) && L[i][0] === 'a'));

// события правил, на которые назначен звук, правила действительно выдают
const evs = app.slice(app.indexOf('const EVS = {'), app.indexOf('function evSnd')), keys = [...evs.matchAll(/'([a-z_.]+)':\s*'/g)].map(m => m[1]);
const noEv = keys.concat(['trip.arrived', 'build.done', 'mine.loaded', 'story.work.started', 'story.step']).filter(k => !rules.includes("'" + k + "'"));
ok('у каждого озвученного события есть источник в правилах', keys.length >= 25 && !noEv.length, noEv);
ok('страница подключает список и движок звука раньше игры, а офлайн-кэш о них знает', (h => h.indexOf('js/sndl.js') > 0 && h.indexOf('js/sndl.js') < h.indexOf('js/snd.js') && h.indexOf('js/snd.js') < h.indexOf('js/app.js'))(fs.readFileSync(path.join(root, 'docs/index.html'), 'utf8')) && /js\/sndl\.js','js\/snd\.js/.test(fs.readFileSync(path.join(root, 'docs/sw.js'), 'utf8')));

// GitHub Pages не отдаёт файлы и папки, чьё имя начинается с подчёркивания или точки: так потерялся калибровочный щелчок в 0.6
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (/^[_.]/.test(e.name) ? [path.join(d, e.name)] : []).concat(e.isDirectory() ? walk(path.join(d, e.name)) : []));
const hidden = walk(path.join(root, 'docs')).map(p => path.relative(root, p));
ok('в docs нет файлов и папок с именем на «_» или «.» — сайт их не отдаст', !hidden.length, hidden);

console.log(pass + ' проверок пройдено, ' + fail + ' не пройдено'); process.exit(fail ? 1 : 0);
