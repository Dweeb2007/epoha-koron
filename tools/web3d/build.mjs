/* Сборка 3D-движка игры: g3d.src.js + three.js -> docs/js/g3d.js (один файл, глобальная переменная G3D). */
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const r = await build({
  entryPoints: [path.join(here, 'g3d.src.js')], outfile: path.join(here, '../../docs/js/g3d.js'), bundle: true, minify: true, format: 'iife',
  globalName: 'G3D', target: ['es2019', 'safari14'], legalComments: 'none', metafile: true,
  footer: { js: 'G3D=G3D.default;' }, banner: { js: '/* «Небесный караван» — 3D-сцены. Собрано из tools/web3d/g3d.src.js и three.js (MIT). Не править руками. */' }
});
const o = Object.values(r.metafile.outputs)[0]; console.log('docs/js/g3d.js', Math.round(o.bytes / 1024) + ' КБ');
