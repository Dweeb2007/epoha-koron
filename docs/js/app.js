/* «Небесный караван» — экран игры (этап М1): вход, облачное сохранение, порт, карта, рейс к «Кромке», сюжет глав 1–3.
   Правила и числа живут в rules.js (KVR); здесь только показ и нажатия. Любое действие игрока — команда act(type, args). */
(() => {
'use strict';
const R = KVR, $ = id => document.getElementById(id);
// Защищённый сервер — основной. Прежний мир только по ?legacy=1, отдельно.
const AUTHORITY = new URLSearchParams(location.search).get('legacy') !== '1';
const VER = AUTHORITY ? '0.42.1 · Совместные осады' : '0.8 · прежний мир';
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ROM = ['—', 'I', 'II', 'III', 'IV', 'V',...Array.from({length:20},(_,i)=>String(i+6))];
let OFF = 0, serverClock = 0, serverPerf = 0; const now = () => AUTHORITY && serverClock ? serverClock + Math.max(0,performance.now()-serverPerf) : Date.now() + OFF;
const fmt = s => { s = Math.max(0, Math.ceil(s)); return s >= 3600 ? Math.floor(s / 3600) + ' ч ' + Math.floor(s % 3600 / 60) + ' мин' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const dur = s => s >= 3600 ? +(s / 3600).toFixed(1) + ' ч' : s >= 60 ? (s % 60 ? fmt(s) + ' мин' : s / 60 + ' мин') : Math.round(s) + ' с';
const nf = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f');
const I = (n, c) => `<img src="kv/${n}.webp" alt="" draggable="false"${c ? ` class="${c}"` : ''}>`;
const LOCK = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="#fff" d="M7 10V8a5 5 0 0 1 10 0v2h1.5v10h-13V10zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';
const NEED = { wood: 'нужна лесопилка', metal: 'нужен карьер или рейс к Руднику', crystal: 'нужна шахта кристаллов' };
const RI = { wood: 'ui/resource_wood', metal: 'ui/resource_metal', crystal: 'ui/resource_crystal' }, RN = { wood: 'Древесина', metal: 'Металл', crystal: 'Кристаллы' };

/* ---------- справочники ---------- */
const B = {
  sawmill: { n: 'Лесопилка', img: () => 'b/sawmill', d: 'Даёт древесину каждый час, даже когда вас нет в игре (не больше 8 часов за раз).' },
  farm: { n: 'Ферма', img: () => 'b/farm' }, windmill: { n: 'Мельница', img: () => 'b/windmill' },
  quarry: { n: 'Карьер', img: () => 'b/stone_quarry', d: 'Даёт металл каждый час.' },
  mast: { n: 'Радиомачта', img: () => 'b/watchtower', d: 'Слушает небо и держит связь с другими портами.' },
  tower: { n: 'Сторожевая башня', img: () => 'b/watchtower' },
  warehouse: { n: 'Склад', img: () => 'b/warehouse', d: 'Хранит древесину, металл и кристаллы. Всё, что не поместилось, пропадает.' },
  academy: { n: 'Академия', img: () => 'b/academy' },
  hall: { n: AUTHORITY?'Дворец':'Зал порта', img: l => 'b/town_hall_' + Math.max(1, Math.min(5, l)), d: 'Главное здание города. Оно определяет максимальный уровень остальных построек. Для нового уровня нужны склад и верфь текущего уровня.' },
  generator: { n: 'Генератор', img: () => 'b/aether_generator' },
  mine: { n: 'Шахта кристаллов', img: () => 'b/crystal_mine', d: 'Даёт кристаллы каждый час.' },
  infirmary: { n: 'Лазарет', img: () => 'b/infirmary' }, market: { n: 'Рынок', img: () => 'b/market' }, alliance: { n: 'Дом альянса', img: () => 'b/alliance_hall' },
  command: { n: 'Штаб флота', img: () => 'b/fleet_command' }, workshop: { n: 'Мастерская', img: () => 'b/repair_workshop', d: 'Делает детали для рейсов: линзы, лебёдки, редукторы, топливо. Одна работа идёт, до четырёх ждут в очереди.' },
  tavern: { n: 'Таверна капитанов', img: () => 'b/captain_tavern' }, post: { n: 'Почта', img: () => 'b/post_office' },
  shipyard: { n: 'Верфь', img: l => 'b/shipyard_' + Math.max(1, Math.min(5, l)), d: 'Улучшает корабль. Один стапель — одна работа.' }
};
const PLOT = { P01: [480, 290], P02: [680, 290], P03: [880, 290], P04: [1080, 290], P05: [180, 430], P06: [380, 430], P07: [580, 430], P08: [780, 430], P09: [980, 430], P10: [1180, 430],
  P11: [260, 570], P12: [460, 570], P13: [660, 570], P14: [860, 570], P15: [1060, 570], P16: [420, 710], P17: [670, 710], P18: [920, 710], Radio: [1222, 612] };
/* 3D: кадр 1536×1024 ↔ метры сцены (набор моделей: наклон камеры 35°, 32 точки на метр, центр земли в точке 720, 500) */
const SIN35 = Math.sin(35 * Math.PI / 180), COS35 = Math.cos(35 * Math.PI / 180), ZPX = 32 * SIN35, YPX = 32 * COS35;
const p2w = (px, py) => [(px - 720) / 32, 0, (py - 500) / ZPX], mp2w = (px, py) => [(px - 768) / 32, 0, (py - 512) / ZPX];
const BS = 1.3, PS = 1.2;   // здания и люди чуть крупнее, чем в наборе: на телефоне иначе мелко
const B3 = { hall: 'town_hall', quarry: 'stone_quarry', mine: 'crystal_mine', generator: 'aether_generator', alliance: 'alliance_hall', command: 'fleet_command', workshop: 'repair_workshop', tavern: 'captain_tavern', post: 'post_office', tower: 'watchtower' };
const crowns=()=>AUTHORITY&&!!window.Crown36&&!!window.Air36;
const onLand=()=>crowns()&&view==='port'&&$('mission').hidden;
function connect36(){
 if(!crowns()||!S)return;
 const account=SESS?.id;Air36.init(account,now);
 if(!account)return;
 sbRest('POST','rpc/world35',{payload:{op:'view',delta:1}}).then(snapshot=>{
   if(account===SESS?.id&&S&&!$('earth35')?.open&&snapshot?.now){Air36.remember(snapshot);Crown36.dirty()}
 }).catch(()=>{ /* Reopen the saved visual style offline. */ });
}
let G3 = false, M3D = null;   // G3 — сцены рисует 3D-движок (js/g3d.js); иначе запасной рисованный вид
const CAP = {
  nika: { n: 'Ника Вейл', r: 'Штурман', img: 'cap/nika', how: '' },
  tikhon: { n: 'Тихон Лис', r: 'Судовой врач', img: 'cap/tikhon', how: 'Придёт, когда вы высадите шестерых с «Кромки».' },
  bram: { n: 'Брам Рук', r: 'Буксирщик', img: 'cap/bram', how: 'Придёт, когда двигатель встанет на радиомачту.' },
  iva: { n: 'Ива Рен', r: 'Механик', img: 'cap/iva', how: 'Появится в главе 4 «Два рассвета».' },
  mira: { n: 'Мира', r: 'Радистка', img: 'cap/mira' }, leya: { n: 'Лея', r: 'Пассажирка «Кромки»', img: 'cap/lea' },
  klim: { n: 'Клим', r: 'Вожак Резчиков', img: 'cap/klim' }, maren: { n: 'Ирма Марен', r: 'Адмирал', img: 'cap/maren' }, yara: { n: 'Яра', r: 'Председательница «Меридиана»', img: 'cap/yara' },
  baker: { n: 'Старший пекарь', r: '', img: 'cap/baker' }
};
const SCH = {
  blue: { n: 'Синие верфи', em: 'em/blue_wings', p: 'Кран с запасным плечом', d: 'двигатель поднимается на борт одним действием.' },
  green: { n: 'Сады ветра', em: 'em/green_leaf', p: 'Парусная сеть', d: 'два пассажира за одно действие.' },
  red: { n: 'Алый берег', em: 'em/red_eagle', p: 'Страховочная цепь', d: 'Брам закрепляет станцию, ветер не уводит трап.' },
  amber: { n: 'Янтарные острова', em: 'em/gold_sun', p: 'Посадочные огни', d: 'огни показывают трос в тумане.' }
};
const MAIL = {
  bram: { from: 'Брам Рук, станция «Кромка»', t: 'Посылка для «Кромки»', ic: 'x/item/postal_letter', pic: ['x/item/spare_engine'], body: 'Капитан!\n\nВетер крепчает, станцию бьёт о причальные цепи. Наш двигатель встал. Запасной уже у вас на борту — ящик с моим именем.\n\nДовезите его до «Кромки» как можно скорее. Путь лежит через сигнальный буй. На станции шестеро пассажиров, я при буксире.\n\nБрам Рук, буксирщик' },
  leya: { from: 'Лея, пассажирка «Кромки»', t: 'Обратный билет', ic: 'x/item/glass_ticket_left', pic: ['x/item/glass_ticket_left', 'x/item/glass_ticket_right'], body: 'Билет из синего стекла, две половинки. На одной выбито «Кромка — Столица», на другой — «Обратно».\n\n«Вы же почту возите? Тогда найдите, пожалуйста, куда её теперь отправлять».' },
  bram2: { from: 'Брам Рук', t: 'Двигатель на тросе', ic: 'x/item/spare_engine', pic: ['x/item/spare_engine'], body: 'Капитан, шестерых вы вывезли — спасибо.\n\nСтанцию я не удержал: она ушла в облака. Но двигатель цел, висит на страховочном тросе там, где стояла «Кромка». Заберите его. Вашей радиомачте он нужнее, чем пустому небу.\n\nБрам' },
  nika: { from: 'Ника Вейл, штурман', t: 'Пустые причалы', ic: 'x/item/telescope', pic: ['x/item/telescope'], body: 'Капитан, верфь работает — корабль готов к разведке.\n\nУ сигнального буя стоят причалы, к которым всегда приходили столичные рейсы. Отправьте меня посмотреть, что там сейчас.\n\nНика' },
  helper: { from: 'Общее небо', t: 'Двигатель доставили', ic: 'ui/action_rally', pic: ['x/item/spare_engine'], body: S => 'Капитан ' + (S.run.helper || '') + ' подобрал двигатель с троса у «Кромки» и привёз его в ваш порт.\n\nТеперь двигатель можно ставить на радиомачту.' },
  owed: { from: 'Почта Тихой Гавани', t: 'Награда ждёт на почте', ic: 'ui/item_chest', body: S => S.owed.some(x => x > 0)
    ? 'Склад был полон, и часть награды осталась на почте:\n' + R.RES.map((r, i) => S.owed[i] ? RN[r] + ' — ' + nf(S.owed[i]) : '').filter(Boolean).join('\n') + '\n\nЗаберите, когда на складе появится место. Награда не сгорает.'
    : 'Здесь хранится награда, которая не поместилась на склад. Сейчас всё получено.' },
  mira2: { from: 'Запись четырёх приёмников', t: 'Голос в эфире. Часть вторая', ic: 'x/item/radio_receiver', pic: ['x/item/radio_receiver'], body: 'Паузы совмещены. Запись слышна дальше восьмой секунды.\n\n«…Но сначала возьмите города на буксир. Мы нашли звёзды за фронтом. Оставьте нам один обратный рейс».\n\nАурия видна в просвете за тучами. У столицы кончилось топливо.' },
  mira: { from: 'Запись приёмника', t: 'Голос в эфире. Часть первая', ic: 'x/item/radio_receiver', pic: ['x/item/radio_receiver', 'x/item/clock_0317'], body: 'Третий день тишины. Часы на причалах стоят: 03:17.\n\n«Мы живы. Если хотите нас найти, погасите свои маяки…»\n\nСигнал повторяется по кругу. Остальное пока не разобрать.' }
};
const KS = R.STORY, GD = R.GD, IT = R.ITEM, CHT = R.CHAPTERS, CHPIC = KS.LAST;   // названия глав — из правил; иллюстрации всех 21 главы лежат в kv/x/story
const chImg = n => 'x/story/ch' + (n < 10 ? '0' : '') + n;
/* сюжетные сцены: показываются по порядку, когда условие выполнено и сцена ещё не видена (S.seen) */
const SC = [
  ['intro', () => true, [['#', 'Глава 1\nПосылка для «Кромки»'], ['nika', 'Ника Вейл, штурман. Добро пожаловать в Тихую Гавань, капитан! Назначьте меня на рейс — и разберём почту: там письмо с пометкой «срочно».']]],
  ['adrift', S => S.run.docked, [['nika', 'Причалили… Стойте, цепи лопаются! Станцию сорвало с якорей!'], ['bram', 'Двигатель уже не поможет — снимайте людей! Я удержу станцию буксиром, сколько смогу.'], ['nika', 'Ящик с двигателем занял все шесть мест. Повесим его на страховочный трос — и берём людей.']]],
  ['six', S => S.chapter >= 2, [['bram', 'Все шестеро у вас? Летите! Двигатель на тросе не пропадёт.'], ['#', 'Глава 2\nОбратный билет']]],
  ['homefull', S => S.chapter >= 2 && S.ship.at === 'H' && !S.ship.trip, [['nika', 'Мы дома. Но причал разбит бурей — людям не сойти. Сначала чиним причал.']]],
  ['landed', S => S.run.rescued === 6, [['tikhon', 'Тихон Лис, судовой врач. Записал всех по именам: Лея, Савва Грач, Марта Белл, Ян и Ота Керн, Глеб Тарр. Шестеро, все живы. Я остаюсь с вашим экипажем.'], ['leya', 'У меня билет из синего стекла. Одна половинка — туда, вторая — обратно. Вы же почту возите? Тогда найдите, пожалуйста, куда её теперь отправлять.'], ['', 'Докеры снимают расписание. В подзорную трубу виден столичный причал — пустой. А маяк всё светит там, где стоял город.'], ['nika', 'Из ящиков с «Кромки» вышло 120 древесины. На склад хватит.'], ['#', 'Глава 3\nТри дня тишины']]],
  ['wh', S => (S.b.warehouse | 0) >= 1, [['nika', S => S.run.engine === 'tethered' ? 'Склад готов. И письмо от Брама: двигатель так и висит на тросе. Слетаем за ним.' : 'Склад готов. Двигатель уже у нас — ставим его на радиомачту.']]],
  ['engine', S => S.run.engine === 'port' || S.run.engine === 'installed', [['nika', 'Двигатель в порту. Поставим его на радиомачту — пусть слушает небо.']]],
  ['mast', S => S.run.engine === 'installed', [['bram', 'Мачта гудит! Станцию я не удержал, зато сам добрался. Принимайте в экипаж, капитан.'], ['nika', 'Теперь верфь. Без неё дальше буя не уйти.']]],
  ['yard', S => (S.b.shipyard | 0) >= 1, [['nika', 'Верфь на ходу. У буя стояли причалы столичных рейсов — отправьте меня взглянуть.']]],
  ['clocks', S => S.fl.clocks, [['nika', 'Причалы пусты. Ни кораблей, ни людей. И все часы стоят на 03:17. Включайте приёмник, капитан.']]],
  ['mira', S => S.fl.mira, [['', 'Третий день тишины. Приёмник оживает.'], ['mira', '«Мы живы. Если хотите нас найти, погасите свои маяки…»'], ['', 'Сигнал повторяется по кругу.'], ['leya', 'Это мама. Это её голос.']]]
];
const ERR = { NO_ACCESS: 'Нет доступа.', BAD_STATE: 'Сейчас это сделать нельзя.', CARGO_FULL: 'На борту нет свободных мест.', QUEUE_BUSY: 'Очередь занята — дождитесь конца работ.', NOT_ENOUGH: 'Не хватает ресурсов.', STALE_REV: 'Данные устарели, повторите.', TARGET_HIDDEN: 'Цель скрыта.', WINDOW_CLOSED: 'Сюда сейчас лететь незачем.' };
const WHY = { later: 'Здание заработает в одном из следующих обновлений.', restore: 'Сначала запустите верфь.', max: 'Это наивысший уровень.', story: 'Сначала высадите людей с «Кромки».', shipyard: 'Сначала запустите верфь: до этого в порту идут только срочные работы.', busy: 'Строитель занят другой работой.', slip: 'Стапель верфи занят.', res: 'Не хватает ресурсов.' };
const why = x => x.why === 'chapter' ? 'Доступно с главы '+x.need+'.' : x.why === 'hall' ? 'Нужен зал порта уровня ' + ROM[x.need] + '.' : x.why === 'hallreq' ? 'Нужны склад и верфь уровня ' + ROM[x.need] + '.' : WHY[x.why] || '';
const OBJI = { nika: 'ui/action_captain', ticket: 'x/item/glass_ticket_left', letter: 'x/item/postal_letter', fly: 'ui/item_compass', tether: 'x/item/spare_engine', board: 'ui/action_alliance', home: 'ui/action_home', pier: 'ui/item_hammer', land: 'ui/action_alliance', wh: 'ui/item_hammer', engine: 'x/item/spare_engine', mast: 'ui/map_beacon_icon', yard: 'ui/action_fleet', scout: 'x/item/telescope', radio: 'x/item/radio_receiver' };

const stepIc = s => s.ic || (s.k === 'build' ? 'ui/item_hammer' : s.k === 'craft' ? IT[s.item].ic : s.k === 'home' ? 'ui/action_home' : s.k === 'go' ? 'ui/item_compass' : s.k === 'pay' ? 'ui/item_chest' : s.k === 'pick' ? 'ui/action_alliance' : s.fight ? 'ui/stat_attack' : s.hold ? 'ui/stat_armor' : 'ui/action_quests');
const objIc = x => x.step ? stepIc(x.step) : OBJI[x.id] || 'ui/action_quests';
/* ---------- состояние экрана ---------- */
let SESS = null, S = null, EPO = null, started = false, view = 'port', sel = null, sheetFn = null, story = null;
let MS = { found: false, hook: false, until: 0 }, siteMap = false;   // siteMap — игрок у места сюжета, но смотрит карту
const atSite = () => !!S && R.isSlot(S.ship.at) && !S.ship.trip;
const toastBox = $('toasts');
function toast(t, bad) { if (bad) sfx('ui_error'); const e = document.createElement('div'); e.className = 'toast' + (bad ? ' bad' : ''); e.textContent = t; toastBox.appendChild(e); while (toastBox.children.length > 3) toastBox.firstChild.remove(); setTimeout(() => e.remove(), 2600); }

/* ---------- звук (docs/js/snd.js; набор SkyCaravan_Audio). Только сопровождение: правила от него не зависят ---------- */
const SOK = !!(window.SND && SND.ok);
let clickT = 0, unreadWas = -1, sndMenu = null, objWas = '';
function sfx(id, o) { if (!SOK) return; if (clickT) { clearTimeout(clickT); clickT = 0; } SND.play(id, o); }   // свой звук действия заменяет общий щелчок кнопки
document.addEventListener('click', e => { if (SOK && !clickT && e.target.closest && e.target.closest('button,.btn,[data-a],[data-m],[data-open],[data-node]')) clickT = setTimeout(() => { clickT = 0; SND.play('ui_click', { vol: .7 }); }, 0); }, true);
/* Музыка и фон места сюжета: по тому, что там сейчас происходит, иначе — тема сезона. */
function siteSnd(sv) {
  const s = sv && sv.step, n = S.chapter, here = !!s && s.at === S.ship.at, fx = here ? s.fx || '' : '';
  if (here && s.k === 'ports' && s.mode === 'tow') return ['event_evacuation', 'amb_storm'];
  if (fx === 'storm') return ['event_storm', 'amb_storm'];
  if (here && (s.fight || fx === 'raiders' || fx === 'klim')) return [fx === 'allies' ? 'battle_alliance' : 'battle_corsairs', 'amb_high_altitude'];
  if (here && s.hold) return [fx === 'tug' ? 'event_evacuation' : 'battle_beacon', 'amb_lighthouse'];
  return [n >= 19 ? 'event_final' : n >= 16 ? 'event_trade' : n >= 13 ? 'event_lower' : n >= 10 ? 'event_storm' : 'world_frontier', n >= 16 && n <= 18 ? 'amb_market' : 'amb_high_altitude'];
}
// Refresh only the mix, independent of UI redraws and network polling.
const mixes29={
 raids:['battle_boss','amb_volcano'],arena:['battle_beacon','amb_lighthouse'],
 front:['battle_alliance','amb_high_altitude'],wars:['battle_alliance','amb_high_altitude'],
 trade:['event_trade','amb_market'],smith:['city_workshop','amb_shipyard'],
 festival:['event_festival','amb_garden'],season:['event_new_season','amb_high_altitude']
};
function sndScene() {
  if(!SOK||document.hidden)return;
  const climate=onLand()||$('earth35')?.open?window.Air36?.audio()||{}:window.Sky28?.climate?.()||{},n=S?.chapter;
  let m,a,eng=null,weather=null;
  if(!started||!S){
    const h=new Date().getHours();m=h>=19||h<6?'menu_starlight':'menu_dawn';
  }else if(!$('atlas').hidden){
    const stage=$('atlasStage4'),mode=stage.hidden?'':stage.dataset.audioScene;
    const combat=$('wing8')&&!$('wing8').hidden;
    [m,a]=combat?['battle_alliance','amb_high_altitude']:mixes29[mode]||['world_frontier','amb_cloudsea'];
    if(!mode||combat)weather=climate.weather;
  }else if(!$('mission').hidden){
    const site=!AS&&atSite()&&!siteMap;
    [m,a]=site?siteSnd(R.story(S)):['event_rescue','amb_storm'];
  }else if(view==='map'){
    m=n>=16?'world_golden':n>=13?'world_frost':n>=10?'world_frontier':'world_clouds';
    a='amb_cloudsea';weather=climate.weather;
    if(S.ship.trip)eng=S.ship.tier>=4?'ship_engine_heavy':'ship_engine_cruise';
  }else{
    m=climate.night||climate.dusk?'city_evening':S.cj||S.job||S.job2?'city_workshop':climate.morning?'city_morning':'city_market';
    a=climate.night?'amb_port_night':'amb_port_day';weather=climate.weather;
  }
  const key=[m,a,eng,weather].join('/');
  if(key!==sndScene.key||Date.now()-sndScene.checked>15000){
    sndScene.key=key;sndScene.checked=Date.now();
    SND.music(m);SND.amb(a,weather?.43:.8);SND.loop('eng',eng,.45);SND.loop('weather',weather,weather==='amb_storm'?.55:.7);
  }
  if (n === 11 && !sndScene.horns && SND.stat().state === 'running') { sndScene.horns = 1; SND.preload(['ship_horn_long', 'ship_horn_short']); }   // гудки главы 11 — заранее, чтобы перекличка шла без задержки
}
if(SOK){
  setInterval(()=>{if(started&&!document.hidden)sndScene()},450);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){sndScene.key=null;sndScene()}});
  const cues={
    move:'ship_takeoff',return:'battle_retreat',capture:'battle_capture_start',capture_leave:'battle_retreat',
    repair:'battle_repair',fortify:'build_stone',maneuver:'ship_steer',unload:'ship_cargo_unload',
    gather:'ship_cargo_load',fleet_build:'build_ship',fleet_upgrade:'build_upgrade_ship',
    rally_create:'battle_command',rally_launch:'battle_command',rally_join:'ship_dock',
    trade_accept:'ui_gold',trade_offer:'ui_slot',alliance_join:'ui_friend',captain_hire:'ui_level',
    goal_claim:'ui_reward',login_claim:'ui_reward',front_claim:'ui_reward',wing_form:'battle_command'
  };
  window.addEventListener('sky-command29',({detail:{action,args,result}})=>{
    if(document.hidden||!started)return;
    if(!result.ok)return sfx('ui_error');
    if(action==='wing_power')return sfx(args.power==='shield'?'battle_shield_activate':'ship_boost');
    if(args.op==='claim'||result.prize)return sfx('ui_reward');
    if(['attack','attack_player','siege','arena_attack','front_attack','rally_strike'].includes(action)||action==='raid'&&Number.isFinite(result.damage)){
      sfx(action==='siege'?'battle_cannon_heavy':'battle_cannon_double',{vol:.72});
      sfx(result.cleared?'battle_explosion_large':result.damage?'battle_hit_metal':'battle_hit_shield',{delay:.31,vol:.65});
      if(result.cleared)SND.sting('battle_victory');
    }else if(cues[action])sfx(cues[action]);
  });
}
const EVS = {
  'trip.started': 'ship_takeoff', 'dock.repair.started': 'build_hammer', 'dock.repaired': 'build_complete', 'build.started': 'build_place',
  'radio.install.started': 'build_metal', 'radio.installed': 'ship_aether_charge', 'shipyard.restore.started': 'build_saw', 'shipyard.restored': 'build_ship',
  'ship.upgrade.started': 'build_metal', 'ship.upgraded': 'build_upgrade_ship', 'run.tethered': 'ship_rope_attach', 'run.boarded': 'ui_slot', 'run.landed': 'ship_cargo_unload',
  'engine.delivered': 'ship_cargo_unload', 'cargo.unloaded': 'ship_cargo_unload', 'scout.arrived': 'ui_quest', 'radio.message': 'ui_chat', 'craft.started': 'build_metal', 'craft.done': 'build_research_done',
  'item.granted': 'ui_reward', 'chapter.reward': 'ui_level', 'mail.claimed': 'ui_gold', 'port.ready': 'ship_horn_long', 'port.tow.started': 'ship_winch', 'port.saved': 'battle_capture_complete',
  'story.pick': 'ui_confirm', 'crew.assigned': 'ui_confirm', 'station.adrift': 'battle_alarm'
};
/* Глава 11, «Над портами шесть гудков»: по очереди все шесть портов — длинный гудок у порта с тросом, короткий у остальных. */
function hornRoll() {
  if (!SOK) return; let t = .6;
  for (const p of GD.PORT) { const lg = S.pe.indexOf(p.id) >= 0; SND.play(lg ? 'ship_horn_long' : 'ship_horn_short', { delay: t, poly: 1, vol: .85 }); t += lg ? 1.7 : .95; }
}
function evSnd(e) {   // звук подтверждённого события правил
  const p = e.p || {}, t = e.type; let id = EVS[t];
  if (t === 'trip.arrived') id = p.at === 'H' ? 'ship_dock' : 'ship_landing';
  else if (t === 'build.done') id = p.to > 1 ? 'build_upgrade' : 'build_complete';
  else if (t === 'mine.loaded') id = p.r === 'wood' ? 'build_harvest_wood' : 'build_harvest_metal';
  else if (t === 'story.work.started') { const s = (KS.CH[S.chapter] || { steps: [] }).steps[p.i] || {}; id = s.fight ? 'battle_cannon_light' : s.fx === 'raiders' || s.fx === 'klim' ? 'battle_boarding' : s.hold ? 'battle_capture_start' : s.use ? 'ship_cargo_unload' : s.fx === 'tug' ? 'ship_winch' : s.fx === 'buoys' ? 'ship_rope_attach' : s.fx === 'storm' ? 'battle_alarm' : 'ui_confirm'; if (s.fight) sfx('battle_hit_wood', { delay: .7 }); }
  else if (t === 'story.step') { const s = (KS.CH[p.ch] || { steps: [] }).steps[p.i] || {}, r = s.fight && S.st.res && S.st.res[p.ch]; if (r && SOK) SND.sting(r === 'win' ? 'battle_victory' : 'battle_defeat'); if (s.k === 'ports' && s.mode === 'eq') hornRoll(); }
  if (id) sfx(id);
}

