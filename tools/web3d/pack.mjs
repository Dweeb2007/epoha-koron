/* «Небесный караван»: набор 3D-моделей SkyCaravan_3D (228 файлов GLB) -> docs/kv3d.
   node pack.mjs <распакованная папка SkyCaravan_3D> [docs]
   Каждая модель сжимается без потери вида (точность координат, сжатие Meshopt), рядом пишется docs/kv3d/models.json:
   для каждой модели — габариты, точки крепления (sockets), движения и число треугольников.
   Картинки моделей из папки Preview уменьшаются до 256 точек и кладутся в docs/kv3d/pv — их показывают окна игры. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, weld, meshopt, getBounds } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const SRC = process.argv[2];
const DOCS = process.argv[3] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../docs');
if (!SRC || !fs.existsSync(path.join(SRC, 'Godot/manifest.json'))) { console.error('Укажите папку SkyCaravan_3D (в ней Godot/manifest.json)'); process.exit(1); }
const man = JSON.parse(fs.readFileSync(path.join(SRC, 'Godot/manifest.json'), 'utf8'));
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const r3 = v => Math.round(v * 1000) / 1000;
const out = {}; let before = 0, after = 0;
for (const m of man.models) {
  const rel = m.path.replace('res://assets/models/', ''), src = path.join(SRC, 'Godot/assets/models', rel), dst = path.join(DOCS, 'kv3d', rel);
  const doc = await io.read(src);
  const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0], b = getBounds(scene), sockets = {};
  for (const name of m.sockets || []) {   // точки крепления: пустые узлы с именами из manifest.json; повтор имени получает номер
    const nodes = doc.getRoot().listNodes().filter(n => n.getName() === name);
    nodes.forEach((n, i) => { sockets[i ? name + (i + 1) : name] = n.getWorldTranslation().map(r3); });
  }
  await doc.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  const bin = await io.writeBinary(doc); fs.writeFileSync(dst, bin);
  before += fs.statSync(src).size; after += bin.length;
  const e = { d: [...b.min, ...b.max].map(r3), t: m.triangles };
  if (m.clips && m.clips.length) e.c = m.clips;
  if (Object.keys(sockets).length) e.s = sockets;
  if (m.bones) e.b = m.bones;
  out[rel.replace(/\.glb$/, '')] = e;
}
fs.writeFileSync(path.join(DOCS, 'kv3d/models.json'), JSON.stringify(out));
/* картинки моделей для окон игры (из папки Preview набора) */
const sharp = (await import('sharp')).default; let pv = 0;
fs.mkdirSync(path.join(DOCS, 'kv3d/pv'), { recursive: true });
for (const key of Object.keys(out)) {
  const id = key.split('/')[1], src = path.join(SRC, 'Preview', id + '.jpg');
  if (fs.existsSync(src)) { await sharp(src).resize(256, 256, { fit: 'cover' }).webp({ quality: 82 }).toFile(path.join(DOCS, 'kv3d/pv', id + '.webp')); pv++; }
}
console.log('картинок моделей: ' + pv);
console.log(`готово: ${Object.keys(out).length} моделей, было ${(before / 1e6).toFixed(1)} МБ, стало ${(after / 1e6).toFixed(1)} МБ`);
