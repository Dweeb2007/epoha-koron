// Local HTTP benchmark only. Neither credentials nor external endpoints are used.
import {createServer} from 'node:http';
import {strict as assert} from 'node:assert';
import {play} from '../supabase/functions/kv-game/core.mjs';
import rules from '../docs/js/rules.js';
const ports=new Map(),lat=[],start=1700000000000;
const repo={
 async load(uid,id){const p=ports.get(uid);return structuredClone({revision:p.rev,state:p.state,now:p.now,receipt:p.ids.get(id)})},
 async commit({uid,expected,id,request,state,result}){
  const p=ports.get(uid);if(expected!==p.rev)return {conflict:true};
  p.state=state;p.rev++;if(id)p.ids.set(id,{request,result});return {result}
 }
};
const server=createServer(async(req,res)=>{
 try{let raw='';for await(const b of req)raw+=b;
 const {uid,request}=JSON.parse(raw);
 res.end(JSON.stringify(await play({uid,rules,repo,request})))}
 catch(e){res.writeHead(500);res.end(String(e))}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
async function user(i){
 const uid='captain'+i,p={rev:0,ids:new Map(),now:start};ports.set(uid,p);
 let n=0;
 async function run(request){
 const t=performance.now();
 const r=await fetch('http://127.0.0.1:'+server.address().port,{method:'POST',body:JSON.stringify({uid,request})});
 const j=await r.json();lat.push(performance.now()-t);
 assert.ok(j.ok,JSON.stringify([request,j.code]));
 assert.equal(j.state.uid,uid);
 assert(Object.values(j.state.w).every(v=>Number.isSafeInteger(v)&&v>=0));return j
 }
 const cmd=(type,args={},ms=1000)=>{p.now+=ms;return run({op:'command',type,args,id:'command_'+n++,revision:p.rev})};
 await run({op:'create',id:'creation1',name:'Капитан '+i,school:['blue','green','red','amber'][i%4]});
 await cmd('crew.assign',{id:'nika'});await cmd('letter.read',{id:'bram'});await cmd('trip.dispatch',{to:'K'});
 await cmd('run.tether',{},20000);for(let k=0;k<6;k++)await cmd('run.board',{n:1});
 await cmd('trip.return');await cmd('dock.repair',{},20000);
 p.now+=10000;
 const reward={op:'command',id:'landing01',type:'run.land',args:{},revision:p.rev};
 const both=await Promise.all([run(reward),run(reward)]);
 assert.equal(both.filter(x=>x.repeat).length,1);
 await cmd('build.start',{kind:'warehouse'});p.now+=20000;await run({op:'sync'});
 assert.equal(p.state.b.warehouse,1);assert.equal(p.state.chapter,3);
 assert.deepEqual(p.state.w,{wood:560,metal:350,crystal:60});
}
try{
 for(const count of [10,50,100]){
 ports.clear();lat.length=0;const t=performance.now();
 await Promise.all(Array.from({length:count},(_,i)=>user(i)));
 lat.sort((a,b)=>a-b);
 console.log({count,requests:lat.length,rps:Math.round(lat.length*1000/(performance.now()-t)),p95ms:Math.round(lat[Math.floor(.95*lat.length)])});
 }
}finally{server.close()}