/* ---------- эффекты (docs/js/fx.js; набор SkyCaravan_VFX). Только картинка поверх сцены ---------- */
const FOK = !!window.FX, FXQ = [], MP = {};   // MP — точки сцены рейса на экране (3D): корабль, остров, гости
const portOn = () => view === 'port' && $('mission').hidden, mapOn = () => view === 'map' && $('mission').hidden, misOn = () => !$('mission').hidden;
function fxq(where, id, k, o) { if (FOK && where && FX.list[id]) FXQ.push([where, id, k || 1, o || null]); }   // where — «слой|что» или уже найденная точка
/* Точка привязки «слой|что»: слой, центр в его координатах и сколько точек слоя приходится на метр сцены. */
function fxPos(where) {
  const i = where.indexOf('|'), a = i < 0 ? where : where.slice(0, i), b = i < 0 ? '' : where.slice(i + 1);
  if (a === 'ui') { const el = b ? $(b) : null, r = b ? (el && !el.hidden ? el.getBoundingClientRect() : null) : { left: 0, top: 0, width: innerWidth, height: innerHeight * .84 }; return r && r.width ? [$('fxui'), b === 'obj' ? r.left + r.height * .55 : r.left + r.width / 2, r.top + r.height / 2, innerHeight / 14] : null; }
  if (a === 'port' || a === 'map') {
    if (a === 'port' ? !portOn() : !mapOn()) return null;
    const wr = $(a === 'port' ? 'pw' : 'mw').getBoundingClientRect(), k = wr.width / 1536 || 1; let x, y;
    if (b === 'ship') { const p = R.shipPos(S, now()); x = p.moving ? p.x : p.x + (G3 ? 104 : 96); y = (p.moving ? p.y : p.y + (G3 ? 16 : 6)) - (G3 ? 3 * YPX : 40); }
    else { const el = $(a === 'port' ? 'pobj' : 'mobj').querySelector(a === 'port' ? '[data-tap="' + b + '"]' : '[data-node="' + b + '"]') || (b === 'pier' ? $('pier') : null), r = el && el.getBoundingClientRect(); if (!r || !r.width) return null; x = (r.left + r.width / 2 - wr.left) / k; y = (r.top + r.height * (a === 'port' ? .6 : .5) - wr.top) / k; }
    return [$(a === 'port' ? 'pfx' : 'mfx'), x, y, a === 'port' ? 32 * BS * 1.2 : 26];
  }
  if (a === 'mis') {
    if (!misOn()) return null; let q = G3 ? MP[b] : null;
    if (!q) { const el = b === 'ship' ? $('mSh') : b === 'isle' ? $('mSt') : $('mTug'), r = el && el.getBoundingClientRect(); if (!r || !r.width) return null; q = [r.left + r.width / 2, r.top + r.height / 2]; }
    return [$('xfx'), q[0], q[1], innerHeight / 18];
  }
  return null;
}
function fxFlush() {   // после перерисовки экрана: у новых зданий и узлов уже есть место
  if (!FXQ.length) return;
  for (const [where, id, k, o] of FXQ.splice(0)) { if (where === 'ui|obj' && story) continue; const go = () => { const p = typeof where === 'string' ? fxPos(where) : where; if (p) FX.spawn(p[0], id, p[1], p[2], (FX.list[id][3] || 4.2) * p[3] * k, o); }; if (o && o.delay) setTimeout(go, o.delay); else go(); }
}
function evFx(e) {   // эффект подтверждённого события правил
  const p = e.p || {}, t = e.type;
  if (t === 'build.started') fxq('port|b:' + p.kind, 'construction_dust');
  else if (t === 'build.done') fxq('port|b:' + p.kind, p.to > 1 ? 'building_upgrade' : 'construction_complete');
  else if (t === 'dock.repair.started') fxq('port|pier', 'carpentry_chips', 1.6);
  else if (t === 'dock.repaired') fxq('port|pier', 'construction_complete');
  else if (t === 'radio.install.started') fxq('port|b:mast', 'forge_sparks', 1.6);
  else if (t === 'radio.installed') fxq('port|b:mast', 'engine_aether_ignition', 1.8);
  else if (t === 'shipyard.restore.started') fxq('port|b:shipyard', 'carpentry_chips', 1.8);
  else if (t === 'shipyard.restored') fxq('port|b:shipyard', 'construction_complete', 1.1);
  else if (t === 'ship.upgrade.started') fxq('port|pier', 'forge_sparks', 1.8);
  else if (t === 'ship.upgraded') fxq('port|pier', 'ship_upgrade_gold');
  else if (t === 'craft.started') fxq('port|b:workshop', 'forge_sparks', 1.6);
  else if (t === 'craft.done') fxq('port|b:workshop', 'research_discovery');
  else if (t === 'cargo.unloaded' || t === 'run.landed' || t === 'engine.delivered') fxq('port|pier', 'cargo_pickup', 1.3);
  else if (t === 'crew.assigned') fxq('port|pier', 'captain_rally');
  else if (t === 'trip.started') fxq(fxPos('port|pier') || 'map|ship', 'takeoff_cloud');   // место корабля у причала берём сейчас: после перерисовки его там уже нет
  else if (t === 'trip.arrived') { if (p.at === 'H' && !G3) fxq('port|pier', 'docking_cloud'); fxq('map|' + p.at, 'docking_cloud', 1.2); fxq('mis|ship', 'docking_cloud'); }   // в 3D облако у причала ставит сама посадка (clipEv)
  else if (t === 'mine.loaded') fxq('map|ship', 'cargo_pickup', 1.2);
  else if (t === 'scout.arrived') fxq('map|B', 'recon_sonar', .8, { loop: 0 });
  else if (t === 'run.tethered') fxq('mis|isle', 'boarding_tether', 1.8);
  else if (t === 'run.boarded') fxq('mis|ship', 'rescue_aura', 1.2, { loop: 0 });
  else if (t === 'port.ready') fxq('mis|isle', 'boarding_tether', 1.8);
  else if (t === 'port.tow.started') fxq('mis|isle', 'boarding_tether', 1.8);
  else if (t === 'port.saved') fxq('mis|isle', 'beacon_capture');
  else if (t === 'item.granted' || t === 'mail.claimed') fxq('ui', 'ui_reward_burst', .9);
  else if (t === 'chapter.reward') fxq('ui', 'ui_level_up', 1.3);
  else if (t === 'story.work.started') {
    const s = (KS.CH[S.chapter] || { steps: [] }).steps[p.i] || {};
    if (s.fight) { fxq('mis|ship', 'cannon_muzzle_light', 1.6, { flip: 1 }); fxq('mis|g1', 'impact_wood', 1.6, { delay: 700 }); }
    else if (s.fx === 'raiders' || s.fx === 'klim') fxq('mis|g1', 'boarding_tether', 1.8);
    else if (s.use) fxq('mis|isle', 'cargo_pickup', 1.4);
    else if (s.fx === 'tug') fxq('mis|g1', 'boarding_tether', 1.8);
    else if (s.fx === 'buoys') fxq('mis|isle', 'recon_sonar', .8, { loop: 0 });
  }
  else if (t === 'story.step') { const s = (KS.CH[p.ch] || { steps: [] }).steps[p.i] || {}; if (s.hold) fxq('mis|isle', 'beacon_capture'); }
}
/* Эффекты, которые держатся, пока длится состояние: кольцо у стройки, шторм на сцене рейса, цель полёта на карте. */
function fxState() {
  if (!FOK || !S) return;
  const j = S.job, pj = j && j.k === 'build' ? fxPos('port|b:' + j.kind) : null;
  if (pj) FX.spawn(pj[0], 'construction_placement', pj[1], pj[2] + 22, 4.8 * pj[3] * .8, { key: 'site' }); else FX.stop('site');
  if (misOn() && !$('mission').classList.contains('calm')) { const W = innerWidth, H = innerHeight; FX.spawn($('xfx'), 'storm_gust', W * .17, H * .2, H * .46, { key: 'st1' }); FX.spawn($('xfx'), 'rain_patch', W * .6, H * .3, H * .66, { key: 'st2' }); } else { FX.stop('st1'); FX.stop('st2'); }
  const tr = S.ship.trip, to = tr && tr.route[tr.route.length - 1], pw = to ? fxPos('map|' + to) : null;
  if (pw) FX.spawn(pw[0], 'map_waypoint', pw[1], pw[2] + 34, 3.3 * pw[3] * 1.5, { key: 'wp' }); else FX.stop('wp');
  if (!(mapOn() && tr)) FX.stop('wake');
}
function fxWake() {   // след за кораблём на карте: каждый кадр встаёт позади корабля по курсу
  if (!FOK || !S.ship.trip || !mapOn()) return; const p = R.shipPos(S, now()); if (!p.moving) return;
  const d = Math.hypot(p.hx, p.hy) || 1, ux = p.hx / d, uy = p.hy / d, sz = 2.6 * 26 * 2.1;
  FX.spawn($('mfx'), 'cruise_wake', p.x - ux * sz * .58, p.y - (G3 ? 3 * YPX : 40) - uy * sz * .58, sz, { key: 'wake', rot: Math.atan2(uy, ux) * 180 / Math.PI });
}

/* ---------- движения моделей (3D; набор SkyCaravan_Animations, docs/kv3d/anim.json). Только картинка: правила от них не зависят ---------- */
const AQ = [];                                            // разовые движения ждут конца перерисовки: у новых предметов сцены уже есть место
const FAR = { p: [8, 12, -6], s: .2, r: 50, d: 1.3 };     // откуда корабль подлетает к причалу и куда уходит от него
const HOV = { clip: 'ship_hover', clip0: 'Cruise_spin', bob: .05 };   // корабль висит на месте; clip0 — движение самой модели, если общих нет
const BCL = { sawmill: 'Spin_Blade', windmill: 'Spin_Sails', farm: 'Spin_Sails', generator: 'Spin_Aether' };   // что крутится у работающего здания
function anq(sc, k, name, o) { if (G3) AQ.push([sc, k, name, o || null]); }
function anFlush() { if (AQ.length) for (const a of AQ.splice(0)) G3D.play(a[0], a[1], a[2], a[3]); }
function cheer(keys) { keys.forEach((k, i) => G3D.away('port', k, { clip: 'crew_cheer', face: i ? -20 : 20, extra: .2 })); }   // работа закончена: рабочие радуются и уходят
function evAnim(e) {   // движение по подтверждённому событию правил
  if (!G3) return; const p = e.p || {}, t = e.type;
  if (t === 'build.done') { anq('port', 'b:' + p.kind, p.to > 1 ? 'building_upgrade_settle' : 'building_rise'); cheer(['w:b1', 'w:b2']); }
  else if (t === 'dock.repaired') { cheer(['w:p1', 'w:p2']); anq('port', 'd:fl1', 'building_rise'); anq('port', 'd:fl2', 'building_rise', { delay: .25 }); }
  else if (t === 'shipyard.restored') { anq('port', 'b:shipyard', 'building_upgrade_settle'); cheer(['w:r1', 'w:r2']); DECO.forEach((d, i) => { if (d[0] === 2) anq('port', 'd:' + d[1], 'building_rise', { delay: .2 + i * .12 }); }); }
  else if (t === 'radio.installed') { anq('port', 'b:mast', 'building_upgrade_settle'); cheer(['w:m1']); }
  else if (t === 'ship.upgraded') { anq('port', 'ship', 'building_upgrade_settle'); cheer(['w:u1']); }
  else if (t === 'trip.started') { G3D.away('port', 'ship', { clip: 'ship_takeoff', to: FAR }); anq('map', 'ship', 'ship_accelerate'); }
  else if (t === 'trip.arrived') { if (p.at === 'H') anq('port', 'ship', 'ship_landing', { from: FAR, delay: FAR.d, hold: 1 }); else { anq('mission', 'ship', 'ship_brake'); anq('map', 'ship', 'ship_brake'); } }
  else if (t === 'chapter.reward') ['nika', 'tikhon', 'bram', 'lea'].forEach((k, i) => anq('port', 'c:' + k, i % 2 ? 'crew_cheer' : 'crew_jump', { face: 14 - i * 9, delay: i * .15 }));
  else if (t === 'mail.claimed') anq('port', 'c:post', 'crew_salute', { face: 8 });
  else if (t === 'crew.assigned') anq('port', 'c:' + p.id, 'crew_salute', { face: 8 });
  else if (t === 'story.work.started') { const s = (KS.CH[S.chapter] || { steps: [] }).steps[p.i] || {}; if (s.fight) anq('mission', 'ship', 'ship_cannon_recoil'); }
}
function clipEv(sc, k, name, ev) {   // отметка внутри движения: корабль коснулся причала
  if (ev === 'touchdown' && sc === 'port' && k === 'ship') { fxq('port|pier', 'docking_cloud'); fxFlush(); }
}
/* Убранство порта: появляется вместе с тем, что построил игрок. [условие, ключ, модель, место, поворот, размер, движение];
   условие: 0 — всегда, 1 — причал починен (флаги у причала), 2 — верфь запущена (сквер с фонтаном, вместе с дорожками). */
const DECO = [[0, 'tr1', 'live/tree_deciduous', [19, 0, -12.6], 0, 1.15, 'env_tree_sway'],
  [1, 'fl1', 'live/wind_flags', [6.6, 0, 16.6], 20, 1.15, 'env_flags_wave'], [1, 'fl2', 'live/wind_flags', [13.9, 0, 14.9], 20, 1.15, 'env_flags_wave'],
  [2, 'fnt', 'live/fountain', [-16.9, 0, 9.6], 0, 1.25, 'env_fountain_flow'], [2, 'lm1', 'decor/garden_lamp', [-19, 0, 9], 0, 1.2], [2, 'lm2', 'decor/garden_lamp', [-14.7, 0, 8.3], 0, 1.2],
  [2, 'bu1', 'decor/flower_bush', [-14.4, 0, 11.6], 0, 1.1], [2, 'bu2', 'decor/flower_bush', [-19.4, 0, 11.4], 120, 1]];

/* ---------- аккаунты (Supabase Auth; тот же сервер и те же учётные записи, что были у «Короны») ---------- */
const SB_URL = 'https://qbmgppgibffqimfaqcrf.supabase.co', SB_KEY = 'sb_publishable_CmILbfYqJrjom8irS3nVSA_0fobAkh4', AKEY = 'epoha-auth', LKEY = 'kv-save';
function sGet() { try { return JSON.parse(localStorage.getItem(AKEY) || 'null'); } catch (e) { return null; } }
function sSet(x) { if(!x||x.id!==SESS?.id)window.World35?.close(); SESS = x; try { x ? localStorage.setItem(AKEY, JSON.stringify(x)) : localStorage.removeItem(AKEY); } catch (e) { } }
async function sbAuth(path, body, tok, method = 'POST') {
  const h = { 'Content-Type': 'application/json', apikey: SB_KEY }; if (tok) h.Authorization = 'Bearer ' + tok;
  const r = await fetch(SB_URL + '/auth/v1/' + path, { method, headers: h, body: JSON.stringify(body || {}) }); let j = {}; try { j = await r.json(); } catch (e) { } return { ok: r.ok, status: r.status, j };
}
function keep(j) { if (!j || !j.access_token) return null; const x = { at: j.access_token, rt: j.refresh_token, exp: Date.now() / 1000 + (j.expires_in || 3600), id: j.user && j.user.id, email: j.user && j.user.email, name: (j.user && j.user.user_metadata && j.user.user_metadata.name) || (SESS && SESS.id === j.user?.id && SESS.name) || '' }; sSet(x); return x; }
function authErr(r) {
  const c = (r.j && (r.j.error_code || r.j.code)) || '', t = ((r.j && (r.j.msg || r.j.error_description || r.j.message)) || '') + '';
  if (c === 'invalid_credentials' || /invalid login/i.test(t)) return 'Неверный email или пароль.';
  if (c === 'user_already_exists' || /already registered/i.test(t)) return 'Этот email уже зарегистрирован — войдите.';
  if (c === 'signup_disabled' || /signups? not allowed/i.test(t)) return 'Регистрация сейчас закрыта: игра в закрытом тесте.';
  if (c === 'email_not_confirmed') return 'Подтвердите email по ссылке из письма.';
  if (c === 'weak_password') return 'Пароль слишком простой.';
  if (r.status === 429) return 'Слишком много попыток. Подождите минуту.';
  return 'Не получилось: ' + (t || 'ошибка ' + r.status);
}
let authMode = 'in';
let direct33=false;
function authForm33(mode){
 if($('authBtn').disabled)return;
 authMode=mode;
 const up=mode==='up',ask=up&&AUTHORITY&&!direct33;
 document.querySelectorAll('#aTabs .tab').forEach(t=>{t.classList.toggle('on',t.dataset.tab===mode);t.setAttribute('aria-selected',String(t.dataset.tab===mode))});
 $('aName').closest('label').hidden=!up||ask;
 $('aPass').closest('label').hidden=ask;
 $('repeat33').hidden=!up||ask;$('join33').hidden=!ask;
 $('aPass').value=$('pass33').value='';
 $('aPass').autocomplete=up?'new-password':'current-password';
 $('aPass').placeholder=up?'10–72 символа':'Ваш пароль';
 $('authBtn').textContent=ask?'Подать заявку':up?'Создать аккаунт':'Войти';
 $('authMsg').textContent='';
}
document.querySelectorAll('#aTabs .tab').forEach(t=>t.onclick=()=>authForm33(t.dataset.tab));
if(AUTHORITY)fetch(SB_URL+'/auth/v1/settings',{cache:'no-store',headers:{apikey:SB_KEY}}).then(r=>r.ok?r.json():null).then(j=>{
 if(j?.external?.email&&j.disable_signup===false){
 direct33=true;if(authMode==='up'&&!$('authBtn').disabled)authForm33('up')
 }
}).catch(()=>{});
async function request33(email){
 const m=$('authMsg'),btn=$('authBtn');btn.disabled=true;
 try{
 const r=await fetch(SB_URL+'/rest/v1/rpc/join33',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({mail:email}),signal:window.AbortSignal?.timeout?.(10000)});
 if(!r.ok||await r.json()!==true)throw Error();
 m.className='amsg';m.textContent='Заявка принята. Для входа нужна личная ссылка от администратора. Пароль пока не нужен.';
 }catch{m.textContent='Не удалось отправить заявку. Проверьте адрес и повторите позже.'}
 finally{btn.disabled=false}
}
function showSigned() { $('loginBox').hidden = true; $('signed').hidden = false; $('sName').textContent = SESS.name || SESS.email || 'капитан'; }
function showLogin() { $('loginBox').hidden = false; $('signed').hidden = true; }
$('authF').addEventListener('submit', async e => {
  e.preventDefault(); const m = $('authMsg'), em = $('aEmail').value.trim(), pw = $('aPass').value, nm = $('aName').value.trim(); m.className = 'amsg bad';
  if ($('authBtn').disabled)return;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { m.textContent='Проверьте email.';return }
  if(authMode==='up'&&AUTHORITY&&!direct33)return request33(em);
  if(authMode==='up'&&nm.length<2){m.textContent='Введите имя капитана от двух символов.';return}
  if(authMode==='up'&&(pw.length<10||new TextEncoder().encode(pw).length>72||pw!==$('pass33').value)){m.textContent='Пароли должны совпадать. Нужно от 10 символов, до 72 байт.';return}
  if (pw.length < 6) { m.textContent = 'Пароль должен быть не короче 6 символов.'; return; }
  const btn = $('authBtn'); btn.disabled = true; m.className = 'amsg'; m.textContent = authMode === 'up' ? 'Создаём аккаунт…' : 'Входим…';
  try {
    const r = authMode === 'up' ? await sbAuth('signup', { email: em, password: pw, data: { name: nm } }) : await sbAuth('token?grant_type=password', { email: em, password: pw });
    if (!r.ok) { m.className = 'amsg bad'; m.textContent = authErr(r); return; }
    const x = keep(r.j.session || r.j);
    if (!x) { $('pass33').value=$('aPass').value='';m.textContent = 'Проверьте почту. После подтверждения адреса вернитесь на вкладку «Вход».'; return; }
    $('aPass').value = ''; m.textContent = ''; document.activeElement && document.activeElement.blur(); showSigned(); startGame();
  } catch (err) { m.className = 'amsg bad'; m.textContent = 'Нет связи с сервером. Проверьте интернет.'; }
  finally { btn.disabled = false; }
});
async function logout() { await window.KVSeason?.clearAlerts(); if (!AUTHORITY) try { await cloudPush(true); } catch (e) { } const t=SESS&&SESS.at, cache=AUTHORITY?secureKey():LKEY; sSet(null); try { localStorage.removeItem(cache); } catch (e) { } if (t) try { await sbAuth('logout', {}, t); } catch (e) { } location.reload(); }
$('logout').onclick = logout;

/* ---------- сохранение: на устройстве и в облаке (таблица saves — одна строка на игрока) ---------- */
let cloudDirty = 0, cloudBusy = 0, cloudErr = '', cloudAt = 0, pulled = false, syncTs = 0, KICKED = 0, pushT = 0;
const DEV = Math.random().toString(36).slice(2, 10);
function locLoad() { try { const x = JSON.parse(localStorage.getItem(LKEY) || 'null'); if (x && R.ok(x.S)) return x; } catch (e) { } return null; }
function locSave() { if (AUTHORITY) return; if (S) try { localStorage.setItem(LKEY, JSON.stringify({ S, syncTs })); } catch (e) { } }
function cloudStat() { if (cloudErr) return cloudErr; if (!cloudAt) return 'ещё не сохранялось'; const d = new Date(cloudAt); return 'сохранено в ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
let refreshInFlight=null;
async function refreshAuth() {
 if(!SESS?.rt)return null;
 if(refreshInFlight)return refreshInFlight;
 const prior=SESS;
 refreshInFlight=(async()=>{try{
  const r=await sbAuth('token?grant_type=refresh_token',{refresh_token:prior.rt});
  if(SESS!==prior)return SESS?.id===prior.id?SESS.at:null;
  if(r.ok&&keep(r.j))return SESS.at;
  if(r.status>=400&&r.status<500)cloudErr='войдите заново';
  return null;
 }finally{refreshInFlight=null}})();
 return refreshInFlight;
}
async function token() {
 if(!SESS)return null;
 if(SESS.exp-60>Date.now()/1000)return SESS.at;
 return refreshAuth();
}
async function sbRest(method, q, body, extra, keepalive) {
  const t = await token(); if (!t) throw new Error('no token');
  const h = Object.assign({ apikey: SB_KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, extra || {});
  const r = await fetch(SB_URL + '/rest/v1/' + q, { method, headers: h, body: body ? JSON.stringify(body) : undefined, keepalive: !!keepalive, signal: keepalive || !window.AbortSignal || !AbortSignal.timeout ? undefined : AbortSignal.timeout(9000) });
  if (!r.ok) { let tx = ''; try { tx = await r.text(); } catch (e) { } throw new Error('http ' + r.status + ' ' + tx); } const tx = await r.text(); return tx ? JSON.parse(tx) : null;
}
async function cloudPull() { const rows = await sbRest('GET', 'saves?select=data,updated_at&limit=1'); return rows && rows[0] && rows[0].data || null; }
/* одна игра — одно устройство: кто зашёл последним, тот и играет */
async function otherDev() { try { const r = await sbRest('GET', 'saves?select=dev:data->>dev&limit=1'); const d = r && r[0] && r[0].dev; return d && d !== DEV; } catch (e) { return false; } }
function kick() {
  if (KICKED) return; $('air36')?.close();window.World35?.close(); KICKED = 1; cloudDirty = 0; const o = document.createElement('div'); o.id = 'kicked';
  o.innerHTML = '<div class="pan"><div class="body" style="padding:1.6rem"><h3>Игра открыта на другом устройстве</h3><p>Чтобы прогресс не потерялся, играть можно только в одном месте. Здесь игра остановлена.</p><div class="acts"><button class="btn go" id="kickBtn">Играть здесь</button></div></div></div>';
  document.body.appendChild(o); $('kickBtn').onclick = () => { try { localStorage.removeItem(LKEY); } catch (e) { } location.reload(); };
}
async function cloudPush(force, keepalive, claim) {
  if (AUTHORITY || !S || !SESS || !SESS.id || KICKED || !pulled) return; if (!force && !cloudDirty) return; if (cloudBusy && !keepalive) return;
  cloudBusy = 1;
  if (!claim && !keepalive && await otherDev()) { cloudBusy = 0; return kick(); }
  cloudDirty = 0; const ts = S.ts, data = Object.assign({}, S, { dev: DEV }); if (EPO) data.epoha = EPO;   // прежнее сохранение «Короны» остаётся в той же строке как запасная копия
  try { await sbRest('POST', 'saves?on_conflict=user_id', { user_id: SESS.id, data, updated_at: new Date().toISOString() }, { Prefer: 'resolution=merge-duplicates,return=minimal' }, keepalive); cloudAt = Date.now(); cloudErr = ''; syncTs = ts; locSave(); }
  catch (e) { cloudDirty = 1; cloudErr = navigator.onLine === false ? 'нет связи' : 'не удалось, повторим'; }
  finally { cloudBusy = 0; }
}
function dirty() { if (AUTHORITY) return; locSave(); cloudDirty = 1; clearTimeout(pushT); pushT = setTimeout(() => cloudPush(), 1500); }
function takeCloud(raw) { if (!raw) return null; if (R.ok(raw)) { EPO = raw.epoha || null; const c = Object.assign({}, raw); delete c.epoha; delete c.dev; return c; } if (raw.v === 1 && Array.isArray(raw.b)) EPO = raw; return null; }
async function pickState() {
  if (AUTHORITY) return secureStart();
  let loc = locLoad(); if (loc && SESS && loc.S.uid && loc.S.uid !== SESS.id) loc = null;
  let cl = null; try { cl = takeCloud(await cloudPull()); pulled = true; } catch (e) { cloudErr = 'нет связи'; }
  if (cl && loc) { if ((loc.S.ts || 0) > (loc.syncTs || 0) && (cl.ts || 0) <= (loc.syncTs || 0)) { cloudDirty = 1; syncTs = loc.syncTs || 0; return loc.S; } syncTs = cl.ts || 0; return cl; }
  if (cl) { syncTs = cl.ts || 0; return cl; }
  if (loc) { syncTs = loc.syncTs || 0; cloudDirty = 1; return loc.S; }
  return null;
}
/* раз в 20 секунд и при возврате связи: если при входе облако не ответило — сначала читаем его, потом занимаем игру за этим устройством */
async function syncNow() {
  if (AUTHORITY) return secureSync();
  if (!started || KICKED || !S) return;
  if (!pulled) {
    let cl; try { cl = takeCloud(await cloudPull()); } catch (e) { return; }
    pulled = true; if (cl && (cl.ts || 0) > (S.ts || 0)) { S = cl; syncTs = cl.ts || 0; locSave(); portSig = mapSig = ''; render(); }
    cloudDirty = 1; return cloudPush(true, false, true);
  }
  cloudPush();
}
setInterval(syncNow, 20000); addEventListener('online', () => setTimeout(syncNow, 1500));
addEventListener('pagehide', () => { if (started && SESS && !KICKED) { locSave(); cloudPush(true, true); } });
document.addEventListener('visibilitychange', () => { if (AUTHORITY) { if (!document.hidden) secureSync(); return; } if (!started || !SESS || KICKED) return; if (document.hidden) { locSave(); cloudPush(true, true); } else otherDev().then(o => o && kick()); });

/* ---------- защищённый режим: только серверные снимки, без отправки состояния ---------- */
let secureRevision=0, secureBusy=false, secureReady=false, secureLegacy=false, secureAt=0;
const secureKey = () => 'kv-authority-snapshot:'+(SESS?.id||'none');
const pendingKey = () => 'kv-authority-pending:'+(SESS?.id||'none');
const secureId = () => 'cmd-'+crypto.randomUUID();
function pendingRead() { try { return JSON.parse(sessionStorage.getItem(pendingKey())||'null'); } catch { return null; } }
function pendingSet(p) { try { p ? sessionStorage.setItem(pendingKey(),JSON.stringify(p)) : sessionStorage.removeItem(pendingKey()); } catch {} }
function secureCache() {
  if(!S||S.uid!==SESS?.id)return;
  try{localStorage.setItem(secureKey(),JSON.stringify({state:S,revision:secureRevision,serverTime:serverClock}));}catch{}
}
async function secureFetch(payload, endpoint = 'kv-game') {
  let t=await token(); if(!t)throw Error('NET');
  for(let i=0;i<2;i++){
    const r=await fetch(SB_URL+'/functions/v1/'+endpoint,{
      method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},
      body:JSON.stringify(payload),signal:window.AbortSignal?.timeout?AbortSignal.timeout(12000):undefined
    });
    if(r.status===401&&i===0){
      const current=SESS?.at; t=current&&current!==t?current:await refreshAuth();
      if(!t)throw Error('AUTH');continue;
    }
    if(!r.ok&&r.status!==400)throw Error(r.status===401?'AUTH':'NET');
    const j=await r.json(); if(!j||typeof j.ok!=='boolean')throw Error('NET');
    return j;
  }
  throw Error('AUTH');
}
function secureApply(j,boot=false) {
  if(!Number.isSafeInteger(j.revision)||!Number.isSafeInteger(j.serverTime))return;
  if(j.revision<secureRevision)return;
  if(j.state&&(!R.ok(j.state)||j.state.uid!==SESS?.id))throw Error('BAD_SNAPSHOT');
  secureRevision=j.revision;serverClock=j.serverTime;serverPerf=performance.now();secureLegacy=!!j.legacy;
  retry30=fail30=0;secureReady=true;pulled=true;secureAt=Date.now();cloudAt=secureAt;cloudErr='';
  S=j.state||null;if(S){secureCache();if(S.uid!==owner40)vipRequest()}
  if(j.sky){skyOK=true;skyOff=Date.now()-j.sky.now;stamp(j.sky.run);stamp(j.sky.assist);SKY=j.sky;}
  if(started&&S&&!boot){onEvents(j.events||[]);if(SKY)onSky();else render();}
}
async function secureRecover() {
  const pending=pendingRead(); if(!pending)return true;
  const r=await secureFetch(pending);
  pendingSet(null);secureApply(r);
  if(!r.ok)toast(ERR[r.code]||'Команда не выполнена. Повторите действие.',1);
  return r.ok;
}
async function secureStart() {
  secureBusy=true;
  try {
    if(pendingRead())await secureRecover();
    const j=await secureFetch({op:'sync'});if(!j.ok)throw Error('NET');
    secureApply(j,true);
    const uid=SESS?.id;
    if(uid&&S?.chapter>=4&&!RealmArt.read(uid)){
      secureFetch({op:'map_tick'},'kv-wing').then(r=>{
        if(SESS?.id===uid&&r.live?.realm?.id){RealmArt.save(uid,r.live.realm.id);if(started&&view==='port')renderPort()}
      }).catch(()=>{});
    }
    return S;
  }catch{
    secureReady=false;cloudErr='нет связи · только просмотр';
    try {const x=JSON.parse(localStorage.getItem(secureKey())||'null');if(x?.state?.uid===SESS.id&&R.ok(x.state)){secureRevision=x.revision;serverClock=x.serverTime;serverPerf=performance.now();return x.state;}}catch{}
    return null;
  }finally{secureBusy=false;}
}
let retry30=0,fail30=0;
addEventListener('online',()=>{retry30=fail30=0});
async function secureSync(){
  if(!started||!S||!SESS||secureBusy||document.getElementById('desk32')?.open||document.hidden||navigator.onLine===false||Date.now()<retry30)return;
  secureBusy=true;
  try{
    await secureRecover();
    const j=await secureFetch({op:'sync'});if(!j.ok)throw Error('NET');secureApply(j);
  }catch{retry30=Date.now()+Math.min(30000,2000*2**Math.min(4,fail30++));secureReady=false;cloudErr='нет связи · только просмотр';}
  finally{secureBusy=false;}
}
async function secureAction(payload){
  if(!SESS||secureBusy)return {ok:false,code:'QUEUE_BUSY'};
  secureBusy=true;
  try{
    if(pendingRead()){await secureRecover();return {ok:false,code:'STALE_REV'};}
    if(!secureReady&&payload.op!=='create'){
      const j=await secureFetch({op:'sync'});secureApply(j);return {ok:false,code:'STALE_REV'};
    }
    if(payload.op!=='create')payload.revision=secureRevision;
    payload.id=secureId();pendingSet(payload);
    let r;for(let attempt=0;attempt<2;attempt++){
      try{r=await secureFetch(payload);break;}catch(e){if(attempt===1)throw e;}
    }
    pendingSet(null);secureApply(r);return r;
  }catch(e){
    secureReady=false;cloudErr='нет связи · команда ожидает подтверждения';
    return {ok:false,code:'NET'};
  }finally{secureBusy=false;}
}
const secureText = code => ({NET:'Нет связи с сервером. Действие не повторится дважды.',STALE_REV:'Порт обновлён. Нажмите ещё раз.',QUEUE_BUSY:'Подождите завершения предыдущей команды.',RATE_LIMIT:'Слишком много действий. Подождите немного.',LEGACY_CONFIRM:'Подтвердите создание нового защищённого порта.'})[code]||ERR[code]||ERR.BAD_STATE;

/* ---------- установка на главный экран ---------- */
let instEv = null;
const isApp = () => matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isMobile = matchMedia('(pointer:coarse)').matches;
function updInst() { $('install').hidden = isApp() || !(isMobile || instEv); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEv = e; updInst(); });
addEventListener('appinstalled', () => { instEv = null; updInst(); });
async function install() {
  if (instEv) { instEv.prompt(); try { await instEv.userChoice; } catch (e) { } instEv = null; updInst(); return; }
  openSheet('Установить игру', () => (isIOS ? '<p>На iPhone игра ставится через Safari:</p><div class="list"><div class="li"><div><b>1. Откройте игру в Safari</b></div></div><div class="li"><div><b>2. Нажмите «Поделиться»</b><small>квадрат со стрелкой вверх</small></div></div><div class="li"><div><b>3. Выберите «На экран „Домой“» и нажмите «Добавить»</b></div></div><div class="li"><div><b>4. Запускайте игру значком «Караван»</b></div></div></div>'
    : '<div class="list"><div class="li"><div><b>1. Откройте игру в Chrome</b></div></div><div class="li"><div><b>2. Нажмите меню ⋮ справа вверху</b></div></div><div class="li"><div><b>3. Выберите «Установить приложение» или «Добавить на главный экран»</b></div></div><div class="li"><div><b>4. Запускайте игру значком «Караван»</b></div></div></div>'), 1);
}
$('install').onclick = install;
function goFull() { if (isApp() || !isMobile) return; const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) try { const r = f.call(d, { navigationUI: 'hide' }); r && r.then && r.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); } catch (e) { } }
/* клавиатура на телефоне: поле ввода не должно прятаться под буквами */
(() => {
  const sp = $('splash'); let tm = 0;
  sp.addEventListener('focusin', e => { if (!isMobile || !e.target.matches('input')) return; clearTimeout(tm); sp.classList.add('kb'); setTimeout(() => { try { e.target.scrollIntoView({ block: 'center' }); } catch (x) { } }, 120); });
  sp.addEventListener('focusout', () => { clearTimeout(tm); tm = setTimeout(() => { if (!sp.contains(document.activeElement) || !document.activeElement.matches('input')) { sp.classList.remove('kb'); sp.scrollTop = 0; scrollTo(0, 0); } }, 250); });
})();

