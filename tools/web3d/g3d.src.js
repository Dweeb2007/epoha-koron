/* «Небесный караван» — 3D-сцены игры (three.js): порт, карта неба, рейс у станции.
   Собирается в docs/js/g3d.js командой `node build.mjs` (глобальная переменная G3D).
   Что стоит в сцене, решает игра (docs/js/app.js): она передаёт список предметов, а этот файл грузит модели из docs/kv3d,
   ставит их на места и оживляет (винты, походка, покачивание). Камера ортографическая, как задано в наборе моделей:
   наклон 35°, 32 точки на метр в кадре 1536×1024.
   Движения: у модели есть свои (винт, походка) и общие из библиотеки docs/kv3d/anim.json (набор SkyCaravan_Animations,
   собирает tools/web3d/animpack.mjs). Основное движение предмета задаёт список сцены (clip), разовое — вызов play:
   оно идёт поверх основного и по окончании возвращает его. away — предмет доигрывает движение, улетает и убирается сам. */
import {
  WebGLRenderer, Scene, OrthographicCamera, AmbientLight, DirectionalLight, Group, Mesh, MeshLambertMaterial, MeshBasicMaterial,
  BufferGeometry, Float32BufferAttribute, SphereGeometry, CanvasTexture, AnimationMixer, AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack,
  LoopOnce, LoopRepeat, Vector3, SRGBColorSpace, PCFSoftShadowMap
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const PPM = 32, RAD = Math.PI / 180, FWD = new Vector3(0, 0, 1), V = new Vector3(), P0 = [0, 0, 0];
/* th — наклон камеры; ox, oy — точка кадра 1536×1024, в которой лежит начало координат сцены; sh — полуразмер области теней, м */
const DEF = { port: { th: 35, ox: 720, oy: 500, sh: 38, map: 2048 }, map: { th: 35, ox: 768, oy: 512, sh: 48, map: 2048 }, mission: { th: 31, sh: 18, map: 1024 } };
let R = null, cv = null, loader = null, opt = {}, cur = null, lost = false, last = 0, time = 0, pending = 0, frames = 0, gap = 30;   // gap — наименьший промежуток между кадрами, мс
let q = 0, qa = 0, qn = 0, lastR = 0, prCap = 2;   // качество: 0 — полное; дальше по шагу снижается, если устройство не успевает
const SC = {}, lib = new Map(), tex = {};
let AN = null, seq = 0, held = false; const acl = new Map();   // библиотека движений и готовые записи для моделей

function mk(name) {
  const d = DEF[name], scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 1, 500);
  const sun = new DirectionalLight(0xfff0da, 3.0), fill = new DirectionalLight(0xc6e5ff, 1.35), c = sun.shadow.camera;
  sun.position.set(-50, 62, 26); fill.position.set(50, 60, -9); sun.castShadow = true; sun.shadow.mapSize.set(d.map, d.map);
  c.left = c.bottom = -d.sh; c.right = c.top = d.sh; c.near = 1; c.far = 240; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  scene.add(new AmbientLight(0xd9ecff, 1.9), sun, sun.target, fill);
  return { name, d, scene, cam, sun, objs: new Map(), groups: {}, v: null, f: null };
}

/* ---------- модели ---------- */
function prep(g) {   // лёгкий материал (цвет вершин), тени
  g.skinned = false;
  g.scene.traverse(o => {
    if (o.isSkinnedMesh) g.skinned = true;
    if (!o.isMesh) return;
    const m = o.material, n = new MeshLambertMaterial({ color: m.color, vertexColors: !!o.geometry.attributes.color, transparent: m.transparent, opacity: m.opacity, side: m.side });
    if (m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b)) { n.emissive = m.emissive; n.emissiveIntensity = m.emissiveIntensity; }
    o.material = n; o.castShadow = !m.transparent; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false;
  });
}
function get(id) {
  let p = lib.get(id);
  if (!p) {
    pending++;
    p = new Promise((ok, no) => {
      const accept = g => { prep(g); ok(g); };
      if (id.startsWith('nation/')) loader.parse(Realm3D.binary(id,opt.models[id].d), '', accept, no);
      else loader.load(opt.base + id + '.glb', accept, undefined, no);
    }).finally(() => { pending--; });
    p.catch(() => { lib.delete(id); }); lib.set(id, p);
  }
  return p;
}

