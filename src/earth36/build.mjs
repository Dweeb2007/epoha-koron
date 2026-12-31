import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
const license = await readFile('THREE-LICENSE.txt','utf8');
await build({
  entryPoints: ['land36.js'], target:'es2020', bundle:true, minify:true,
  legalComments:'inline', banner:{js:'/*!\n'+license+'*/'},
  outfile:'../../docs/js/land36.js'
});