/* ---------- запуск ---------- */
let starting = 0;
async function startGame() {
  window.Desk32?.check();
  if (starting || started) return; starting = 1; goFull(); const pb = $('play'), pm = $('playMsg'); pb.disabled = true; pb.textContent = 'Загружаем…'; pm.textContent = '';
  try {
    S = (await Promise.all([pickState(), Promise.race([m3p, new Promise(r => setTimeout(r, 6000))])]))[0];
    if (!S && !pulled) { pm.className = 'amsg bad'; pm.textContent = cloudErr === 'войдите заново' ? 'Вход устарел. Выйдите из аккаунта и войдите снова.' : 'Нет связи с сервером. Проверьте интернет и нажмите «Играть» ещё раз.'; return; }
    if (!S) showOnb(); else enter(true);
  } finally { starting = 0; pb.disabled = false; pb.textContent = 'Играть'; }
}
$('play').onclick = () => { if (SESS) startGame(); else showLogin(); };
function showOnb() {
  let school = 'blue'; const sp = $('splash'); sp.hidden = false; sp.classList.add('ob'); $('onb').hidden = false; $('game').hidden = true; document.body.classList.remove('ingame');
  const draw = () => {
    const nm = $('oName') ? $('oName').value : (SESS && SESS.name) || '';
    $('onbB').innerHTML = `<div class="obg"><div><label class="fld"><span>Имя капитана</span><input class="inp" id="oName" maxlength="20" autocomplete="nickname" placeholder="Как вас называть"></label>
      <div class="shipc">${spic(1, 'sh1')}<div><b>Почтовик</b><small>Ваш первый корабль: прочность 600, скорость 14, трюм 100, шесть мест.</small></div></div>
      <p class="note">${new URLSearchParams(location.search).has('crew34')?'Вас пригласили в мир друга. После третьей главы нажмите «Мир». ':''}Сначала назначьте Нику и откройте письмо Брама. Кнопка внизу ведёт к заданию. Подсказки — в меню «Школа капитана».</p><p class="note">Порт у всех школ общий — Тихая Гавань. Школа даёт свой приём в спасательном рейсе.</p></div>
      <div><div class="sch">${Object.keys(SCH).map(k => `<button type="button" class="sc${k === school ? ' on' : ''}" data-sc="${k}">${I(SCH[k].em)}<span><b>${SCH[k].n}</b><small><u>${SCH[k].p}</u>: ${SCH[k].d}</small></span></button>`).join('')}</div>
      <div class="acts"><button class="btn go" id="oGo">В порт!</button></div>${AUTHORITY && secureLegacy ? '<p class="note warn">Ваш старый порт сохранён отдельно. Создание защищённого порта начнёт новый прогресс; старое сохранение не удалится.</p><label class="fld"><span><input type="checkbox" id="legacyConfirm"> Начать новый защищённый порт</span></label><a class="btn lnk" href="?legacy=1">Открыть прежнюю версию</a>' : ''}</div></div>`;
    $('oName').value = nm;
    $('onbB').querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { school = b.dataset.sc; draw(); });
    $('oGo').onclick = async () => {
      const n = $('oName').value.trim(); if (n.length < 2) { toast('Введите имя капитана (от 2 символов).', 1); $('oName').focus(); return; }
      if(AUTHORITY){
        if(secureLegacy&&!$('legacyConfirm')?.checked){toast('Подтвердите создание нового защищённого порта.',1);return;}
        const btn=$('oGo');btn.disabled=true;
        try{const r=await secureAction({op:'create',name:n.slice(0,20),school,confirmLegacy:!!$('legacyConfirm')?.checked});
          if(!r.ok&&!S){toast(secureText(r.code),1);return;}if(S)enter(true);
        }finally{btn.disabled=false;}return;
      }
      S = R.newState(SESS && SESS.id, n.slice(0, 20), school, now()); syncTs = 0; enter(true);
    };
  };
  draw();
}
const m3p = fetch('kv3d/models.json').then(r => r.ok ? r.json() : null).then(j => { M3D = j; }).catch(() => { });   // список 3D-моделей: габариты и точки крепления
function init3d() {   // включаем 3D-сцены; если видеокарта или файлы недоступны — остаётся рисованный вид
  if (init3d.tried) return; init3d.tried = 1;
  try { G3 = !!(window.G3D && M3D && G3D.init($('gl'), { base: 'kv3d/', models: M3D, anim: 'anim.json', onclip: clipEv })); } catch (e) { G3 = false; }
  $('game').classList.toggle('g3', G3);
  if (!G3) { if(!crowns())$('pbg').src = 'kv/bg/port.webp'; return; }
  G3D.resize(); camP.c.mx = .1; camP.c.my = .22;
  if(crowns())return;
  $('load').hidden = false; const t0 = Date.now(), iv = setInterval(() => { if (!G3D.busy() || Date.now() - t0 > 9000) { clearInterval(iv); $('load').hidden = true; } }, 200);
  setTimeout(() => (!window.Mobile30||Mobile30.preload()) && G3D.preload(['campaign/kromka_station', 'ships/repair_tug', 'props/spare_engine', 'props/tow_cable', 'world/city_blue', 'world/relay_beacon', 'world/metal_node', 'campaign/empty_dock', 'characters/postal_worker', 'characters/shipwright', 'characters/dock_engineer', 'characters/lea', 'characters/passenger_m', 'characters/passenger_f', 'characters/dockworker', 'decor/storm_cloud', 'decor/wooden_pier', 'buildings/construction_site', 'buildings/warehouse_t1']), 2500);
}
function enter(claim) {
  $('splash').hidden = true; $('splash').classList.remove('ob', 'kb'); $('onb').hidden = true; $('game').hidden = false; document.body.classList.add('ingame');
  started = true; window.Desk32?.check(); view = 'port'; sel = null; S.uid = SESS && SESS.id || S.uid; closeSheet(); objWas = '';
  init3d();connect36();
  const ev = AUTHORITY?[]:R.advance(S, now()); locSave(); camP.c.s = 0; camP.fit(); portCenter(); render(); onEvents(ev, true);
  if (SESS && !AUTHORITY) { cloudDirty = 1; cloudPush(true, false, claim); } if(AUTHORITY&&SKY)onSky();
  setTimeout(preload, 600); unreadWas = S.mail.filter(m => !m.read).length; if (SOK) setTimeout(() => SND.preload(['ui_click', 'ui_open', 'ui_close', 'ui_page', 'ui_confirm', 'ui_error', 'ui_quest', 'ui_reward']), 1500);
  if (G3&&!crowns()) setTimeout(() => { if(window.Mobile30&&!Mobile30.preload())return; const C = KS.CH[S.chapter]; if (C) G3D.preload(Object.keys(C.nodes).map(k => C.nodes[k].m)); }, 2500);
}

/* ---------- команды и время ---------- */
let cseq = 0;
async function act(type, args, quiet) {
  if (!S || KICKED) return { ok: false };
  if(AUTHORITY){const r=await secureAction({op:'command',type,args:args||{}});if(!r.ok&&!quiet)toast(secureText(r.code),1);return r;}
  const r = R.cmd(S, { id: (S.uid || 'p').slice(0, 8) + '-' + Date.now().toString(36) + '-' + (cseq++), type, args: args || {} }, now());
  if (r.ok || (r.events && r.events.length)) dirty(); if (!r.ok && !quiet) toast(ERR[r.code] || ERR.BAD_STATE, 1);
  if (r.ok) skyAfter(type);
  onEvents(r.events || []); render(); return r;
}
const resLine = c => R.RES.map((r, i) => c[i] ? RN[r].toLowerCase() + ' +' + nf(c[i]) : '').filter(Boolean).join(', ') || 'ничего';
function onEvents(ev, boot) {
  for (const e of ev) {
    const p = e.p || {}; if (!boot) { evSnd(e); evFx(e); evAnim(e); window.Sky28?.event(e); }
    if (e.type === 'trip.arrived') { siteMap = false; if (p.at === 'H' && view === 'map' && !boot) { view = 'port'; sel = null; } if (p.at !== 'K') MS = { found: false, hook: false, until: 0 }; }
    else if (e.type === 'trip.started') { siteMap = false; MS = { found: false, hook: false, until: 0 }; }
    else if (boot) continue;
    else if (e.type === 'dock.repaired') toast('Причал починен.');
    else if (e.type === 'build.done') toast('Готово: ' + B[p.kind].n + ', уровень ' + ROM[p.to] + '.');
    else if (e.type === 'cargo.unloaded') toast('Разгрузка: +' + p.n + ' на склад.');
    else if (e.type === 'mine.loaded') toast('Трюм загружен: ' + (p.r === 'wood' ? 'древесина ' + p.n : 'металл ' + p.metal) + '. Идём домой.');
    else if (e.type === 'research.done') {sfx('build_research_done');toast('Исследование завершено: '+GD.TECH[p.id].n+' · ур. '+(p.level||1));}
    else if (e.type === 'market.done') toast('Караван доставил заказ: '+resLine(p.got)+', опыт +'+p.xp+'.');
    else if (e.type === 'craft.done') toast('Готово: ' + IT[p.item].n.toLowerCase() + '.');
    else if (e.type === 'port.ready') toast('Длинный гудок: трос готов у ' + p.n + ' из 6.');
    else if (e.type === 'port.saved') toast('Порт доведён: ' + p.n + ' из ' + S.pe.length + '.');
    else if (e.type === 'item.granted') toast('Получено: ' + IT[p.id].n + '.');
    else if (e.type === 'chapter.reward') toast('Глава ' + p.n + ' пройдена: ' + resLine(p.c) + ', опыт +' + p.xp + '.' + (p.got.some((x, i) => x < p.c[i]) ? ' Часть ждёт на почте.' : ''));
    else if (e.type === 'mail.claimed') toast('Забрано с почты: ' + resLine(p.got) + '.');
    else if (e.type === 'ship.upgraded') toast('Корабль улучшен: «' + R.BAL.ship[p.to].name + '».');
    else if (e.type === 'engine.delivered') toast(p.by ? 'Капитан ' + p.by + ' доставил двигатель в ваш порт!' : 'Двигатель доставлен в порт.');
    else if (e.type === 'radio.installed') toast('Радиомачта работает.');
    else if (e.type === 'shipyard.restored') toast('Верфь запущена.');
  }
  const un = S ? S.mail.filter(m => !m.read).length : 0; if (!boot && unreadWas >= 0 && un > unreadWas) sfx('ui_mail'); unreadWas = un;
}
let lastW = '', lastProdPush = 0;
function tick() {
  if (!S || !started || KICKED || document.hidden) return;
  if(AUTHORITY){if(MS.until&&now()>=MS.until){MS.until=0;MS.found=true;render();}if($('atlas').hidden)live();return;}
  const ev = R.advance(S, now());
  if (ev.length) { onEvents(ev); dirty(); render(); }
  else {
    const w = S.w.wood + '/' + S.w.metal + '/' + S.w.crystal;
    if (w !== lastW) { lastW = w; renderRes(); if (sheetFn) sheetFn(); if (Date.now() - lastProdPush > 60000) { lastProdPush = Date.now(); dirty(); } }
  }
  if (MS.until && now() >= MS.until) { MS.until = 0; MS.found = true; render(); }
  live();
}
setInterval(tick, 250);
function live() {
  const t = now();
  document.querySelectorAll('[data-cd]').forEach(e => { e.textContent = fmt((+e.dataset.cd - t) / 1000); });
  document.querySelectorAll('.pb[data-end]').forEach(e => { const t0 = +e.dataset.t0, en = +e.dataset.end, k = Math.min(1, Math.max(0, (t - t0) / Math.max(1, en - t0))); e.firstElementChild.style.width = (k * 100) + '%'; e.lastElementChild.textContent = fmt((en - t) / 1000); });
}
const pbar = (t0, end) => `<span class="pb" data-t0="${t0}" data-end="${end}"><i></i><b></b></span>`;
function show30(){
 if(G3)G3D.show(onLand()||document.hidden||$('earth35')?.open||!$('atlas').hidden?null:!$('mission').hidden?'mission':view);
}
new MutationObserver(show30).observe($('atlas'),{attributes:true,attributeFilter:['hidden']});
document.addEventListener('visibilitychange',show30);
function frame(t) { if (started && S && !document.hidden && !$('earth35')?.open) {
    if(onLand()&&$('atlas').hidden){
      if($('sky28'))$('sky28').hidden=true;
      if(!$('game').hidden)Crown36.draw(t,camP.c);
    }else if(window.Sky28)try { Sky28.frame(t,S,view,G3,camP.c,PLOT,R,now(),CLOUDS,SESS?.id,p2w,ship3); }
    catch(err){ console.warn('Atmosphere disabled',err); Sky28.stop(); window.Sky28=null; }
     if ($('atlas').hidden) { if (view === 'map') { placeShip(); fxWake(); } if (!$('mission').hidden) gangMove(); } } requestAnimationFrame(frame); }
requestAnimationFrame(frame);

/* ---------- камера сцены: тянуть пальцем, щипок или колесо — масштаб ---------- */
function Cam(viewEl, world, mxF, myF, minMul, cb) {
  const c = { x: 0, y: 0, s: 0, min: .3, max: 1.4, def: .5, mx: mxF, my: myF }, P = new Map(); let moved = 0, d0 = 0, tm = 0;
  const vw = () => viewEl.clientWidth || innerWidth, vh = () => viewEl.clientHeight || innerHeight;
  /* за край мира можно выйти на небольшой запас (mxF, myF — доля экрана): позади всегда небо */
  const clamp = () => {
    c.s = Math.min(c.max, Math.max(c.min, c.s)); const w = 1536 * c.s, h = 1024 * c.s, mx = vw() * c.mx, my = vh() * c.my;
    c.x = vw() - w - mx > mx ? (vw() - w) / 2 : Math.min(mx, Math.max(vw() - w - mx, c.x));
    c.y = vh() - h - my > my ? (vh() - h) / 2 : Math.min(my, Math.max(vh() - h - my, c.y));
  };
  const apply = () => { world.style.transform = `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) scale(${c.s.toFixed(4)})`; world.style.setProperty('--k', (1 / c.s).toFixed(3)); if (cb) cb(c, vw(), vh()); };
  const fit = () => {
    const cover = Math.max(vw() / 1536, vh() / 1024);
    if (viewEl.id === 'port') {
      // Width-limited default: the city no longer fills a narrow viewport by height.
      // Leave room to see both coastlines, the pier, cliffs and surrounding sky.
      c.min = Math.min(vw() / 2150, vh() / 1400);
      c.def = crowns()?Math.min(vw()/1660,vh()/945):Math.min(vw()/1680,vh()/900);
    } else {
      c.min = (minMul || 1) * Math.min(cover, Math.max(vh() / 1024, vw() / 1900));
      c.def = Math.min(cover, Math.max(vh() / 786, vw() / 1700));
    }
    c.max = Math.max(cover * 2.2, 1.15);
    if (!c.s) c.s = c.def;
    clamp(); apply();
  };
  /* точка мира (wx, wy) встаёт в долю экрана (sx, sy); anim — плавно */
  const center = (wx, wy, sx, sy, anim) => { if (anim) { world.style.transition = 'transform .35s ease'; clearTimeout(tm); tm = setTimeout(() => { world.style.transition = ''; }, 400); } c.x = vw() * (sx == null ? .5 : sx) - wx * c.s; c.y = vh() * (sy == null ? .5 : sy) - wy * c.s; clamp(); apply(); };
  const zoomAt = (px, py, k) => { const s0 = c.s; c.s = Math.min(c.max, Math.max(c.min, c.s * k)); c.x = px - (px - c.x) * c.s / s0; c.y = py - (py - c.y) * c.s / s0; clamp(); apply(); };
  const pd = () => { const a = [...P.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  viewEl.addEventListener('pointerdown', e => { world.style.transition = ''; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 1) moved = 0; if (P.size === 2) d0 = pd(); });
  viewEl.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (P.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) { c.x += dx; c.y += dy; clamp(); apply(); } }
    else if (P.size === 2) { const d = pd(), a = [...P.values()], r = viewEl.getBoundingClientRect(); if (d0) zoomAt((a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top, d / d0); d0 = d; moved = 99; }
  });
  const up = e => { P.delete(e.pointerId); if (P.size < 2) d0 = 0; };
  viewEl.addEventListener('pointerup', up); viewEl.addEventListener('pointercancel', up); viewEl.addEventListener('pointerleave', up);
  viewEl.addEventListener('wheel', e => { e.preventDefault(); const r = viewEl.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  viewEl.addEventListener('click', e => { if (moved > 8) { e.stopPropagation(); e.preventDefault(); } }, true);
  const reveal = (wx, wy) => { const sy = c.y + wy * c.s, lo = vh() * (viewEl.id === 'port' ? .16 : .44), hi = vh() * .8; if (sy >= lo && sy <= hi) return; world.style.transition = 'transform .35s ease'; clearTimeout(tm); tm = setTimeout(() => { world.style.transition = ''; }, 400); c.y += sy < lo ? lo - sy : hi - sy; clamp(); apply(); };
  return { c, fit, center, zoomAt, reveal };
}
const camP = Cam($('port'), $('pw'), .04, .08, 1, (c, w, h) => {
  if(crowns())Crown36.dirty();else if (G3) G3D.view('port', c.x, c.y, c.s, w, h);
  $('portZoomOut').disabled = c.s <= c.min + .001;
  $('portZoomIn').disabled = c.s >= c.max - .001;
}), camM = Cam($('map'), $('mw'), .42, .28, .93, (c, w, h) => { if (G3) G3D.view('map', c.x, c.y, c.s, w, h); });
const portCenter = () => camP.center(crowns()?768:G3?720:768,crowns()?468:G3?550:512);
const portZoom = k => {
  if (view !== 'port' || !$('mission').hidden) return;
  camP.zoomAt($('port').clientWidth / 2, $('port').clientHeight / 2, k);
};
$('portZoomOut').onclick = () => portZoom(1 / 1.2);
$('portZoomIn').onclick = () => portZoom(1.2);
const fit30=() => { if (!started) return; if (G3) G3D.resize(); if (view === 'port') {
  const ratio = camP.c.s / camP.c.def || 1;
  camP.c.s = 0; camP.fit();
  camP.c.s = camP.c.def * ratio; portCenter();
} else { camM.c.s = 0; camM.fit(); mapHome(); } };
addEventListener('resize',window.Mobile30?Mobile30.resize(fit30):fit30);

/* ---------- куда ведёт текущее задание ---------- */
function hintKey() {
  if (!S) return ''; const o = R.objectives(S).next, id = o && o.id; if (!id) return '';
  if (o.step) { const s = o.step, tr = S.ship.trip; return s.k === 'build' ? 'b:' + s.kind : s.k === 'craft' ? 'b:workshop' : s.k === 'home' ? (tr ? '' : 'n:H') : s.at && S.ship.at !== s.at && !tr ? 'n:' + s.at : ''; }
  const atH = S.ship.at === 'H' && !S.ship.trip;
  return ({ fly: atH ? 'n:K' : '', tether: 'n:K', board: 'n:K', home: S.ship.trip ? '' : 'n:H', pier: 'pier', land: 'pier', wh: 'b:warehouse', engine: S.run.engine === 'tethered' && atH ? 'n:K' : S.run.engine === 'carried' && S.run.carrier === S.uid && !S.ship.trip ? 'n:H' : '', mast: 'b:mast', yard: 'b:shipyard', scout: atH ? 'n:B' : '', radio: 'b:mast' })[id] || '';
}
const GO = {
  nika: () => openSheet('Экипаж', shCrew), ticket: () => openMail('leya'),
  letter: () => openMail('bram'), fly: () => toMap('K'), tether: () => toMap('K'), board: () => toMap('K'), home: () => toMap('H'), pier: () => { toPort(); openPier(); }, land: () => { toPort(); openPier(); },
  wh: () => { toPort(); openB('warehouse'); }, engine: () => S.run.engine !== 'carried' ? toMap('K') : S.run.carrier === S.uid ? toMap('H') : openSheet('Общее небо', shSky), mast: () => { toPort(); openB('mast'); }, yard: () => { toPort(); openB('shipyard'); }, scout: () => toMap('B'),
  radio: () => { toPort(); openB('mast'); }
};
function goStep(s) {   // нажатие на задание сюжета ведёт туда, где его выполняют
  if (s.k === 'build') { toPort(); openB(s.kind); }
  else if (s.k === 'craft') { toPort(); openB('workshop'); }
  else if (s.k === 'home') { if (atSite()) siteMap = true; toMap('H'); }
  else if (s.at && S.ship.at === s.at && !S.ship.trip) { siteMap = false; closeSheet(); render(); }
  else if (s.at) { if (atSite()) siteMap = true; toMap(s.at); }
  else openSheet('Журнал', shJournal);
}
function toPort() { view = 'port'; sel = null; render(); }
function toMap(n) { closeSheet(); view = 'map'; sel = n || null; render(); if (n) focusNode(n); }
function mapHome(anim) { camM.c.s = camM.c.min; camM.center(768, 570, .5, .5, anim); }
function focusNode(n, anim) { const N = R.nodes(S)[n]; if (N) camM.center(N.x, N.y - 40, .34, .55, anim); }

/* ---------- общий показ ---------- */
function render() {
  if (!started || !S) return;
  const site = !AS && atSite() && !siteMap, inM = !!AS || (S.ship.at === 'K' && !S.ship.trip) || site, sv = site && R.story(S), calm = site && !(sv && sv.step && sv.step.at === S.ship.at && sv.step.fx === 'storm');
  $('game').classList.toggle('inm', inM); $('mission').hidden = !inM; $('mission').classList.toggle('calm', !!calm);
  if(crowns()&&!onLand())Crown36.off();
  if (G3) { show30(); $('sky').className = inM && !calm ? 'storm' : ''; }
  if(crowns()&&!onLand())portSig='';
  const pv = $('port').hidden, mv = $('map').hidden; $('port').hidden = view !== 'port' || (G3 && inM); $('map').hidden = view !== 'map' || (G3 && inM);
  if (view === 'port' && pv) { const oldDef = camP.c.def; camP.fit(); if (oldDef !== camP.c.def) { camP.c.s *= camP.c.def / oldDef; portCenter(); } } if (view === 'map' && mv) { camM.fit(); if (!camM.inited) { camM.inited = 1; mapHome(); } }
  if (inM) renderMission();
  renderHud(); if (view === 'port') renderPort(); else renderMap();
  if (sheetFn) sheetFn();
  nextScene(); live(); sndScene(); fxState(); fxFlush(); anFlush();
}
document.addEventListener('click',e=>{if(e.target.closest('#club40')){closeSheet();open40()}});
const vipBox=document.createElement('dialog');vipBox.id='vip40';vipBox.ariaLabel='Привилегии VIP';document.body.append(vipBox);
let v40=null,owner40='',loading40=false,check40=0,focus40=0;
const vipLabel=()=>owner40===S?.uid&&v40?'VIP '+v40.level+(v40.daily||v40.battle||v40.chests<v40.level?' ●':''):'VIP …';
function draw40(note=''){
 const v=v40;
 const head='<header><b>Клуб небесных капитанов</b><button data-close aria-label="Закрыть">×</button></header>';
 if(!v){vipBox.innerHTML=head+'<p>'+(note||'Сверяем прогресс…')+'</p>';return}
 const l=v.level,n=focus40||l,top=v.steps.length;
 const names={3:'Кристалл',4:'Караван ресурсов',5:'Сундук порта',6:'Сундук капитана',7:'Сундук небес',8:'Стройка',9:'Исследование',19:'Материалы кузницы',25:'Талон выбора'};
 const grades=['','обычн.','необычн.','редк.','эпич.','легенд.','мифич.'];
 const describe=loot=>Object.entries(loot).map(([id,q])=>{const [k,r]=id.split('.');return names[k]+' ×'+q+(r>1?' ('+grades[r]+')':'')}).join(' · ');
 const pack={'4.1':1+Math.floor(n/3),'5.1':1+Math.floor(n/6)};
 if(n>=2)pack['8.1']=1+Math.floor(n/6);
 if(n>=4)pack['9.1']=1+Math.floor(n/8);
 if(n>=6)pack['6.1']=Math.floor(n/6);
 if(n>=10)pack['7.2']=1;
 if(n>=14)pack['25.2']=1;
 if(n>=19)pack['19.2']=n-18;
 if(n===20)pack['7.3']=1;
 const card=(op,icon,title,detail,label,enabled,target)=>'<article>'+I('ui/'+icon)+'<div><b>'+title+'</b><small>'+detail+'</small></div><button data-op="'+op+'" data-target="'+target+'" '+(enabled&&!loading40?'':'disabled')+'>'+label+'</button></article>';
 const c=v.chests+1;
 vipBox.innerHTML=head+'<div class="vipRank"><strong>VIP '+l+'</strong> '+nf(v.points)+(l===top?' · Максимум':' / '+nf(v.steps[l])+' очков')+'<progress max="'+(v.steps[l]||v.points)+'" value="'+v.points+'"></progress></div>'+
 '<p>Входов подряд · '+v.streak+'　 Сегодня +'+Math.min(200,25+25*v.streak)+' очков　 Завтра +'+Math.min(200,50+25*v.streak)+' · обновление в 00:00 UTC</p>'+
 '<output role="status">'+(note||(Object.keys(v.loot).length?'В инвентаре · '+describe(v.loot):''))+'</output>'+
 card('daily','item_chest','Ежедневный сундук','Набор VIP '+l+' · предметы поступят в инвентарь',v.daily?'Забрать':'Получен',v.daily,v.day)+
 card('battle','stat_attack','Первый бой дня','Нанесите урон на карте · +75 очков и сундук небес',v.won?'Получен':v.battle?'Забрать':'Нет боя',v.battle,v.day)+
 (c<=top?card('chest','action_captain','Сундук VIP '+c,describe({['7.'+Math.min(6,Math.ceil(c/3))]:1,'3.1':5*c,'6.1':c}),c<=l?'Открыть':'Закрыт',c<=l,c):'<p>Все сундуки уровней получены</p>')+
 '<p>Инвентарь доступен с главы 4. До этого предметы хранятся на сервере.</p><nav>'+v.steps.map((x,i)=>'<button data-rank="'+(i+1)+'" aria-pressed="'+(i+1===n)+'">'+(i+1)+'</button>').join('')+'</nav>'+
 '<h3>VIP '+n+' · '+nf(v.steps[n-1])+' очков '+(n===l?'· активен':n<l?'· пройден':'')+'</h3><p>Бонус к наградам за вход и задания сезона · дерево и металл +'+n+'% · опыт +'+Math.floor(n/2)+'% · кристаллы +'+Math.floor(n/3)+'%. Дробная часть отбрасывается.</p><p>Ежедневно · '+describe(pack)+'</p>';
}
async function vipRequest(op='status',target=0){
 if(loading40||!AUTHORITY||!S||!SESS?.at)return;
 const uid=S.uid;
 if(uid!==owner40){owner40=uid;v40=null}
 loading40=true;check40=Date.now()+60000;
 if(vipBox.open)draw40('Сверяем прогресс…');
 try{
  const data=await sbRest('POST','rpc/vip39',{op,target});
  if(uid!==S?.uid||!data?.steps)return;
  v40=data;check40=Date.now()+Math.max(60000,Math.min(3600000,(data.day+1)*86400000-Date.now()+1500));
  for(const el of document.querySelectorAll('.hero38 em'))el.textContent=vipLabel();
  if(vipBox.open){focus40=0;draw40(op!=='status'&&!Object.keys(data.loot).length?'Награда уже получена или пока недоступна.':'')}
  if(op!=='status'&&!$('atlas').hidden)window.KVAtlas?.refresh40()
 }catch{if(vipBox.open)draw40('Нет подтверждения. Откройте VIP ещё раз для проверки.')}
 finally{loading40=false;for(const b of vipBox.querySelectorAll('[data-op]'))if(['Забрать','Открыть'].includes(b.textContent))b.disabled=false}
}
function open40(){
 focus40=0;if(!vipBox.open)vipBox.showModal();vipBox.scrollTop=0;draw40();vipRequest()
}
vipBox.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-close'))vipBox.close();
 else if(b.dataset.rank){focus40=+b.dataset.rank;draw40();vipBox.scrollTop=vipBox.scrollHeight}
 else if(b.dataset.op)vipRequest(b.dataset.op,+b.dataset.target)
};
setInterval(()=>{if(started&&!document.hidden&&S&&SESS?.at&&(owner40!==S.uid||Date.now()>=check40))vipRequest()},3000);

