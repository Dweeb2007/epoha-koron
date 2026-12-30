// LOCAL TEST ONLY: deterministic accounts and warp endpoint. Never deploy.
import {createServer} from 'node:http';
import {readFileSync,createReadStream,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
const docs=fileURLToPath(new URL('../../docs',import.meta.url)),db=new PGlite();
const ids=[1,2,3,4,5,6].map(n=>'00000000-0000-0000-0000-00000000000'+n);
await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
for(const n of ['karavan_2_authority.sql','karavan_3_world.sql','karavan_4_transfer.sql','karavan_5_map.sql','karavan_6_map_seed.sql','karavan_7_expeditions.sql','karavan_8_expedition_seed.sql','karavan_9_city.sql','karavan_10_research.sql','karavan_11_fleets.sql','karavan_12_liveops.sql','karavan_13_weekly_bands.sql','karavan_14_beta.sql','karavan_15_season.sql','karavan_16_routes.sql','karavan_17_gateway.sql','karavan_18_wings.sql','karavan_19_battle.sql','karavan_20_tactics.sql','karavan_21_social.sql','karavan_22_frontiers.sql','karavan_23_captains.sql','karavan_24_shipyard.sql','karavan_25_siege.sql','karavan_26_guilds.sql','karavan_27_skies.sql','karavan_28_throne.sql','karavan_29_kvk.sql','karavan_30_volley.sql','karavan_31_realms.sql','karavan_32_social.sql','karavan_33_inventory.sql','karavan_34_festival.sql','karavan_35_raids.sql','karavan_36_forge.sql','karavan_37_market.sql','karavan_38_capital.sql','karavan_39_journal.sql'])await db.exec(readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));
for(const [i,u] of ids.entries()){await db.query('insert into auth.users values($1)',[u]);const s=R.newState(u,['Ника','Брам','Мира','Корсар','Гром','Барон'][i],'blue',Date.now());s.chapter=6;s.b.warehouse=1;s.ship.tier=2;s.w={wood:100,metal:100,crystal:10};if(process.env.STAGE4_FIXTURE){s.chapter=11;Object.assign(s.b,{hall:5,warehouse:5,shipyard:5,command:3,tavern:5,market:5,alliance:5,academy:5});s.w={wood:4500,metal:3500,crystal:450};s.ship.tier=5;s.crew=['nika','bram'];s.items={food_crate:99,aether_cell:99};}await db.query('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[u,JSON.stringify(s)])}
let chain=Promise.resolve();
if(process.env.SIEGE_FIXTURE==='1'){
 for(const [i,tag] of ['SEA','RIV'].entries()){
  await db.query('select public.kv_map_snapshot($1)',[ids[i]]);
  const data=await db.query("select public.kv_wing_play($1,'alliance_create','test-guild-13',$2) r",[ids[i],JSON.stringify({tag,name:'Team '+tag})]);
  if(!data.rows[0].r.ok)throw Error(data.rows[0].r.code);
 }
 await db.query("insert into kv.s5_wars(a,b,created,begins,ends,status) select m.alliance_id,d.alliance_id,kv.map_ms(),kv.map_ms(),kv.map_ms()+86400000,'active' from kv.map_members m,kv.map_members d where m.user_id=$1 and d.user_id=$2",ids.slice(0,2));
 await db.query("update kv.map_fleets set node_id=(select home from kv.map_fleets where user_id=$2) where user_id=$1",ids.slice(0,2));
}
if(process.env.AIR_FIXTURE==='1'){
 for(const [i,u] of ids.slice(0,2).entries()){
 const path=[0,600000].map(ms=>({x:-2190+i*40,z:-2191,ms}));
 await db.query("update kv.map_fleets set status='travel',path=$2,started=kv.map_ms()-1000,until_ms=kv.map_ms()+599000 where user_id=$1",[u,JSON.stringify(path)]);
 }
}
if(process.env.THRONE_FIXTURE==='1')await db.query("insert into kv.map_claims(world_id,node_id,owner) select world_id,'home_01:sky_citadel',id from kv.map_alliances where tag='RIV'");
if(process.env.MASS_FIXTURE==='1'){
 for(let i=0;i<40;i++){
  const uid='00000000-0000-0000-0001-'+String(i+1).padStart(12,'0');
  const team=i<20?'SEA':'RIV';
  await db.query('insert into auth.users values($1)',[uid]);
  await db.query("insert into kv.authority_states(user_id,revision,state) select $1,1,jsonb_set(state,'{name}',to_jsonb($2::text)) from kv.authority_states where user_id=$3",[uid,'Пилот '+i,ids[0]]);
  await db.query('select public.kv_map_snapshot($1)',[uid]);
  const act=async (k,args)=>{const r=(await db.query("select public.kv_wing_play($1,$2,$3,$4) r",[uid,k,'fixture-'+k,JSON.stringify(args)])).rows[0].r;if(!r.ok)throw Error(r.code)};
  await act(i%20===0?'alliance_create':'alliance_join',i%20===0?{tag:team,name:'Team '+team}:{tag:team});
  await db.query("update kv.map_fleets set node_id='home_01:nw_fortress' where user_id=$1",[uid]);
  await act('capture',{});
  ids.push(uid);
 }
}
const work=f=>chain=chain.then(f,f);
const q=async(sql,params)=>(await db.query(sql,params)).rows[0].r;
const doc=readFileSync(resolve(docs,'index.html'),'utf8'),style=doc.slice(doc.indexOf('<style>'),doc.indexOf('</style>')+8),markup=doc.slice(doc.indexOf('<section id="atlas"'),doc.indexOf('<div id="sheet"'));
const fixture='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+style+'</head><body>'+markup+'<script src="/js/gd.js"></script><script src="/js/book27.js"></script><script src="/js/stage5-data.js"></script><script src="/js/season.js"></script><script src="/js/wings.js"></script><script src="/js/realm3d.js"></script><script src="/js/realms.js"></script><script src="/js/atlas.js"></script><script>const u=Number(new URLSearchParams(location.search).get("u"))||1;KVAtlas.open(payload=>fetch("/test/map",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({u,payload})}).then(r=>r.json()),()=>window.portReturned=true);</script></body></html>';
async function body(req){let s='';for await(const p of req)s+=p;return JSON.parse(s||'{}')}
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
const server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end(fixture)}
 if(path==='/test/map'&&req.method==='POST'){
  const {u,payload}=await body(req),uid=ids[u-1];if(!uid)return send(res,401,{ok:false});
  const j=await work(()=>payload.op==='map'?q('select public.kv_map_snapshot($1) r',[uid]):q('select public.kv_wing_play($1,$2,$3,$4) r',[uid,payload.action||null,payload.id||null,JSON.stringify(payload.op==='map_tick'&&payload.fleet?{fleet:payload.fleet}:payload.args||{})]));return send(res,200,j);
 }
 if(path==='/test/advance'&&req.method==='POST'){const {u}=await body(req),uid=ids[u-1];if(!uid)return send(res,401,{ok:false});await work(()=>db.query("update kv.map_fleets set started=1,until_ms=2 where user_id=$1 and status not in ('idle','capture')",[uid]));return send(res,200,{ok:true})}
 const f=resolve(docs,'.'+path);if(!f.startsWith(docs+'/'))return send(res,403,{});
 let file=f;try{if(!statSync(file).isFile())throw Error('file')}catch{const fallback=process.env.ATLAS_ART_FIXTURE;if(!fallback||!path.startsWith('/kv/'))return send(res,404,{});file=resolve(fallback,'.'+path);if(!file.startsWith(resolve(fallback)+'/'))return send(res,403,{});try{if(!statSync(file).isFile())return send(res,404,{})}catch{return send(res,404,{})}}
 res.writeHead(200,{'Content-Type':{'.js':'text/javascript','.webp':'image/webp','.png':'image/png'}[extname(file)]||'application/octet-stream'});createReadStream(file).pipe(res);
 }catch(e){console.error(e.message,e.where);send(res,500,{ok:false,code:'SERVER_UNAVAILABLE'})}});
server.listen(Number(process.env.PORT||8771),'127.0.0.1',()=>console.log('READY'));
