import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import R from '../../supabase/functions/kv-game/rules.generated.mjs';
import {performance} from 'node:perf_hooks';
const db=new PGlite(), uid=n=>'00000000-0000-0000-0000-'+String(n).padStart(12,'0');
const u=uid(1),v=uid(2);
const sql=async(q,a=[]) =>(await db.query(q,a)).rows;
const val=async(q,a=[]) =>(await sql(q,a))[0].r;
const migrate=async n=>db.exec(fs.readFileSync(new URL('../sql/'+n,import.meta.url),'utf8'));
try {
 await db.exec('create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;create table public.saves(user_id uuid primary key,data jsonb,updated_at timestamptz);');
 for(const n of fs.readdirSync(new URL('../sql/',import.meta.url)).filter(n=>/^karavan_(?:[2-9]|1[0-3])_/.test(n)).sort((a,b)=>+a.split('_')[1]-+b.split('_')[1]))await migrate(n);
 async function player(i){const id=uid(i),s=R.newState(id,'Beta '+i,['blue','green','red','amber'][i%4],Date.now());s.chapter=8;s.b.hall=2;s.b.shipyard=2;await sql('insert into auth.users values($1)',[id]);await sql('insert into kv.authority_states(user_id,revision,state) values($1,1,$2)',[id,JSON.stringify(s)]);return id}
 await player(1);await migrate('karavan_14_beta.sql');await player(2);await migrate('karavan_14_beta.sql');
 const beta=(id,cmd,args={})=>val('select public.kv_beta($1,$2,$3) r',[id,cmd,JSON.stringify(args)]);
 let r=await beta(u,'status');assert.equal(r.admin,true);assert.equal(r.metrics.players,2);
 r=await beta(v,'status');assert.equal(r.admin,false);assert(!('metrics' in r));assert(!('invites' in r));
 const invite={id:uid(101),email:'tester@example.invalid'};
 assert.equal((await beta(v,'invite_begin',invite)).code,'FORBIDDEN');
 assert((await beta(u,'invite_begin',invite)).ok);
 assert.equal((await beta(u,'invite_begin',invite)).code,'ID_REUSED');
 assert.equal((await beta(u,'invite_begin',{...invite,id:uid(102)})).code,'INVITE_EXISTS');
 assert.equal((await beta(v,'invite_finish',{id:invite.id,status:'issued'})).code,'FORBIDDEN');
 assert((await beta(u,'invite_finish',{id:invite.id,status:'issued'})).ok);
 assert.equal((await beta(u,'invite_finish',{id:invite.id,status:'issued'})).code,'NOT_FOUND');
 const report={id:uid(201),kind:'bug',body:'Корабль не вернулся в порт.'};
 assert((await beta(v,'feedback',report)).ok);assert((await beta(v,'feedback',report)).repeat);
 assert.equal((await beta(u,'feedback',report)).code,'ID_REUSED');
 assert.equal((await beta(v,'report',{id:report.id,status:'closed'})).code,'FORBIDDEN');
 assert.equal((await beta(u,'status')).inbox.length,1);
 assert((await beta(u,'report',{id:report.id,status:'closed'})).ok);
 assert.equal((await beta(v,'status')).reports[0].status,'closed');
 for(let i=0;i<4;i++)assert((await beta(v,'feedback',{...report,id:uid(202+i)})).ok);
 assert.equal((await beta(v,'feedback',{...report,id:uid(210)})).code,'DAILY_LIMIT');
 for(const role of ['anon','authenticated']){assert.equal(await val("select has_function_privilege($1,'public.kv_beta(uuid,text,jsonb)','execute') r",[role]),false);assert.equal(await val("select has_table_privilege($1,'kv.s6_feedback','select') r",[role]),false)}
 await db.exec('set role service_role');
 assert((await beta(u,'status')).ok);
 await db.exec('reset role');
 console.log('PASS beta admin isolation, invitation audit and duplicate, feedback privacy, daily limits, service-role permissions');
 // Synthetic users only. Serialized local PGlite requests, NOT concurrent production traffic.
 const ids=[u,v];for(let i=3;i<=100;i++)ids.push(await player(i));
 const times=[],sizes=[];
 for(const id of ids){const a=await val('select public.kv_map_snapshot($1) r',[id]);assert(a.ok,a.code)}
 for(let pass=0;pass<2;pass++)for(const id of ids){const start=performance.now();const r=await val("select public.kv_map_play($1,null,null,'{}') r",[id]);times.push(performance.now()-start);assert(r.ok,r.code);sizes.push(Buffer.byteLength(JSON.stringify(r)))}
 times.sort((a,b)=>a-b);sizes.sort((a,b)=>a-b);
 console.log(JSON.stringify({syntheticPlayers:ids.length,requests:times.length,errors:0,medianMs:Math.round(times[Math.floor(times.length/2)]),p95Ms:Math.round(times[Math.floor(times.length*.95)]),medianSnapshotBytes:sizes[Math.floor(sizes.length/2)]}));
}finally{await db.close()}
