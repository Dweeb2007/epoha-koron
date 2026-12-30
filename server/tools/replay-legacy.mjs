/* Offline administrator audit; never callable by clients. Input must be a server-retrieved
   snapshot with a complete event journal. Reject gaps, inconsistent chronology and failed
   commands. Legacy journals aren't cryptographically signed: this is plausibility checking,
   not proof of fair play. Use only after explicit owner approval and backup. */
import fs from 'node:fs';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
import assert from 'node:assert/strict';
const SRC=process.argv[2], DST=process.argv[3];if(!SRC||!DST)throw Error('usage: node replay-legacy.mjs <private snapshot.json> <private verified.json>');
const old=JSON.parse(fs.readFileSync(SRC,'utf8'));
assert.ok(R.ok(old),'legacy state');
assert.ok(/^[0-9a-f-]{36}$/i.test(old.uid)&&typeof old.name==='string'&&old.name.length<=20&&['blue','green','red','amber'].includes(old.school),'identity');
assert.ok(Number.isSafeInteger(old.born)&&old.born>0&&Number.isSafeInteger(old.prodAt)&&old.prodAt>=old.born,'times');
assert.ok(Array.isArray(old.log)&&old.seq===old.log.length&&old.log[0].seq===1,'complete journal required');
let t=old.born;
const S=R.newState(old.uid,old.name,old.school,t);
function send(type,args={},at=t){
 const r=R.cmd(S,{type,args},at);
 assert.ok(r.ok,type+' '+JSON.stringify(args)+' at '+at+' '+r.code);
}
function tickTo(target){
 while(S.prodAt+1800000<target)R.advance(S,S.prodAt+1800000);
 R.advance(S,target);
}
for(const [i,e] of old.log.entries()){
 assert.equal(e.seq,i+1,'journal sequence');assert.ok(Number.isSafeInteger(e.t)&&e.t>=t&&e.t<=old.prodAt,'journal chronology '+e.seq);t=e.t;
 tickTo(t);const p=e.p||{};
 switch(e.type){
  case 'crew.assigned':send('crew.assign',{id:p.id});break;
  case 'dock.repair.started':send('dock.repair');break;
  case 'trip.started':
   if(p.kind==='run'&&!S.fl.bram)send('letter.read',{id:'bram'});
   if(!S.ship.trip)send('trip.dispatch',{to:p.to});break;
  case 'run.tethered':send('run.tether');break;
  case 'run.boarded':send('run.board',{n:p.aboard-S.run.aboard});break;
  case 'run.landed':send('run.land');break;
  case 'run.pickup':send('run.pickup');break;
  case 'build.started':send(S.b[p.kind]?'build.upgrade':'build.start',{kind:p.kind});break;
  case 'radio.install.started':send('radio.install');break;
  case 'shipyard.restore.started':send('shipyard.restore');break;
  case 'radio.message':send('radio.listen');break;
  case 'story.work.started':
   if(S.st.job)break;
   if(R.story(S)?.step?.auto)break;
   send('story.do');break;
  case 'story.pick':send('story.do',{opt:p.opt});break;
  case 'craft.started':send('craft.start',{item:p.item});break;
  case 'ship.upgrade.started':send('ship.upgrade');break;
  case 'mail.claimed':send('mail.claim');break;
  default: // generated solely by trusted rule advancement; compare final milestones below.
 }
}
tickTo(old.prodAt);
// All economy/progression fields reconstructed from actions. Version differences
// may award the same chapter items earlier; resulting ownership must match.
for(const key of ['chapter','pier','b','xp','crew','items','gr','st','pe','ports','run','ship','mine','grove']) {
 const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
 const actual=canon(S[key]),expected=canon(old[key]);
 if(JSON.stringify(actual)!==JSON.stringify(expected))console.log('DIFF',key,JSON.stringify(actual),JSON.stringify(expected));
}
console.log('Replay balance:',S.w,'legacy:',old.w,'chapter:',S.chapter,'seq:',S.seq);
for (const key of ['chapter','pier','xp']) assert.equal(S[key],old[key],key);
for(const key of ['b','crew','items','gr','st','pe','ports','run','ship','mine','grove']) assert.deepEqual(S[key],old[key],key);
// Retain original player balance if it is within current capacity and the replay
// plus legitimate production over elapsed time. The old client tick cadence was
// not journaled, so exact offline production cannot be proven.
for(const r of R.RES){
 const n=old.w[r],upper=R.cap(S,r);
 assert.ok(Number.isSafeInteger(n)&&n>=0&&n<=upper&&n<=S.w[r],'resource out of plausible production bounds '+r);
}
for(const m of old.mail||[]){if(m.read&&S.mail.some(x=>x.id===m.id))send('letter.read',{id:m.id},old.prodAt);}
S.seen=Object.fromEntries(Object.entries(old.seen||{}).filter(([k,v])=>v===1&&/^[a-z0-9:]{1,30}$/.test(k)));
S.w={...old.w};S.frac=Object.fromEntries(R.RES.map(r=>[r,Number.isFinite(old.frac?.[r])&&old.frac[r]>=0&&old.frac[r]<1?old.frac[r]:0]));
S.prodAt=old.prodAt;S.ts=old.prodAt;S.rc={};S.rcq=[];
fs.writeFileSync(DST,JSON.stringify(S,null,2),{mode:0o600});console.log('VALIDATED');