window.raid44=payload=>sbRest('POST','rpc/raid44',payload);
window.city43=payload=>sbRest('POST','rpc/city43',payload);
window.stats42=target=>sbRest('POST','rpc/visitor42',{target});
const face41=['🦅','🦊','🐉','🦉','🦁','🐺','🐙','🐬','nika','bram','iva','tikhon','klim','mira','maren','yara'];
const rings41=['#c6d7dd','#ffce54','#4decca','#ff8592','#bf90ff','#72c3ff'];
const icon41=(a,r)=>'<b class="badge38" style="border-color:'+rings41[r]+'">'+(a<8?face41[a]:I('cap/'+face41[a]))+'</b>';
const box41=document.createElement('dialog');box41.id='profile41';box41.ariaLabel='Профиль игрока';document.body.append(box41);
let user41,tab41,stamp41=0;
function draw41(msg=''){
 const p=user41,a=p.stats,m=window.Book27,done=new Set(p.done),medals=p.done.filter(i=>i>=301&&i<=500).length;
 const power=p.hall*100+p.chapter*10+p.tiers*25;
 const cards=arr=>'<section>'+arr.map(([label,n])=>'<div><strong>'+nf(n)+'</strong>'+label+'</div>').join('')+'</section>';
 let body='';
 if(tab41===0)body=cards([['Мощь',power],['Опыт',p.xp],['Глава',p.chapter],['Зал',p.hall],['Бои',a.total],['Медали',medals]])+
 '<p>'+esc(p.bio||'Добавьте описание в разделе «Изменить».')+'</p><small>Мощь · зал '+p.hall*100+' + главы '+p.chapter*10+' + флоты '+p.tiers*25+'</small>';
 if(tab41===1)body=cards([['Всего боёв',a.total],['Победы',a.wins],['Поражения',a.losses],['Взаимные потери',a.mutual],['Без уничтожения',a.total-a.wins-a.losses-a.mutual],['Осады',a.siege],['Урон',a.damage],['Потеряно HP',a.lost],['Победы, %',a.total?Math.round(100*a.wins/a.total):0]])+'<small>По сохранённым донесениям глобальной карты, включая атаки и оборону. Каждый отчёт считается отдельно.</small>';
 if(tab41===2)body='<p>Медали · '+medals+' / 200　'+(p.chapter>=4?'<button data-journal>К наградам</button>':'Награды с главы 4')+'</p>'+(m?m.metrics.map(([key,label,title],i)=>{
 const start=301+5*i,ids=[0,1,2,3,4].map(j=>j+start),next=ids.find(id=>!done.has(id)),v=Number(p.life[key]||0);
 return '<article><b>'+esc(title)+'　'+ids.filter(id=>done.has(id)).length+'/5</b><small>'+esc(label)+' · '+(next?nf(v)+' / '+nf(m.rows[next-1][2])+(v>=m.rows[next-1][2]?' · Выполнено':''):'Все медали получены')+'</small></article>'
 }).join(''):'Обновите страницу, чтобы загрузить каталог.');
 if(tab41===3)body='<form><label>Ник · 2–20 символов<input name="nick" required minlength="2" maxlength="20"></label><label>О себе<input name="bio" maxlength="80"></label><p>Аватарка</p><div class="faces41">'+face41.map((x,i)=>'<button type="button" aria-label="Аватар '+(i+1)+'" data-face="'+i+'">'+icon41(i,p.frame)+'</button>').join('')+'</div><p>Рамка</p><div class="rings41">'+rings41.map((c,i)=>'<button type="button" aria-label="Рамка '+(i+1)+'" data-ring="'+i+'" style="color:'+c+'">◉</button>').join('')+'</div><footer><output></output><button type="submit">Сохранить</button></footer></form>';
 box41.innerHTML='<header><span id="face41">'+icon41(p.avatar,p.frame)+'</span><div><strong>'+esc(p.name)+'</strong><small>Ур. '+R.level({xp:p.xp}).lv+' · Мощь '+nf(power)+'</small></div><button data-vip>'+vipLabel()+'</button><button data-x aria-label="Закрыть">×</button></header><nav>'+['Профиль','Бои','Достижения','Изменить'].map((t,i)=>'<button data-tab="'+i+'" aria-pressed="'+(tab41===i)+'">'+t+'</button>').join('')+'</nav><main>'+msg+body+'</main>';
 box41.scrollTop=0;
 const form=box41.querySelector('form');if(!form)return;
 let av=p.avatar,ring=p.frame;
 form.elements.nick.value=p.name;form.elements.bio.value=p.bio;
 const preview=()=>{
  $('face41').innerHTML=icon41(av,ring);
  for(const btn of form.querySelectorAll('[data-face],[data-ring]'))btn.setAttribute('aria-pressed',String(+btn.dataset.face===av||+btn.dataset.ring===ring))
 };
 preview();
 form.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-face'))av=+b.dataset.face;if(b.hasAttribute('data-ring'))ring=+b.dataset.ring;preview()};
 form.onsubmit=async e=>{
  e.preventDefault();const out=form.querySelector('output'),btn=form.querySelector('[type=submit]'),uid=S.uid;
  if(btn.disabled)return;
  btn.disabled=true;out.textContent='Сохраняем…';
  try{
   const data=await sbRest('POST','rpc/profile41',{nick:form.elements.nick.value.trim(),av,ring,about:form.elements.bio.value.trim()});
   if(uid!==S?.uid)return;
   if(data.error){out.textContent=({TAKEN:'Ник уже занят',NAME:'Допустимы буквы, цифры, пробел, дефис и _'})[data.error]||'Проверьте данные';return}
   S.name=data.name;
   try{localStorage.setItem('sky38:tiers:'+uid+'badge',JSON.stringify([av%8,ring,data.bio,av>=8?av-8:null]))}catch{}
   header38();$('mapHero38').innerHTML=$('hero38').innerHTML;$('mapHero38')._html='';
   if(!$('atlas').hidden)window.KVAtlas?.refresh40();
   if(box41.open&&user41===p){user41=data;tab41=0;draw41('<p>Профиль сохранён</p>')}
   secureSync()
  }catch{out.textContent='Нет подтверждения. Откройте профиль заново.'}
  finally{btn.disabled=false}
 }
}
window.open41=async()=>{
 const seq=++stamp41,uid=S.uid;
 box41.innerHTML='<header>Профиль игрока<button data-x>×</button></header><p>Получаем данные…</p>';if(!box41.open)box41.showModal();box41.scrollTop=0;
 try{
  const p=await sbRest('POST','rpc/profile41',{});
  if(seq!==stamp41||uid!==S?.uid)return;
  user41=p;tab41=0;draw41()
 }catch{box41.querySelector('p').textContent='Не удалось загрузить профиль. Проверьте связь.'}
};
box41.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-x'))box41.close();
 if(b.hasAttribute('data-vip')){box41.close();open40()}
 if(b.hasAttribute('data-tab')){tab41=+b.dataset.tab;draw41()}
 if(b.hasAttribute('data-journal')){box41.close();if($('atlas').hidden)openWorld('stage-medals41');else KVAtlas.medals41()}
};

const amount38=new Intl.NumberFormat('ru-RU',{notation:'compact',maximumFractionDigits:1});
const fmt38=n=>n>=10000?amount38.format(n):nf(n);
function header38(j){
 if(!S)return;
 const hero=$(j?'mapHero38':'hero38'),bar=$(j?'mapRes38':'res'),wallet=j?.wallet||S.w;
 const me=j?.social?.players?.find(p=>p.rel==='me'),key='sky38:tiers:'+S.uid;
 let tiers=0,style38=me?.style20;
 try{
  if(me){localStorage.setItem(key,String(me.tiers));localStorage.setItem(key+'badge',JSON.stringify(me.style20||null))}
  else style38=JSON.parse(localStorage.getItem(key+'badge')||'null');
  tiers=Number(localStorage.getItem(key))||0
 }catch{}
 const score=me?.score??((S.b.hall||0)*100+S.chapter*10+tiers*25);
 const pilot=CAP[S.ship.pilot]||CAP.nika,lv=R.level(S).lv;
 const emblem38=['🦅','🦊','🐉','🦉','🦁','🐺','🐙','🐬'][style38?.[0]];
 const portrait38=Number.isInteger(style38?.[3])?icon41(8+style38[3],style38[1]):emblem38?'<b class="badge38" style="border-color:'+(['#c6d7dd','#ffce54','#4decca','#ff8592','#bf90ff','#72c3ff'][style38[1]]||'#edc371')+'">'+emblem38+'</b>':I(pilot.img);
 const avatar=portrait38+'<span><i>Ур. '+lv+'</i><em>'+vipLabel()+'</em><strong>Мощь '+fmt38(score)+'</strong></span>';
 if(hero._html!==avatar){hero.innerHTML=avatar;hero._html=avatar;hero.title=S.name+' · '+pilot.n+' · Мощь '+nf(score);hero.setAttribute('aria-label',hero.title+' · Уровень '+lv+' · '+vipLabel())}
 const html=R.RES.map(r=>'<span title="'+RN[r]+' '+nf(wallet[r])+'" class="'+(!j&&wallet[r]>=R.cap(S,r)?'full':'')+'">'+I(RI[r])+fmt38(wallet[r])+'</span>').join('');
 if(bar._html!==html){bar.innerHTML=html;bar._html=html}
 hero.onclick=e=>{e.stopPropagation();if(AUTHORITY&&e.target.closest('em'))return open40();if(AUTHORITY)return window.open41();openSheet('Профиль игрока',()=>'<div class="row">'+(emblem38?portrait38:I(pilot.img,'pic s'))+'<div><h3>'+esc(S.name)+'</h3><p>Уровень '+lv+' · Опыт '+nf(S.xp)+' · Мощь '+nf(score)+'</p>'+(AUTHORITY?'<button class="btn go" id="club40">'+vipLabel()+' · Привилегии и сундуки</button>':'')+'<p class="note">Мощь учитывает уровень зала, главу и ранги флотов. В городе берутся последние данные флотов с карты.</p></div></div>',1)};
 if(j)bar.onclick=()=>openSheet('Ресурсы карты',()=>R.RES.map(r=>'<div class="row">'+I(RI[r],'pic s')+RN[r]+' · '+nf(wallet[r])+'</div>').join(''),1)
}
window.mapHeader38=header38;
function renderRes(){header38()}
function renderHud() {
  $('worldButton').querySelector('span').textContent='Мир';
  $('worldButton').hidden=!AUTHORITY||!$('mission').hidden;
  $('quick35').hidden=$('worldButton').hidden||S.chapter<4;
  $('portZoom').hidden = view !== 'port' || !$('mission').hidden;
  renderRes(); lastW = S.w.wood + '/' + S.w.metal + '/' + S.w.crystal;
  const inM = !$('mission').hidden, fetch = S.run.rescued === 6, NN = R.nodes(S);
  const mt = AS ? 'Помощь капитану ' + (AS.owner_name || '') : inM && atSite() ? NN[S.ship.at].name : inM ? (fetch ? 'Трос в тумане' : 'Спасательная миссия') : '';
  if(!onLand())$('plate').textContent = mt || (view === 'port' ? 'Тихая Гавань' : 'Карта неба'); $('plate').hidden = G3 && inM;   // в 3D-рейсе табличка закрывала бы станцию — название уходит в уголок
  let c = `<span class="chip ch">${S.chapter > KS.LAST ? 'Сюжет пройден' : 'Глава ' + S.chapter}${G3 && inM ? ' · ' + esc(mt) : ''}</span>`;
  const j = S.job; if(S.job2)c+='<span class="chip">'+I('ui/item_hammer')+B[S.job2.kind].n+' <span data-cd="'+S.job2.end+'"></span></span>'; if(S.techJob)c+=`<span class="chip">${I('ui/item_compass')}Академия <span data-cd="${S.techJob.end}"></span></span>`; if (j) c += `<span class="chip">${I('ui/item_hammer')}${j.k === 'pier' ? 'Причал' : j.k === 'restore' ? 'Верфь' : B[j.kind].n} <span data-cd="${j.end}"></span></span>`;
  if (S.mj) c += `<span class="chip">${I('ui/map_beacon_icon')}Мачта <span data-cd="${S.mj.end}"></span></span>`;
  if (S.ship.upg) c += `<span class="chip">${I('ui/action_fleet')}Корабль <span data-cd="${S.ship.upg.end}"></span></span>`;
  if (S.cj) c += `<span class="chip">${I(IT[S.cj.item].ic)}${IT[S.cj.item].n}${S.cq.length ? ' +' + S.cq.length : ''} <span data-cd="${S.cj.end}"></span></span>`;
  if (S.st && S.st.job && !inM) c += `<span class="chip">${I('ui/action_quests')}Работа на месте <span data-cd="${S.st.job.end}"></span></span>`;
  const tr = S.ship.trip, yr = (R.BAL.node[S.ship.at] || R.BAL.node.M).r; if (tr) c += `<span class="chip">${I('ui/item_compass')}${esc((NN[tr.route[tr.route.length - 1]] || NN.H).name.replace('Станция ', ''))} <span data-cd="${tr.t[tr.t.length - 1]}"></span></span>`;
  else if (S.ship.load) c += `<span class="chip">${I(RI[yr])}Погрузка ${S.ship.hold[yr]}/${R.BAL.ship[S.ship.tier].cargo}</span>`;
  $('chips').innerHTML = c;
  const un = S.mail.filter(m => !m.read).length; $('mailDot').hidden = !un; $('mailDot').textContent = un;
  const o = R.objectives(S), nx = o.next;
  $('obj').innerHTML = nx ? `${I(objIc(nx))}<span><small>ГЛАВА ${o.chapter} · ${esc(o.title).toUpperCase()}</small><b>${esc(nx.text)}</b></span><i>›</i>`
    : `${I('ui/action_home')}<span><small>СЮЖЕТ ПРОЙДЕН · ОБРАТНЫЙ РЕЙС</small><b>Все 21 глава позади. Порт и корабль остаются вашими</b></span>`;
  $('obj').dataset.go = nx ? nx.id : '';
  if(nx&&o.chapter<=3&&hints33[nx.id]){
    $('obj').title=hints33[nx.id];
    $('obj').querySelector('small').textContent='ГЛАВА '+o.chapter+' · ШАГ '+(o.list.indexOf(nx)+1)+' ИЗ '+o.list.length+' · НАЖМИТЕ';
  }else $('obj').title='';
  const oid = nx ? o.chapter + ':' + nx.id : 'end'; if (objWas && oid !== objWas) { sfx('ui_quest'); fxq('ui|obj', 'ui_quest_unlock', .8); } objWas = oid;   // задание сменилось
  const sw = $('swap'); sw.firstElementChild.src = 'kv/ui/' + (view === 'port' ? 'action_quests' : 'action_home') + '.webp'; sw.lastElementChild.textContent = view === 'port' ? 'Сюжет' : 'Порт';
  const hk = hintKey(), want = hk.startsWith('n:') ? 'map' : hk ? 'port' : ''; sw.classList.toggle('pulse', !inM && !!want && want !== view);
  $('side').querySelector('[data-open=mail]').classList.toggle('pulse', !!nx && (nx.id === 'letter' || nx.id === 'ticket'));
  $('side').querySelector('[data-open=crew]').classList.toggle('pulse', !!nx && nx.id === 'nika');
  renderNcard();
}
$('obj').onclick = () => { const g = $('obj').dataset.go, nx = R.objectives(S).next; if (nx && nx.step) goStep(nx.step); else if (g && GO[g]) GO[g](); else openSheet('Журнал', shJournal); };
$('swap').onclick = () => { if (view === 'port') toMap(null); else toPort(); };
$('res').onclick = () => openSheet('Склад', shStore, 1);
let joining34=false;
window.friend34=ticket=>sbRest('POST','rpc/friend34',{ticket});
async function openWorld(researchScope=null) {
 if(!AUTHORITY||!S)return;
 if(S.chapter<4){toast('Глобальная карта откроется после третьей главы.',1);return;}
 if(!window.KVAtlas){toast('Обновите страницу, чтобы открыть карту.',1);return;}
 if(joining34)return;
 const url=new URL(location.href),ticket=url.searchParams.get('crew34');
 if(ticket&&researchScope===null){
  if(!/^[0-9a-f-]{36}$/i.test(ticket)||!confirm('Открыть мир друга? При первом входе на карту город получит ближайший свободный участок вашей школы. Уже построенный город останется на месте.')){
   url.searchParams.delete('crew34');history.replaceState(null,'',url);return
  }
  joining34=true;
  try{
   const result=await window.friend34(ticket);
   if(!result.home){
    toast(({FULL:'Мир заполнен. Попробуйте позже.',OTHER:'Город уже в другом мире. Перенос между мирами недоступен.',EXPIRED:'Приглашение устарело. Попросите новую ссылку.'})[result.code]||'Приглашение недоступно.',1);
    if(result.code!=='FULL'){url.searchParams.delete('crew34');history.replaceState(null,'',url)}
    return
   }
   KVAtlas.invite34(result.home);url.searchParams.delete('crew34');history.replaceState(null,'',url)
  }catch{toast('Не удалось проверить приглашение. Нажмите «Мир» ещё раз.',1);return}
  finally{joining34=false}
 }
 closeSheet();KVAtlas.open(payload=>secureFetch(payload,["map_tick","map_action"].includes(payload.op)?"kv-wing":"kv-game"),()=>{toPort();secureSync();},researchScope,SESS?.id);
}
$('worldButton').onclick=()=>{
 if(!AUTHORITY||!S||!SESS?.id)return;
 if(new URLSearchParams(location.search).has('crew34'))return openWorld();
 if(!window.World35||!window.Map35||!window.Earth35||!window.March35){toast('Загрузите карту при подключении к сети.',1);return}
 closeSheet();
 const active35=SESS.id;
 World35.open(payload=>{
  if(SESS?.id!==active35)throw Error('no token');
  return sbRest('POST','rpc/world35',{payload});
 },()=>openWorld(),()=>$('hero38')?.querySelector('img')?.getAttribute('src'),show30);
};
let owner36='',busy36=false,next36=0;
async function poll36(){
 const id=SESS?.id||'';
 if(owner36!==id){owner36=id;next36=0;window.KVAtlas?.preview36([])}
 if(!id||busy36||$('earth35')?.open||$('harborChat')?.open||document.hidden||!navigator.onLine||!$('atlas').hidden||!$('quick35').getClientRects().length||Date.now()<next36)return;
 busy36=true;
 try{
  const rows=await sbRest('POST','rpc/chat_preview36',{});
  if(id===SESS?.id&&Array.isArray(rows))window.KVAtlas?.preview36(rows);
  next36=Date.now()+8000
 }catch{next36=Date.now()+22000}finally{busy36=false}
}
setInterval(poll36,1500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){next36=0;poll36()}});
$('cityChat35').onclick=()=>openWorld('chat35');
window.portShortcut37=scope=>{
 if(scope==='settings')return openSheet('Настройки',shMenu,1);
 if(!AUTHORITY||S.chapter<4){
  if(scope==='mail37')return openSheet('Письма',shMail);
  if(scope==='stage-captains')return openSheet('Экипаж',shCrew);
  return toast('Раздел откроется на глобальной карте с 4-й главы.',1)
 }
 return openWorld(scope)
};
$('cityBag35').onclick=()=>openWorld('stage-bag');
$('side').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (!b) return; ({ sky: () => openSheet('Общее небо', shSky), journal: () => openSheet('Журнал', shJournal), mail: () => openSheet('Письма', shMail), crew: () => openSheet('Экипаж', shCrew), menu: () => openSheet('Меню', shMenu, 1) })[b.dataset.open](); });

/* ---------- порт ---------- */
let portSig = '';
function plotShown(kind) { return kind === 'warehouse' ? S.run.rescued === 6 : (S.b.shipyard | 0) >= 1; }
function b3id(kind, lv) {   // модель здания нужного уровня
  if (kind === 'mast') return 'props/radio_mast';
  if (kind === 'shipyard' && !lv) return 'buildings/shipyard_damaged';
  return 'buildings/' + (B3[kind] || kind) + '_t' + Math.max(1, Math.min(5, lv));
}
/* картинки для окон: в 3D — снимки моделей из набора, иначе рисованные */
const bsrc = (kind, lv) => { const id = b3id(kind, lv).split('/')[1]; return /_t[1-5]$/.test(id) ? 'kv/x/b/' + id + '.webp' : 'kv3d/pv/' + id + '.webp'; };
const realmPic=(kind,tier,cls='pic')=>{
 const nation=RealmArt.read(SESS?.id);
 if(!nation||kind==='mast'||(kind==='shipyard'&&!tier))return '';
 return '<img class="'+cls+' pv" src="'+Realm3D.icon(nation,B3[kind]||kind,tier||1).toDataURL()+'" alt="">'
};
const bpic = (kind, lv) => (onLand()&&Crown36.card(kind,lv,'pic'))||legacybpic(kind,lv);
const legacybpic = (kind, lv) => RealmArt.read(SESS?.id)&&kind!=='mast'&&(kind!=='shipyard'||lv) ? realmPic(kind,lv) : G3 ? `<img class="pic ${/\/x\//.test(bsrc(kind, lv)) ? 'rv' : 'pv'}" src="${bsrc(kind, lv)}" alt="">` : `<img class="pic" src="kv/${B[kind].img(Math.max(1, lv))}.webp" alt="">`;
const bnext = (kind, lv) => (onLand()&&Crown36.card(kind,lv,'nx'))||legacybnext(kind,lv);
const legacybnext = (kind, lv) => RealmArt.read(SESS?.id) ? realmPic(kind,lv,'nx') : G3 && lv >= 1 && lv <= 5 && /\/x\//.test(bsrc(kind, lv)) ? `<img class="nx rv" src="${bsrc(kind, lv)}" alt="">` : '';
const spic = (tier, cls) => RealmArt.read(SESS?.id) ? realmPic('ship',tier,cls) : M3D ? `<img class="${cls} pv" src="kv3d/pv/frigate_t${tier}${tier === 5 ? '_gold' : ''}.webp" alt="">` : `<img class="${cls}" src="kv/ship/frigate_${tier}.webp" alt="">`;
const shipId = () => Realm3D.model(M3D, RealmArt.read(SESS?.id), 'ships/frigate_t' + S.ship.tier + (S.ship.tier === 5 ? '_gold' : ''));
function box3(id, px, py, s) {   // рамка модели в точках кадра: низ по центру (x, y), ширина, высота
  const d = G3D.dim(id) || [-2, 0, -2, 2, 3, 2]; s = s || BS; const front = d[5] * s * ZPX;
  return { x: px, y: py + front, w: Math.max(d[3] - d[0], d[5] - d[2]) * s * 35, h: d[4] * s * YPX + front - d[2] * s * ZPX * .6 };
}
function people() {   // кто ходит по острову; точки — середины улиц между рядами участков
  const L = [], P = (k, id, pts, s) => L.push({ k: 'c:' + k, id: 'characters/' + id, p: [pts[0][0], 0, pts[0][1]], s: s || PS, walk: pts });
  if(S.b.market && window.Sky28?.busy()) P('trader28','passenger_f',[[-12,-7.5],[-5,-7.5],[-5,.2],[-10,.2]]);
  P('nika', 'nika', [[3.4, .2], [-2.6, .1], [8.6, .4]]);
  if (S.run.rescued === 6) {
    P('lea', 'lea', [[9.2, 7.7], [4.2, 7.5], [12.4, 10.6]], 1.05); L[L.length - 1].idle = 'crew_lookout'; P('p1', 'passenger_m', [[12.6, 9.4], [9.6, 14.2]]); P('p2', 'passenger_f', [[-1.6, 7.6], [3, 7.9]]);
    P('p3', 'passenger_m', [[-6.4, .2], [-11.6, 0]]); P('p4', 'passenger_f', [[11.8, .6], [15.2, -.4]]); P('p5', 'dockworker', [[9.4, 15.4], [12.2, 15.8]]);
  }
  if (S.crew.indexOf('tikhon') >= 0) P('tikhon', 'tikhon', [[-4.6, 7.6], [-9.4, 7.4], [-1.2, 7.8]]);
  if (S.crew.indexOf('bram') >= 0) P('bram', 'bram', [[13.6, 7.4], [10.2, 7.6]]);
  P('post', 'postal_worker', [[-3.5, -7.5], [5.5, -7.4], [-9, -7.6]]);                      // порт почтовый: почтальон ходит верхней улицей с первого дня
  if ((S.b.shipyard | 0) >= 1 && !S.ship.upg) P('yard', 'shipwright', [[7.9, 14.7], [4.6, 14.9]]);   // корабел у верфи
  /* рабочие: стоят лицом к месту работы и стучат молотком, пока идёт стройка, ремонт или установка */
  const W = (k, id, at, dx, dz) => L.push({ k: 'w:' + k, id: 'characters/' + id, p: [at[0] + dx, at[1] || 0, at[2] + dz], r: Math.atan2(-dx, -dz) * 180 / Math.PI, s: PS, clip: id === 'shipwright' ? 'crew_hammer' : 'crew_repair', clip0: 'Work' });
  const j = S.job, plot = kind => { const q = PLOT[R.plots26(S,kind)]; return p2w(q[0], q[1]); };
  if (j && j.k === 'build') { const at = plot(j.kind); W('b1', 'shipwright', at, 2.5, 2.9); W('b2', 'dock_engineer', at, -2.6, 2.7); }
  if(S.job2)W('second','shipwright',plot(S.job2.kind),2.5,2.9);
  if (j && j.k === 'restore') { const at = plot('shipyard'); W('r1', 'shipwright', at, 2.7, 3.1); W('r2', 'dock_engineer', at, -2.4, 3.2); }
  if (j && j.k === 'pier') { W('p1', 'dock_engineer', [11.8, 0, 17], -1.5, -2.2); W('p2', 'shipwright', [11.8, 0, 17], 1.9, -2.6); }
  if (S.ship.upg) W('u1', 'shipwright', plot('shipyard'), 2.7, 3.1);
  if (S.mj) W('m1', 'dock_engineer', [15.68, 0, 6.1], -1.6, 1.7);
  return L;
}
const CLOUDS = [[-23, -6, -6], [-19, -8, 19], [21, -7, -20], [23, -12, 15], [-5, -6, -23], [4, -13, 24]];
function renderPort() {
  const nation19=RealmArt.read(SESS?.id);
  const hint = hintKey(), sh = S.ship, j = S.job, home = sh.at === 'H' && !sh.trip, eng = S.run.engine;
  const sig = JSON.stringify([nation19,S.city26,S.job2,S.academyLv,S.b, j && [j.k, j.kind, j.end], S.mj && S.mj.end, sh.upg && sh.upg.end, S.pier, home, sh.tier, S.run, S.fl, S.crew.length, hint, G3]);
  if(crowns()){
    if(!$('mission').hidden)return;
    if(portSig==='earth36:'+sig)return;
    portSig='earth36:'+sig;
    Crown36.sync(S,R,B,hint,plotShown,pbar,LOCK,esc);
    if(hint!==renderPort.hint){
     renderPort.hint=hint;
     const p=hint==='pier'?[768,852]:hint.startsWith('b:')?Crown36.preview(hint.slice(2)):null;
     if(p)camP.reveal(...p);
    }
    return
  }
  if (sig === portSig) return; portSig = sig;
  if (hint !== renderPort.hint) { renderPort.hint = hint; const hp = hint === 'pier' ? (G3 ? [1150, 880] : [1250, 800]) : hint.startsWith('b:') ? PLOT[R.plots26(S,hint.slice(2))] : null; if (hp) camP.reveal(hp[0], hp[1]); }
  let h = ''; const L = [];
  for (const kind in B) {
    const lv = S.b[kind], pos = PLOT[R.plots26(S,kind)], job = R.jobFor(S,kind), hn = hint === 'b:' + kind ? ' hint' : '', st = `left:${pos[0]}px;top:${pos[1]}px;z-index:${pos[1]}`;
    const wp = kind === 'mast' ? [15.68, .02, 6.1] : p2w(pos[0], pos[1]), yaw = kind === 'mast' ? 0 : -22;
    if (lv != null) {
      let ex = '<i class="hit"></i>', off = '';
      if (kind === 'shipyard' && lv === 0) { off = ' off'; if (!G3) ex += I('fx/smoke', 'fx'); if (j && j.k === 'restore') ex += pbar(j.t0, j.end); else if (eng === 'installed') ex += `<span class="tag warn">${I('ui/item_hammer')}Запустить</span>`; }
      if (kind === 'shipyard' && sh.upg) ex += pbar(sh.upg.t0, sh.upg.end);
      if (kind === 'mast') { if (S.mj) ex += pbar(S.mj.t0, S.mj.end); else if (eng === 'port' && (S.b.warehouse | 0) >= 1) ex += `<span class="tag warn">${I('x/item/spare_engine')}Поставить двигатель</span>`; else if (S.fl.clocks && !S.fl.mira) ex += `<span class="tag warn">${I('ui/map_beacon_icon')}Включить приёмник</span>`; if (eng !== 'installed') off = ' off'; }
      const l26=R.cityLevel(S,kind);
      if(G3&&l26>=6){
       const [x,y,z]=wp;
       L.push({k:'lamp26:'+kind,id:'decor/garden_lamp',p:[x-2.1,y,z+1.8],s:.95});
       if(l26>=10)L.push({k:'flag26:'+kind,id:'live/wind_flags',p:[x+2.1,y,z+1.6],s:.85,clip:'env_flags_wave'});
       if(l26>=15)L.push({k:'bush26:'+kind,id:'decor/flower_bush',p:[x-1.4,y,z+2.2],s:.62});
       if(l26>=20)L.push({k:'jewel26:'+kind,id:'props/crystals',p:[x+1.45,y,z+2.2],s:.6});
       if(l26===25)L.push({k:'crown26:'+kind,id:'props/beacon_lens',p:[x,y+5.5,z],s:.7,bob:.12})
      }
      if(l26>5&&!job)ex+='<span class="tag" style="color:#ffe488">'+('◆'.repeat(Math.floor(l26/5)))+' '+l26+'</span>';
      if (job) ex += pbar(job.t0, job.end);
      if (G3) { const id = Realm3D.model(M3D,nation19,b3id(kind, lv)), b = box3(id, pos[0], pos[1]); L.push({ k: 'b:' + kind, id, p: wp, r: yaw, s: BS*(1+.025*Math.floor(Math.max(0,l26-5)/5)), clip: lv >= 1 ? BCL[kind] : null }); h += `<div class="sp g3${hn}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;z-index:${pos[1]}" data-tap="b:${kind}">${ex}</div>`; }
      else { const w = kind === 'hall' || kind === 'shipyard' ? 200 : 180; h += `<div class="sp${off}${hn}" style="${st};width:${w}px;height:${w}px" data-tap="b:${kind}"><img src="kv/${B[kind].img(lv)}.webp" alt="${B[kind].n}" draggable="false">${ex}</div>`; }
    } else if (job) {
      if (G3) { const b = box3('buildings/construction_site', pos[0], pos[1]); L.push({ k: 'b:' + kind, id: 'buildings/construction_site', p: wp, r: yaw, s: BS }); h += `<div class="sp g3" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;z-index:${pos[1]}" data-tap="b:${kind}"><i class="hit"></i>${pbar(job.t0, job.end)}</div>`; }
      else h += `<div class="plot site" style="${st}" data-tap="b:${kind}">${I('b/construction_site')}${pbar(job.t0, job.end)}</div>`;
    } else if (plotShown(kind)) {
      const x = R.buildCheck(S, kind), lock = ['later','hall','chapter'].includes(x.why);
      if (G3) L.push({ k: 'p:' + kind, id: lock ? '#lock' : '#plot', p: [wp[0], .07, wp[2]], size: 4.8 });
      h += `<div class="plot${G3 ? ' g3' : ''}${lock ? ' lock' : ''}${hn}" style="${st}" data-tap="b:${kind}"><b>${lock ? LOCK : '+'}</b></div>`;
    }
  }
  if (home) {
    const tag = S.run.aboard ? `<span class="tag">${I('ui/action_alliance')}${S.run.aboard} на борту</span>` : '';
    if (G3) { L.push({ k: 'ship', id: shipId(), p: [17.6, 4.745, 13.6], r: -56, s: 1.46, bob: .05, clip: 'ship_landing', still: 1 });   /* стоит в позе конца посадки: корпус опущен на 0,75 м (× размер 1,46), поэтому место на 1,095 м выше прежнего */ h += `<div class="sp g3" style="left:1283px;top:772px;width:236px;height:226px;z-index:900" data-tap="pier"><i class="hit"></i>${tag}</div>`; }
    else h += `<div class="sp bob" style="left:1362px;top:812px;width:270px;height:270px;z-index:900" data-tap="pier"><img src="kv/ship/frigate_${sh.tier}.webp" alt="Корабль" draggable="false"><i class="hit"></i>${tag}</div>`;
  }
  const city=S.city26||{};
  for(let i=0;i<(city.land||0);i++){
   const x=-13+i*12;
   L.push({k:'land'+i,id:'world/island_grass',p:[x,-1,-21],s:1.25},{k:'house'+i,id:'buildings/'+(B3.farm||'farm')+'_t1',p:[x,0,-21],s:.7});
   if(!G3)h+='<div class="sp" style="left:'+(720+32*x)+'px;top:130px;width:105px;height:105px">'+I(B.farm.img(1))+'</div>'
  }
  if(city.decor)L.push({k:'decor26',id:['','decor/tree_cherry','decor/fountain','decor/flower_bush'][city.decor],p:[-9,0,13],s:1.35});
  for(let i=0;i<(city.wall||0)*2;i++)L.push({k:'wall'+i,id:'decor/wooden_fence',p:[-14+i*2.65,0,14],s:1});
  for(let i=0;i<(city.turrets||0);i++)L.push({k:'gun'+i,id:'buildings/watchtower_t'+city.wall,p:[-14+i*9,0,13.5],s:.72});
  if(!G3&&(city.wall||city.decor))h+='<div class="tag" style="left:32%;top:80%">Стена '+(city.wall||0)+' · Башни '+(city.turrets||0)+' · '+(['','Сакура','Фонтан','Цветник'][city.decor]||'')+'</div>';
  $('pobj').innerHTML = h;
  if(nation19 && !G3){
   for(const [selector,kind] of [['b:hall','hall'],['b:shipyard','flag'],['b:academy','flag']]){
    const anchor=$('pobj').querySelector('[data-tap="'+selector+'"]'),art=RealmArt.art(nation19,kind);
    if(!anchor||!art)continue;
    const badge=new Image();badge.src=art.toDataURL();badge.alt='';badge.style.cssText='position:absolute;pointer-events:none;z-index:2;object-fit:contain;left:-10%;top:-12%;width:'+(kind==='hall'?62:39)+'%;height:auto';anchor.append(badge)
   }
  }
  const pier = $('pier'); pier.className = hint === 'pier' ? 'hint' : '';
  pier.innerHTML = !S.pier ? (j && j.k === 'pier' ? `<span class="tag">${I('ui/item_hammer')}Ремонт <span data-cd="${j.end}"></span></span>` : `<span class="tag warn">${I('ui/item_hammer')}Причал разбит</span>`) : (S.run.aboard === 6 && home ? `<span class="tag warn">${I('ui/action_alliance')}Высадить людей</span>` : '');
  if (!G3) return;
  L.push({ k: 'isl', id: 'port/home_island' }, { k: 'pier', id: S.pier ? 'decor/wooden_pier' : 'decor/pier_damaged', p: [11.8, 0, 17], r: 20, s: 1.7 });
  CLOUDS.forEach((p, i) => L.push({ k: 'cl' + i, id: 'decor/cloud_bank', p, r: 42, s: 1.64, clip: 'env_storm_breathe', cs: .5, ph: i }));
  for (const d of DECO) if (d[0] === 0 || (d[0] === 1 ? S.pier : (S.b.shipyard | 0) >= 1)) L.push({ k: 'd:' + d[1], id: d[2], p: d[3], r: d[4], s: d[5], clip: d[6] || null, ph: d[3][0] });
  if (eng === 'port' || eng === 'installed') L.push({ k: 'meng', id: 'props/spare_engine', p: [14.2, 0, 7.1], r: 28, s: .62 });
  if (eng === 'installed') L.push({ k: 'mlight', id: '#glow', p: [15.68, 4.64 * BS, 6.1], col: 0x8ff2ff, size: .24, pulse: .3 });
  if ((S.b.shipyard | 0) >= 1) L.push({ k: 'paths', id: 'port/garden_paths' });
  if(S.b.market && S.b.shipyard && window.Sky28?.busy()) L.push({k:'merchant28',id:'ships/cargo_transport',p:[19,3,9],s:1.08,r:-75,clip:'Cruise_spin'});
  G3D.sync('port', L.concat(people()));
}
$('pw').addEventListener('click', e => { const t = e.target.closest('[data-tap]'); if (!t) return; const k = t.dataset.tap; if (k === 'pier') openPier(); else if (k.startsWith('b:')) openB(k.slice(2)); });