/* ---------- нарисованные предметы: метка участка, точки маршрута, огонёк ---------- */
function ctex(kind) {
  if (tex[kind]) return tex[kind];
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), lock = kind === 'lock';
  if (kind === 'dot') { x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fill(); }
  else {
    x.fillStyle = 'rgba(255,255,255,' + (lock ? .1 : .22) + ')'; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,' + (lock ? .5 : .95) + ')'; x.lineWidth = 9; x.setLineDash([30, 19]); x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); x.setLineDash([]);
    x.fillStyle = x.strokeStyle = 'rgba(255,255,255,' + (lock ? .72 : 1) + ')';
    if (!lock) { x.fillRect(115, 74, 26, 108); x.fillRect(74, 115, 108, 26); }
    else { x.fillRect(94, 124, 68, 54); x.lineWidth = 13; x.beginPath(); x.arc(128, 124, 22, Math.PI, 0); x.stroke(); }
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return tex[kind] = t;
}
function quads(pts, size, map, col) {   // квадраты, лежащие на земле
  const pos = [], uv = [], h = size / 2;
  for (const p of pts) { const x = p[0], z = p[1]; pos.push(x - h, 0, z - h, x - h, 0, z + h, x + h, 0, z + h, x - h, 0, z - h, x + h, 0, z + h, x + h, 0, z - h); uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return new Mesh(g, new MeshBasicMaterial({ map, color: col == null ? 0xffffff : col, transparent: true, depthWrite: false }));
}
function special(it) {
  if (it.id === '#plot' || it.id === '#lock') return quads([[0, 0]], it.size || 4.4, ctex(it.id === '#lock' ? 'lock' : 'plus'));
  if (it.id === '#route') return quads(it.pts, it.size || .5, ctex('dot'), it.col);
  return new Mesh(new SphereGeometry(it.size || .3, 16, 12), new MeshBasicMaterial({ color: it.col == null ? 0xffffff : it.col }));   // '#glow'
}

/* ---------- предметы сцены ---------- */
function grp(S, k) { let g = S.groups[k]; if (!g) { g = S.groups[k] = { o: new Group(), a: {} }; S.scene.add(g.o); } return g; }
function make(e, it) {
  if (it.id[0] === '#') { e.obj = special(it); e.own = [e.obj.geometry, e.obj.material]; e.root.add(e.obj); return; }
  get(it.id).then(g => {
    if (e.dead) return;
    e.obj = g.skinned ? cloneSkinned(g.scene) : g.scene.clone(true); e.root.add(e.obj);
    e.clips = g.animations; const h = g.skinned && e.obj.getObjectByName('Hips'); if (h) e.hips = h.position.y;
    place(e); if (e.pend) { const q = e.pend; e.pend = null; start(e, q[0], q[1]); }
    if (opt.onload) opt.onload(it.id);
  }).catch(() => { if (opt.onerror) opt.onerror(it.id); });
}
function drop(e) { e.dead = true; e.root.removeFromParent(); if (e.mixer) e.mixer.stopAllAction(); if (e.own) e.own.forEach(x => x.dispose()); }

/* ---------- движения ---------- */
function libClip(e, name) {   // запись из библиотеки под эту модель
  const d = AN && AN[name]; if (!d) return null;
  const hy = d.hips ? e.hips || d.hips : 0, key = name + '|' + (d.hips ? e.id : ''); let c = acl.get(key); if (c) return c;
  const n = d.n, t = new Float32Array(n), k = d.hips ? hy / d.hips : 1, tr = []; for (let i = 0; i < n; i++) t[i] = i * d.d / (n - 1);
  for (const [node, kind, v] of d.tr) {
    if (kind === 'q') tr.push(new QuaternionKeyframeTrack(node + '.quaternion', t, v));
    else if (kind === 's') tr.push(new VectorKeyframeTrack(node + '.scale', t, v));
    else {
      let w = v;   // таз: фигурки разного роста — высоту и размах шага считаем от роста этой
      if (d.hips && node === 'Hips') { w = new Float32Array(v.length); for (let i = 0; i < v.length; i += 3) { w[i] = v[i] * k; w[i + 1] = hy + (v[i + 1] - d.hips) * k; w[i + 2] = v[i + 2] * k; } }
      tr.push(new VectorKeyframeTrack(node + '.position', t, w));
    }
  }
  c = new AnimationClip(name, d.d, tr); acl.set(key, c); return c;
}
const own = (e, name) => e.clips && e.clips.find(x => x.name === name);
const mix = e => e.mixer || (e.mixer = new AnimationMixer(e.obj)), can = (e, name) => !!name && !!(own(e, name) || libClip(e, name));
const base = e => { const n = e.it.clip; return n && e.it.clip0 && !can(e, n) ? e.it.clip0 : n || null; };   // clip0 — своё движение модели на случай, если общего нет
function clip(e, name) {   // основное движение предмета; во время разового ждёт
  if (e.cn === name || !e.obj || e.shot) return;
  const mine = name ? own(e, name) : null, c = mine || (name ? libClip(e, name) : null);
  if (name && !c && !AN && opt.anim) return;   // библиотека ещё в пути — попробуем при следующей расстановке
  e.cn = name; const a = c ? mix(e).clipAction(c) : null, it = e.it;
  if (e.act && e.act !== a) e.act.fadeOut(.25);
  if (a) {
    a.reset(); a.timeScale = it.cs || 1;
    if (it.still) { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; a.time = c.duration; a.paused = true; a.play(); }   // застывшая последняя поза (корабль на стоянке)
    else { a.setLoop(LoopRepeat, Infinity); a.clampWhenFinished = false; if (!mine) a.time = ((e.ph / 6.2832 % 1) + 1) % 1 * c.duration; a.fadeIn(.25).play(); }   // общие движения идут вразнобой
  }
  e.act = a;
}
function shot(e, name, o) {   // разовое движение поверх основного; возвращает длительность
  const c = own(e, name) || libClip(e, name); if (!c) return 0;
  if (e.shot && e.shot.a !== e.act) e.shot.a.stop();
  const a = mix(e).clipAction(c), sp = o.speed || 1, wait = o.delay || 0, d = c.duration / sp;
  /* основное движение уступает место, только если разовое двигает те же части: рост здания (размер всей модели) не останавливает пилу,
     а «вздрогнувший» после улучшения корабль не выходит из позы стоянки */
  const bc = e.act && e.act !== a ? e.act.getClip() : null, over = !!bc && c.tracks.some(t => bc.tracks.some(b => b.name === t.name));
  if (over) e.act.fadeOut(.15);
  a.reset(); a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = sp; a.paused = wait > 0; a.play();   // до начала держит первый кадр
  e.shot = { a, name, sp, over, t0: time + wait, end: time + wait + d, hold: !!o.hold, ev: (!own(e, name) && AN[name].ev) || null, i: 0 };
  if (e.w) e.w.wait = Math.max(e.w.wait, wait + d + .3);   // идущий останавливается
  if (o.face != null) e.root.rotation.set(0, o.face * RAD, 0);
  return wait + d;
}
function start(e, name, o) {   // разовое движение и, если задано, подлёт издалека
  o = o || {}; const d = name ? shot(e, name, o) : 0;
  if (o.from && !e.it.to) e.tw = { t0: time, d: o.from.d || 1.1, o: o.from.p || P0, s: o.from.s == null ? 1 : o.from.s, r: o.from.r || 0 };
  return d || (o.from ? o.from.d || 1.1 : 0);
}
function stepShot(S, e) {
  const sh = e.shot;
  if (sh.a.paused && time >= sh.t0) sh.a.paused = false;
  while (sh.ev && sh.i < sh.ev.length && time >= sh.t0 + sh.ev[sh.i][0] / sh.sp) { const id = sh.ev[sh.i++][1]; if (opt.onclip) opt.onclip(S.name, e.k, sh.name, id); }
  if (time < sh.end) return;
  e.shot = null;
  if (sh.hold) { e.act = sh.a; e.cn = '~'; }   // hold — последняя поза остаётся, пока список сцены не задаст другое
  else { if (sh.a !== e.act) sh.a.fadeOut(.2); if (sh.over || sh.a === e.act) e.cn = undefined; }   // основное движение начинаем заново, только если оно уступало место
  if (!e.gone && !e.w) clip(e, base(e));
}
function pose(e) {   // место предмета с учётом подлёта (ухода) и покачивания
  const it = e.it, p = it.p || P0, tw = e.tw; let x = p[0], y = p[1], z = p[2];
  if (tw) {
    const u = Math.min(1, Math.max(0, (time - tw.t0) / tw.d)), f = tw.out ? u * u : (1 - u) * (1 - u);   // f — доля удаления: уход разгоняется, подлёт тормозит
    x += tw.o[0] * f; y += tw.o[1] * f; z += tw.o[2] * f;
    e.root.scale.setScalar((it.s || 1) * (1 + (tw.s - 1) * f)); if (tw.r) e.root.rotation.set(0, ((it.r || 0) + tw.r * f) * RAD, 0);
    if (u >= 1 && !tw.out) e.tw = null;
  }
  if (it.bob) y += Math.sin(time * 1.5 + e.ph) * it.bob;
  e.root.position.set(x, y, z);
}
function loadAnim(url) {
  fetch(url).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !j.clips) return; AN = j.clips;
    for (const k in SC) for (const e of SC[k].objs.values()) if (e.obj && !e.gone && !e.w) clip(e, base(e));   // кто ждал библиотеку — начинает двигаться
  }).catch(() => { });
}
function place(e) {
  const it = e.it, r = e.root, p = it.p || [0, 0, 0], s = it.s || 1;
  if (it.ph != null) e.ph = it.ph;
  if (it.walk) { if (!e.w) e.w = { i: 0, wait: .5 + Math.random() * 4, x: p[0], z: p[2] }; }
  else { e.w = null; r.position.set(p[0], p[1], p[2]); }
  if (it.to) {   // трос: от p к to
    V.set(it.to[0] - p[0], it.to[1] - p[1], it.to[2] - p[2]); const len = V.length() || .001;
    r.quaternion.setFromUnitVectors(FWD, V.divideScalar(len)); r.scale.set(s, s, len);
  } else { if (!e.w) r.rotation.set(0, (it.r || 0) * RAD, 0); r.scale.setScalar(s); }
  r.visible = !it.hide;
  if (!e.w) clip(e, base(e));
}
function walk(e, dt) {   // прогулка между точками: идёт — стоит — идёт
  const w = e.w, pts = e.it.walk, r = e.root;
  if (w.wait > 0) { w.wait -= dt; clip(e, can(e, e.it.idle) ? e.it.idle : 'Idle'); if (w.wait <= 0 && pts.length > 1) w.i = (w.i + 1 + Math.floor(Math.random() * (pts.length - 1))) % pts.length; }
  else {
    const dx = pts[w.i][0] - w.x, dz = pts[w.i][1] - w.z, d = Math.hypot(dx, dz), st = (e.it.speed || 1.15) * dt;
    if (d <= st) { w.x = pts[w.i][0]; w.z = pts[w.i][1]; w.wait = 2.5 + Math.random() * 5; }
    else { w.x += dx / d * st; w.z += dz / d * st; r.rotation.set(0, Math.atan2(dx, dz), 0); clip(e, can(e, e.it.gait) ? e.it.gait : 'Walk'); }
  }
  r.position.set(w.x, e.it.p[1], w.z);
}
function sync(name, list, groups) {
  const S = SC[name]; if (!S) return; const seen = new Set();
  for (const k in S.groups) S.groups[k].a = (groups && groups[k]) || {};
  if (groups) for (const k in groups) grp(S, k).a = groups[k];
  for (const it of list) {
    seen.add(it.k); let e = S.objs.get(it.k);
    if (e && e.id !== it.id) { drop(e); e = null; }
    if (!e) { e = { id: it.id, k: it.k, it, root: new Group(), ph: Math.random() * 6.28 }; S.objs.set(it.k, e); (it.g ? grp(S, it.g).o : S.scene).add(e.root); make(e, it); }
    e.it = it; place(e);
  }
  for (const [k, e] of S.objs) if (!seen.has(k) && !e.gone) { drop(e); S.objs.delete(k); }   // ушедшие (away) убираются сами, когда доиграют
}
function move(name, k, p, r) {   // быстро подвинуть один предмет (корабль на карте)
  const S = SC[name], e = S && S.objs.get(k); if (!e) return;
  e.it.p = p; if (r != null) e.it.r = r; e.root.position.set(p[0], p[1], p[2]); if (r != null) e.root.rotation.set(0, r * RAD, 0);
}

