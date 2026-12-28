/* «Небесный караван» — 3D-сцены игры (three.js): порт, карта неба, рейс у станции.
   Собирается в docs/js/g3d.js командой `node build.mjs` (глобальная переменная G3D).
   Что стоит в сцене, решает игра (docs/js/app.js): она передаёт список предметов, а этот файл грузит модели из docs/kv3d,
   ставит их на места и оживляет (винты, походка, покачивание). Камера ортографическая, как задано в наборе моделей:
   наклон 35°, 32 точки на метр в кадре 1536×1024. */
import {
  WebGLRenderer, Scene, OrthographicCamera, AmbientLight, DirectionalLight, Group, Mesh, MeshLambertMaterial, MeshBasicMaterial,
  BufferGeometry, Float32BufferAttribute, SphereGeometry, CanvasTexture, AnimationMixer, Vector3, SRGBColorSpace, PCFSoftShadowMap
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const PPM = 32, RAD = Math.PI / 180, FWD = new Vector3(0, 0, 1), V = new Vector3();
/* th — наклон камеры; ox, oy — точка кадра 1536×1024, в которой лежит начало координат сцены; sh — полуразмер области теней, м */
const DEF = { port: { th: 35, ox: 720, oy: 500, sh: 38, map: 2048 }, map: { th: 35, ox: 768, oy: 512, sh: 48, map: 2048 }, mission: { th: 31, sh: 18, map: 1024 } };
let R = null, cv = null, loader = null, opt = {}, cur = null, lost = false, last = 0, time = 0, pending = 0, frames = 0, gap = 30;   // gap — наименьший промежуток между кадрами, мс
let q = 0, qa = 0, qn = 0, lastR = 0, prCap = 2;   // качество: 0 — полное; дальше по шагу снижается, если устройство не успевает
const SC = {}, lib = new Map(), tex = {};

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
    p = new Promise((ok, no) => loader.load(opt.base + id + '.glb', g => { prep(g); ok(g); }, undefined, no)).finally(() => { pending--; });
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
    if (g.animations.length) { e.mixer = new AnimationMixer(e.obj); e.clips = g.animations; }
    place(e); if (opt.onload) opt.onload(it.id);
  }).catch(() => { if (opt.onerror) opt.onerror(it.id); });
}
function drop(e) { e.dead = true; e.root.removeFromParent(); if (e.mixer) e.mixer.stopAllAction(); if (e.own) e.own.forEach(x => x.dispose()); }
function clip(e, name) {
  if (!e.mixer || e.cn === name) return; e.cn = name;
  const c = name && e.clips.find(x => x.name === name), a = c ? e.mixer.clipAction(c) : null;
  if (e.act && e.act !== a) e.act.fadeOut(.25);
  if (a) a.reset().fadeIn(.25).play();
  e.act = a;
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
  if (!e.w) clip(e, it.clip || null);
}
function walk(e, dt) {   // прогулка между точками: идёт — стоит — идёт
  const w = e.w, pts = e.it.walk, r = e.root;
  if (w.wait > 0) { w.wait -= dt; clip(e, 'Idle'); if (w.wait <= 0 && pts.length > 1) w.i = (w.i + 1 + Math.floor(Math.random() * (pts.length - 1))) % pts.length; }
  else {
    const dx = pts[w.i][0] - w.x, dz = pts[w.i][1] - w.z, d = Math.hypot(dx, dz), st = (e.it.speed || 1.15) * dt;
    if (d <= st) { w.x = pts[w.i][0]; w.z = pts[w.i][1]; w.wait = 2.5 + Math.random() * 5; }
    else { w.x += dx / d * st; w.z += dz / d * st; r.rotation.set(0, Math.atan2(dx, dz), 0); clip(e, 'Walk'); }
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
    if (!e) { e = { id: it.id, it, root: new Group(), ph: Math.random() * 6.28 }; S.objs.set(it.k, e); (it.g ? grp(S, it.g).o : S.scene).add(e.root); make(e, it); }
    e.it = it; place(e);
  }
  for (const [k, e] of S.objs) if (!seen.has(k)) { drop(e); S.objs.delete(k); }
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
function frame(t) {
  requestAnimationFrame(frame);
  if (!cur || lost || t - last < gap) return;   // не чаще 30 кадров в секунду: бережём батарею телефона
  const dt = Math.min(.1, (t - last) / 1000), S = SC[cur]; last = t; time += dt;
  for (const k in S.groups) {
    const g = S.groups[k], a = g.a;
    g.o.rotation.z = a.sway ? Math.sin(time * .9) * a.sway : 0; g.o.rotation.x = a.sway ? Math.cos(time * .7) * a.sway * .6 : 0; g.o.position.y = a.bob ? Math.sin(time * 1.1) * a.bob : 0;
  }
  for (const e of S.objs.values()) {
    const it = e.it; if (e.mixer) e.mixer.update(dt);
    if (e.w) walk(e, dt);
    if (it.bob) e.root.position.y = it.p[1] + Math.sin(time * 1.5 + e.ph) * it.bob;
    if (it.swing) e.root.rotation.z = Math.sin(time * 1.3 + e.ph) * it.swing;
    if (it.pulse && e.obj) e.obj.scale.setScalar(1 + Math.sin(time * 4 + e.ph) * it.pulse);
  }
  R.render(S.scene, S.cam); frames++; tune(t);
}

function init(canvas, o) {
  opt = o || {}; cv = canvas;
  try { R = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { R = null; return false; }
  R.outputColorSpace = SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = PCFSoftShadowMap; R.setClearColor(0x000000, 0);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; });
  loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  for (const n in DEF) SC[n] = mk(n);
  resize(); requestAnimationFrame(frame); return true;
}
const api = {
  init, sync, move, view, fit, resize,
  show(name) { cur = SC[name] ? name : null; },
  px(name, p) { const S = SC[name]; if (!S) return null; V.set(p[0], p[1], p[2]).project(S.cam); return [(V.x + 1) / 2 * (cv.clientWidth || 1), (1 - V.y) / 2 * (cv.clientHeight || 1)]; },   // точка сцены → точка экрана
  dim(id) { const m = opt.models && opt.models[id]; return m ? m.d : null; },
  sock(id, name) { const m = opt.models && opt.models[id]; return m && m.s ? m.s[name] : null; },
  preload(ids) { ids.forEach(id => get(id).catch(() => { })); },
  busy() { return pending; },
  rate(ms) { gap = ms || 30; },
  stat() { return { frames, cur, lost, q, tris: R ? R.info.render.triangles : 0, calls: R ? R.info.render.calls : 0, objs: cur ? SC[cur].objs.size : 0 }; }
};
export default api;