/* ---------- карта ---------- */
const NSP = { H: ['map/city_blue', 250], B: ['map/relay_beacon', 176], K: ['map/lighthouse', 214], M: ['map/stone_node', 204], F: ['map/timber_node', 196] };
const N3 = { H: ['world/city_blue', 8.4, -18], B: ['world/relay_beacon', 5.4, 0], K: ['campaign/kromka_station', 7.4, 0], M: ['world/metal_node', 6.4, 0], F: ['world/timber_node', 6, 0] };   // модель, ширина в метрах, поворот
/* место сюжета (story.js): рисунок для запасного вида и модель для 3D берутся из описания главы */
const nsp = n => NSP[n] || ['map/' + R.nodes(S)[n].story.m2, 200];
const n3 = n => N3[n] || [R.nodes(S)[n].story.m, R.nodes(S)[n].story.w || 6.4, 0];
const SHORT = { H: 'Гавань', B: 'Буй', K: 'Кромка', M: 'Рудник', F: 'Лес' };
const cityId = () => { const h = Math.min(5, S.b.hall | 0); return h >= 2 ? 'world/city_stage_t' + h : 'world/city_blue'; };   // наш город на карте по уровню зала порта
const ISL3 = [['decor/island_flower_meadow', 190, 250, 150], ['world/island_forest', 520, 890, 140], ['decor/island_crystal_grove', 1420, 560, 120], ['decor/island_mushroom', 930, 130, 120], ['world/island_forest', 1430, 110, 130], ['decor/floating_rock_arch', 420, 420, 84], ['decor/island_split_waterfall', 1300, 930, 124],
  ['decor/island_frost_bridge', 640, 80, 110], ['decor/island_volcanic', 1490, 800, 96], ['decor/island_desert_arch', 90, 900, 104]];
const ISL = [['island_grass', 190, 250, 150], ['island_forest', 520, 890, 140], ['island_rocky', 1420, 560, 120], ['island_grass', 930, 130, 120], ['island_forest', 1430, 110, 130], ['island_rocky', 420, 420, 100], ['island_grass', 1300, 930, 110]];
const kGone = () => S.run.aboard === 6 || S.run.rescued === 6;
function nodeName(n) { if (n === 'K') return !kGone() ? 'Станция «Кромка»' : S.run.engine === 'tethered' ? 'Трос с двигателем' : 'Здесь была «Кромка»'; return (R.nodes(S)[n] || {}).name || ''; }
const nscale = (id, w) => { const d = G3D.dim(id); return w / Math.max(d[3] - d[0], d[5] - d[2]); };
function mapStatic() {
  if (G3 || $('misl').firstChild) return;
  $('misl').innerHTML = ISL.map(a => `<img class="isl" src="kv/map/${a[0]}.webp" style="left:${a[1]}px;top:${a[2]}px;width:${a[3]}px" alt="" draggable="false">`).join('');
}
function ship3() {   // корабль на карте: место и курс
  const p = R.shipPos(S, now()), w = mp2w(p.moving ? p.x : p.x + 104, p.moving ? p.y : p.y + 16);
  return { p: [w[0], 3, w[2]], r: p.moving ? Math.atan2(p.hx / 32, p.hy / ZPX) * 180 / Math.PI : -56 };
}
function map3(onTrip) {
  const N = R.nodes(S), L = [], Rn = S.run;
  for (const n in N) {
    const w = mp2w(N[n].x, N[n].y), id = n === 'H' ? cityId() : n3(n)[0];
    if (n === 'K' && !kGone()) L.push({ k: 'vortex', id: 'decor/cloud_vortex', p: [w[0], -2.6, w[2]], s: 1.5, clip: 'env_cloud_vortex' });
    if (n === 'K' && kGone()) {
      L.push({ k: 'n:K', id: 'props/sensor_buoy', p: [w[0], .2, w[2]], s: 1.7, bob: .12 });
      if (Rn.engine === 'tethered') L.push({ k: 'keng', id: 'props/spare_engine', p: [w[0], -3.7, w[2]], r: 20, s: .9 }, { k: 'kcab', id: 'props/tow_cable', p: [w[0], .3, w[2]], to: [w[0], -3.7 + 1.835 * .9, w[2]] });
    } else if (id === 'props/sensor_buoy') [[-1.5, .3], [0, -1], [1.6, .5]].forEach((q, i) => L.push({ k: 'n:' + n + i, id, p: [w[0] + q[0], .2, w[2] + q[1]], s: 1.5, bob: .12, ph: i }));   // три буя главы 5
    else L.push({ k: 'n:' + n, id, p: w, s: nscale(id, n3(n)[1]), r: n3(n)[2] });
  }
  const ed = mp2w(N.B.x + 150, N.B.y + 50); L.push({ k: 'edock', id: 'campaign/empty_dock', p: [ed[0], -.6, ed[2]], s: nscale('campaign/empty_dock', 4.2), r: -30 });
  ISL3.forEach((a, i) => { if (Object.keys(N).some(n => Math.hypot(N[n].x - a[1], N[n].y - a[2]) < 210)) return; const w = mp2w(a[1], a[2]), id = a[0]; L.push({ k: 'i' + i, id, p: [w[0], -1.2, w[2]], s: nscale(id, a[3] / 34), r: i * 50 }); });
  [[150, 700], [620, 210], [1040, 700], [1420, 380], [760, 1010], [60, 60]].forEach((c, i) => { const w = mp2w(c[0], c[1]); L.push({ k: 'c' + i, id: 'decor/cloud_bank', p: [w[0], -8 - i % 3 * 2, w[2]], s: 1 + i % 2 * .35, r: i * 37, clip: 'env_storm_breathe', cs: .5, ph: i }); });
  for (const e of R.edges(S)) {   // маршруты: точки между островами
    const a = mp2w(N[e[0]].x, N[e[0]].y), b = mp2w(N[e[1]].x, N[e[1]].y), dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), on = onTrip(e[0], e[1]), pts = [];
    for (let t = 4.3; t <= len - 4.3; t += 1.25) pts.push([a[0] + dx * t / len, a[2] + dz * t / len]);
    L.push({ k: 'r:' + e[0] + e[1] + (on ? '*' : ''), id: '#route', pts, p: [0, .12, 0], size: on ? .66 : .5, col: on ? 0xffd54a : 0xffffff });
  }
  ghosts().forEach(g => { const q = ghostAt(g.trip); if (!q) return; const w = mp2w(q.x, q.y); L.push({ k: 'o:' + g.id, id: 'markers/fleet_' + (SCOL[g.school] || 'blue'), p: [w[0], 2.6, w[2]], r: Math.atan2(q.hx / 32, q.hy / ZPX) * 180 / Math.PI, s: 2.4, bob: .12 }); });   // корабли других капитанов
  const s3 = ship3(), fly = !!S.ship.trip; L.push({ k: 'ship', id: shipId(), p: s3.p, r: s3.r, s: 1.05, bob: fly ? .12 : .05, clip: fly ? 'Cruise_spin' : 'ship_hover', clip0: 'Cruise_spin' });
  G3D.sync('map', L); turnWas = null;
}
let mapSig = '', turnWas = null;
function renderMap() {
  mapStatic(); const N = R.nodes(S), hint = hintKey(), tr = S.ship.trip, sv = R.story(S);
  const sig = JSON.stringify([S.run, S.fl, S.b.shipyard, S.b.hall, S.chapter, S.mine.left > 0, S.grove.left > 0, sv && [sv.i, sv.here], sel, hint, tr && tr.id, S.ship.tier, G3, G3 && ghosts().map(g => g.id).join()]); if (sig === mapSig) return; mapSig = sig;
  const onTrip = (a, b) => { if (!tr) return false; for (let i = 1; i < tr.route.length; i++) if ((tr.route[i - 1] === a && tr.route[i] === b) || (tr.route[i - 1] === b && tr.route[i] === a)) return true; return false; };
  if (!G3) $('routes').innerHTML = R.edges(S).map(e => { const a = N[e[0]], b = N[e[1]], on = onTrip(e[0], e[1]); return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${on ? '#ffd54a' : '#fff'}" stroke-width="${on ? 9 : 7}" stroke-dasharray="3 22" stroke-linecap="round" opacity="${on ? 1 : .8}"/>`; }).join('');
  let h = '';
  for (const n in N) {
    let img = nsp(n)[0], bdg = ''; const gone = n === 'K' && kGone(), cls = `${sel === n ? ' sel' : ''}${hint === 'n:' + n ? ' hint' : ''}`, nm = `<span class="nm">${esc(nodeName(n))}</span>`;
    if (gone) { img = 'map/island_rocky'; if (S.run.engine === 'tethered') bdg = 'x/item/spare_engine'; }
    if (n === 'B' && (S.b.shipyard | 0) >= 1 && !S.fl.clocks) bdg = 'ui/action_scout';
    if (n === 'M' && S.chapter >= 4 && S.mine.left > 0) bdg = 'ui/resource_metal';
    if (n === 'F' && S.chapter >= 4 && S.grove.left > 0) bdg = 'ui/resource_wood';
    if (R.isSlot(n) && sv && sv.step && sv.step.at === n) bdg = stepIc(sv.step);
    bdg = bdg ? `<span class="bdg">${I(bdg)}</span>` : '';
    if (G3) {   // рамка под нажатие и подпись; сам остров рисует 3D
      const buoys = n3(n)[0] === 'props/sensor_buoy', id = n === 'H' ? cityId() : n3(n)[0], d = G3D.dim(id), s = buoys ? 1.5 : nscale(id, n3(n)[1]), w = gone ? 150 : buoys ? 170 : n3(n)[1] * 33, top = gone ? 96 : d[4] * s * YPX - d[2] * s * ZPX * .5, bot = gone ? 34 : d[5] * s * ZPX + Math.min(1.5, -d[1]) * s * YPX;
      h += `<div class="node g3${cls}" style="left:${N[n].x}px;top:${N[n].y + bot}px;width:${w}px;height:${top + bot}px;z-index:${N[n].y}" data-node="${n}">${bdg}${nm}</div>`;
    } else h += `<div class="node${cls}" style="left:${N[n].x}px;top:${N[n].y}px;width:${nsp(n)[1]}px;z-index:${N[n].y}" data-node="${n}"><img src="kv/${img}.webp" alt="" draggable="false">${bdg}${nm}</div>`;
  }
  if (G3) ghosts().forEach(g => { h += `<span class="gname" data-g="${g.id}" style="display:none">${esc(g.name)}</span>`; });
  $('mobj').innerHTML = h;
  if (G3) map3(onTrip); else { $('mship').firstElementChild.src = `kv/ship/frigate_${S.ship.tier}.webp`; placeShip(); }
}
function placeShip() {
  if (G3) {
    const s3 = ship3(); G3D.move('map', 'ship', s3.p, s3.r);
    if (S.ship.trip) { const d = turnWas == null ? 0 : ((s3.r - turnWas + 540) % 360) - 180; if (Math.abs(d) > 18) G3D.play('map', 'ship', d > 0 ? 'ship_bank_starboard' : 'ship_bank_port'); turnWas = s3.r; } else turnWas = null;   // новый курс — корабль кренится в сторону поворота
    ghosts().forEach(g => {   // чужие корабли и подписи над ними
      const q = ghostAt(g.trip), el = $('mobj').querySelector('[data-g="' + g.id + '"]');
      if (!q) { if (el) el.style.display = 'none'; G3D.move('map', 'o:' + g.id, [0, -99, 0]); return; }
      const w = mp2w(q.x, q.y); G3D.move('map', 'o:' + g.id, [w[0], 2.6, w[2]], Math.atan2(q.hx / 32, q.hy / ZPX) * 180 / Math.PI);
      if (el) { el.style.display = ''; el.style.left = q.x + 'px'; el.style.top = (q.y - 2.6 * YPX - 40) + 'px'; }
    });
    return;
  }
  const p = R.shipPos(S, now()), e = $('mship'); e.style.left = (p.moving ? p.x : p.x + 96) + 'px'; e.style.top = (p.moving ? p.y : p.y + 6) + 'px'; e.classList.toggle('l', p.dir < 0);
}
$('mw').addEventListener('click', e => { const t = e.target.closest('[data-node]'); sel = t ? t.dataset.node : null; render(); if (sel) focusNode(sel, true); });
$('ncX').onclick = () => { sel = null; render(); mapHome(true); };
function renderNcard() {
  const box = $('ncard'); if (view !== 'map' || !sel) { box.hidden = true; return; } box.hidden = false;
  const n = sel, sh = S.ship, tr = sh.trip, Rn = S.run, here = sh.at === n && !tr, atH = sh.at === 'H' && !tr; $('ncT').textContent = nodeName(n);
  const rt = !tr && !sh.load && sh.at !== n ? R.route(sh.at, n, R.speed(S), S) : null, NN = R.nodes(S);
  const way = rt ? `<p class="cost"><span>${I('ui/item_compass')}${rt.path.map(x => esc(SHORT[x] || NN[x].name)).join(' → ')}</span><span>${I('ui/item_speedup')}${dur(rt.ms / 1000)}</span></p>` : '';
  const go = (label, cls) => `<div class="acts"><button class="btn ${cls || 'go'}" data-a="fly" data-v="${n}">${label}</button></div>`;
  let h = '';
  if (tr) h = `<p>Корабль в пути: ${esc((NN[tr.route[tr.route.length - 1]] || NN.H).name)}.</p><p class="cost"><span>${I('ui/item_speedup')}<span data-cd="${tr.t[tr.t.length - 1]}"></span></span></p>`;
  else if (sh.load) h = `<p>Идёт погрузка: ${sh.hold[(R.BAL.node[sh.at] || R.BAL.node.M).r]} из ${R.BAL.ship[sh.tier].cargo}. Потом корабль сам вернётся домой.</p>`;
  else if (n === 'H') h = here ? `<p>Наш порт. Корабль стоит у причала.</p><div class="acts"><button class="btn" data-a="port">В порт</button></div>` : S.st.job ? `<p>Наш порт.</p><p class="note">Корабль занят работой на месте.</p>` : `<p>Наш порт.</p>${way}${go('Вернуться')}`;
  else if (n === 'K') {
    if (Rn.aboard === 6) h = `<p>Станцию сорвало с якорей. Пассажиры у нас на борту — сначала высадите их в Гавани. Двигатель ждёт на тросе.</p>`;
    else if (Rn.rescued < 6) h = `<p>Брам ждёт двигатель. На станции шесть пассажиров.</p>${way}` + (!sh.pilot ? `<p class="note warn">${new URLSearchParams(location.search).has('crew34')?'Вас пригласили в мир друга. После третьей главы нажмите «Мир». ':''}Сначала назначьте Нику на рейс.</p><div class="acts"><button class="btn" data-a="crew">Экипаж</button></div>` : S.fl.bram ? go('Вылететь') : `<p class="note warn">Сначала откройте письмо Брама.</p><div class="acts"><button class="btn" data-a="mail" data-v="bram">Письмо</button></div>`) + (skyOK ? `<div class="acts"><button class="btn lnk" data-a="sky">Позвать капитанов на помощь</button></div>` : '');
    else if (Rn.engine === 'tethered') h = `<p>Станции больше нет. На страховочном тросе висит наш двигатель.</p>${way}${atH ? go('За двигателем') : ''}` + (skyOK ? `<div class="acts"><button class="btn lnk" data-a="sky">Позвать капитанов на помощь</button></div>` : '');
    else h = `<p>Станцию унесло в облака. Здесь остались только ветер и обрывок цепи.</p>`;
  } else if (n === 'B') {
    if (S.fl.clocks) h = `<p>Причалы столичных рейсов пусты. Часы на них стоят: 03:17.</p>`;
    else if ((S.b.shipyard | 0) >= 1) h = `<p>Рядом с буем — причалы столичных рейсов. Ника осмотрит их.</p>${way}${atH ? go('Отправить Нику') : ''}`;
    else h = `<p>Сигнальный буй на полпути к «Кромке». Рядом — причалы столичных рейсов.</p><p class="note">Разведка откроется после запуска верфи.</p>`;
  } else if (n === 'M') {
    const mn = S.mine, N = R.BAL.node.M; h = `<p>Летающий рудник. Корабль грузит по ${N.per} металла каждые ${N.every / 1000} секунд, пока не заполнит трюм.</p><p class="cost"><span>${I('ui/resource_metal')}${mn.left} из ${N.total}</span></p>`;
    if (S.chapter < 4) h += `<p class="note">Рейсы за металлом откроются после главы 3.</p>`;
    else if (mn.left <= 0) h += `<p class="note">Жила выбрана. Восстановится через <span data-cd="${mn.regen}"></span>.</p>`;
    else h += way + (atH ? go('За металлом') : '');
  } else if (n === 'F') {
    const gv = S.grove, N = R.BAL.node.F; h = `<p>Лесной остров. Корабль грузит по ${N.per} древесины каждые ${N.every / 1000} секунд, пока не заполнит трюм.</p><p class="cost"><span>${I('ui/resource_wood')}${gv.left} из ${N.total}</span></p>`;
    if (S.chapter < 4) h += `<p class="note">Рейсы за древесиной откроются после главы 3.</p>`;
    else if (gv.left <= 0) h += `<p class="note">Делянка выбрана. Восстановится через <span data-cd="${gv.regen}"></span>.</p>`;
    else h += way + (atH ? go('За древесиной') : '');
  } else if (R.isSlot(n)) {   // место текущей главы
    const d = NN[n].story, v = R.story(S), mine = v && v.step && v.step.at === n;
    h = `<p>${esc(d.d || '')}</p>` + (mine ? `<p class="cost"><span>${I(stepIc(v.step))}${esc(v.step.t)}</span></p>` : '');
    if (here) h += `<div class="acts"><button class="btn go" data-a="site">Открыть</button></div>`;
    else if (S.st.job) h += `<p class="note">Корабль занят работой на месте.</p>`;
    else if (!sh.pilot) h += `<p class="note warn">${new URLSearchParams(location.search).has('crew34')?'Вас пригласили в мир друга. После третьей главы нажмите «Мир». ':''}Сначала назначьте Нику на рейс.</p>`;
    else h += way + (atH || R.isSlot(sh.at) ? go('Лететь') : `<p class="note">Сюда летают из Гавани.</p>`);
  }
  $('ncB').innerHTML = h;
}
$('ncB').addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) doA(a.dataset.a, a.dataset.v); });

/* ---------- рейс у «Кромки» ---------- */
const WHO = ['lea', 'passenger_m', 'passenger_f', 'dockworker', 'passenger_f', 'passenger_m'];   // шестеро на станции
const HSL = [[9.8, .5, 1.2, -62], [-10, .7, 1.6, 62], [11.6, -1.8, 5.6, -50], [-11.8, -1.4, 6, 50], [8.4, 2.6, -3.6, -30], [-8.6, 2.8, -3.8, 30]];   // где встают корабли помощников
/* Сцена рейса (расстановка — как в сцене спасения из набора моделей). d: station — станция на месте; left — сколько людей на причале;
   eng: 'hang' — двигатель на тросе, 'ship' — под нашим кораблём; ship — модель у причала (или ''); others — имена капитанов рядом; title — подпись станции */
function scene3(d) {
  const L = [], lab = [], st = M3D['campaign/kromka_station'].s;
  if (d.station) {
    L.push({ k: 'st', id: 'campaign/kromka_station', g: 'st' }, Object.assign({ k: 'tug', id: 'ships/repair_tug', p: [-5.63, 1.83, 3.79], r: 42, s: 1.06, ph: 2 }, HOV));   /* два винта буксира разведены по своим осям при упаковке (tools/web3d/pack.mjs) */
    for (let i = 6 - d.left; i < 6; i++) L.push({ k: 'p' + i, id: 'characters/' + WHO[i], p: st['Passenger' + (i + 1)], r: 16, s: .49, g: 'st', clip: i % 2 ? 'Idle' : 'Wave' });
  } else L.push({ k: 'buoy', id: 'props/sensor_buoy', p: [-.31, 0, 4.39], s: 1.5, g: 'st' });
  if (d.title) lab.push([d.title, d.station ? [1, 5.4, 0] : [-.31, 3.9, 4.39]]);
  if (d.ship) { L.push(Object.assign({ k: 'ship', id: d.ship, p: [5.88, 1.4, 2.23], r: -44, s: 1.05, ph: 0 }, HOV, d.eng === 'ship' ? { clip: 'ship_tow' } : null)); if (d.shipName) lab.push([d.shipName, [5.88, 4.3, 2.23]]); }
  if (d.eng === 'hang') { const e = [-1.85, -2.4, 4.51]; L.push({ k: 'eng', id: 'props/spare_engine', p: e, r: 21, s: .88, g: 'st' }, { k: 'cab', id: 'props/tow_cable', p: d.station ? st.Tow : [-.31, .2, 4.39], to: [e[0], e[1] + 1.835 * .88, e[2]], g: 'st' }); }
  else if (d.eng === 'ship' && d.ship) L.push({ k: 'eng', id: 'props/spare_engine', p: [5.88, -1.2, 2.23], r: -44, s: .6, bob: .16, ph: 0 });   // ящик под днищем корабля
  (d.others || []).slice(0, HSL.length).forEach((n, i) => { const s = HSL[i]; L.push(Object.assign({ k: 'h' + i, id: 'ships/frigate_t1', p: [s[0], s[1], s[2]], r: s[3], s: .8, ph: i + 1 }, HOV)); lab.push([n, [s[0], s[1] + 2.5, s[2]]]); });
  [[-12, -5, -7], [11, -7, -9], [2, -9, 10]].forEach((p, i) => L.push({ k: 'sc' + i, id: 'decor/storm_cloud', p, s: 1.5, r: i * 60, clip: 'env_storm_breathe', ph: i * 2 }));
  G3D.sync('mission', L, { st: { sway: d.station ? (d.calm ? .008 : .04) : .02, bob: d.station ? .22 : .12 } });
  G3D.fit('mission', { at: [.2, -4, 1.6], h: 18, w: 23 });
  MP.ship = G3D.px('mission', [5.88, 2.4, 2.23]); MP.isle = G3D.px('mission', d.station ? [.6, 1.6, .6] : [-.31, 1.6, 4.39]); MP.g1 = G3D.px('mission', [-5.63, 2.4, 3.79]);
  const h = lab.map(a => { const q = G3D.px('mission', a[1]); return `<span class="tag" style="left:${q[0].toFixed(0)}px;top:${q[1].toFixed(0)}px">${esc(a[0])}</span>`; }).join('');
  if ($('mLab')._h !== h) { $('mLab')._h = h; $('mLab').innerHTML = h; }
}
/* ---------- место сюжета (главы 4–21): сцена и панель текущего шага ---------- */
const TH = 31 * Math.PI / 180, CT = Math.cos(TH), SN = Math.sin(TH), YAW = 18 * Math.PI / 180;   // наклон камеры сцены рейса (g3d: mission.th) и поворот острова
/* Кадр 18 м по высоте (на узком экране выше: по ширине не меньше 23 м), взгляд в начало координат. Всё расставляется по свободной
   полосе экрана, поэтому ничего не уходит под панель шага и под строку ресурсов: остров — от верха экрана до панели, корабли — ниже ресурсов. */
