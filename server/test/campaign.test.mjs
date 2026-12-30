// Full campaign command-path test. Fixture grants resources in the trusted test DB,
// to test story transitions independently of the economy. No client grant command.
import assert from 'node:assert/strict';
import rules from '../../supabase/functions/kv-game/rules.generated.mjs';
import {play} from '../../supabase/functions/kv-game/core.mjs';
const uid='00000000-0000-0000-0000-000000000001';
let clock=1800000000000, revision=0, state=null, seq=0;
const receipts=new Map(), repo={
 load:async(_,id)=>({now:clock,revision,state:structuredClone(state),receipt:receipts.get(id)||null}),
 commit:async x=>{
   if(x.expected!==revision)return {conflict:true};
   state=structuredClone(x.state);revision++;
   if(x.id)receipts.set(x.id,{request:x.request,result:x.result});
   return {revision,state:structuredClone(state),now:clock,result:x.result};
 }
};
const call=async request=>play({rules,repo,uid,request});
let r=await call({op:'create',id:'create-000000',name:'Капитан',school:'blue'});assert.ok(r.ok);
let count=0;
const c=async(type,args={})=>{const r=await call({op:'command',id:'cam-'+String(++seq).padStart(7,'0'),revision,type,args});assert.ok(r.ok,type+' '+JSON.stringify(args)+' '+r.code+' chapter '+state.chapter);count++;return r;};
const w=async s=>{clock+=Math.ceil(s*1000);assert.ok((await call({op:'sync'})).ok);};
await c('crew.assign',{id:'nika'});await c('letter.read',{id:'bram'});await c('trip.dispatch',{to:'K'});await w(21);
await c('run.tether');for(let i=0;i<6;i++){await c('run.board',{n:1});await w(0.6);}
await c('trip.return');await w(21);await c('dock.repair');await w(11);await c('run.land');await c('letter.read',{id:'leya'});
await c('build.start',{kind:'warehouse'});await w(21);await c('trip.dispatch',{to:'K'});await w(21);await c('run.pickup');
await c('trip.return');await w(21);await c('radio.install');await w(6);await c('shipyard.restore');await w(31);
await c('scout.send');await w(21);await c('radio.listen');assert.equal(state.chapter,4);
const rich=()=>{state.w.wood=4000;state.w.metal=3000;state.w.crystal=400;};
const craft=async(item,n)=>{while((state.items[item]|0)<n){rich();await c('craft.start',{item});await w(rules.GD.RECIPE[item].sec+1);}};
const seen={};
for(let g=0;g<4000&&state.chapter<=rules.STORY.LAST;g++){
 const v=rules.story(state),s=v.step;if(!s){await w(1);continue;}
 const key=state.chapter+':'+v.i;seen[key]=(seen[key]||0)+1;if(seen[key]>60)throw Error('stuck at '+key);
 if(s.k==='build'){rich();await c(state.b[s.kind]?'build.upgrade':'build.start',{kind:s.kind});await w(400);}
 else if(s.k==='craft')await craft(s.item,s.n);
 else if(s.k==='go'||s.k==='home'){const to=s.k==='home'?'H':s.at;if(!state.ship.trip)await c('trip.dispatch',{to});while(state.ship.trip)await w(5);}
 else if(s.k==='work'){if(s.auto)await w(s.sec+1);else{if(s.use)for(const k in s.use)await craft(k,s.use[k]);if(!v.job)await c('story.do');await w(s.sec+1);}}
 else if(s.k==='pick')await c('story.do',{opt:s.opts[0].id});
 else if(s.k==='pay'){rich();await c('story.do');}
 else if(s.k==='ports'){if(s.mode==='eq'){for(const port of rules.GD.PORT.slice(0,2)){await craft('beacon_lens',1);await craft('winch',1);await c('story.do',{port:port.id});}}else{for(const port of state.pe.slice()){await c('story.do',{port});await w(rules.GD.SEASON.window+1);}}await c('story.do',{done:1});}
 else throw Error('unknown '+s.k);
}
assert.equal(state.chapter,rules.STORY.LAST+1);
console.log('PASS: all 21 chapters via trusted command API, '+count+' actions; test resources pre-seeded only in fixture.');
