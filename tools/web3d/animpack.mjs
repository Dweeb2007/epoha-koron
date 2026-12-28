/* «Небесный караван»: набор движений SkyCaravan_Animations -> docs/kv3d.
   node animpack.mjs <папка SkyCaravan_Animations> [--docs docs]
   Запускать после pack.mjs (он пишет models.json заново, записи «live/…» при этом сохраняет).

   В наборе 60 файлов GLB, в каждом своя модель и одно движение. Игре нужны сами движения, а модели у неё уже есть,
   поэтому здесь из каждого файла берётся только запись движения и складывается в одну библиотеку docs/kv3d/anim.json:
     clips[id] = { n — число кадров (идут равномерно), d — длительность в секундах, loop, m — модель, на которой движение сделано,
                   ev — отметки событий [секунда, имя],
                   hips — высота таза исходной фигурки (движения людей подгоняются под рост другой фигурки),
                   tr — дорожки [узел, вид, значения]: вид p — сдвиг, q — поворот, s — размер; узел '' — вся модель целиком }.
   Движение «всей модели» (корпус корабля, здание, туча) записано для пустого узла: тогда оно годится любой модели,
   как бы ни назывался её корень.
   Четыре движения окружения (флаги, фонтан, дерево, водопад) — это изменение формы самой сетки, оно работает только
   со своей сеткой. Эти четыре файла сжимаются целиком и кладутся моделями в docs/kv3d/live, а в models.json добавляются
   записи «live/имя» с названием движения.
   Двенадцать движений трёх боссов требуют новых моделей боссов с суставами; боссов в игре пока нет — пропускаются.
   Каждый файл перед работой сверяется по SHA-256 со списком набора (Godot/manifest.json). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, weld, meshopt, getBounds } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const argv = process.argv.slice(2), di = argv.indexOf('--docs');
const DOCS = di >= 0 ? argv.splice(di, 2)[1] : path.join(path.dirname(fileURLToPath(import.meta.url)), '../../docs');
const SRC = argv[0];
if (!SRC || !fs.existsSync(path.join(SRC, 'Godot/manifest.json'))) { console.error('Укажите папку набора SkyCaravan_Animations (в ней Godot/manifest.json)'); process.exit(1); }
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const man = JSON.parse(fs.readFileSync(path.join(SRC, 'Godot/manifest.json'), 'utf8')), FPS = man.fps || 30;
const rnd = (v, k) => { const x = Math.round(v * k) / k; return Object.is(x, -0) ? 0 : x; };
const PATHS = { translation: ['p', 1000], rotation: ['q', 10000], scale: ['s', 1000] };
const fail = t => { console.error(t); process.exit(1); };

const clips = {}, live = {}, skipped = [], twice = []; let bytesIn = 0;
for (const a of man.animations) {
  const file = path.join(SRC, 'Godot', a.path), buf = fs.readFileSync(file); bytesIn += buf.length;
  if (crypto.createHash('sha256').update(buf).digest('hex') !== a.sha256) fail('SHA-256 не сходится: ' + a.path);
  if (a.group === 'bosses') { skipped.push(a.id); continue; }
  const doc = await io.readBinary(new Uint8Array(buf)), root = doc.getRoot(), anims = root.listAnimations();
  if (anims.length !== 1 || anims[0].getName() !== a.clip) fail('В файле ' + a.path + ' ожидалось одно движение «' + a.clip + '»');
  const scene = root.getDefaultScene() || root.listScenes()[0], tops = scene.listChildren(), chans = anims[0].listChannels();
  if (chans.some(c => c.getTargetPath() === 'weights')) {   // изменение формы сетки: модель целиком
    if (chans.length !== 1) fail('У ' + a.id + ' вместе с формой сетки есть другие дорожки');
    const b = getBounds(scene), key = 'live/' + a.source_model_id.split('/')[1], sockets = {};
    for (const n of root.listNodes()) if (!n.getMesh() && n.getParentNode()) sockets[n.getName()] = n.getWorldTranslation().map(v => rnd(v, 1000));
    await doc.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    for (const n of root.listNodes()) if (!n.getName() && n.getMesh()) n.setName((n.getParentNode() ? n.getParentNode().getName() : a.id) + '_mesh');   // сжатие вынесло сетку в безымянный узел — даём имя, чтобы запись движения находила его в копиях модели
    const bin = await io.writeBinary(doc), dst = path.join(DOCS, 'kv3d', key + '.glb');
    fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, bin);
    const e = { d: [...b.min, ...b.max].map(v => rnd(v, 1000)), t: Math.round(root.listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((q, p) => q + p.getIndices().getCount() / 3, 0), 0)), c: [a.clip] };
    if (Object.keys(sockets).length) e.s = sockets;
    live[key] = { e, bytes: bin.length, from: buf.length, base: a.source_model_id }; continue;
  }
  let n = 0, dur = 0; const tr = [];
  for (const c of chans) {
    const node = c.getTargetNode(), p = PATHS[c.getTargetPath()], s = c.getSampler(), tin = s.getInput().getArray(), out = s.getOutput().getArray();
    if (!p || s.getInterpolation() !== 'LINEAR') fail('Неизвестная дорожка в ' + a.id + ': ' + c.getTargetPath() + ' / ' + s.getInterpolation());
    if (!n) n = tin.length; else if (n !== tin.length) fail('В ' + a.id + ' у дорожек разное число кадров');
    const last = tin[n - 1]; if (!dur) dur = last; else if (Math.abs(dur - last) > 1e-4) fail('В ' + a.id + ' у дорожек разная длительность');
    for (let i = 0; i < n; i++) if (Math.abs(tin[i] - i * last / (n - 1)) > 2e-3) fail('В ' + a.id + ' кадры идут неравномерно');
    const whole = tops.length === 1 && node === tops[0];   // корень единственной модели — «вся модель»
    if (whole && (node.getTranslation().some(v => Math.abs(v) > 1e-5) || node.getScale().some(v => Math.abs(v - 1) > 1e-5) || node.getRotation().some((v, i) => Math.abs(v - (i === 3 ? 1 : 0)) > 1e-5))) fail('У ' + a.id + ' корень модели сдвинут: движение нельзя записать «для всей модели»');
    const row = [whole ? '' : node.getName(), p[0], Array.from(out, v => rnd(v, p[1]))], was = tr.findIndex(x => x[0] === row[0] && x[1] === row[1]);
    if (was >= 0) { tr[was] = row; twice.push(a.id + ': ' + row[0] + '.' + row[1]); } else tr.push(row);   // одна и та же дорожка записана дважды — действует последняя
  }
  if (Math.abs(dur - a.duration_s) > .01) fail('Длительность ' + a.id + ' не сходится со списком набора');
  const e = { n, d: rnd(dur, 10000), m: a.source_model_id, tr };
  if (a.loop) e.loop = 1;
  if (a.events && a.events.length) e.ev = a.events.map(x => [rnd(x.time_s, 100), x.id]);
  if (a.group === 'crew') { const h = root.listNodes().find(x => x.getName() === 'Hips'); if (!h) fail('У ' + a.id + ' нет узла Hips'); e.hips = rnd(h.getTranslation()[1], 1000); }
  clips[a.id] = e;
}
const outFile = path.join(DOCS, 'kv3d/anim.json'), json = JSON.stringify({ v: 1, fps: FPS, clips });
fs.writeFileSync(outFile, json);
/* записи «live/…» в списке моделей */
const mfile = path.join(DOCS, 'kv3d/models.json'), models = JSON.parse(fs.readFileSync(mfile, 'utf8'));
for (const k of Object.keys(models)) if (k.startsWith('live/')) delete models[k];
for (const k of Object.keys(live)) { if (!models[live[k].base]) fail('Нет исходной модели ' + live[k].base + ' для ' + k); models[k] = live[k].e; }
fs.writeFileSync(mfile, JSON.stringify(models));
const lb = Object.values(live).reduce((s, x) => s + x.bytes, 0);
console.log(`набор: ${man.animations.length} файлов, ${(bytesIn / 1e6).toFixed(1)} МБ, все сверены по SHA-256`);
console.log(`движений в библиотеке: ${Object.keys(clips).length} (${(json.length / 1024).toFixed(0)} КБ) — docs/kv3d/anim.json`);
console.log(`моделей с меняющейся сеткой: ${Object.keys(live).length} (${(lb / 1024).toFixed(0)} КБ) — ${Object.keys(live).join(', ')}`);
console.log(`пропущено (боссы): ${skipped.length}`);
if (twice.length) console.log('дорожка записана дважды, взята последняя: ' + twice.join(', '));