function sceneSite(N, s, v) {
  const d = N.story, L = [], lab = [], id = d.m, fx = (s && s.fx) || '', buoy = id === 'props/sensor_buoy', dm = G3D.dim(id);
  const W = $('gl').clientWidth || innerWidth, H = $('gl').clientHeight || innerHeight, hm = Math.max(18, 23 * H / W), ppm = H / hm;
  const um = y => (H / 2 - y) / ppm, P = (x, u, z) => [x, (u + z * SN) / CT, z];   // um: высота точки экрана над центром кадра, м; P: точка сцены, которая видна на этой высоте
  const pT = $('mP').getBoundingClientRect().top || H * .6, hB = $('res').getBoundingClientRect().bottom || H * .12;
  const iT = um(H * .03), bB = um(pT - H * .03), gT = um(hB + H * .05), band = Math.max(3, gT - bB);
  const up = (q, dy) => [q[0], q[1] + dy, q[2]];
  let tow = null;   // куда крепится трос буксира
  if (buoy) { const u = (gT + bB) / 2 - 1.3; [[-2.6, -.5, 2.6], [0, .6, .8], [2.7, -.8, 2.9]].forEach((q, i) => L.push({ k: 'loc' + i, id, p: P(q[0], u + q[1], q[2]), s: 1.6, bob: .14, ph: i })); tow = up(P(-2.6, u - .5, 2.6), 2.4); }
  else {
    const w = dm[3] - dm[0], dp = dm[5] - dm[2], wr = w * Math.cos(YAW) + dp * Math.sin(YAW), dr = w * Math.sin(YAW) + dp * Math.cos(YAW);
    const u1 = dm[4] * CT + dr * .2 * SN, u0 = dm[1] * CT - dr * .2 * SN, sc = Math.min(10.4 / wr, (iT - bB) / (u1 - u0));   // по ширине 10,4 м, но не выше свободной полосы
    const ip = P(-.6, (iT + bB) / 2 - sc * (u1 + u0) / 2, 1.2), k = G3D.sock(id, 'Tow2') || [-w * .42, .5, .4];
    L.push({ k: 'loc', id, p: ip, s: sc, r: -18, g: 'st' });
    tow = [ip[0] + sc * (k[0] * Math.cos(YAW) - k[2] * Math.sin(YAW)), ip[1] + sc * k[1], ip[2] + sc * (k[0] * Math.sin(YAW) + k[2] * Math.cos(YAW))];
  }
  L.push(Object.assign({ k: 'ship', id: shipId(), p: P(8.3, gT - band * .42 - .4, 2.9), r: -46, s: 1.05, ph: 0 }, HOV));
  const g1 = P(-8.3, gT - band * .34 - .5, .9), g2 = P(-10, gT - band * .8 - .2, 5);   // два места для гостей слева: дальнее и ближнее
  if (fx === 'buoys') { const n = /буя/.test(s.t) && s.n ? v.cnt + (v.job ? 1 : 0) : 3; for (let i = 0; i < n; i++) L.push({ k: 'b' + i, id: 'props/sensor_buoy', p: P(-9.6 + i * 2, bB + 1.1 - i * .4, 5 + i), s: 1.25, bob: .12, ph: i }); }
  if (fx === 'tug') { const t = P(-8.4, gT - band * .46 - .4, 3.6); L.push(Object.assign({ k: 'tug', id: 'ships/repair_tug', p: t, r: 44, s: 1.02, ph: 2 }, HOV, { clip: 'ship_tow' }), { k: 'cab', id: 'props/tow_cable', p: [t[0] + 1.6, t[1] - .6, t[2] - .4], to: tow }); lab.push(['Буксир Брама', up(t, 2.8)]); }
  if (fx === 'raiders') { [[g1, 64], [g2, 72]].forEach((q, i) => L.push(Object.assign({ k: 'r' + i, id: 'ships/pirate_frigate', p: q[0], r: q[1], s: .86, ph: i + 1 }, HOV))); lab.push(['Резчики', up(g1, 2.8)]); }
  if (fx === 'klim') { L.push(Object.assign({ k: 'r0', id: 'ships/pirate_frigate', p: g2, r: 72, s: .86, ph: 2 }, HOV), Object.assign({ k: 'kt', id: 'ships/repair_tug_t3', p: g1, r: 52, s: 1, ph: 1 }, HOV)); lab.push(['Буксир Клима', up(g1, 2.8)]); }
  if (fx === 'allies') { [[g1, 62], [g2, 52]].forEach((q, i) => L.push(Object.assign({ k: 'a' + i, id: 'ships/frigate_t1', p: q[0], r: q[1], s: .82, ph: i + 1 }, HOV))); lab.push(['Учебная команда', up(g1, 2.3)]); }
  if (fx === 'storm') [P(-12.2, 3.6, -8.6), P(13.6, 1.2, -10.6), P(1.8, -8.6, 8.4)].forEach((p, i) => L.push({ k: 'sc' + i, id: 'decor/storm_cloud', p, s: 1.5, r: i * 60, clip: 'env_storm_breathe', ph: i * 2 }));
  else [P(-14.2, 1.5, -9.6), P(14.3, .1, -8.6), P(2.8, -10, 9.4)].forEach((p, i) => L.push({ k: 'cl' + i, id: 'decor/cloud_bank', p, s: 1.2, r: i * 70, clip: 'env_storm_breathe', cs: .5, ph: i * 2 }));
  G3D.sync('mission', L, { st: { sway: fx === 'storm' ? .02 : .006, bob: .1 } });
  G3D.fit('mission', { at: [0, 0, 0], h: 18, w: 23 });
  MP.ship = G3D.px('mission', up(P(8.3, gT - band * .42 - .4, 2.9), 1)); MP.isle = G3D.px('mission', P(-.6, (iT + bB) / 2, 1.2)); MP.g1 = G3D.px('mission', up(g1, 1));
  const h = lab.map(a => { const q = G3D.px('mission', a[1]); return q[1] - H * .075 < hB ? '' : `<span class="tag" style="left:${q[0].toFixed(0)}px;top:${q[1].toFixed(0)}px">${esc(a[0])}</span>`; }).join('');   // подпись, которой тесно под строкой ресурсов, не показываем
  if ($('mLab')._h !== h) { $('mLab')._h = h; $('mLab').innerHTML = h; }
}
const sbar = j => `<span class="pb" style="position:relative;left:0;top:0;transform:none;width:100%;display:block;margin:.4rem 0" data-t0="${j.t0}" data-end="${j.end}"><i></i><b></b></span>`;
/* панель шага; та же разметка идёт в журнал для шагов без места (выбор дома) */
const SHOP = '<button class="btn lnk" data-m="s-shop">Мастерская</button>';
function stepPanel(v, here) {
  const s = v.step, job = S.st.job, who = s.who && CAP[s.who] ? `<small class="swho">${esc(CAP[s.who].n)}</small>` : ''; let note = s.d ? `<small class="sd">${esc(s.d)}</small>` : '', t = esc(s.t), mid = '', btn = '', side = '';
  if (s.k === 'work') {
    if (job) { t += '…'; mid = sbar(job); }
    else if (!s.auto) {
      if (v.need > 1) t += ` — ${v.cnt} из ${v.need}`;
      const lack = s.use && v.cnt === 0 ? Object.keys(s.use).filter(k => (S.items[k] | 0) < s.use[k]) : [];
      if (s.use && v.cnt === 0) mid = `<p class="cost">${Object.keys(s.use).map(k => `<span${(S.items[k] | 0) < s.use[k] ? ' class="no"' : ''}>${I(IT[k].ic)}${IT[k].n}: ${S.items[k] | 0} из ${s.use[k]}</span>`).join('')}</p>`;
      btn = (lack.length && here ? SHOP : '') + `<button class="btn go" data-m="s-do"${lack.length ? ' disabled' : ''}>${esc(s.b)}</button>`;
    }
  } else if (s.k === 'pick') btn = s.opts.map((o, i) => `<button class="btn${i ? '' : ' go'}" data-m="s-pick" data-v="${o.id}">${esc(o.l)}</button>`).join('');
  else if (s.k === 'pay') { const c = R.payOf(s); mid = `<p class="cost">${costRes(c)}</p>`; btn = `<button class="btn go" data-m="s-do"${payable(c) ? '' : ' disabled'}>${esc(s.b)}</button>`; }
  else if (s.k === 'ports') {   // шесть общих портов: глава 11 — оснастить (eq), глава 12 — вести на буксире (tow)
    const jp = job && job.port, eq = s.mode === 'eq', kit = (S.items.beacon_lens | 0) > 0 && (S.items.winch | 0) > 0;
    mid = `<div class="ports">${GD.PORT.map(p => {
      const rdy = S.pe.indexOf(p.id) >= 0, sv = S.ports.indexOf(p.id) >= 0, on = jp === p.id;
      const r = eq ? (rdy ? '<span class="st">трос готов</span>' : `<button class="btn" data-m="s-port" data-v="${p.id}"${kit ? '' : ' disabled'}>Оснастить</button>`)
        : sv ? '<span class="mk">✓</span>' : on ? `<span data-cd="${job.end}"></span>` : rdy ? `<button class="btn" data-m="s-port" data-v="${p.id}"${job ? ' disabled' : ''}>На буксир</button>` : '<span class="st off">суда Марен</span>';
      return `<div class="prt${(eq ? rdy : sv) ? ' ok' : ''}${!eq && !rdy ? ' off' : ''}"><b>${esc(p.n)}</b>${r}</div>`;
    }).join('')}</div>`;
    if (jp) note = `<small class="sd">${esc(GD.PORT.find(p => p.id === jp).n)}: ${esc(KS.PORTX[jp].job)}</small>`;   // пока идёт буксировка — местная работа этого порта (стр. 25)
    side = eq ? `<span class="cost stock"><span>${I(IT.beacon_lens.ic)}Линз: ${S.items.beacon_lens | 0}</span><span>${I(IT.winch.ic)}Лебёдок: ${S.items.winch | 0}</span><span>Трос готов: ${S.pe.length} из 6</span></span>`
      : `<span class="cost stock"><span>${I('x/item/towing_chain')}На буксире: ${S.ports.length} из ${S.pe.length}</span>${S.pe.length < 6 ? `<span>Без троса: ${6 - S.pe.length}</span>` : ''}</span>`;
    btn = (eq ? SHOP : '') + `<button class="btn go" data-m="s-done"${job ? ' disabled' : ''}>${esc(s.b)}</button>`;
  }
  return { html: `<p>${who}${t}${note}</p>${mid}`, btn, side, tall: s.k === 'ports' };
}
const costRes = c => R.RES.map((r, i) => c[i] ? `<span${S.w[r] < c[i] ? ' class="no"' : ''}>${I(RI[r])}${nf(c[i])}</span>` : '').join('');
const payable = c => R.RES.every((r, i) => S.w[r] >= c[i]);
function renderSite() {
  const n = S.ship.at, N = R.nodes(S)[n], v = R.story(S), s = v && v.step, mine = !!s && s.at === n;
  if (!G3) { $('mSh').src = `kv/ship/frigate_${S.ship.tier}.webp`; $('mSt').hidden = false; $('mSt').src = `kv/map/${N.story.m2}.webp`; $('mSt').classList.add('still'); $('mTug').hidden = true; $('mEng').classList.add('h'); $('mRope').hidden = true; }
  $('mission').classList.remove('fog');
  const far = !mine && s && s.at && R.nodes(S)[s.at] && !S.st.job;   // следующий шаг — в другом месте главы
  const remote = !mine && s && (s.k === 'craft' || s.k === 'build');   // шаг делается в порту, а корабль пока здесь: мастерская и стройка работают и без него
  const pn = mine ? stepPanel(v, true) : remote ? { html: `<p>${esc(s.t)}<small class="sd">${s.k === 'craft' ? esc(IT[s.item].n) + ': есть ' + (S.items[s.item] | 0) + ' из ' + s.n + '. Мастерская работает и без корабля.' : 'Стройка идёт в порту и без корабля.'}</small></p>`, btn: s.k === 'craft' ? '<button class="btn go" data-m="s-shop">Мастерская</button>' : '<button class="btn go" data-m="s-port">В порт</button>' } : far ? { html: `<p>Здесь всё сделано.<small class="sd">Дальше — ${esc(R.nodes(S)[s.at].name)}: ${esc(s.t.charAt(0).toLowerCase() + s.t.slice(1))}.</small></p>`, btn: `<button class="btn go" data-m="s-fly" data-v="${s.at}">Лететь</button>` }
    : { html: `<p>${s && s.k === 'home' ? 'Здесь всё сделано. Пора домой.' : 'Сейчас здесь нет дел по сюжету.'}</p>`, btn: `<button class="btn go" data-m="s-home">В Гавань</button>` };
  const sig = JSON.stringify([n, pn.html, pn.btn, pn.side]);
  if (renderMission.sig !== sig) { renderMission.sig = sig; $('mB').innerHTML = `${pn.html}<div class="acts">${pn.side || ''}<button class="btn lnk" data-m="s-map">Карта</button><span class="sbtn${(pn.btn.match(/<button/g) || []).length > 2 ? ' n3' : ''}">${pn.btn}</span></div>`; }
  if (G3) sceneSite(N, mine ? s : null, v);   // после панели: сцена встаёт в полосу над ней
}
const helpersHere = run => run ? run.members.filter(m => now() >= m.at).map(m => m.name) : [];
function renderMission() {
  if (AS) return renderAssist();
  if (atSite()) return renderSite();
  $('mSt').src = 'kv/map/lighthouse.webp'; $('mSt').classList.remove('still');
  const Rn = S.run, sc = S.school, fetch = Rn.rescued === 6, six = R.BAL.seats, mine = Rn.engine === 'aboard' || (Rn.engine === 'carried' && Rn.carrier === S.uid); let t = '', btn = '', extra = '';
  if (fetch && Rn.engine === 'tethered' && sc === 'amber') MS.found = true;
  const engVis = Rn.engine === 'tethered' && (!fetch || MS.found), run = SKY && SKY.run;
  if (G3) scene3({ station: !fetch, left: six - Rn.aboard, eng: engVis ? 'hang' : mine ? 'ship' : '', ship: shipId(), calm: sc === 'red' && Rn.engine !== 'aboard', others: helpersHere(run) });
  else {
    $('mSh').src = `kv/ship/frigate_${S.ship.tier}.webp`; $('mSt').hidden = fetch; $('mTug').hidden = fetch;
    $('mSt').classList.toggle('still', sc === 'red' && Rn.engine !== 'aboard'); $('mEng').classList.toggle('h', !engVis); $('mRope').hidden = !engVis;
  }
  $('mission').classList.toggle('fog', fetch && Rn.engine === 'tethered' && !MS.found);
  const seats = Array.from({ length: six }, (_, i) => mine ? `<span class="seat eng">${I('x/item/spare_engine')}</span>` : `<span class="seat${i < Rn.aboard ? ' on' : ''}">${i < Rn.aboard ? I('x/face/' + WHO[i]) : ''}</span>`).join('');
  if (Rn.engine === 'carried' && !mine) { t = `Двигатель забрал капитан ${esc(Rn.helper || '')} — он везёт его в ваш порт.`; if (Rn.aboard < six && !fetch) { extra = `<div class="gang"><small>Трап</small><i class="zone"></i><i class="mark" id="gMark" style="left:50%"></i></div>`; btn = ['board', 'Принять на борт']; } else btn = ['return', 'В Гавань']; }
  else if (!fetch) {
    if (Rn.engine === 'aboard') { t = 'Станцию сорвало с якорей. Ящик с двигателем занял все шесть мест — людей брать некуда.'; btn = ['tether', 'Двигатель на трос']; }
    else if (Rn.aboard < six) {
      t = (sc === 'red' ? 'Страховочная цепь: Брам закрепил станцию, трап стоит ровно.' : 'Ветер водит трап. Нажимайте, когда метка в зелёной зоне.') + (sc === 'green' ? ' Парусная сеть берёт двоих за раз.' : '');
      extra = `<div class="gang"><small>Трап</small><i class="zone"></i><i class="mark" id="gMark" style="left:50%"></i></div>`; btn = ['board', 'Принять на борт'];
    } else { t = 'Все шестеро на борту. Двигатель остаётся на тросе — за ним вернёмся.'; btn = ['return', 'В Гавань']; }
  } else if (Rn.engine === 'tethered') {
    if (!MS.found) { if (MS.until) { t = 'Ищем трос в тумане…'; extra = `<span class="pb" style="position:relative;left:0;top:0;transform:none;width:100%;display:block;margin:.4rem 0" data-t0="${MS.until - 4000}" data-end="${MS.until}"><i></i><b></b></span>`; } else { t = 'Станции нет — только туман. Где-то здесь на тросе висит двигатель.'; btn = ['search', 'Искать трос']; } }
    else if (sc === 'blue') { t = 'Трос найден. Кран с запасным плечом поднимет двигатель одним движением.'; btn = ['pickup', 'Поднять краном']; }
    else if (!MS.hook) { t = (sc === 'amber' ? 'Посадочные огни показали трос в тумане. ' : 'Трос найден. ') + 'Зацепите двигатель лебёдкой.'; btn = ['hook', 'Зацепить']; }
    else { t = 'Двигатель на лебёдке. Поднимайте.'; btn = ['pickup', 'Поднять на борт']; }
  } else { t = 'Двигатель на борту. Возвращаемся.'; btn = ['return', 'В Гавань']; }
  const call = skyOK && !run && (Rn.engine === 'aboard' || Rn.engine === 'tethered') ? `<button class="btn lnk" data-m="call">Позвать капитанов</button>` : run && run.engine !== 'port' ? `<small class="hlp">Зов открыт · летят: ${run.members.length}</small>` : '';
  const sig = JSON.stringify([t, btn, seats, extra, call]); if (renderMission.sig === sig) return; renderMission.sig = sig;
  $('mB').innerHTML = `<p>${t}</p>${extra}<div class="acts"><div class="seats"><small>БОРТ</small>${seats}</div>${call}${btn ? `<button class="btn go" data-m="${btn[0]}">${btn[1]}</button>` : ''}</div>`;
}
/* Помощь другому капитану: учебный почтовик летит к его «Кромке»; что можно сделать — решает сервер */
function renderAssist() {
  const a = AS, me = SKY.me, mine = a.members.find(m => m.id === me), there = !mine || now() >= mine.at, who = esc(a.owner_name || '');
  let t = '', btn = '', home = ['as-home', 'Домой'];
  if (a.engine === 'port') { t = a.delivered_by === me ? `Двигатель доставлен в порт капитана ${who}. Помощь записана в журнал.` : `Двигатель уже в порту капитана ${who}.`; btn = home; }
  else if (a.closed) { t = `Капитан ${who} закрыл рейс.`; btn = home; }
  else if (!there) t = `Учебный почтовик идёт к «Кромке» капитана ${who}: <b data-cd="${mine.at}"></b>`;
  else if (a.engine === 'aboard') t = `Мы у станции. Капитан ${who} ещё не повесил двигатель на трос — ждём.`;
  else if (a.engine === 'tethered') { t = 'Двигатель висит на тросе. Кто первым подберёт, тот и везёт.'; btn = ['as-pick', 'Подобрать']; }
  else if (a.carrier === me) { if (a.homeAt == null) { t = `Двигатель у нас. Везём его в порт капитана ${who}?`; btn = ['as-go', 'Везти в порт']; } else t = `Везём двигатель в порт капитана ${who}: <b data-cd="${a.homeAt}"></b>`; }
  else { t = `Двигатель забрал капитан ${esc(a.carrier_name || '')}. Спасибо, что прилетели!`; btn = home; }
  const carrying = a.engine === 'carried' && a.carrier === me, flying = carrying && a.homeAt != null;
  if (G3) scene3({ station: a.station && !flying, left: flying ? 0 : 6 - (a.aboard || 0), eng: flying ? 'ship' : a.engine === 'tethered' ? 'hang' : carrying ? 'ship' : '', ship: there ? 'ships/frigate_t1' : '', shipName: 'Вы', title: flying ? '' : (a.station ? 'Станция' : 'Буй') + ' капитана ' + (a.owner_name || ''), others: flying ? [] : a.members.filter(m => m.id !== me && now() >= m.at).map(m => m.name) });
  else { $('mSh').src = 'kv/ship/frigate_1.webp'; $('mSt').hidden = !a.station; $('mTug').hidden = !a.station; $('mEng').classList.toggle('h', a.engine !== 'tethered'); $('mRope').hidden = a.engine !== 'tethered'; }
  $('mission').classList.remove('fog');
  const leave = btn !== home && !flying ? `<button class="btn lnk" data-m="as-home">Улететь домой</button>` : '';
  const sig = JSON.stringify(['as', t, btn, leave]); if (renderMission.sig === sig) return; renderMission.sig = sig;
  $('mB').innerHTML = `<p>${t}</p><div class="acts"><div class="seats"><small>УЧЕБНЫЙ ПОЧТОВИК</small></div>${leave}${btn ? `<button class="btn go" data-m="${btn[0]}">${btn[1]}</button>` : ''}</div>`;
}
let gPos = .5;
function gangMove() { const m = $('gMark'); if (!m) return; gPos = S.school === 'red' ? .5 : .5 + .44 * Math.sin(performance.now() / 520) * Math.cos(performance.now() / 1730); m.style.left = (gPos * 100) + '%'; }
async function ownPickup() {   // свой двигатель: если рейс объявлен в общем небе, сначала спрашиваем сервер — вдруг его уже везёт помощник
  if(AUTHORITY){if((await act('run.pickup')).ok)sfx('ship_winch');return;}
  const run = SKY && SKY.run;
  if (run && run.engine !== 'port') {
    const r = await scmd('run.pickup', { run: run.id });
    if (!r.ok) { toast(r.code === 'NET' ? 'Нет связи с сервером. Повторите.' : r.run && r.run.carrier_name ? 'Двигатель уже забрал капитан ' + r.run.carrier_name + '.' : ERR[r.code] || ERR.BAD_STATE, 1); return; }
  }
  if ((await act('run.pickup')).ok) sfx('ship_winch');
}
$('mB').addEventListener('click', async e => {
  const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m;
  if (m === 's-do') return void act('story.do');
  if (m === 's-pick') return void act('story.do', { opt: b.dataset.v });
  if (m === 's-port') return void act('story.do', { port: b.dataset.v });
  if (m === 's-shop') { siteMap = true; view = 'port'; sel = null; render(); return void openB('workshop'); }
  if (m === 's-port') { siteMap = true; view = 'port'; sel = null; return void render(); }
  if (m === 's-done') {   // исход необратим — если взято не всё, сначала спросить
    const st = R.story(S).step, eq = st && st.mode === 'eq', part = eq ? S.pe.length < 6 : S.ports.length < S.pe.length;
    if (!part) return void act('story.do', { done: 1 });
    return void openSheet(eq ? 'Дать гудки?' : 'Записать исход?', () => (eq
      ? `<p>Трос готов у ${S.pe.length} из 6 портов. Остальным достанется короткий гудок: людей вывезут суда Марен, сами порты останутся. Потом этого не изменить.</p>`
      : `<p>На буксире ${S.ports.length} из ${S.pe.length} портов с готовым тросом. Остальные станут временными пристанями. Жителей вывезут в любом случае.</p>`)
      + `<div class="acts"><button class="btn lnk" data-a="close">Ещё подождать</button><button class="btn go" data-a="ports-go">${eq ? 'Дать гудки' : 'Записать исход'}</button></div>`, 1);
  }
  if (m === 's-home') return void act('trip.dispatch', { to: 'H' });
  if (m === 's-fly') return void act('trip.dispatch', { to: b.dataset.v });
  if (m === 's-map') { siteMap = true; view = 'map'; sel = null; return void render(); }
  if (m === 'tether') act('run.tether');
  else if (m === 'board') { if (Math.abs(gPos - .5) <= .13) act('run.board', { n: S.school === 'green' ? 2 : 1 }); else toast('Порыв ветра — трап увело. Ловите момент!', 1); }
  else if (m === 'return') act('trip.return');
  else if (m === 'search') { MS.until = now() + 4000; render(); }
  else if (m === 'hook') { MS.hook = true; render(); }
  else if (m === 'pickup') ownPickup();
  else if (m === 'call') openSheet('Общее небо', shSky);
  else if (m === 'as-pick' || m === 'as-go') {
    const r = await scmd(m === 'as-pick' ? 'run.pickup' : 'trip.return', { run: AS.id });
    if (!r.ok) toast(r.code === 'NET' ? 'Нет связи с сервером. Повторите.' : r.run && r.run.carrier_name && r.run.carrier !== SKY.me ? 'Двигатель уже забрал капитан ' + r.run.carrier_name + '.' : ERR[r.code] || ERR.BAD_STATE, 1);
    else if (r.run) skyTake(r.run);
  } else if (m === 'as-home' && AS) { const id = AS.id; const r=await scmd('party.leave',{run:id});if(r.ok){asGone=id;AS=null;renderMission.sig='';render();}else toast(secureText(r.code),1); }
});

/* ---------- общее небо: много игроков (серверная часть — server/sql/karavan_1.sql) ---------- */
let SKY = null, skyOK = null, skyOff = 0, skyAt = 0, skyBusy = false, AS = null, asGone = 0, skyCodeV = '';
const SCOL = { blue: 'blue', green: 'green', red: 'red', amber: 'orange' }, JERR = { CARGO_FULL: 'В этом рейсе уже нет мест.', QUEUE_BUSY: 'Вы уже летите на помощь другому капитану.', WINDOW_CLOSED: 'Этот зов уже закрыт.', NET: 'Нет связи с сервером. Повторите.' };
const rpc = (fn, body) => sbRest('POST', 'rpc/' + fn, body);
function myCard() { const tr = S.ship.trip, e = tr && tr.t[tr.t.length - 1]; return { name: S.name, school: S.school, hall: S.b.hall, tier: S.ship.tier, chapter: S.chapter, trip: tr ? { r: tr.route, left: Math.max(0, e - now()), total: e - tr.t[0] } : null }; }
function stamp(run) { if (run) { const t = now(); run.homeAt = run.home_ms == null ? null : t + run.home_ms; run.members.forEach(m => { m.at = t + m.eta_ms; }); } return run; }   // сроки сервера → наши часы
function skyTake(run) { if (SKY && run && SKY.assist && SKY.assist.id === run.id) { SKY.assist = AS = stamp(run); renderMission.sig = ''; render(); } }
async function skySync() {
  if(AUTHORITY){if(Date.now()-secureAt<((!$('atlas').hidden||$('earth35')?.open)&&!AS&&!SKY?.run?15000:2500))return;return secureSync();}
  if (!started || !S || KICKED || !SESS || skyBusy || (skyOK === false && Date.now() - skyAt < 60000)) return;
  skyBusy = true; skyAt = Date.now();
  try { const r = await rpc('kv_sync', { p: myCard() }); if (r && r.ok) { skyOK = true; skyOff = Date.now() - r.now; stamp(r.run); stamp(r.assist); SKY = r; onSky(); } }
  catch (e) { if (/http 404/.test(e.message)) skyOK = false; }   // серверная часть ещё не поставлена
  finally { skyBusy = false; }
}
async function scmd(type, args) {   // команда серверу: у каждой свой номер, повтор не выполняется дважды
  if (!SESS) return { ok: false, code: 'NET' };
  if(AUTHORITY){const a=type==='party.create'?{open:args?.open!==false}:args||{};return secureAction({op:'world',type,args:a});}
  let r; try { r = await rpc('kv_cmd', { p_id: (SESS.id || 'player').slice(0, 8) + '-' + Date.now().toString(36) + '-' + (cseq++), p_type: type, p_args: args || {} }); } catch (e) { return { ok: false, code: 'NET' }; }
  setTimeout(skySync, 60); return r || { ok: false, code: 'BAD_STATE' };
}
async function onSky() {   // сервер сообщил новости: применяем к своему рейсу
  const Rn = S.run, sr = SKY.run, me = SKY.me, other = Rn.engine === 'carried' && Rn.carrier && Rn.carrier !== S.uid;
  if (sr && !AUTHORITY) {
    if (sr.engine === 'carried' && sr.carrier !== me && Rn.engine === 'tethered') { if ((await act('run.assist', { by: sr.carrier, name: sr.carrier_name }, 1)).ok) toast('Капитан ' + (sr.carrier_name || '') + ' подобрал двигатель и везёт в ваш порт.'); }
    else if (sr.engine === 'tethered' && other) { if ((await act('run.assist.back', {}, 1)).ok) toast('Помощник пропал — двигатель снова на тросе.', 1); }
    else if (sr.engine === 'port' && sr.delivered_by !== me && (Rn.engine === 'tethered' || other)) act('run.delivered', { by: sr.delivered_by, name: sr.delivered_name }, 1);
    if ((S.run.engine === 'port' || S.run.engine === 'installed') && !onSky.closing) { onSky.closing = 1; scmd('run.close').then(() => { onSky.closing = 0; }); }
  }
  const a = SKY.assist; AS = a && a.id !== asGone ? a : null;
  const d = $('skyDot'), n = SKY.calls.length; d.hidden = !n; d.textContent = n; d.parentNode.classList.toggle('pulse', n > 0 && !AS);
  render();
}
function skyAfter(type) { if(AUTHORITY)return;   // владелец сообщает серверу о своём рейсе, если позвал на помощь
  const run = SKY && SKY.run, Rn = S.run; if (!run || skyOK !== true) return;
  if (type === 'run.tether' || type === 'run.board') scmd('run.report', { engine: Rn.engine === 'aboard' ? 'aboard' : 'tethered', aboard: Rn.aboard, station: Rn.aboard < 6 });
  else if (type === 'trip.return' && Rn.engine === 'carried' && Rn.carrier === S.uid) scmd('trip.return', { run: run.id });
}
setInterval(() => { if (!started || document.hidden) return; const fast = AS || (SKY && SKY.run && SKY.run.engine !== 'port'); if (fast || Date.now() - skyAt >= 4000) skySync(); }, 1500);
function ghostAt(tr) {   // где сейчас чужой корабль: рейс по общей карте и время сервера
  const N = R.MAP.nodes, r = tr.r || [], t = Date.now() - skyOff, L = []; if (r.length < 2 || t >= tr.b) return null; let sum = 0;
  for (let i = 1; i < r.length; i++) { if (!N[r[i - 1]] || !N[r[i]]) return null; const e = R.MAP.edges.find(e => (e[0] === r[i - 1] && e[1] === r[i]) || (e[1] === r[i - 1] && e[0] === r[i])); L.push(e ? e[2] : 1); sum += L[i - 1]; }
  let d = Math.min(1, Math.max(0, (t - tr.a) / Math.max(1, tr.b - tr.a))) * sum, i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; }
  const a = N[r[i]], b = N[r[i + 1]], k = Math.min(1, d / L[i]); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, hx: b.x - a.x, hy: b.y - a.y };
}
const ghosts = () => SKY ? SKY.sky.filter(p => p.trip).slice(0, 12) : [];
function shSky() {
  if (skyOK === false) return `<p class="note warn">Общее небо включится после обновления сервера игры. Пока можно играть одному.</p>`;
  if (!SKY) return `<p>Связываемся с небом…</p>`;
  const Rn = S.run, sr = SKY.run && SKY.run.engine !== 'port' ? SKY.run : null, can = !SKY.run && (Rn.engine === 'aboard' || Rn.engine === 'tethered') && S.fl.bram; let h = '';
  if (sr) h += `<h3>Мой зов на помощь</h3><div class="li">${I('ui/action_rally')}<div><b>Код: ${esc(sr.code)}</b><small>${sr.code_ms > 0 ? 'Код действует ещё ' + Math.ceil(sr.code_ms / 60000) + ' мин.' : 'Срок кода вышел.'} Зов видят все капитаны в игре.</small><small>${sr.members.length ? 'Летят на помощь: ' + sr.members.map(m => esc(m.name)).join(', ') : 'Пока никто не откликнулся.'}</small></div><button class="btn lnk" data-a="sky-close">Отозвать</button></div>`;
  else if (can) h += `<div class="buy"><p class="note" style="flex:1">Двигатель с троса может забрать другой капитан и привезти в ваш порт. Позвать можно всех, кто сейчас в игре.</p><button class="btn go" data-a="sky-call">Позвать</button></div>`;
  h += `<h3 style="margin-top:.8rem">Зовут на помощь</h3>` + (SKY.calls.length ? `<div class="list">${SKY.calls.map(c => `<div class="li">${I((SCH[c.school] || SCH.blue).em)}<div><b>${esc(c.name)}</b><small>${c.engine === 'tethered' ? 'Двигатель на тросе у «Кромки»' : 'Летит к «Кромке» с двигателем'} · летят на помощь: ${c.helpers}</small></div><button class="btn go" data-a="sky-join" data-v="${c.id}"${AS ? ' disabled' : ''}>Лететь</button></div>`).join('')}</div>` : `<p class="note">Сейчас никто не зовёт.</p>`);
  h += `<div class="buy" style="margin:.6rem 0 1rem"><input class="inp" id="skyCode" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="Код приглашения от друга" value="${esc(skyCodeV)}" style="flex:1;text-transform:uppercase"><button class="btn" data-a="sky-code"${AS ? ' disabled' : ''}>По коду</button></div>`;
  const row = (p, you) => `<div class="li${you ? ' me' : ''}">${I((SCH[p.school] || SCH.blue).em)}<div><b>${esc(p.name)}${you ? ' (вы)' : ''}</b><small>Зал ${ROM[p.hall] || 'I'} · корабль ${ROM[p.tier] || 'I'} · ${p.trip ? 'в рейсе: ' + esc((R.MAP.nodes[p.trip.r[p.trip.r.length - 1]] || {}).name || 'небо') : 'в порту'}${p.assists ? ' · помог другим: ' + p.assists : ''}</small></div></div>`;
  return h + `<h3>Капитаны в небе: ${SKY.online}</h3><div class="list">${row({ name: S.name, school: S.school, hall: S.b.hall, tier: S.ship.tier, trip: S.ship.trip ? { r: S.ship.trip.route } : null, assists: SKY.assists }, 1)}${SKY.sky.map(p => row(p)).join('')}</div>`;
}
async function skyDo(a, v) {
  if (a === 'sky-call') { const Rn = S.run, r = await scmd('party.create', { engine: Rn.engine === 'aboard' ? 'aboard' : 'tethered', aboard: Rn.rescued === 6 ? 6 : Rn.aboard, station: !(Rn.aboard === 6 || Rn.rescued === 6), open: true }); toast(r.ok ? 'Зов отправлен всем капитанам в игре.' : JERR[r.code] || ERR.BAD_STATE, !r.ok); }
  else if (a === 'sky-close') await scmd('run.close');
  else {
    const code = (($('skyCode') || {}).value || '').trim(); if (a === 'sky-code' && code.length < 6) return toast('В коде шесть знаков.', 1);
    const r = await scmd('party.join', a === 'sky-code' ? { code:AUTHORITY?code.toUpperCase():code } : { run: AUTHORITY?v:+v });
    if (!r.ok) return toast(JERR[r.code] || (r.code === 'BAD_STATE' ? 'Это ваш собственный рейс.' : ERR.BAD_STATE), 1);
    skyCodeV = ''; asGone = 0; closeSheet(); if (!SKY.assist) { SKY.assist = AS = stamp(r.run); renderMission.sig = ''; render(); }
  }
}

