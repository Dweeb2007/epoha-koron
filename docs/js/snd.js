/* Звук «Небесного каравана»: музыка, окружение, эффекты и сигналы интерфейса.
   Файлы docs/snd/<id>.mp3 и список js/sndl.js делает tools/sndpack.py из набора SkyCaravan_Audio.
   Звук — только сопровождение: правила игры от него не зависят, без него всё работает так же.

   SND.music(id)      — музыка сцены (плавная смена), null — тишина
   SND.amb(id)        — фон окружения, null — без фона
   SND.loop(key,id,v) — дополнительное кольцо (гул двигателя в полёте), id=null — убрать
   SND.play(id,opt)   — короткий звук; opt.vol, opt.delay (с), opt.poly — можно несколько таких же сразу (перекличка гудков)
   SND.sting(id)      — разовая музыкальная заставка поверх приглушённой музыки
   SND.set({on,music,sfx,amb}) / SND.get() — настройки игрока (хранятся на устройстве)
   SND.stat()         — что сейчас звучит (для проверок) */
(function () {
  'use strict';
  const D = window.KVSL || { sr: 48000, pad: 0, cal: 0, list: {} }, LIST = D.list, KEY = 'kv-snd', BASE = 'snd/';
  const DEF = { on: 1, music: 0.6, sfx: 0.8, amb: 0.5 };
  const AC = window.AudioContext || window.webkitAudioContext;
  const P = Object.assign({}, DEF);
  try { const x = JSON.parse(localStorage.getItem(KEY) || 'null'); if (x) for (const k in DEF) if (typeof x[k] === 'number') P[k] = Math.min(1, Math.max(0, x[k])); } catch (e) { }
  let ctx = null, master = null, bus = null, duck = null, lead = -1, calP = null, live = 0, seq = 0;
  const buf = {}, wait = {}, errs = [], cnt = {}, lastAt = {}, one = {};   // one — звучащий сейчас экземпляр каждого короткого звука
  const ch = {}, want = {};                       // каналы колец: music, amb и именованные (l:<key>)
  const posOf = {}, recent = [];                  // где остановилась музыка (вернёмся — продолжим с того же места) и что звучало последним
  const BUSOF = { m: 'music', a: 'amb', s: 'sfx', u: 'sfx' };
  const lin = db => Math.pow(10, db / 20), now = () => (window.performance || Date).now();
  const err = t => { if (errs.length < 30 && errs.indexOf(t) < 0) errs.push(t); };
  const level = k => P.on ? P[k] : 0;

  function mk() {
    try { ctx = new AC(); } catch (e) { err('контекст: ' + e.message); ctx = null; return; }
    master = ctx.createGain(); master.connect(ctx.destination);
    bus = {}; for (const k of ['music', 'amb', 'sfx']) { bus[k] = ctx.createGain(); bus[k].gain.value = level(k); bus[k].connect(master); }
    duck = ctx.createGain(); duck.connect(bus.music);
    ctx.onstatechange = () => { if (ctx.state === 'running') sync(); };
  }
  /* Первое касание экрана: браузеры (iPhone особенно) разрешают звук только после действия игрока. */
  function unlock() {
    if (!AC || !P.on || document.hidden) return;
    if (!ctx) mk(); if (!ctx) return;
    if (ctx.state !== 'running') {
      try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { }
      const p = ctx.resume && ctx.resume(); if (p && p.then) p.then(sync, () => { });
    } else sync();
  }
  function decode(ab) { return new Promise((ok, no) => { try { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); } catch (e) { no(e); } }); }
  function get(name) { return fetch(BASE + name + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(decode); }
  /* Сдвиг начала у этого браузера: ищем калибровочный щелчок. */
  function cal() {
    if (!calP) calP = get('kv-cal').then(b => { const d = b.getChannelData(0); let m = 0, at = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; at = i; } } const s = at * D.sr / b.sampleRate - D.cal; lead = Math.max(0, Math.round(s)) / D.sr; return lead; }, e => { err('калибровка: ' + (e && e.message || e)); lead = 0; return 0; });
    return calP;
  }
  function load(id) {
    if (!ctx || !LIST[id]) return Promise.resolve(null);
    if (buf[id]) return Promise.resolve(buf[id]);
    if (!wait[id]) wait[id] = cal().then(() => get(id)).then(b => { delete wait[id]; buf[id] = b; return b; }, e => { delete wait[id]; err(id + ': ' + (e && e.message || e)); return null; });
    return wait[id];
  }
  /* Источник звука: у кольца границы — отсчёты исходной дорожки (после запаса PAD), у разового — её начало и длина. */
  function source(id, out, v, when, from) {
    const L = LIST[id], b = buf[id], s = ctx.createBufferSource(), g = ctx.createGain(), n = L[1] / D.sr;
    s.buffer = b; g.gain.value = lin(L[2]) * (v == null ? 1 : v); s.connect(g); g.connect(out);
    if (L[3]) {
      const a = lead + D.pad / D.sr;
      if (a + n > b.duration + 0.01) err(id + ': дорожка короче кольца');
      s.loop = true; s.loopStart = a; s.loopEnd = Math.min(b.duration, a + n); s.start(when || 0, a + Math.min(n - 0.05, Math.max(0, from || 0)));
    } else s.start(when || 0, Math.min(lead, Math.max(0, b.duration - n)), n);
    return { s, g };
  }
  const posNow = c => c && c.s ? (c.p0 + ctx.currentTime - c.t0) % (LIST[c.id][1] / D.sr) : 0;
  function drop(c, t) { if (!c || !c.s) return; const T = ctx.currentTime; if (LIST[c.id][0] === 'm') posOf[c.id] = posNow(c); try { c.g.gain.cancelScheduledValues(T); c.g.gain.setTargetAtTime(0, T, (t || 0.7) / 4); c.s.stop(T + (t || 0.7) + 0.05); } catch (e) { } }
  /* Привести звучащие кольца к желаемым. */
  function sync() {
    if (!ctx || ctx.state !== 'running') return;
    for (const k of Object.keys(Object.assign({}, ch, want))) {
      const w = want[k], b = k === 'music' ? 'music' : 'amb', id = w && level(b) > 0 && LIST[w.id] ? w.id : null, c = ch[k];
      if (c && c.id === id) { if (c.g && w && c.v !== w.v) { c.v = w.v; c.g.gain.setTargetAtTime(lin(LIST[id][2]) * w.v, ctx.currentTime, 0.2); } continue; }
      drop(c); delete ch[k]; if (!id) continue;
      const me = ch[k] = { id, v: w.v, tok: ++seq };
      load(id).then(bf => {
        if (!bf || ch[k] !== me || ctx.state !== 'running') { if (ch[k] === me) delete ch[k]; return; }
        const T = ctx.currentTime, p0 = k === 'music' ? posOf[id] || 0 : 0, x = source(id, k === 'music' ? duck : bus.amb, 0, T, p0); x.g.gain.setValueAtTime(0, T); x.g.gain.linearRampToValueAtTime(lin(LIST[id][2]) * me.v, T + 0.9); me.s = x.s; me.g = x.g; me.t0 = T; me.p0 = p0;
        const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.unshift(id);
        const keep = {}; for (const q in ch) keep[ch[q].id] = 1; for (const q in want) keep[want[q].id] = 1;
        for (const t of ['m', 'a']) { const o = recent.find(r => !keep[r] && LIST[r][0] === t); if (o) keep[o] = 1; }   // плюс по одной прошлой дорожке музыки и фона: возврат на прежний экран без ожидания
        for (const o in buf) if (LIST[o][0] !== 's' && LIST[o][0] !== 'u' && !keep[o]) delete buf[o];   // остальные длинные дорожки из памяти убираем
      });
    }
  }
  function ring(k, id, v) { if (id) want[k] = { id, v: v == null ? 1 : v }; else delete want[k]; sync(); }
  function play(id, o) {
    const L = LIST[id]; if (!L || !ctx || ctx.state !== 'running' || level(BUSOF[L[0]]) <= 0) return false;
    const t = now(), poly = !!(o && o.poly), dl = o && o.delay || 0;
    if ((!poly && t - (lastAt[id] || 0) < 70) || (live >= 16 && !one[id])) return false; lastAt[id] = t; cnt[id] = (cnt[id] || 0) + 1;
    const go = () => {
      if (!buf[id] || ctx.state !== 'running') return; const T = ctx.currentTime, was = poly ? null : one[id];
      if (was) try { was.g.gain.setTargetAtTime(0, T, 0.012); was.s.stop(T + 0.06); } catch (e) { }   // тот же звук не наслаивается сам на себя: прежний быстро гаснет
      live++; const x = source(id, bus[BUSOF[L[0]]], o && o.vol, T + dl); if (!poly) one[id] = x; x.s.onended = () => { live = Math.max(0, live - 1); if (one[id] === x) delete one[id]; };
    };
    if (buf[id]) go(); else load(id).then(() => { if (now() - t < 400 + dl * 1000) go(); });   // опоздавший звук лучше не играть вовсе
    return true;
  }
  function sting(id) {
    const L = LIST[id]; if (!L || !ctx || ctx.state !== 'running' || level('music') <= 0) return false; cnt[id] = (cnt[id] || 0) + 1;
    load(id).then(b => { if (!b || ctx.state !== 'running') return; const T = ctx.currentTime, n = L[1] / D.sr; source(id, bus.music, 1, T); duck.gain.cancelScheduledValues(T); duck.gain.setTargetAtTime(0.2, T, 0.08); duck.gain.setTargetAtTime(1, T + Math.max(0.5, n - 0.6), 0.4); });
    return true;
  }
  function set(o) {
    for (const k in DEF) if (o && typeof o[k] === 'number') P[k] = Math.min(1, Math.max(0, o[k]));
    try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { }
    if (ctx) for (const k in bus) bus[k].gain.setTargetAtTime(level(k), ctx.currentTime, 0.05);
    if (P.on) unlock(); else sync();
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; try { if (document.hidden) ctx.suspend().catch(()=>{}); else if (P.on) ctx.resume().then(sync,()=>{}); } catch (e) { } });
  for (const t of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(t, unlock, { capture: true, passive: true });

  window.SND = {
    ok: !!AC, list: LIST, unlock, play, sting, set, load,
    get: () => Object.assign({}, P),
    music: (id, v) => ring('music', id, v), amb: (id, v) => ring('amb', id, v), loop: (k, id, v) => ring('l:' + k, id, v),
    preload: ids => { if (ctx && ctx.state === 'running' && level('sfx') > 0) ids.forEach(load); },
    lead: () => lead,
    stat: () => ({ ok: !!AC, state: ctx ? ctx.state : 'none', rate: ctx ? ctx.sampleRate : 0, lead, music: ch.music ? ch.music.id : null, musicOn: !!(ch.music && ch.music.s), musicPos: ch.music && ch.music.s ? posNow(ch.music) : 0, amb: ch.amb ? ch.amb.id : null,
      loops: Object.keys(ch).filter(k => k.slice(0, 2) === 'l:').map(k => k.slice(2) + '=' + ch[k].id), want: Object.keys(want).map(k => k + '=' + want[k].id), cnt: Object.assign({}, cnt), errs: errs.slice(), loaded: Object.keys(buf), live, set: Object.assign({}, P) })
  };
})();