/* ---------- камера ---------- */
function aim(S, X, Y, Z) { const th = S.d.th * RAD, c = S.cam; c.position.set(X, Y + 160 * Math.sin(th), Z + 160 * Math.cos(th)); c.lookAt(X, Y, Z); c.updateProjectionMatrix(); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); }
function camV(S) {   // кадр 1536×1024, сдвинутый и увеличенный как слой с подписями
  const v = S.v, d = S.d, c = S.cam, k = PPM * v.s;
  c.left = -v.vw / 2 / k; c.right = v.vw / 2 / k; c.top = v.vh / 2 / k; c.bottom = -v.vh / 2 / k;
  aim(S, ((v.vw / 2 - v.x) / v.s - d.ox) / PPM, 0, ((v.vh / 2 - v.y) / v.s - d.oy) / (PPM * Math.sin(d.th * RAD)));
}
function camF(S) {   // неподвижный кадр: точка взгляда, высота и наименьшая ширина в метрах
  const f = S.f, c = S.cam, vw = cv.clientWidth || 1, vh = cv.clientHeight || 1, hm = Math.max(f.h, f.w * vh / vw);
  c.top = hm / 2; c.bottom = -hm / 2; c.right = hm / 2 * vw / vh; c.left = -c.right; aim(S, f.at[0], f.at[1], f.at[2]);
}
function view(name, x, y, s, vw, vh) { const S = SC[name]; if (!S) return; S.v = { x, y, s, vw, vh }; camV(S); }
function fit(name, f) { const S = SC[name]; if (!S) return; S.f = f; camF(S); }
function resize() {
  if (!R) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, prCap)); R.setSize(w, h, false);
  for (const k in SC) if (SC[k].f) camF(SC[k]);
}

