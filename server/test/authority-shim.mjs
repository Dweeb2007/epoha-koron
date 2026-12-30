// Local browser-test server ONLY. Never deploy: fake identity and controllable clock.
import { createServer } from 'node:http';
import { readFileSync, createReadStream, statSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import rules from '../../supabase/functions/kv-game/rules.generated.mjs';
import { play } from '../../supabase/functions/kv-game/core.mjs';
const docs=fileURLToPath(new URL('../../docs',import.meta.url)), db=new PGlite();
const users=[1,2,3].map(n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0'));
await db.exec(`create schema auth;create table auth.users(id uuid primary key);
create role anon;create role authenticated;create role service_role bypassrls;
create table public.saves(user_id uuid primary key,data jsonb);
insert into auth.users values ${users.map(u=>"('"+u+"')").join(',')};`);
for(const f of ['karavan_2_authority.sql','karavan_3_world.sql'])await db.exec(readFileSync(new URL('../sql/'+f,import.meta.url),'utf8'));
// Local city acceptance fixture; never deployed.
if(process.env.CITY_FIXTURE==='1'){
 for (const u of users) {
  const s=rules.newState(u,'Город теста','blue',Date.now());s.chapter=6;s.b={hall:2,warehouse:2,shipyard:2,academy:1,market:1,farm:1,workshop:1,post:1};s.w={wood:1000,metal:800,crystal:80};s.items.food_crate=3;s.run.rescued=6;s.run.engine='installed';s.fl.mira=1;s.fl.clocks=1;for(const k of ['intro','adrift','six','homefull','landed','wh','engine','mast','yard','clocks','mira'])s.seen[k]=1;for(let n=4;n<=6;n++){s.seen['c'+n+':in']=1;s.seen['c'+n+':out']=1;for(let j=0;j<rules.STORY.CH[n].steps.length;j++)s.seen['c'+n+':'+j]=1;}
  await db.query('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[u,JSON.stringify(s)]);
 }
}
await db.exec('set role service_role');
let clock=Date.now(), chain=Promise.resolve();
const q=async(sql,p)=>(await db.query(sql,p)).rows[0].r;
const repo={
 load:async(uid,id,req={})=>{const h=await q('select public.kv_world_load($1::uuid,$2,$3::uuid,$4) r',[uid,id,req.op==='world'&&req.type==='party.join'?req.args.run??null:null,req.op==='world'&&req.type==='party.join'?req.args.code??null:null]);h.now=clock;return h;},
 commit:async x=>q('select public.kv_world_commit($1::uuid,$2,$3,$4::jsonb,$5::jsonb,$6::jsonb,$7::jsonb,$8) r',[x.uid,x.expected,x.id,x.request==null?null:JSON.stringify(x.request),JSON.stringify(x.state),JSON.stringify(x.result),x.run==null?null:JSON.stringify(x.run),x.membership??null])
};
async function body(req){let s='';for await(const part of req)s+=part;return JSON.parse(s||'{}');}
const resp=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/test/api'&&req.method==='POST'){
    const {uid,payload}=await body(req);if(!users.includes(uid))return resp(res,401,{ok:false,code:'NO_ACCESS'});
    const task=()=>play({rules,repo,uid,request:payload});const out=await(chain=chain.then(task,task));return resp(res,200,out);
  }
  if(path==='/test/warp'&&req.method==='POST'){clock+=Number((await body(req)).ms);return resp(res,200,{ok:true});}
  const f=resolve(docs, '.'+(path==='/'?'/index.html':path));
  if(!f.startsWith(docs+'/'))return resp(res,403,{});
  try{if(!statSync(f).isFile())throw Error('file');}
  catch{return resp(res,404,{});}
  res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp'}[extname(f)]||'application/octet-stream'});createReadStream(f).pipe(res);
 }catch(e){console.error(e);resp(res,500,{ok:false,code:'SERVER_UNAVAILABLE'});}
});
server.listen(Number(process.env.PORT||8767),'127.0.0.1',()=>console.log('READY'));
