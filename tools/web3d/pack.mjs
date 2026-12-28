/* «Небесный караван»: наборы 3D-моделей -> docs/kv3d.
   node pack.mjs <папка SkyCaravan_3D> [<папка SkyCaravan_3D_Expansion> …] [--docs docs]
   Основной набор — 228 файлов GLB, дополнение — ещё 145 (корабли II–V, облики фрегата, порты кампании, люди, острова, модули, боссы).
   Наборы складываются по ключу «группа/имя»; совпадение имён между наборами — ошибка.
   Каждая модель сжимается без потери вида (точность координат, сжатие Meshopt), рядом пишется docs/kv3d/models.json:
   для каждой модели — габариты, точки крепления (sockets), движения, число треугольников и, если есть, исходная модель (base).
   Картинки моделей из папки Preview (если она есть) уменьшаются до 256 точек и кладутся в docs/kv3d/pv — их показывают окна игры. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, weld, meshopt, getBounds } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const argv = process.argv.slice(2), di = argv.indexOf('--docs');
const DOCS = di >= 0 ? argv.splice(di, 2)[1] : path.join(path.dirname(fileURLToPath(import.meta.url)), '../../docs');
const ROOTS = argv;
if (!ROOTS.length || ROOTS.some(r => !fs.existsSync(path.join(r, 'Godot/manifest.json')))) { console.error('Укажите папки наборов (в каждой Godot/manifest.json)'); process.exit(1); }
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const r3 = v => Math.round(v * 1000) / 1000;
/* Правка набора: у ремонтного буксира I и II два винта (кормовой и верхний) слиты в одну сетку с одной осью —
   при вращении верхний «улетает» вокруг нижнего. Делим сетку на связные части, каждой группе даём свой узел с осью в её центре
   и ту же запись вращения. Модели, где винты уже на одной оси (буксир III–V, остальные корабли), не меняются. */
