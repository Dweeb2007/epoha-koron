import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../docs/js/realm3d.js';
const meta=JSON.parse(fs.readFileSync(new URL('../docs/kv3d/models.json',import.meta.url)));
let count=0,peak=0;
for(const k of Object.keys(meta).filter(k=>/^(buildings\/\w+|ships\/frigate)_t[1-5](_gold)?$/.test(k))){
 for(let i=1;i<=8;i++){
 const id=Realm3D.model(meta,i,k),buf=Realm3D.binary(id,meta[k].d);
 const [magic,version,size,n]=new Uint32Array(buf,0,4);
 assert(magic===0x46546c67&&version===2&&size===buf.byteLength);
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n)));
 const len=new Uint32Array(buf,20+n,1)[0];
 assert(len===buf.byteLength-28-n&&len===doc.buffers[0].byteLength);
 assert(new Float32Array(buf,28+n).every(Number.isFinite));
 assert(doc.meshes.length>0);peak=Math.max(peak,len/108);count++;
 }
}
console.log({count,peak});assert.equal(count,760)
