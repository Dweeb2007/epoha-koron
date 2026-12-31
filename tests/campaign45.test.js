'use strict';
// End-to-end campaign progression against production-equivalent rules in isolated memory.
// No save-state seeding, chapter jumps, or resource grants: only real commands and virtual clock.
const assert=require('node:assert/strict');
const rmod=require(process.env.CAMPAIGN_RULES||'../docs/js/rules.js');
const R=rmod.default||rmod;
const ST=R.STORY;
let allSteps=new Set(),allChoices=new Set(),allChapters=new Set(),allTransitions=0,totalCommands=0,allEvents=new Set();
const reports=[];
function journey(name,choose,portCount,armyTier){
 let t=1700000000000,seq=0;
 let S=R.newState('test-'+name,'Test','blue',t);
 const events=[],covered=new Set(),chapters=new Set();
 function record(ev){for(const e of ev||[]){events.push(e);allEvents.add(e.type);if(e.type==='story.step'){covered.add(e.p.ch+':'+e.p.i);allSteps.add(e.p.ch+':'+e.p.i)}if(e.type==='chapter'){chapters.add(e.p.n-1);allChapters.add(e.p.n-1);allTransitions++;}}}
 function tickTo(end){assert.ok(end>=t,'clock reversed');t=end;record(R.advance(S,t));}
 function wait(sec){tickTo(t+sec*1000)}
 function send(type,args={}){
  const a=R.cmd(S,{id:name+'-'+(++seq),expectedRev:S.rev,type,args},t);record(a.events);totalCommands++;
  assert.equal(a.ok,true,name+' chapter '+S.chapter+' step '+S.st.i+' '+type+' '+JSON.stringify(args)+' -> '+a.code); return a;
 }
 function roundTrip(to){send('trip.dispatch',{to});while(S.ship.trip||S.ship.load){if(S.ship.trip)tickTo(S.ship.trip.t.at(-1));else tickTo(S.ship.load.next)}}
 function funds(c){
  if(!c)return;
  for(let i=0;i<30&&!R.RES.every((r,j)=>S.w[r]>=c[j]);i++){
   // Production earns real resources; storage limits and overflow still apply.
   if(S.owed.some((v,j)=>v&&S.w[R.RES[j]]<R.cap(S,R.RES[j])))send('mail.claim');
   if(R.RES.every((r,j)=>S.w[r]>=c[j]))break;
   if(c[2]>S.w.crystal&&!S.b.mine){assert.ok(S.b.hall>=2,'crystal mine unavailable');build('mine',1);}
   wait(8*3600);
  }
  assert.ok(R.RES.every((r,j)=>S.w[r]>=c[j]),'unaffordable '+JSON.stringify({name,c,w:S.w,chapter:S.chapter}));
 }
 function build(kind,level){
  while((S.b[kind]||0)<level){
   let a=R.buildCheck(S,kind);
   if(a.why==='hall'){build('hall',a.need||level);continue;}
   if(a.why==='hallreq'){build('warehouse',a.need);build('shipyard',a.need);continue;}
   if(a.why==='busy'){tickTo(Math.min(S.job?.end||Infinity,S.job2?.end||Infinity));continue;}
   if(a.why==='res'){funds(a.c);a=R.buildCheck(S,kind);}
   assert.ok(!a.code,kind+' '+JSON.stringify(a));
   send(S.b[kind]?'build.upgrade':'build.start',{kind});
   tickTo(R.jobFor(S,kind).end);
  }
 }
 function craft(item,n){
  while((S.items[item]||0)<n){
   let a=R.craftCheck(S,item);
   if(a.why==='res'){funds(a.c);a=R.craftCheck(S,item);}
   assert.ok(!a.code,item+' '+JSON.stringify(a));
   send('craft.start',{item}); tickTo(S.cj.end);
  }
 }
 function go(to){if(S.ship.at!==to){if(to!=='H'&&S.ship.at!=='H'&&!R.isSlot(S.ship.at))roundTrip('H');roundTrip(to);}}
 // Tutorial chapters, including the optional letter and blocked preconditions.
 const seen=new Set();
 function objective(){const o=R.objectives(S);for(const row of o.list)if(row.done)seen.add(o.chapter+':'+row.id);return o.next?.id}
 objective();send('crew.assign',{id:'nika'});objective();send('letter.read',{id:'bram'});objective();
 go('K');objective();send('run.tether');objective();for(let i=0;i<6;i++)send('run.board',{n:1});
 assert.equal(S.chapter,2);go('H');objective();send('dock.repair');tickTo(S.job.end);objective();send('run.land');assert.equal(S.chapter,3);
 send('letter.read',{id:'leya'});objective();build('warehouse',1);objective();go('K');send('run.pickup');go('H');objective();send('radio.install');tickTo(S.mj.end);objective();send('shipyard.restore');tickTo(S.job.end);objective();send('scout.send');while(S.ship.trip)tickTo(S.ship.trip.t.at(-1));objective();send('radio.listen');assert.equal(S.chapter,4);
 // Later branch tests may use legitimate economy/upgrade commands before the first battle.
 let upgraded=false;
 for(let stepLimit=0;S.chapter<=21&&stepLimit<500;stepLimit++){
  if(S.chapter>=5&&armyTier>1&&!upgraded&&S.ship.at==='H'){
   build('hall',armyTier);build('shipyard',armyTier);
   while(S.ship.tier<armyTier){let a=R.shipCheck(S);if(a.why==='res'){funds(a.c);a=R.shipCheck(S)}assert.ok(!a.code,JSON.stringify(a));send('ship.upgrade');tickTo(S.ship.upg.end)}
   upgraded=true;
  }
  const v=R.story(S);
  assert.ok(v?.step,name+' missing active step chapter '+S.chapter);
  const s=v.step, k=S.chapter+':'+v.i;
  assert.equal(R.objectives(S).next?.id,'s'+v.i,'journal mismatch '+k);
  if(s.k==='build'){if(s.kind==='hall'&&s.lv===2)build('hall',2);else build(s.kind,s.lv);}
  else if(s.k==='craft')craft(s.item,s.n);
  else if(s.k==='home')go('H');
  else if(s.k==='go')go(s.at);
  else {
   if(s.at&&S.ship.at!==s.at)go(s.at);
   if(s.k==='pick'){
    const pref=choose[k]||choose[S.chapter],opt=s.opts.find(o=>o.id===pref)||s.opts[0];allChoices.add(S.chapter+':'+opt.id);send('story.do',{opt:opt.id});
   }else if(s.k==='pay'){funds(R.payOf(s));send('story.do')}
   else if(s.k==='work'){
    if(s.use)for(const [id,n]of Object.entries(s.use))assert.ok(S.items[id]>=n||S.st.cnt>0,k+' missing '+id);
    if(!S.st.job&&!s.auto)send('story.do');
    assert.ok(S.st.job,k+' timer not started');tickTo(S.st.job.end);
   }else if(s.k==='ports'){
    if(s.mode==='eq'){
     if(S.pe.length<portCount){craft('beacon_lens',1);craft('winch',1);const p=R.GD.PORT.find(p=>!S.pe.includes(p.id));send('story.do',{port:p.id});}
     else send('story.do',{done:true});
    }else{
     if(S.st.job)tickTo(S.st.job.end);
     else{const p=R.GD.PORT.find(p=>S.pe.includes(p.id)&&!S.ports.includes(p.id));if(p){send('story.do',{port:p.id});tickTo(S.st.job.end)}else send('story.do',{done:true})}
    }
   }else assert.fail('unknown step '+s.k);
  }
  // Serialize/reload every step: exactly what a resumed save does.
  S=JSON.parse(JSON.stringify(S));assert.ok(R.ok(S));
  for(const r of R.RES)assert.ok(S.w[r]>=0);
 }
 assert.equal(S.chapter,22,name+' stuck: '+JSON.stringify(R.story(S)));
 assert.equal(S.ship.at,'H');assert.equal(R.objectives(S).end,true);assert.equal(chapters.size,21);
 assert.equal(S.ports.length,portCount);assert.equal(S.pe.length,portCount);
 const rewards=events.filter(e=>e.type==='chapter.reward');
 assert.equal(rewards.length,18);
 assert.equal(new Set(rewards.map(e=>e.p.n)).size,18);
 assert.equal(S.xp,rewards.reduce((v,e)=>v+e.p.xp,0));
 const rev=S.rev,xp=S.xp;wait(1);assert.equal(S.rev,rev);assert.equal(S.xp,xp);
 reports.push({name,steps:covered.size,chapters:chapters.size,ports:portCount,commands:seq,xp:S.xp,days:((t-1700000000000)/864e5).toFixed(2)});
 return S;
}
journey('peace-full',{5:'trade',6:'pact',7:'wall',9:'talk',11:'winch',13:'parts',15:'deal',16:'convoy',21:'disp'},6,1);
journey('battle-partial',{5:'board',6:'fight',7:'arm',9:'tower',11:'fight','11:8':'dockW',13:'meds',15:'fuel',16:'post',21:'direct'},3,2);
journey('battle-no-rescue',{5:'board',6:'fight',7:'wall',9:'talk',11:'fight',13:'parts',15:'deal',16:'post',21:'mixed'},0,1);
const expected=Object.entries(ST.CH).flatMap(([ch,c])=>c.steps.map((s,i)=>({key:ch+':'+i,s,ch})));
const missing=expected.filter(x=>!allSteps.has(x.key));
assert.equal(missing.length,0,'Uncovered steps: '+missing.map(x=>x.key+' '+x.s.k+' '+x.s.when).join(', '));
const options=expected.flatMap(x=>(x.s.opts||[]).map(o=>x.ch+':'+o.id));
assert.ok(options.every(x=>allChoices.has(x)),'Missing decisions '+options.filter(x=>!allChoices.has(x)).join(', '));
assert.equal(allChapters.size,21);
console.table(reports);
console.log(JSON.stringify({chapters:allChapters.size,steps:allSteps.size,choices:allChoices.size,transitions:allTransitions,commands:totalCommands,eventTypes:allEvents.size}));