function splitRotors(doc) {
  let fixed = 0;
  for (const anim of doc.getRoot().listAnimations()) for (const ch of anim.listChannels()) {
    const node = ch.getTargetNode(), mesh = node && node.getMesh(), par = node && node.getParentNode();
    if (!mesh || !par || !/^Propeller/.test(node.getName()) || ch.getTargetPath() !== 'rotation' || node.listChildren().length || mesh.listPrimitives().length !== 1) continue;   // только винты: у генератора эфира кольца и должны кружить вокруг общей оси
    if (node.getRotation().some((v, i) => Math.abs(v - (i === 3 ? 1 : 0)) > 1e-4) || node.getScale().some(v => Math.abs(v - 1) > 1e-4)) continue;
    const prim = mesh.listPrimitives()[0], pos = prim.getAttribute('POSITION'), idx = prim.getIndices(); if (!idx || prim.listTargets().length) continue;
    const N = pos.getCount(), T = idx.getCount() / 3, up = new Int32Array(N), seen = new Map(), v = [];
    const find = x => { while (up[x] !== x) { up[x] = up[up[x]]; x = up[x]; } return x; };
    for (let i = 0; i < N; i++) { pos.getElement(i, v); const k = Math.round(v[0] * 1e4) + ',' + Math.round(v[1] * 1e4) + ',' + Math.round(v[2] * 1e4); if (seen.has(k)) up[i] = seen.get(k); else { seen.set(k, i); up[i] = i; } }
    for (let t = 0; t < T; t++) { const a = find(idx.getScalar(t * 3)); up[find(idx.getScalar(t * 3 + 1))] = a; up[find(idx.getScalar(t * 3 + 2))] = a; }
    const comp = new Map();   // связная часть -> рамка
    for (let t = 0; t < T; t++) { const g = find(idx.getScalar(t * 3)); let e = comp.get(g); if (!e) comp.set(g, e = { mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9], cl: -1 }); for (let j = 0; j < 3; j++) { pos.getElement(idx.getScalar(t * 3 + j), v); for (let k = 0; k < 3; k++) { e.mn[k] = Math.min(e.mn[k], v[k]); e.mx[k] = Math.max(e.mx[k], v[k]); } } }
    const C = [...comp.values()], touch = (a, b) => [0, 1, 2].every(k => a.mn[k] - .04 <= b.mx[k] && b.mn[k] - .04 <= a.mx[k]); let ncl = 0;
    for (const c of C) { if (c.cl >= 0) continue; c.cl = ncl; const q = [c]; while (q.length) { const a = q.pop(); for (const b of C) if (b.cl < 0 && touch(a, b)) { b.cl = ncl; q.push(b); } } ncl++; }
    if (ncl < 2) continue;
    const box = Array.from({ length: ncl }, () => ({ mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] }));
    for (const c of C) for (let k = 0; k < 3; k++) { box[c.cl].mn[k] = Math.min(box[c.cl].mn[k], c.mn[k]); box[c.cl].mx[k] = Math.max(box[c.cl].mx[k], c.mx[k]); }
    const home = box.findIndex(b => b.mn[0] <= .02 && b.mx[0] >= -.02 && b.mn[1] <= .02 && b.mx[1] >= -.02); if (home < 0) continue;   // группа на своей оси остаётся в узле
    const sems = prim.listSemantics(), part = cl => {   // новая сетка из треугольников одной группы, со сдвигом к её оси
      const b = box[cl], off = cl === home ? [0, 0, 0] : [(b.mn[0] + b.mx[0]) / 2, (b.mn[1] + b.mx[1]) / 2, 0], map = new Map(), order = [], tri = [];
      for (let t = 0; t < T; t++) { if (comp.get(find(idx.getScalar(t * 3))).cl !== cl) continue; for (let j = 0; j < 3; j++) { const i = idx.getScalar(t * 3 + j); if (!map.has(i)) { map.set(i, order.length); order.push(i); } tri.push(map.get(i)); } }
      const np = doc.createPrimitive().setMaterial(prim.getMaterial()).setMode(prim.getMode());
      for (const sem of sems) {
        const src = prim.getAttribute(sem), n = src.getElementSize(), arr = new (src.getArray().constructor)(order.length * n), e = [];
        order.forEach((i, o) => { src.getElement(i, e); for (let k = 0; k < n; k++) arr[o * n + k] = sem === 'POSITION' ? e[k] - off[k] : e[k]; });
        np.setAttribute(sem, doc.createAccessor().setType(src.getType()).setNormalized(src.getNormalized()).setArray(arr).setBuffer(src.getBuffer()));
      }
      np.setIndices(doc.createAccessor().setType('SCALAR').setArray(order.length > 65535 ? new Uint32Array(tri) : new Uint16Array(tri)).setBuffer(idx.getBuffer()));
      return { mesh: doc.createMesh(mesh.getName() + (cl === home ? '' : '_' + cl)).addPrimitive(np), off };
    };
    for (let cl = 0; cl < ncl; cl++) {
      const pt = part(cl);
      if (cl === home) { node.setMesh(pt.mesh); continue; }
      const t = node.getTranslation(), n2 = doc.createNode(node.getName() + '_' + (cl + 1)).setTranslation([t[0] + pt.off[0], t[1] + pt.off[1], t[2]]).setMesh(pt.mesh);
      par.addChild(n2); anim.addChannel(doc.createAnimationChannel().setTargetNode(n2).setTargetPath('rotation').setSampler(ch.getSampler()));
    }
    fixed++;
  }
  return fixed;
}
const out = {}, from = {}, mended = []; let before = 0, after = 0;
for (const SRC of ROOTS) {
  const man = JSON.parse(fs.readFileSync(path.join(SRC, 'Godot/manifest.json'), 'utf8')); let n = 0;
  for (const m of man.models) {
    const rel = m.path.replace('res://assets/models/', ''), key = rel.replace(/\.glb$/, ''), src = path.join(SRC, 'Godot/assets/models', rel), dst = path.join(DOCS, 'kv3d', rel);
    if (out[key]) { console.error('Имя ' + key + ' есть в двух наборах'); process.exit(1); }
    const doc = await io.read(src);
    const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0], b = getBounds(scene), sockets = {};
    for (const name of new Set(m.sockets || [])) {   // точки крепления: пустые узлы с именами из manifest.json; повтор имени получает номер
      const nodes = doc.getRoot().listNodes().filter(x => x.getName() === name);
      nodes.forEach((x, i) => { sockets[i ? name + (i + 1) : name] = x.getWorldTranslation().map(r3); });
    }
    if (splitRotors(doc)) mended.push(key);
    await doc.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const bin = await io.writeBinary(doc); fs.writeFileSync(dst, bin);
    before += fs.statSync(src).size; after += bin.length;
    const e = { d: [...b.min, ...b.max].map(r3), t: m.triangles };
    if (m.clips && m.clips.length) e.c = m.clips;
    if (Object.keys(sockets).length) e.s = sockets;
    if (m.bones) e.b = m.bones;
    if (m.base_model_id) e.base = m.base_model_id;
    out[key] = e; from[key] = SRC; n++;
  }
  console.log(path.basename(SRC) + ': ' + n);
}
/* записи «live/…» (модели с меняющейся сеткой) добавляет animpack.mjs — сохраняем их */
try { const old = JSON.parse(fs.readFileSync(path.join(DOCS, 'kv3d/models.json'), 'utf8')); for (const k of Object.keys(old)) if (k.startsWith('live/') && !out[k]) out[k] = old[k]; } catch (e) { }
fs.writeFileSync(path.join(DOCS, 'kv3d/models.json'), JSON.stringify(out));
/* картинки моделей для окон игры (из папки Preview набора) */
const sharp = (await import('sharp')).default; let pv = 0;
fs.mkdirSync(path.join(DOCS, 'kv3d/pv'), { recursive: true });
for (const key of Object.keys(out)) {
  if (!from[key]) continue;
  const id = key.split('/')[1], src = ['.jpg', '.webp', '.png'].map(x => path.join(from[key], 'Preview', id + x)).find(x => fs.existsSync(x));
  if (src) { await sharp(src).resize(256, 256, { fit: 'cover' }).webp({ quality: 82 }).toFile(path.join(DOCS, 'kv3d/pv', id + '.webp')); pv++; }
}
console.log('картинок моделей: ' + pv);
console.log('винты разведены по своим осям: ' + (mended.join(', ') || 'нет'));
console.log(`готово: ${Object.keys(out).length} моделей, было ${(before / 1e6).toFixed(1)} МБ, стало ${(after / 1e6).toFixed(1)} МБ`);