/* ---------- качество по силам устройства ---------- */
function tune(t) {   // средний промежуток между кадрами заметно больше положенных 33 мс — снижаем чёткость, потом тени
  const d = t - lastR; lastR = t; if (d > 250 || gap > 30 || window.__kvNoTune) return;   // долгий перерыв — вкладка была свёрнута
  qa += d; if (++qn < 50) return; const avg = qa / qn; qa = qn = 0;
  if (avg < 46 || q >= 3) return; q++;
  if (q === 1) prCap = 1.25;
  else if (q === 2) { prCap = 1; for (const k in SC) { const sh = SC[k].sun.shadow; sh.mapSize.set(1024, 1024); if (sh.map) { sh.map.dispose(); sh.map = null; } } }
  else { R.shadowMap.enabled = false; for (const k in SC) SC[k].scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
  resize();
}

/* ---------- кадр ---------- */
function tick(S, dt) {   // прожить dt секунд: движения, походка, покачивание
  time += dt;
  for (const k in S.groups) {
    const g = S.groups[k], a = g.a;
    g.o.rotation.z = a.sway ? Math.sin(time * .9) * a.sway : 0; g.o.rotation.x = a.sway ? Math.cos(time * .7) * a.sway * .6 : 0; g.o.position.y = a.bob ? Math.sin(time * 1.1) * a.bob : 0;
  }
  for (const [key, e] of S.objs) {
    const it = e.it;
    if (e.gone && time >= e.gone) { drop(e); S.objs.delete(key); continue; }
    if (e.shot) stepShot(S, e);
    if (e.mixer) e.mixer.update(dt);
    if (e.w) walk(e, dt); else if (e.tw || it.bob) pose(e);
    if (it.swing) e.root.rotation.z = Math.sin(time * 1.3 + e.ph) * it.swing;
    if (it.pulse && e.obj) e.obj.scale.setScalar(1 + Math.sin(time * 4 + e.ph) * it.pulse);
  }
}
function frame(t) {
  requestAnimationFrame(frame);
  if (!cur || lost || t - last < gap) return;   // не чаще 30 кадров в секунду: бережём батарею телефона
  const dt = Math.min(.1, (t - last) / 1000), S = SC[cur]; last = t;
  tick(S, held ? 0 : dt); R.render(S.scene, S.cam); frames++; tune(t);
}

function init(canvas, o) {
  opt = o || {}; cv = canvas;
  try { R = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { R = null; return false; }
  R.outputColorSpace = SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = PCFSoftShadowMap; R.setClearColor(0x000000, 0);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; });
  loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  for (const n in DEF) SC[n] = mk(n);
  if (opt.anim) loadAnim(opt.base + opt.anim);
  resize(); requestAnimationFrame(frame); return true;
}
function purge(S) { for (const [k, e] of S.objs) if (e.gone) { drop(e); S.objs.delete(k); } }   // сцену открыли заново — недоигравшие уходы не показываем
const api = {
  init, sync, move, view, fit, resize,
  show(name) { const n = SC[name] ? name : null; if (n && n !== cur) purge(SC[n]); cur = n; },
  /* разовое движение предмета сцены: o.delay — пауза перед началом, o.hold — остаться в последней позе, o.face — повернуться (градусы),
     o.from { p, s, r, d } — подлететь из смещения p (метры), от размера s и поворота r за d секунд */
  play(name, k, clipName, o) {
    const S = SC[name], e = S && S.objs.get(k); if (!e || e.gone) return false;
    if (!e.obj) { e.pend = [clipName, o]; return true; }   // модель ещё грузится — начнёт, как появится
    return start(e, clipName, o) > 0;
  },
  /* предмет уходит из сцены: доигрывает движение o.clip, затем (o.to { p, s, r, d }) улетает и убирается. Список сцены им больше не управляет. */
  away(name, k, o) {
    const S = SC[name], e = S && S.objs.get(k); if (!e || e.gone) return false;
    S.objs.delete(k); if (!e.obj) { drop(e); return false; }
    o = o || {}; e.it = Object.assign({}, e.it); e.pend = null;
    if (e.w) { e.it.p = [e.root.position.x, e.root.position.y, e.root.position.z]; e.it.walk = null; e.w = null; }
    const d = o.clip ? shot(e, o.clip, { hold: 1, speed: o.speed, face: o.face }) : 0, wait = o.delay == null ? d : o.delay; let total = Math.max(d, wait);
    if (o.to && !e.it.to) { e.tw = { out: 1, t0: time + wait, d: o.to.d || 1.4, o: o.to.p || P0, s: o.to.s == null ? 1 : o.to.s, r: o.to.r || 0 }; total = wait + e.tw.d; }
    e.gone = time + total + (o.extra || 0) + .03; S.objs.set(k + '~' + (++seq), e); return true;
  },
  peek(name, k) {   // для проверок: что сейчас делает предмет
    const S = SC[name]; if (!S) return null; let e = S.objs.get(k); if (!e) for (const [q, x] of S.objs) if (q.indexOf(k + '~') === 0) e = x; if (!e) return null;
    const r = e.root; return { id: e.id, has: !!e.obj, clip: e.cn || null, shot: e.shot ? e.shot.name : null, gone: !!e.gone, tw: !!e.tw, p: [r.position.x, r.position.y, r.position.z], s: r.scale.x, ry: r.rotation.y / RAD, t: e.act ? e.act.time : null, on: e.act ? e.act.isRunning() : false, o: e.obj ? [e.obj.position.y, e.obj.scale.y] : null };   // o — сдвиг и рост «всей модели» от движения
  },
  keys(name) { const S = SC[name]; return S ? [...S.objs.keys()] : []; },
  step(sec) { const S = SC[cur]; if (S) for (let n = Math.round(sec / .05); n-- > 0;) tick(S, .05); },   // для проверок: прожить показанную сцену на sec секунд вперёд
  hold(on) { held = !!on; },   // для проверок: время сцен идёт только через step, кадры при этом рисуются
  clips() { return AN ? Object.keys(AN) : []; },
  px(name, p) { const S = SC[name]; if (!S) return null; V.set(p[0], p[1], p[2]).project(S.cam); return [(V.x + 1) / 2 * (cv.clientWidth || 1), (1 - V.y) / 2 * (cv.clientHeight || 1)]; },   // точка сцены → точка экрана
  dim(id) { const m = opt.models && opt.models[id]; return m ? m.d : null; },
  sock(id, name) { const m = opt.models && opt.models[id]; return m && m.s ? m.s[name] : null; },
  preload(ids) { ids.forEach(id => get(id).catch(() => { })); },
  busy() { return pending; },
  rate(ms) { gap = ms || 30; },
  stat() { return { frames, cur, lost, q, anim: AN ? Object.keys(AN).length : 0, tris: R ? R.info.render.triangles : 0, calls: R ? R.info.render.calls : 0, objs: cur ? SC[cur].objs.size : 0 }; }
};
export default api;