/* ---------- окна ---------- */
function openSheet(title, fn, sm) {
  sheetFn = () => { $('shT').textContent = typeof title === 'function' ? title() : title; const b = $('shB'), st = b.scrollTop, h = fn(); if (b._h !== h) { const f = document.activeElement && b.contains(document.activeElement) ? document.activeElement.id : ''; b._h = h; b.innerHTML = h; b.scrollTop = st; if (f && $(f)) { $(f).focus(); try { $(f).setSelectionRange(99, 99); } catch (e) { } } } };
  if ($('sheet').hidden) sfx('ui_open'); $('shB')._h = null; $('shP').classList.toggle('sm', !!sm); $('sheet').hidden = false; sheetFn(); live();
}
function closeSheet() { if (sheetFn && started) sfx('ui_close'); sheetFn = null; $('sheet').hidden = true; }
$('shX').onclick = closeSheet;
$('sheet').addEventListener('input', e => { if (e.target.id === 'skyCode') skyCodeV = e.target.value.toUpperCase(); const k = e.target.dataset.snd; if (k && SOK) { SND.set({ [k]: +e.target.value / 100 }); e.target.nextElementSibling.textContent = e.target.value + '%'; } });
$('sheet').addEventListener('change', e => { const k = e.target.dataset.snd; if (k && SOK) { sndMenu = SND.get(); sndScene(); if (k === 'sfx') sfx('ui_confirm'); } });
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) return closeSheet(); const m = e.target.closest('[data-m]'); if (m) return void (m.dataset.m === 's-pick' ? act('story.do', { opt: m.dataset.v }) : m.dataset.m === 's-do' ? act('story.do') : 0); const a = e.target.closest('[data-a]'); if (a) doA(a.dataset.a, a.dataset.v); });
async function doA(a, v) {
  switch (a) {
    case 'guide33': openSheet('Школа капитана',guide33);break;
    case 'next33': closeSheet();$('obj').click();break;
    case 'desk32': closeSheet();window.Desk32?.open();break;
    case 'page26':page26=v;pick26='';openSheet('Развитие города',capital26);break;
    case 'plot26':if(!pick26){pick26=v;openSheet('Развитие города',capital26)}else{const from=pick26;pick26='';if(from!==v)await act('capital.manage',{op:'move',key:from,value:v});openSheet('Развитие города',capital26)}break;
    case 'civic26':{const [op,key,value]=v.split(':');await act('capital.manage',{op,key,value});break}
    case 'build': { const r = await act(S.b[v] ? 'build.upgrade' : 'build.start', { kind: v }); if (r.ok && !S.b[v]) closeSheet(); break; }
    case 'assign': if ((await act('crew.assign', { id: v })).ok) toast(CAP[v].n + ' ведёт корабль.'); break;
    case 'crew': openSheet('Экипаж', shCrew); break;
    case 'sky': openSheet('Общее небо', shSky); break;
    case 'sky-call': case 'sky-close': case 'sky-join': case 'sky-code': skyDo(a, v); break;
    case 'repair': act('dock.repair'); break;
    case 'land': act('run.land'); break;
    case 'install': act('radio.install'); break;
    case 'listen': act('radio.listen'); break;
    case 'restore': act('shipyard.restore'); break;
    case 'shipup': act('ship.upgrade'); break;
    case 'fly': { const r = await act('trip.dispatch', { to: v }); if (r.ok) { sel = null; render(); mapHome(true); } break; }
    case 'mail': openMail(v); break;
    case 'mails': openSheet('Письма', shMail); break;
    case 'claim': { const r = await act('mail.claim', {}, 1); if (!r.ok) toast(r.code === 'CARGO_FULL' ? 'На складе нет места.' : ERR.BAD_STATE, 1); openMail('owed'); break; }
    case 'chap': if (!story && +v <= Math.min(S.chapter, CHPIC)) { story = { ids: [], lines: [['#', 'Глава ' + v + '\n' + CHT[+v]]], i: 0 }; sayDraw(); } break;
    case 'craft': act('craft.start', { item: v }); break;
    case 'city-building': openB(v);break;
    case 'research-tab': techTab=v;if(sheetFn)sheetFn();break;
    case 'shared-research': if(v)openWorld(v);break;
    case 'stage4': if(AUTHORITY)openWorld('stage-'+v);break;
    case 'research': await act('research.start',{id:v});break;
    case 'market-tier': marketTier=+v;if(sheetFn)sheetFn();break;
    case 'market-start': await act('market.start',{id:v});break;
    case 'site': siteMap = false; sel = null; render(); break;
    case 'ports-go': closeSheet(); act('story.do', { done: 1 }); break;
    case 'map': toMap(v || null); break;
    case 'port': closeSheet(); toPort(); break;
    case 'close': closeSheet(); break;
    case 'install-app': install(); break;
    case 'reset': if(AUTHORITY){toast('Защищённый порт нельзя сбросить с устройства.',1);break;} openSheet('Начать заново?', () => `<p>Порт, корабль и пройденные главы будут сброшены. Вернуть их будет нельзя.</p><div class="acts"><button class="btn" data-a="close">Отмена</button><button class="btn bad" data-a="reset2">Сбросить</button></div>`, 1); break;
    case 'reset2': if(AUTHORITY)break; closeSheet(); started = false; S = null; AS = null; if (SKY && SKY.run) scmd('run.close'); if (G3) G3D.show(null); portSig = mapSig = ''; renderMission.sig = ''; renderPort.hint = null; try { localStorage.removeItem(LKEY); } catch (e) { } showOnb(); sndScene(); break;
    case 'beta': openBeta(); break;
    case 'weather28': if(onLand()){closeSheet();Air36.menu();break} openSheet('Графика и атмосфера',Sky28.menu); break;
    case 'pref28': Sky28.set(v); portSig=''; render(); break;
    case 'sound': sndMenu = SND.get(); openSheet('Звук', shSound, 1); break;
    case 'test29': sfx('ship_horn_short'); break;
    case 'snd-on': SND.set({ on: SND.get().on ? 0 : 1 }); sndMenu = SND.get(); sndScene(); if (sheetFn) sheetFn(); break;
    case 'logout': logout(); break;
  }
}
const costRow = (c, t) => `<p class="cost">${R.RES.map((r, i) => c[i] ? `<span${S.w[r] < c[i] ? ' class="no"' : ''}>${I(RI[r])}${nf(c[i])}</span>` : '').join('')}${t != null ? `<span>${I('ui/item_speedup')}${dur(t)}</span>` : ''}</p>`;
function upBlock(kind) {
  const lv = R.cityLevel(S,kind), has = S.b[kind]!=null, j = R.jobFor(S,kind);
  if(kind==='academy'){
    const level=R.academyLevel(S);
    if(j?.kind==='academy')return '<div class="uph"><div><h3>Академия · уровень '+(j.academyTo||((j.to-1)*5+1))+'</h3><p class="cost">Осталось <span data-cd="'+j.end+'"></span></p></div></div>';
    const x=R.buildCheck(S,kind);
    if(level>=25)return '<p class="citydone-text">✓ Высший уровень 25</p>';
    if(!x.c)return '<p class="note warn">'+why(x)+'</p>';
    return '<div class="uph">'+(x.visualTo>(lv||0)&&has?bnext(kind,x.visualTo):'')+'<h3>'+(level?'Уровень '+x.to+' из 25':'Построить академию')+'</h3></div><div class="buy">'+costRow(x.c,x.t)+'<button class="btn go" data-a="build" data-v="academy" '+(x.code?'disabled':'')+'>'+(level?'Улучшить':'Построить')+'</button></div>'+(x.code?'<p class="note warn">'+why(x)+'</p>':'');
  }
  if (j && j.k === 'build' && j.kind === kind) return `<div class="uph">${has ? bnext(kind, Math.min(5,j.to)) : ''}<div><h3>${has ? 'Улучшение до уровня ' + ROM[j.to] : 'Стройка'}</h3><p class="cost"><span>${I('ui/item_hammer')}Осталось <span data-cd="${j.end}"></span></span></p></div></div>`;
  const x = R.buildCheck(S, kind);
  if (x.why === 'later') return `<p class="note">Нужен зал порта уровня ${ROM[R.KIND[kind].hall]}. ${WHY.later}</p>`;
  if (x.why === 'max' || x.why === 'cap') return x.why === 'cap' ? '' : `<p class="note">${WHY.max}</p>`;
  if (x.why === 'restore') return '';
  let h = `<div class="uph">${has ? bnext(kind, Math.min(5,lv + 1)) : ''}<h3>${has ? 'Уровень ' + ROM[lv + 1] : 'Построить'}</h3></div>`;
  if (!x.c) return h + `<p class="note warn">${why(x)}</p>`;
  let tip = x.code ? why(x) : ''; if (x.why === 'res') tip += S.w.metal < x.c[1] && S.chapter >= 4 ? ' Металл можно привезти с Рудника.' : S.w.wood < x.c[0] && (S.b.sawmill | 0) ? ' Древесину даёт лесопилка.' : '';
  return h + `<div class="buy">${costRow(x.c, x.t)}<button class="btn go" data-a="build" data-v="${kind}"${x.code ? ' disabled' : ''}>${has ? 'Улучшить' : 'Построить'}</button></div>` + (tip ? `<p class="note warn">${tip}</p>` : '');
}
const STAT = [['hp', 'ui/stat_health', 'Прочность'], ['dmg', 'ui/stat_attack', 'Урон'], ['arm', 'ui/stat_armor', 'Броня'], ['spd', 'ui/stat_speed', 'Скорость'], ['cargo', 'ui/item_chest', 'Трюм']];
const statRow = (t, nx) => `<div class="stats">${STAT.map(s => `<div>${I(s[1])}<span>${t[s[0]]}${nx ? ` <em>+${nx[s[0]] - t[s[0]]}</em>` : ''}</span><small>${s[2]}</small></div>`).join('')}</div>`;
function shipBlock() {
  const sh = S.ship, T = R.BAL.ship, cur = T[sh.tier], x = R.shipCheck(S), nx = x.to ? T[x.to] : null; let h = '';
  h += `<div class="row">${spic(sh.tier, 'pic s')}<div class="txt"><h3>«${cur.name}» · ступень ${ROM[sh.tier]}</h3>${statRow(cur, nx)}</div></div>`;
  if (sh.upg) return h + `<p class="cost"><span>${I('ui/action_fleet')}Корабль на стапеле: <span data-cd="${sh.upg.end}"></span></span></p>`;
  if (!nx) return h + `<p class="note">«Флагман» — высшая ступень.</p>`;
  const W = { story: 'Улучшение корабля откроется после главы 3.', yard: 'Нужна верфь уровня ' + ROM[x.need] + '.', away: 'Корабль должен стоять у причала.', hp: 'Сначала почините корабль.', slip: WHY.slip, res: WHY.res };
  return h + `<h3>Следующая ступень: «${nx.name}»</h3><div class="buy">${costRow(x.c, x.t)}<button class="btn go" data-a="shipup"${x.code ? ' disabled' : ''}>Улучшить</button></div>` + (x.code ? `<p class="note warn">${W[x.why] || ''}</p>` : '');
}
/* сколько таких деталей ещё попросит текущая глава (для подсказки «нужно N» в мастерской) */
function needOf(it) {
  const v = R.story(S); if (!v) return 0; const C = KS.CH[v.n]; let use = 0, make = 0;
  for (let i = v.i; i < C.steps.length; i++) { const s = C.steps[i]; if (!R.stepOn(S, v.n, s)) continue; if (s.k === 'craft' && s.item === it) make = Math.max(make, s.n); if (s.use && s.use[it] && !(i === v.i && v.cnt > 0)) use += s.use[it]; if (s.k === 'ports' && s.mode === 'eq' && (it === 'beacon_lens' || it === 'winch')) use += 6 - S.pe.length; }
  return Math.max(use, make);
}
function craftBlock(kind='workshop') {   // мастерская: рецепты таблицы recipes, которые нужны сюжету; одна работа идёт, до четырёх ждут
  const open = R.CRAFTS.filter(it => R.recipeOpen(S, it) && GD.RECIPE[it].b===(kind==='post'?'post_office':'repair_workshop')), need = {}; open.forEach(it => { need[it] = needOf(it); });
  open.sort((a, b) => (need[b] > (S.items[b] | 0)) - (need[a] > (S.items[a] | 0)));   // сначала то, чего не хватает главе
  let h = S.cj ? `<p class="cost"><span>${I(IT[S.cj.item].ic)}${IT[S.cj.item].n}: готово через <span data-cd="${S.cj.end}"></span></span>${S.cq.length ? `<span>в очереди ещё ${S.cq.length}</span>` : ''}</p>` : '';
  for (const it of open) { const x = R.craftCheck(S, it); h += `<div class="buy crf"><span class="cost"><span${need[it] > (S.items[it] | 0) ? ' class="want"' : ''}>${I(IT[it].ic)}${IT[it].n} · есть ${S.items[it] | 0}${need[it] ? ' из ' + need[it] : ''}</span></span>${costRow(x.c, x.t)}<button class="btn go" data-a="craft" data-v="${it}"${x.code ? ' disabled' : ''}>${x.q ? 'В очередь' : 'Изготовить'}</button></div>`; }
  if (!open.length) h += `<p class="note">Рецептов пока нет.</p>`;
  return h + (S.fl.recipes ? '' : `<p class="note">Рецепты линзы маяка и лебёдки откроются после главы 7.</p>`);
}
const TECH_BRANCH={economy:'Экономика',construction:'Строительство',shipyard:'Кораблестроение',armament:'Вооружение',command:'Командование',observatory:'Навигация',commerce:'Торговля',engineering:'Инженерия'};
let techTab='economy',marketTier=1;
function effectText(d,value){const neg=d.effect.endsWith('_reduction'),v=value===undefined?d.value:value;return (GD.EFFECTS[d.effect]?.n||d.effect)+' '+(neg?'−':'+')+(d.effect.endsWith('_units')||d.effect==='market_slot_bonus'?Number(v.toFixed(2))+' ед.':Number((v*100).toFixed(2))+'%');}
function researchBlock(){
 const j=S.techJob,completed=Object.keys(GD.TECH).filter(k=>R.techLevel(S,k)===GD.TECH[k].max).length;
 const x=Object.entries(GD.TECH).filter(([id,d])=>d.branch===techTab);
 return '<div class="cityhead"><h3>Личные технологии · '+completed+'/120</h3><p>Изучено ступеней: '+R.techProgress(S)+'/720 · Академия '+R.academyLevel(S)+'/25 · ускорение академии '+Math.round(100*R.academyEfficiency(S))+'%</p></div>'+
  '<div class="tech-progress"><i style="width:'+Math.min(100,100*R.techProgress(S)/720)+'%"></i></div>'+
  (AUTHORITY?'<div class="citytabs"><button class="btn" data-a="shared-research" data-v="alliance">Технологии альянса (30)</button><button class="btn" data-a="shared-research" data-v="season">Сезонные технологии (40)</button></div>':'')+
  (j?'<div class="city-active">'+I('ui/item_speedup')+'<div><b>'+GD.TECH[j.id].n+' · ур. '+(j.to||1)+'</b><small>Осталось <span data-cd="'+j.end+'"></span></small></div></div>':'')+
  '<div class="citytabs">'+Object.entries(TECH_BRANCH).map(([id,n])=>'<button class="btn '+(id===techTab?'go':'')+'" data-a="research-tab" data-v="'+id+'">'+n+'</button>').join('')+'</div>'+
  '<div class="citycards">'+x.map(([id,d])=>{
    const r=R.techCheck(S,id),level=R.techLevel(S,id),done=level===d.max,busy=j?.id===id;
    const reason={done:'Изучено полностью',chapter:'Откроется с главы '+d.ch,academy:'Академия уровня '+r.need,prerequisite:'Сначала: '+(GD.TECH[d.pre]?.n||''),research_busy:'Академия занята',res:'Не хватает ресурсов'}[r.why]||'';
    return '<article class="citycard '+(done?'citydone':'')+'"><div class="citycard-title">'+I('ui/item_compass')+'<div><b>'+d.n+' · '+level+'/'+d.max+'</b><small>'+(level?effectText(d,R.rankValue(d,level)):'Не изучено')+'</small></div></div><div class="tech-progress"><i style="width:'+100*level/d.max+'%"></i></div>'+
    (!done?'<small class="citysub">Уровень '+(level+1)+': '+effectText(d,R.rankValue(d,level+1))+' · академия '+R.techGate(d,level+1)+'</small>':'')+
    (d.sourceEffect!==d.effect?'<small class="citysub">Адаптация эффекта для текущей версии</small>':'')+
    (done?'<div class="citydone-text">✓ Изучено</div>':busy?'<p class="cost">Исследуется · <span data-cd="'+j.end+'"></span></p>':costRow(r.c,r.t)+'<button class="btn go" data-a="research" data-v="'+id+'" '+(r.code?'disabled':'')+'>'+(level?'Улучшить':'Изучить')+'</button>'+(reason?'<small class="citysub">'+reason+'</small>':''))+'</article>'
  }).join('')+'</div><p class="note">Бонусы одного вида складываются до безопасного предела. Показатели отдельных кораблей округляются до целых.</p>';
}
function marketBlock(){
 const jobs=S.marketJobs||[],slots=R.marketSlots(S);marketTier=Math.max(1,Math.min(S.b.hall,marketTier));
 let h='<div class="cityhead"><h3>Заказы торговцев · '+jobs.length+'/'+slots+'</h3><p>Передайте товар курьеру. После доставки получите ресурсы и опыт. Каждый заказ доступен один раз в сутки (UTC).</p></div>';
 h+=jobs.map(j=>'<div class="city-active">'+I('ui/item_chest')+'<div><b>'+GD.CONTRACT[j.id].n+'</b><small>Доставка · <span data-cd="'+j.end+'"></span></small></div></div>').join('');
 h+='<div class="citytabs">'+Array.from({length:S.b.hall},(_,i)=>'<button class="btn '+(marketTier===i+1?'go':'')+'" data-a="market-tier" data-v="'+(i+1)+'">'+ROM[i+1]+'</button>').join('')+'</div>';
 h+='<div class="acts"><button class="btn" data-a="city-building" data-v="farm">Ферма</button><button class="btn" data-a="city-building" data-v="workshop">Мастерская</button><button class="btn" data-a="city-building" data-v="post">Почта</button></div>';
 return h+'<div class="citycards">'+Object.entries(GD.CONTRACT).filter(([id,d])=>d.tier===marketTier&&d.ch<=S.chapter).map(([id,d])=>{
  const r=R.contractCheck(S,id,now()),qty=S.items[d.item]|0,reason={today:'Выполнен сегодня',active:'В пути',slots:'Все курьеры заняты',cargo:'Не хватает товара',locked:'Закрыто'}[r.why]||'';
  return '<article class="citycard"><div class="citycard-title">'+I(IT[d.item].ic)+'<div><b>'+d.n.replace('Доставка: ','')+'</b><small>Товар: '+qty+'/'+d.qty+' · '+dur(r.t)+'</small></div></div><p class="cost">Награда: '+resLine(d.reward)+' · опыт +'+d.xp+'</p><button class="btn go" data-a="market-start" data-v="'+id+'" '+(r.code?'disabled':'')+'>Передать курьеру</button>'+(reason?'<small class="citysub">'+reason+'</small>':'')+'</article>'
 }).join('')+'</div>';
}
function cityInfo(kind,L){
 switch(kind){
  case 'command':return 'Штаб открывает эскадры и межмировой фронт. Второй флот: штаб I и ратуша III, третий: штаб III и ратуша V.';
  case 'tavern':return 'Найм шести капитанов (30 уровней) и обучение экипажей до уровня '+L+'.';
  case 'alliance':return 'Эскадра: до '+Math.min(8,3+L)+' флотов. Альянсовые доставки и исследования.';
  case 'academy':return '25 уровней развития. Личные исследования: 120 технологий, 720 ступеней.';
  case 'farm':return 'Провизия: '+R.itemProduction(S,kind,L).toFixed(1)+' ед./ч. В запасе: '+(S.items.food_crate|0)+'/99.';
  case 'generator':return 'Эфирные ячейки: '+R.itemProduction(S,kind,L)+' ед./ч. В запасе: '+(S.items.aether_cell|0)+'/99.';
  case 'market':return 'Места доставки: '+(L+R.bonus(S,'market_slot_bonus'))+'.';
  case 'windmill':return 'Изготовление провизии быстрее на '+5*L+'%.';
  case 'tower':return 'Радиус разведки вокруг порта +'+5*L+' ед.';
  case 'infirmary':return 'Время спасательной буксировки экипажа −'+4*L+'%.';
  case 'post':return 'Снабжение курьеров: почта, вода, соль, семена и куры. Время доставки таких грузов −'+5*Math.max(0,L-1)+'%.';
  case 'workshop':return ' Места производства: '+(5+L-1)+'.';
 }return '';
}
function openB(kind) {
  const d = B[kind];
  const titles36={mast:'Сигнальная башня · Радиомачта',generator:'Стрельбище · Генератор',command:'Казармы · Штаб флота',workshop:'Кузница · Мастерская',shipyard:'Конюшни · Верфь экспедиций'};
  openSheet(() => (crowns()&&titles36[kind]||d.n) + (S.b[kind] ? ' · уровень ' + (kind==='academy'?R.academyLevel(S):ROM[R.cityLevel(S,kind)]) : ''), () => {
    const lv = S.b[kind], has = lv != null, L = Math.max(1, lv | 0), Rn = S.run, j = S.job; let info = d.d || '', sp = '';
    if (R.BAL.prod[kind]) { const p = R.BAL.prod[kind]; info += ` ${has ? 'Сейчас' : 'На уровне I'}: ${R.production(S,kind,L).toFixed(1).replace(/\.0$/,'')} в час.`; }
    if (kind === 'warehouse') info += ` Вместимость на уровне ${ROM[R.cityLevel(S,kind)]}: ${R.BAL.capWh.map(n=>nf(n*R.cityLevel(S,kind)*(1+R.bonus(S,'capacity_bonus')))).join(' / ')}.` + (has ? '' : ' Без склада порт вмещает только 1000 / 800 / 100.');
    if (kind === 'mast') {
      if (S.mj) sp = `<p class="cost"><span>${I('x/item/spare_engine')}Ставим двигатель: <span data-cd="${S.mj.end}"></span></span></p>`;
      else if (Rn.engine === 'installed') sp = S.fl.mira ? `<p class="note">Приёмник записал первую часть послания.</p><div class="acts"><button class="btn" data-a="mail" data-v="mira">Запись</button></div>` : S.fl.clocks ? `<p class="note warn">Эфир ожил. Включите приёмник.</p><div class="acts"><button class="btn go" data-a="listen">Включить</button></div>` : `<p class="note">Мачта работает, но эфир пуст. ${(S.b.shipyard | 0) >= 1 ? 'Пусть Ника осмотрит причалы у буя.' : 'Сначала запустите верфь.'}</p>`;
      else if (Rn.engine === 'port') sp = (S.b.warehouse | 0) >= 1 ? `<p class="note warn">Двигатель в порту. Установка займёт 5 секунд.</p><div class="acts"><button class="btn go" data-a="install">Поставить</button></div>` : `<p class="note warn">Двигатель в порту, но сначала нужен склад.</p>`;
      else sp = `<p class="note">Мачта молчит: ей нужен двигатель. ${Rn.engine === 'aboard' ? 'Сейчас он на борту — его ждут на «Кромке».' : Rn.engine === 'tethered' ? 'Он висит на тросе там, где стояла «Кромка».' : Rn.carrier && Rn.carrier !== S.uid ? 'Его везёт капитан ' + esc(Rn.helper || '') + '.' : 'Корабль уже везёт его в порт.'}</p>`;
    }
    info += ' '+cityInfo(kind,L);
    if (kind === 'workshop' && lv >= 1) sp = craftBlock();
    if (kind === 'post' && lv >= 1) sp = craftBlock('post');
    if (kind === 'academy' && lv >= 1) sp = researchBlock();
    if (kind === 'market' && lv >= 1) sp = marketBlock();
    if (kind === 'shipyard') {
      if (lv === 0) sp = j && j.k === 'restore' ? `<p class="cost"><span>${I('ui/item_hammer')}Запускаем верфь: <span data-cd="${j.end}"></span></span></p>` : `<p class="note">Верфь повреждена бурей. Корабль летает, но улучшать его негде.</p>` + (Rn.engine === 'installed' ? `<div class="buy">${costRow(R.BAL.tut.shipyard.c, R.BAL.tut.shipyard.t)}<button class="btn go" data-a="restore"${j ? ' disabled' : ''}>Запустить</button></div>` : `<p class="note warn">Сначала поставьте двигатель на радиомачту.</p>`);
      else sp = shipBlock();
    }
    if(AUTHORITY && lv>=1){
      const stageLinks={command:[['fleet','Управлять флотами'],['rallies','Эскадры'],['front','Межмировой фронт'],['arena','Арена 4×4']],tavern:[['captains','Капитаны'],['crew','Экипажи'],['skills','Навыки капитанов']],alliance:[['rallies','Эскадры'],['contracts','Альянсовые контракты'],['wars','Войны альянсов']],market:[['trade','Торговля с игроками'],['missions','Экспедиционные рейсы']],shipyard:[['fleet','Экспедиционные флоты']]};
      if(stageLinks[kind])sp+='<div class="acts">'+stageLinks[kind].map(([v,n])=>'<button class="btn go" data-a="stage4" data-v="'+v+'">'+n+'</button>').join('')+'</div>';
    }
    if(S.chapter>=4)sp+='<div class="acts"><button class="btn" data-a="page26" data-v="Город">Развитие города</button></div>';
    if(R.cityLevel(S,kind)>=5)info+=' Развитие до 25 уровня. Каждый уровень выше пятого добавляет очко развития столицы.';
    const wide = (kind === 'shipyard'  && lv > 0) || (['workshop','post','academy','market'].includes(kind) && lv >= 1);   // длинный блок идёт под картинкой во всю ширину
    return `<div class="row">${bpic(kind, has ? lv : 1)}<div class="txt">${info ? `<p>${info}</p>` : ''}${wide ? '' : sp}${(R.KIND[kind].active||kind==='mast'&&S.chapter>=4) && !(kind === 'shipyard' && lv === 0) || !has ? upBlock(kind) : ''}</div></div>${wide ? sp : ''}`;
  });
}
function openPier() {
  openSheet('Причал и корабль', () => {
    const sh = S.ship, j = S.job, cur = R.BAL.ship[sh.tier], home = sh.at === 'H' && !sh.trip; let p = '';
    if (!S.pier) p = j && j.k === 'pier' ? `<p class="cost"><span>${I('ui/item_hammer')}Чиним причал: <span data-cd="${j.end}"></span></span></p>` : `<p class="note warn">Причал разбит бурей. Вылетать и возвращаться можно, а высадить людей — только после ремонта.</p><div class="buy">${costRow(R.BAL.tut.pier.c, R.BAL.tut.pier.t)}<button class="btn go" data-a="repair"${j ? ' disabled' : ''}>Починить</button></div>`;
    else if (S.run.aboard === 6 && home) p = `<div class="buy"><p class="note warn" style="flex:1">На борту шесть человек с «Кромки». Причал готов.</p><button class="btn go" data-a="land">Высадить</button></div>`;
    else p = `<p class="note">Причал исправен.${S.fl.repairDock ? ' Здесь работает ремонтный причал Ивы.' : ''}</p>`;
    return p + `<div class="row">${spic(sh.tier, 'pic s')}<div class="txt"><h3>«${cur.name}» · ступень ${ROM[sh.tier]}</h3><p>${sh.pilot ? 'Корабль ведёт Ника Вейл.' : 'На рейс никто не назначен.'} ${home ? 'Корабль у причала.' : 'Корабль в рейсе.'}${S.run.engine === 'aboard' ? ' На борту ящик с двигателем для «Кромки».' : ''}</p>${statRow(cur)}</div></div>`;
  });
}
let page26='Город',pick26='';
function capital26(){
 const c=S.city26||{},lv=k=>R.cityLevel(S,k),crew=R.crews26(S),jobs=[S.job,S.job2].filter(Boolean);
 const btn=(name,a,v,off=false,on=false)=>`<button class="btn ${on?'go':''}" data-a="${a}" data-v="${v}" ${off?'disabled':''}>${name}</button>`;
 const row=(name,desc,actions,img='ui/item_hammer')=>`<div class="li">${I(img)}<div><b>${name}</b><small>${desc}</small><div class="acts">${actions}</div></div></div>`;
 const civic=(name,op,key='x',value='x',off=false)=>btn(name,'civic26',[op,key,value].join(':'),off);
 let h='<div class="acts">'+['Город','Рабочие','Стройматериалы','Защита','Планировка','Украшения'].map(k=>btn(k,'page26',k,false,k===page26)).join('')+'</div>';
 h+='<p>Население '+R.population26(S)+' · свободно '+(R.population26(S)-R.used26(S))+' · стройки '+jobs.length+'/'+crew+'</p>';
 for(const j of jobs)h+='<p>'+B[j.kind].n+' · <span data-cd="'+j.end+'"></span></p>';
 if(crew===1)h+='<p>Вторая бригада откроется на втором уровне зала порта.</p>';
 h+='<div class="list">';
 if(page26==='Город'){
  h+=row('Столица · уровень '+lv('hall'),'Производство +'+(Math.floor(R.prestige26(S)/10)+Math.max(0,lv('hall')-5)+(c.decor?1:0))+'%. Каждый уровень зала выше 5 даёт 1%, каждые 10 уровней зданий сверх пятого дают ещё 1%.','', 'ui/action_home');
  for(const k of Object.keys(B))h+=row(B[k].n,lv(k)?'Уровень '+lv(k)+' / 25':'Свободная площадка',btn('Открыть','city-building',k), 'ui/'+(lv(k)?'action_home':'item_hammer'))
 }else if(page26==='Рабочие'){
  h+='<p>Каждый рабочий добавляет 3% к базовой выработке. До 10 человек на предприятие.</p>';
  for(const k of ['sawmill','quarry','mine','farm','generator']){
   const n=c.workers?.[k]||0;
   h+=row(B[k].n+' · '+n+'/10',lv(k)?'За час · '+(R.BAL.prod[k]?R.production(S,k):R.itemProduction(S,k)).toFixed(1):'Сначала постройте здание',civic('−','worker',k,'remove',!n)+civic('+','worker',k,'add',!lv(k)||n>=10||R.used26(S)>=R.population26(S)),'ui/action_captain')
  }
 }else if(page26==='Стройматериалы'||page26==='Защита'){
  const boards=c.boards||0,blocks=c.blocks||0;
  h+='<p>Доски · '+boards+' / 99 · Блоки · '+blocks+' / 99</p>';
  if(page26==='Стройматериалы'){
   h+=row('Лесопилка','60 дерева → 1 доска',S.b.sawmill?civic('Выпилить доску','boards'):btn('Построить','city-building','sawmill'),'ui/resource_wood');
   h+=row('Мастерская','1 доска и 35 металла → 1 блок',S.b.workshop?civic('Собрать блок','blocks','x','x',!boards):btn('Построить','city-building','workshop'),'ui/resource_metal')
  }else h+=btn('Изготовить блоки','page26','Стройматериалы');
  for(const k of page26==='Защита'?['wall','turrets']:['land']){
   const [max,w,m,g,b]=R.upgrades26[k],n=(c[k]||0)+1;
   const [title,desc]=({land:['Расширение острова','+10 жителей и новый жилой островок'],wall:['Городская стена','+250 защиты запасов и +5% к коэффициенту обороны'],turrets:['Боевая башня','+20 к ответному удару. Нужны дозорная башня и стена того же уровня или выше']})[k];
   h+=row(title+' · '+(n-1)+'/'+max,desc+(n>max?'':' · '+b+' бл. · '+w*n+' дер. · '+m*n+' мет. · '+g*n+' крист.'),n>max?'✓ Готово':civic('Построить',k,'x','x',blocks<b||k==='turrets'&&(!S.b.tower||n>(c.wall||0))),'ui/'+(k==='land'?'action_home':'stat_armor'))
  }
 }else if(page26==='Планировка'){
  h+='<p>'+(pick26?'Выбрано · '+B[pick26].n+'. Выберите место назначения. Здания поменяются местами.':'Выберите здание. Радиомачта и активные стройки закреплены.')+'</p><div class="acts">';
  for(const k of Object.keys(B).filter(k=>k!=='mast').sort((a,b)=>R.plots26(S,a).localeCompare(R.plots26(S,b))))h+=btn(R.plots26(S,k)+' · '+(S.b[k]?B[k].n:'Пусто'),'plot26',k,!!R.jobFor(S,k)||!pick26&&!S.b[k],pick26===k);
  h+='</div>'
 }else{
  h+='<p>Украшение даёт +1% производства. Установка или замена стоит 50 дерева и 20 металла. Снять можно бесплатно.</p><div class="acts">'+['Без украшения','Сакура','Фонтан','Цветник'].map((v,i)=>civic(v,'decor',String(i),'x',i===(c.decor||0))).join('')+'</div>'
 }
 return h+'</div>'
}
function shStore() {
  return (S.chapter>=4?'<button class="btn go" data-a="page26" data-v="Город">Развитие города</button>':'')+(AUTHORITY&&S.chapter>=4?'<button class="btn" data-a="shared-research" data-v="stage-journal">Бортовой журнал</button><button class="btn" data-a="shared-research" data-v="stage-bag">Инвентарь</button><button class="btn" data-a="shared-research" data-v="stage-festival">Фестиваль</button><button class="btn" data-a="shared-research" data-v="stage-raids">Рейды</button><button class="btn" data-a="shared-research" data-v="stage-smith">Кузница</button><button class="btn" data-a="shared-research" data-v="stage-trade">Рынок</button>':'')+`<div class="list">${R.RES.map(r => { const k = Object.keys(R.BAL.prod).find(x => R.BAL.prod[x][0] === r), per = R.production(S,k); return `<div class="li">${I(RI[r])}<div><b>${RN[r]}: ${nf(S.w[r])} из ${nf(R.cap(S, r))}</b><small>${per ? '+' + per + ' в час (' + B[k].n.toLowerCase() + ')' : 'Пока не добывается: ' + NEED[r]}</small></div></div>`; }).join('')}</div><p class="note">${(S.b.warehouse | 0) ? 'Склад уровня ' + ROM[R.cityLevel(S,'warehouse')] + '.' : 'Склада ещё нет.'} Пока вас нет, порт копит добычу не дольше 8 часов.</p>`+(S.chapter>=4?'<div class="acts"><button class="btn" data-a="city-building" data-v="academy">Академия</button><button class="btn" data-a="city-building" data-v="market">Рынок</button><button class="btn" data-a="city-building" data-v="warehouse">Улучшить склад</button></div>':'');
}
function shJournal() {
  const o = R.objectives(S), m = R.m1(S), EN = { aboard: 'на борту', tethered: 'на тросе', carried: 'в пути', port: 'в порту', installed: 'на мачте' };
  const c = Math.min(o.chapter, KS.LAST), from = Math.max(1, Math.min(c - 2, KS.LAST - 4)), nums = [0, 1, 2, 3, 4].map(i => from + i);
  const strip = `<div class="chs">${nums.map(n => n <= Math.min(o.chapter, CHPIC) ? `<button class="chc${n === o.chapter ? ' on' : ''}" data-a="chap" data-v="${n}">${I(chImg(n))}<small>Глава ${n}</small><b>${esc(CHT[n])}</b></button>` : `<div class="chc lock">${I('x/ui/icon_button_lock')}<small>Глава ${n}</small><b>впереди</b></div>`).join('')}</div>`;
  const v = R.story(S), home = v && v.step && !v.step.at && (v.step.k === 'pick' || v.step.k === 'pay') ? stepPanel(v) : null;   // шаг, который решают дома
  const items = Object.keys(S.items).filter(k => S.items[k] > 0 && IT[k]), lv = R.level(S);
  return (AUTHORITY&&S.chapter>=4?'<div class="acts"><button class="btn go" data-a="stage4" data-v="goals">Задания и подарки</button><button class="btn" data-a="stage4" data-v="events">События</button><button class="btn" data-a="stage4" data-v="achievements">Достижения</button><button class="btn" data-a="stage4" data-v="arena">Арена 4×4</button></div>':'')+strip + (o.end ? `<h3>Сюжет пройден</h3><p class="note">Все 21 глава позади. Порт, корабль и экипаж остаются вашими.</p>` : `<h3>Глава ${o.chapter}. ${esc(o.title)}</h3><div class="list">${o.list.map(x => `<div class="li${x.done ? ' done' : ''}">${I(objIc(x))}<div><b>${esc(x.text)}</b></div>${x.done ? '<span class="mk">✓</span>' : ''}</div>`).join('')}</div>`)
   + (home ? `<div class="hstep">${home.html}<div class="acts">${home.btn}</div></div>` : '')
   + (items.length ? `<h3 style="margin-top:1rem">Предметы</h3><div class="its">${items.map(k => `<span>${I(IT[k].ic)}${esc(IT[k].n)}${S.items[k] > 1 ? ' × ' + S.items[k] : ''}</span>`).join('')}</div>` : '')
   + `<h3 style="margin-top:1rem">Журнал рейса</h3><div class="rec"><div><small>Спасено</small><b>${m.rescued} из 6</b></div><div><small>Двигатель</small><b>${EN[m.engine]}</b></div><div><small>Склад</small><b>${ROM[m.warehouse]}</b></div><div><small>Верфь</small><b>${ROM[m.shipyard]}</b></div><div><small>${S.chapter > 12 ? 'Порты' : 'Глава'}</small><b>${S.chapter > 12 ? S.ports.length + ' из 6' : Math.min(m.chapter, KS.LAST)}</b></div><div><small>Уровень</small><b>${lv.lv}</b></div></div><p class="note">Опыт капитана: ${nf(lv.xp)}${lv.next ? ' из ' + nf(lv.next) + ' до уровня ' + (lv.lv + 1) : ''}. Опыт дают главы сюжета.</p>${SKY && SKY.assists ? `<p class="note">Помощь другим капитанам: доставлено двигателей — ${SKY.assists}.</p>` : ''}`;
}
function shMail() {
  const L = S.mail.slice().reverse();
  return L.length ? `<div class="list">${L.map(m => { const d = MAIL[m.id]; return d ? `<button class="li${m.read ? '' : ' new'}" data-a="mail" data-v="${m.id}">${I(d.ic)}<div><b>${esc(d.t)}</b><small>${esc(d.from)}</small></div></button>` : ''; }).join('')}</div>` : '<p>Писем пока нет.</p>';
}
function openMail(id) {
  const d = MAIL[id], m = S.mail.find(x => x.id === id); if (!d || !m) return;
  if (!m.read) act('letter.read', { id }, 1);
  openSheet(d.t, () => `<div class="letter">${d.pic ? `<span class="lp">${d.pic.map(x => I(x)).join('')}</span>` : ''}<b>${esc(d.from)}</b>${esc(typeof d.body === 'function' ? d.body(S) : d.body)}</div><div class="acts"><button class="btn lnk" data-a="mails">Все письма</button>${id === 'bram' && S.run.rescued < 6 && !S.run.docked && S.ship.at === 'H' && !S.ship.trip ? '<button class="btn go" data-a="map" data-v="K">К карте</button>' : id === 'owed' && S.owed.some(x => x > 0) ? '<button class="btn go" data-a="claim">Забрать</button>' : '<button class="btn" data-a="close">Закрыть</button>'}</div>`);
}
function shCrew() {
  return `<div class="list">${['nika', 'tikhon', 'bram', 'iva'].concat(['klim', 'mira'].filter(k => S.crew.indexOf(k) >= 0)).map(k => { const c = CAP[k], on = S.crew.indexOf(k) >= 0; return `<div class="li face${on ? '' : ' lock'}">${I(c.img)}<div><b>${c.n}</b><small>${c.r}${on ? (S.ship.pilot === k ? ' · ведёт корабль' : ' · в экипаже') : ''}</small>${on ? '' : `<small>${c.how}</small>`}</div>${on ? (k === 'nika' && !S.ship.pilot ? '<button class="btn go" style="margin-left:auto" data-a="assign" data-v="nika">На рейс</button>' : '<span class="mk">✓</span>') : ''}</div>`; }).join('')}</div>`;
}
const hints33={
 nika:'Откройте экипаж и назначьте Нику штурманом. Без неё корабль не взлетит.',
 letter:'Откройте письмо Брама. В нём координаты станции.',
 fly:'Выберите «Кромку» на карте и подтвердите вылет. Первый рейс занимает 20 секунд.',
 tether:'Дождитесь прибытия. Закрепите двигатель на тросе, чтобы освободить шесть мест.',
 board:'Принимайте пассажиров, пока не займутся все шесть мест.',
 home:'Выберите Тихую Гавань и подтвердите обратный рейс. Дождитесь прибытия.',
 pier:'На ремонт причала нужно 60 дерева и 20 металла. Через 10 секунд можно высаживать людей.',
 land:'Высадите пассажиров на причале. Награда за спасение — 120 дерева.',
 ticket:'В почте откройте билет Леи, чтобы узнать, куда лететь дальше.',
 wh:'Постройте склад за 100 дерева и 30 металла. Он увеличит запас ресурсов.',
 engine:'Вернитесь к станции за двигателем, подберите его и доставьте в порт.',
 mast:'Установите двигатель на радиомачту. Дождитесь завершения работ.',
 yard:'Восстановите верфь. Понадобится 150 дерева, 80 металла и 10 кристаллов.',
 scout:'Выберите буй на карте и отправьте Нику на разведку.',
 radio:'Откройте радиомачту и включите приёмник.'
};
function guide33(){
 const o=R.objectives(S),n=o.next;
 const rows=o.list.map(x=>'<p>'+(x.done?'✓ ':x===n?'➜ ':'○ ')+esc(x.text)+'</p>').join('');
 return '<h3>'+esc(o.title)+'</h3><p>'+o.list.filter(x=>x.done).length+' из '+o.list.length+'</p>'+
 (n?'<div class="row">'+I(objIc(n))+'<div class="txt"><h3>'+esc(n.text)+'</h3><p>'+esc(S.ship.trip?'Корабль в пути. Дождитесь прибытия.':hints33[n.id]||'Нажмите кнопку ниже, чтобы открыть место задания.')+'</p></div></div><button class="btn go" data-a="next33">К заданию</button>':'<p>Все главы пройдены.</p>')+rows
}
function shMenu() {
  const s = SCH[S.school] || SCH.blue;
  return `<div class="row"><img class="pic s" src="kv/${s.em}.webp" alt=""><div class="txt"><h3>Капитан ${esc(S.name)}</h3><p>${s.n}. ${s.p}: ${s.d}</p><p class="note">Облако: ${esc(cloudStat())}. Версия ${VER}.${SESS && SESS.email ? '<br>Аккаунт: ' + esc(SESS.email) : ''}</p></div></div>
   <div class="acts"><button class="btn go" data-a="guide33">Школа капитана</button>${window.Desk32?.allowed()?'<button class="btn go" data-a="desk32">Управление миром</button>':''}${window.Sky28?'<button class="btn lnk" data-a="weather28">Графика и атмосфера</button>':''}${SOK ? '<button class="btn lnk" data-a="sound">Звук</button>' : ''}${$('install').hidden ? '' : '<button class="btn lnk" data-a="install-app">Установить на телефон</button>'}${AUTHORITY?'<button class="btn lnk" data-a="beta">Закрытый тест · помощь</button>':'<button class="btn lnk" data-a="reset">Начать заново</button><a class="btn lnk" href="./">Защищённый сервер</a>'}<button class="btn bad" data-a="logout">Выйти</button></div>`;
}
/* Громкость хранится на устройстве. Значения ползунков берём из снимка sndMenu: пока палец тянет ползунок, окно не перерисовывается. */
function shSound() {
  const P = sndMenu, pc = v => Math.round(v * 100);
  const sl = (k, t, d) => `<label><span>${t}<small>${d}</small></span><input type="range" min="0" max="100" step="5" value="${pc(P[k])}" data-snd="${k}" aria-label="${t}"><b>${pc(P[k])}%</b></label>`;
  return `<div class="snd${P.on ? '' : ' off'}">${sl('music', 'Музыка', 'гавань, карта, сюжет')}${sl('sfx', 'Эффекты', 'корабль, стройка, кнопки')}${sl('amb', 'Окружение', 'гавань, дождь, шторм, двигатели')}</div>
   ${/iPhone|iPad|iPod/.test(navigator.userAgent) ? '<p class="note">На iPhone игра молчит, пока включён беззвучный режим — переключатель на боковой грани.</p>' : ''}
   <div class="acts"><button class="btn lnk" data-a="test29" ${P.on&&P.sfx?"":"disabled"}>Проверить гудок</button><button class="btn lnk" data-a="snd-on">${P.on ? 'Выключить весь звук' : 'Включить звук'}</button><button class="btn" data-a="close">Готово</button></div>`;
}

