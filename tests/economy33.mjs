import R from '../docs/js/rules.js';
import assert from 'node:assert/strict';
const S=R.newState('port','Капитан','blue',1e12),valid=c=>assert(c.length===3&&c.every(v=>Number.isSafeInteger(v)&&v>=0));
let builds=0;
for(const kind of Object.keys(R.KIND)){
 if(kind==='academy')continue;
 let prior=[0,0,0];
 for(let level=1;level<=25;level++){
 const {c,t}=R.cost(S,kind,level);valid(c);assert(t>0);assert(c.every((v,i)=>v>=prior[i]&&v<=R.BAL.capWh[i]*Math.max(1,level-1)));prior=c;builds++;
 }
}
for(const v of Object.values(R.GD.CONTRACT)){valid(v.reward);assert(v.qty>0&&v.ttl>0&&v.xp>=0)}
for(const v of Object.values(R.GD.TECH)){valid(v.c);assert(v.max>=1&&v.sec>0&&(!v.pre||R.GD.TECH[v.pre]))}
for(const level of [1,2,5]){
 const p=structuredClone(S);Object.assign(p.b,{warehouse:level,sawmill:level,mine:level,quarry:level});
 const q=structuredClone(p);R.advance(p,S.ts+8*3600000);R.advance(q,S.ts+72*3600000);
 assert.deepEqual(p.w,q.w);for(const r of R.RES)assert(p.w[r]>=S.w[r]&&p.w[r]<=R.cap(p,r))
}
for(let n=1;n<=25;n++){const a=structuredClone(S);a.chapter=21;a.b.hall=5;a.b.shipyard=1;a.academyLv=n-1;const x=R.buildCheck(a,"academy");assert.equal(x.to,n);valid(x.c);assert(x.t>0)}
console.log({builds,contracts:Object.keys(R.GD.CONTRACT).length,tech:Object.keys(R.GD.TECH).length})
