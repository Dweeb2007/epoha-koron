import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const {TECH,SHARED_TECH,EFFECTS}=R.GD;
const ids=Array.from({length:3},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1));
const [u,v,w]=ids;const now=Date.now();
const fresh=id=>{let s=R.newState(id,'Research test','blue',now);s.chapter=8;s.b={hall:5,warehouse:5,shipyard:5};s.w={wood:25000,metal:20000,crystal:3000};s.ship.tier=2;return s};
let s=fresh(u),seq=0;
const run=(type,args)=>{s.w={wood:25000,metal:20000,crystal:3000};const r=R.cmd(s,{type,args,id:'tech-'+String(++seq).padStart(8,'0')},s.ts);assert(r.ok,JSON.stringify({type,args,r}).slice(0,500));};
assert.equal(Object.keys(TECH).length,120);
assert.equal(Object.keys(SHARED_TECH).length,70);
const old=JSON.parse(fs.readFileSync(new URL('../data/research_v1.json',import.meta.url),'utf8'));
for(const [id,d] of Object.entries(old)){assert.equal(TECH[id].value,d.value,id);assert.equal(TECH[id].effect,d.effect,id);}
for(let n=1;n<=25;n++){run(n===1?'build.start':'build.upgrade',{kind:'academy'});assert.equal(s.job.academyTo,n);R.advance(s,s.job.end);assert.equal(R.academyLevel(s),n);assert.equal(s.b.academy,Math.ceil(n/5));}
assert.equal(R.buildCheck(s,'academy').why,'max');
console.log('25 Academy levels; all 40 legacy rank-one bonuses preserved');
let ranks=0;
for(const [id,d] of Object.entries(TECH)){// all prerequisites are earlier in their branch or existing independent entries
 if(d.pre&&!s.tech[d.pre])continue;
 for(let n=1;n<=d.max;n++){run('research.start',{id});assert.equal(s.techJob.to,n);R.advance(s,s.techJob.end);assert.equal(s.tech[id],n);ranks++;}
}
while(ranks<720){let p=ranks;for(const [id,d] of Object.entries(TECH)){if((s.tech[id]||0)===d.max||d.pre&&!s.tech[d.pre])continue;for(let n=(s.tech[id]||0)+1;n<=d.max;n++){run('research.start',{id});R.advance(s,s.techJob.end);assert.equal(s.tech[id],n);ranks++;}}assert(ranks>p,'dependency cycle');}
assert.equal(R.techProgress(s),720);for(const id of Object.keys(TECH))assert.equal(R.techCheck(s,id).why,'done');
console.log('720 permanent ranks through actual build and research commands');
const db=new PGlite();
try{
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql'])await db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));
 const sql=async(q,args=[]) =>(await db.query(q,args)).rows;
 const one=async(q,args=[]) =>(await sql(q,args))[0];
 const val=async(q,args=[]) =>(await one(q,args)).r;
 for(const k of Object.keys(EFFECTS))assert(Math.abs(Number(await val('select kv.city_bonus($1,$2) r',[JSON.stringify(s),k]))-R.bonus(s,k))<1e-8,k);
 for(const id of ids){let x=fresh(id);x.academyLv=25;x.b.academy=5;await sql('insert into auth.users values($1)',[id]);await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[id,JSON.stringify(x)]);await sql('select public.kv_map_snapshot($1)',[id]);}
 const action=async(id,a=null,args={},receipt=a?'research-'+String(++seq).padStart(8,'0'):null)=>{
  await sql("update kv.map_play_rate set at=clock_timestamp()-interval '11 seconds' where user_id=$1",[id]);
  return val('select public.kv_map_play($1,$2,$3,$4) r',[id,a,receipt,JSON.stringify(args)]);
 };
 const ok=async(...args)=>{let r=await action(...args);assert(r.ok,JSON.stringify(r).slice(0,350));return r};
 await ok(u,'alliance_create',{tag:'TEC',name:'Technology test'});await ok(v,'alliance_join',{tag:'TEC'});
 const aid=await val('select alliance_id r from kv.map_members where user_id=$1',[u]);
 const key='alliance_supply_1', a={tech:key};
 // API fields must match the map protocol.
 const actargs={tech:key};
 const first=await ok(u,'alliance_research',actargs);
 assert.equal(first.live.research.alliance.job.id,key);
 const before=await val('select state r from kv.authority_states where user_id=$1',[v]);
 let r=await ok(v,'alliance_donate',actargs,'tech-donation-first');
 const after=await val('select state r from kv.authority_states where user_id=$1',[v]);
 assert.equal(after.w.wood,before.w.wood-40);assert.equal(after.w.metal,before.w.metal-25);assert.equal(after.w.crystal,before.w.crystal-2);
 r=await ok(v,'alliance_donate',actargs,'tech-donation-first');
 assert.equal((await val('select state r from kv.authority_states where user_id=$1',[v])).w.wood,after.w.wood);
 await ok(u,'alliance_donate',actargs);await ok(v,'alliance_donate',actargs);await ok(u,'alliance_donate',actargs);
 r=await ok(u,null);assert.equal(r.live.research.alliance.job.funded,4);
 assert(r.live.research.alliance.job.end>0);
 await sql('update kv.tech_alliance_job set due_ms=kv.map_ms()-1 where alliance_id=$1',[aid]);
 r=await ok(u,null);assert.equal(r.live.research.alliance.levels[key],1);
 assert.equal((await ok(v,null)).live.research.alliance.levels[key],1);assert.equal((await ok(w,null)).live.research.alliance,null);
 assert(r.live.fleet.capacity>(await ok(w,null)).live.fleet.capacity);
 console.log('Alliance real shared job, exact donation debit, repeated receipt, actual ship buff, outsider isolation');
 const t=await val('select kv.map_ms() r'),state=async()=>val('select state r from kv.authority_states where user_id=$1',[u]);
 const command=async(type,id)=>val('select kv.tech_command($1,$2,$3,$4,$5) r',[u,t,type,id,JSON.stringify(await state())]);
 const tick=()=>sql('select kv.tech_tick($1,$2)',[u,t]);
 // Exercise every shared rank. Local fixture accelerates funding/timers, never touches live data.
 for(const [id,d] of Object.entries(SHARED_TECH).filter(([,d])=>d.scope==='alliance')){
  for(let i=id===key?2:1;i<=5;i++){
   assert((await command('alliance_research',id)).ok);
   await sql('update kv.tech_alliance_job set funded=required-1 where alliance_id=$1',[aid]);
   await sql('delete from kv.tech_donation_day where user_id=$1',[u]);assert((await command('alliance_donate',id)).ok);
   await sql('update kv.tech_alliance_job set due_ms=$2 where alliance_id=$1',[aid,t]);await tick();
   assert.equal(await val('select level r from kv.tech_alliance_levels where alliance_id=$1 and tech_id=$2',[aid,id]),i);
  }
 }
 assert.equal(Number(await val('select sum(level) r from kv.tech_alliance_levels where alliance_id=$1',[aid])),150);
 // Points are credited through the real helper; separate integration test covers actual gathering.
 await sql('select kv.tech_earn($1,$2,100000)',[u,t]);
 const start=await val('select points r from kv.tech_season_wallet where user_id=$1',[u]);
 let cost=0;
 for(const [id,d] of Object.entries(SHARED_TECH).filter(([,d])=>d.scope==='season')){
  for(let i=1;i<=5;i++){assert((await command('season_research',id)).ok);cost+=d.points*i;
   await sql('update kv.tech_season_job set due_ms=$2 where user_id=$1',[u,t]);await tick();
   assert.equal(await val('select level r from kv.tech_season_levels where user_id=$1 and tech_id=$2',[u,id]),i);
  }
 }
 assert.equal(Number(await val('select sum(level) r from kv.tech_season_levels where user_id=$1',[u])),200);
 assert.equal(await val('select points r from kv.tech_season_wallet where user_id=$1',[u]),start-cost);
 const extras=await val('select kv.tech_extras($1,$2) r',[u,t]),next=await val('select kv.tech_extras($1,kv.tech_season_end($2)+1) r',[u,t]);
 const expected={},permanent={};for(const d of Object.values(SHARED_TECH)){let value=R.rankValue(d,5);expected[d.effect]=(expected[d.effect]||0)+value;if(d.scope==='alliance')permanent[d.effect]=(permanent[d.effect]||0)+value;}
 for(const [k,n] of Object.entries(expected))assert(Math.abs(extras[k]-n)<1e-8,k);
 for(const k of Object.keys(expected))assert(Math.abs((next[k]||0)-(permanent[k]||0))<1e-8,k);
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(sql('select * from kv.tech_season_wallet'),/permission denied/);await db.exec('reset role');}
 console.log('150 alliance + 200 seasonal ranks; expiry, private data, all bonuses match catalogue');
 console.log('RESEARCH PASS 190 technologies / 1070 ranks / 25 Academy levels');
}finally{await db.close()}