/* ---------- сюжет ---------- */
function nextScene() {
  if (story || !started || !S) return; const skip = [];
  for (const sc of SC) { if (S.seen[sc[0]]) continue; if (sc[1](S)) { story = { ids: skip.concat(sc[0]), lines: sc[2], i: 0 }; closeSheet(); sayDraw(); return; } skip.push(sc[0]); }
  const q = storyScene(); if (q) { story = { ids: q.ids, lines: q.lines, i: 0 }; closeSheet(); sayDraw(); }
}
/* сцены глав 4–21 из данных сюжета, по порядку: карточка главы и вступление, реплики после шагов, завершение.
   Сцена пустой ветки (её реплики не для этого выбора) отмечается просмотренной вместе со следующей показанной. */
function storyScene() {
  if (S.chapter < KS.FIRST || !S.seen.mira) return null; const skip = [];
  for (let n = KS.FIRST; n <= Math.min(S.chapter, KS.LAST); n++) {
    const C = KS.CH[n], cur = n === S.chapter, id = 'c' + n, upto = cur ? S.st.i : C.steps.length;
    const Q = [[id + ':in', [['#', 'Глава ' + n + '\n' + C.t]].concat(R.lines(S, n, C.in))]];
    for (let i = 0; i < upto; i++) if (C.steps[i].say && R.stepOn(S, n, C.steps[i])) Q.push([id + ':' + i, R.lines(S, n, C.steps[i].say)]);
    if (!cur) Q.push([id + ':out', R.lines(S, n, C.out)]);
    for (const q of Q) { if (S.seen[q[0]]) continue; if (q[1].length) return { ids: skip.concat(q[0]), lines: q[1] }; skip.push(q[0]); }
  }
  return null;
}
function sayDraw() {
  const l = story.lines[story.i], who = l[0], c = who === 'cap' ? { n: 'Капитан ' + S.name, r: '' } : CAP[who], txt = typeof l[1] === 'function' ? l[1](S) : l[1], box = $('say');
  const ch = who === '#' ? txt.split('\n') : null, cn = ch ? parseInt(ch[0].replace(/\D/g, ''), 10) || 0 : 0;
  box.className = 'pan say' + (ch ? ' chap' : (c && c.img ? '' : ' nof') + (who === '' ? ' nar' : ''));
  box.innerHTML = ch ? `${cn && cn <= CHPIC ? I(chImg(cn)) : ''}<small>${esc(ch[0])}</small><p>${esc(ch[1] || '')}</p><i>дальше ›</i>` : `${c && c.img ? I(c.img) : ''}${c ? `<b>${c.n}${c.r ? ' · ' + c.r.charAt(0).toLowerCase() + c.r.slice(1) : ''}</b>` : ''}<p>${esc(txt)}</p><i>дальше ›</i>`;
  $('story').classList.toggle('chap', !!ch); $('story').hidden = false;
}
$('story').onclick = async () => { if(AUTHORITY&&secureBusy)return; if (!story) return; sfx('ui_page', { vol: .7 }); if (++story.i < story.lines.length) return sayDraw(); const ids = story.ids; story = null; $('story').hidden = true; if (ids.length) await act('scene.seen', { ids }, 1); };


/* ---------- Stage 6: private invite acceptance + tester feedback & operator console ---------- */
function showInvite(){
  const hash=new URLSearchParams(location.hash.slice(1)),t=hash.get('beta_invite');
  if(!t)return;
  // No bearer/verification token in the page URL, referrer or saved session before acceptance.
  history.replaceState(null,'',location.pathname+location.search);
  if(!/^[a-fA-F0-9]{64}$/.test(t)){if(SESS?.at){showSigned();$('playMsg').textContent='Неверная ссылка приглашения.'}else{showLogin();$('authMsg').textContent='Неверная ссылка приглашения.'}return;}
  $('loginBox').hidden=true;$('signed').hidden=true;
  const root=$('inviteBox');root.hidden=false;
  const msg=$('inviteMsg'),btn=$('inviteAccept');
  if(SESS?.at)msg.textContent='Вы уже вошли. Только после подтверждения будет открыт новый аккаунт.';
  let invited=null;
  $('inviteCancel').onclick=()=>{root.hidden=true;if(SESS?.at)showSigned();else showLogin()};
  $('inviteF').onsubmit=async e=>{
    e.preventDefault();const pw=$('invitePass').value,pw2=$('inviteConfirm').value;
    if(pw.length<10||pw!==pw2){msg.textContent='Введите одинаковые пароли от 10 символов.';return;}
    btn.disabled=true;$('inviteCancel').disabled=true;msg.textContent='Проверяем приглашение…';
    try{
      if(!invited){
        const r=await sbAuth('verify',{token_hash:t,type:'invite'});
        if(!r.ok||!r.j.access_token||!r.j.user?.id){msg.textContent='Ссылка недействительна или истекла. Обратитесь к администратору.';return;}
        invited=r.j;
      }
      const r=await sbAuth('user',{password:pw},invited.access_token,'PUT');
      if(!r.ok){msg.textContent=authErr(r);return;}
      invited.user=r.j;keep(invited);invited=null;$('invitePass').value=$('inviteConfirm').value='';root.hidden=true;showSigned();startGame();
    }catch{msg.textContent='Нет связи. Не закрывайте страницу и повторите.'}
    finally{btn.disabled=false;$('inviteCancel').disabled=false;}
  };
}
const betaKinds={bug:'Ошибка',balance:'Баланс',suggestion:'Предложение',connection:'Связь'};
const betaStatuses={new:'Новое',review:'На проверке',closed:'Закрыто',issued:'Выдано',pending:'Обработка',failed:'Не выдано'};
const betaErrors={FORBIDDEN:'Нет доступа',RATE_LIMIT:'Подождите минуту',DAILY_LIMIT:'Дневной лимит исчерпан',BAD_REQUEST:'Проверьте данные',BAD_EMAIL:'Проверьте email',INVITE_EXISTS:'Приглашение уже выдавалось. Для повторной выдачи используйте Supabase Auth.',INVITE_FAILED:'Auth не выдал ссылку. Проверьте адрес и существующий аккаунт в Supabase.',ID_REUSED:'Этот запрос уже обработан',NOT_FOUND:'Запись не найдена'};
let betaOverlay=null,betaBusy=false,betaReport=null,betaInvite=null;
const betaCall=(cmd,args={})=>secureFetch({cmd,args},'kv-beta');
function betaClose(){if(betaBusy)return;betaOverlay?.remove();betaOverlay=null;betaReport=null;betaInvite=null;}
function openBeta(){
 if(!SESS||!AUTHORITY)return;
 closeSheet();if(betaOverlay)return;
 const o=document.createElement('div');o.id='betaOverlay';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Закрытый тест');
 o.innerHTML='<section class="pan betaPanel"><header><h2>Закрытый тест</h2><button class="btn" id="betaClose" aria-label="Закрыть">×</button></header><div class="body"><p class="note" id="betaMsg" role="status">Загрузка…</p><div class="betaForm"><h3>Сообщить об ошибке</h3><label class="fld"><span>Тип обращения</span><select id="betaKind"><option value="bug">Ошибка</option><option value="balance">Баланс</option><option value="suggestion">Предложение</option><option value="connection">Связь</option></select></label><label class="fld"><span>Описание (10–800 символов, без паролей)</span><textarea id="betaBody" maxlength="800" rows="3" placeholder="Что произошло, где и когда?"></textarea></label><button class="btn go" id="betaSend">Отправить</button></div><div id="betaContent"></div></div></section>';
 document.body.appendChild(o);betaOverlay=o;$('betaClose').onclick=betaClose;o.onclick=e=>{if(e.target===o)betaClose()};
 $('betaSend').onclick=async()=>{
  const body=$('betaBody').value.trim(),kind=$('betaKind').value;
  if(body.length<10){$('betaMsg').textContent='Опишите проблему подробнее (от 10 символов).';return;}
  if(!betaReport||betaReport.body!==body||betaReport.kind!==kind)betaReport={id:crypto.randomUUID(),body,kind};
  await betaRun('feedback',betaReport,j=>{if(j.ok){betaReport=null;$('betaBody').value='';$('betaMsg').textContent='Обращение отправлено.';}});
 };
 betaRefresh();
}
async function betaRun(cmd,args,onResult){
 if(betaBusy||!betaOverlay)return;betaBusy=true;
 const msg=$('betaMsg');msg.textContent='Отправляем…';betaOverlay.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{const j=await betaCall(cmd,args);msg.textContent=j.ok?'Готово.':betaErrors[j.code]||'Запрос отклонён';onResult?.(j);
  if(j.ok)await betaRefresh(true);
 }catch{msg.textContent='Нет ответа. Повторите позже. При выдаче приглашения сначала проверьте историю.';}
 finally{betaBusy=false;betaOverlay?.querySelectorAll('button').forEach(b=>b.disabled=false);}
}
function betaReportHtml(r,admin=false){
 return '<article class="betaCard"><b>'+esc(betaKinds[r.kind]||r.kind)+'</b> · '+esc(betaStatuses[r.status]||r.status)+'<p>'+esc(r.body)+'</p><small>'+esc(new Date(r.created_at).toLocaleString('ru-RU'))+'</small>'+(admin?'<div class="acts"><button class="btn" data-report="'+esc(r.id)+'" data-status="review">На проверку</button><button class="btn" data-report="'+esc(r.id)+'" data-status="closed">Закрыть</button></div>':'')+'</article>';
}
async function betaRefresh(keepMessage=false){
 if(!betaOverlay)return;const current=betaOverlay;
 try{
  const j=await betaCall('status');if(betaOverlay!==current)return;
  if(!j.ok){$('betaMsg').textContent=betaErrors[j.code]||'Панель недоступна.';return;}
  if(!keepMessage)$('betaMsg').textContent='Твои обращения доступны только тебе и администратору.';
  const c=$('betaContent');
  let html='<h3>Мои обращения</h3>'+(j.reports?.length?j.reports.map(r=>betaReportHtml(r)).join(''):'<p class="note">Нет обращений.</p>');
  if(j.admin){
   const m=j.metrics||{}, metrics=[['Игроков',m.players],['Активны 5 мин',m.active5],['Активны 24 ч',m.active24],['Альянсы',m.alliances],['Флоты',m.fleets],['Очередь арены',m.queue],['Матчи',m.matches],['Команды/24 ч',m.commands24],['Отклонены/24 ч',m.declines24]];
   html='<h3>Управление закрытым тестом</h3><div class="betaMetrics">'+metrics.map(([n,v])=>'<div><b>'+esc(v??0)+'</b><small>'+esc(n)+'</small></div>').join('')+'</div><p class="note">Активность и команды — фактические данные сервера. Отклонённая команда не обязательно ошибка.</p><h3>Миры</h3>'+m.worlds.map(w=>'<p class="note">'+esc(w.world_id)+' · '+esc(w.occupied)+' / '+esc(w.capacity)+' участков</p>').join('')+'<div class="betaForm"><h3>Пригласить игрока</h3><p class="note">Создайте приватную одноразовую ссылку для доверенного друга. Передайте лично: ссылка позволяет создать пароль. Регистрация остаётся закрытой.</p><label class="fld"><span>Email друга</span><input id="betaEmail" type="email" autocomplete="off" maxlength="254" placeholder="friend@example.com"></label><button class="btn go" id="betaIssue">Создать ссылку</button><div id="betaLink" hidden><label class="fld"><span>Секретная ссылка</span><input id="betaLinkValue" readonly></label><button id="betaCopy" class="btn">Копировать</button></div></div><h3>История приглашений</h3>'+(j.invites?.length?j.invites.map(x=>'<p class="note">'+esc(x.email)+' · '+esc(betaStatuses[x.status]||x.status)+'</p>').join(''):'<p class="note">Пока нет.</p>')+'<h3>Обращения игроков</h3>'+(j.inbox?.length?j.inbox.map(r=>betaReportHtml(r,true)).join(''):'<p class="note">Нет открытых обращений.</p>')+html;
  }
  c.innerHTML=html;
  if(j.admin){
   const requests=document.createElement('section');c.prepend(requests);
   async function queue(done=null){
    try{
     const rows=await sbRest('POST','rpc/queue33',{done});
     requests.replaceChildren();const h=document.createElement('h3');h.textContent='Заявки на регистрацию · '+rows.length;requests.append(h);
     for(const email of rows){
      const row=document.createElement('div');row.className='betaCard';row.textContent=email;
      const use=document.createElement('button');use.className='btn';use.textContent='К приглашению';
      use.onclick=()=>{$('betaEmail').value=email;$('betaEmail').scrollIntoView({block:'center'});$('betaEmail').focus()};
      const del=document.createElement('button');del.className='btn lnk';del.textContent='Убрать';
      del.onclick=()=>{if(confirm('Убрать заявку '+email+' из списка?'))queue(email)};
      row.append(use,del);requests.append(row)
     }
    }catch{requests.textContent='Заявки временно недоступны.'}
   }
   queue();
   const showLink=()=>{if(!betaInvite)return;$('betaLink').hidden=false;$('betaLinkValue').value=betaInvite;$('betaCopy').onclick=async()=>{try{await navigator.clipboard.writeText(betaInvite);$('betaMsg').textContent='Ссылка скопирована. Передайте лично.'}catch{$('betaLinkValue').select();$('betaMsg').textContent='Выделена ссылка. Скопируйте вручную.'}}};
   showLink();
   $('betaIssue').onclick=()=>{const email=$('betaEmail').value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('betaMsg').textContent='Проверьте email.';return;}if(!confirm('Выдать приватное приглашение для '+email+'?'))return;betaInvite=null;betaRun('invite',{id:crypto.randomUUID(),email},j=>{if(j.ok&&j.link){betaInvite=j.link;showLink();$('betaMsg').textContent='Ссылка создана. Передайте её лично.'}})};
   c.querySelectorAll('[data-report]').forEach(b=>b.onclick=()=>betaRun('report',{id:b.dataset.report,status:b.dataset.status}));
  }
 }catch{if(betaOverlay===current)$('betaMsg').textContent='Не удалось получить данные. Закройте окно и попробуйте снова.'}
}

/* ---------- мелочи ---------- */
document.addEventListener('gesturestart', e => e.preventDefault());   // iPhone: страница не должна увеличиваться щипком
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,.letter')) e.preventDefault(); });
function preload() { ['bg/storm', 'cap/nika', 'cap/bram', 'cap/tikhon', 'cap/mira', 'cap/lea', 'x/item/spare_engine', 'x/face/lea', 'x/face/passenger_m', 'x/face/passenger_f', 'x/face/dockworker', 'b/warehouse', 'ui/f_btn_gold', 'ui/f_btn_red'].concat(S ? [S.chapter, S.chapter + 1].filter(n => n <= CHPIC).map(chImg) : []).concat(G3 ? [] : ['map/city_blue', 'map/relay_beacon', 'map/lighthouse', 'map/stone_node', 'map/island_rocky', 'ship/repair_tug', 'b/construction_site']).forEach(n => { const i = new Image(); i.src = 'kv/' + n + '.webp'; }); }

/* ---------- старт страницы ---------- */
window.Desk32?.init((op,p)=>sbRest('POST','rpc/sky32',{op,p}),()=>AUTHORITY&&SESS?.id);
SESS = sGet(); window.Desk32?.check(); if (SESS && SESS.at) showSigned(); else showLogin(); if(AUTHORITY)showInvite(); updInst(); sndScene();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__kv = { get S() { return S; }, R, act, snd: () => SOK ? SND.stat() : null, fx: () => FOK ? FX.stat() : null, story: () => R.story(S), sky: () => SKY, sync: skySync, g3: () => G3 ? G3D.stat() : null, skip: ms => { if(!AUTHORITY){OFF += ms;tick();} }, view: () => view };
})();
