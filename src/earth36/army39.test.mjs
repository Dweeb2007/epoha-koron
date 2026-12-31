import * as T from 'three';
import assert from 'node:assert/strict';
import {createArmy39} from './army39.js';
const group=new T.Group(),shadowGeo=new T.PlaneGeometry(1,1),shadowMat=new T.MeshBasicMaterial({transparent:true});
const scene=createArmy39(group,shadowGeo,shadowMat);
const args={x:10,z:20,rot:.25,size:135,team:'blue',id:7,mode:'walk',count:9000,composition:[6000,1000,1500,500],cls:0,detail:true};
function frame(time,reduced=false,eco=false){
 scene.begin(eco);assert(scene.queue({...args,ms:time,reduced,eco}));scene.flush();
 const matrices=group.children.filter(m=>m.count>0).map(m=>({count:m.count,values:Array.from(m.instanceMatrix.array.subarray(0,m.count*16))}));
 for(const m of matrices)assert(m.values.every(Number.isFinite));return matrices
}
const a=frame(500),b=frame(850);assert.notDeepEqual(a,b,'individual animated matrices must change');
const r1=frame(500,true),r2=frame(850,true);assert.deepEqual(r1,r2,'reduced motion remains stable');
assert(scene.visibleCount<=32&&scene.visibleCount>=20);
scene.begin(false);scene.queue({...args,count:3,composition:[1,1,1,0],ms:0});scene.flush();assert.equal(scene.visibleCount,3);
scene.begin(true);for(let i=0;i<32;i++)scene.queue({...args,eco:true,cls:i%4,composition:null,id:i,team:i%2?'red':'ally',x:i*10,ms:100});scene.flush();
assert(scene.visibleCount<=144);scene.begin();scene.flush();assert(group.children.every(m=>m.count===0));
scene.dispose();shadowGeo.dispose();shadowMat.dispose();assert.equal(group.children.length,0);
console.log('Four troop classes, mixed formation, animation, reduced motion, exact small groups and GPU budget: OK');
