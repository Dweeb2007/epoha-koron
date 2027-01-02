import {rtFresh,rtAddPlayer,rtTick,rtSnapshot,rtCommand,R_MAPS,R_COUNTRIES} from './core.mjs';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
export const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
export const problem=(error,status=400)=>reply({error},status);
const life=7*86400000,alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codeGen=()=> 'R'+Array.from(crypto.getRandomValues(new Uint8Array(9)),n=>alphabet[n%32]).join('');
async function keyFor(t){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),n=>n.toString(16).padStart(2,'0')).join('')}
function publish(code,b,member,rev){
 return reply({code,me:member.id,rev,state:rtSnapshot(b.state,member.id)})
}
export async function api(request,db){
 if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return problem('Нужен POST с JSON',405);
 let d;try{const raw=await request.text();if(raw.length>8192)throw Error();d=JSON.parse(raw)}catch{return problem('Некорректный запрос')}
 if(!d||!['create','join','sync','act'].includes(d.op)||typeof d.token!=='string'||!/^[a-f0-9]{64}$/.test(d.token))return problem('Нет ключа игрока',401);
 if(d.op==='act'&&(!d.cmd||typeof d.cmd.type!=='string'||typeof d.requestId!=='string'||!/^[a-f0-9]{32}$/.test(d.requestId)))return problem('Некорректный приказ');
 const now=Date.now(),key=await keyFor(d.token);
 if(d.op==='create'){
  if(!R_MAPS[d.preset]||![48,56,72].includes(d.size)||!['free','2v2'].includes(d.mode)||!['easy','normal','hard'].includes(d.level)||!Number.isInteger(d.bots)||d.bots<0||d.bots>3||d.mode==='2v2'&&d.bots!==3||!R_COUNTRIES.includes(d.country))return problem('Проверьте параметры региона');
  const state=rtFresh(d,now),id=rtAddPlayer(state,d.name,{country:d.country});
  const names=R_COUNTRIES.filter(c=>c!==d.country);
  for(let i=0;i<d.bots;i++)rtAddPlayer(state,'Бот '+names[i],{bot:true,country:names[i],level:d.level});
  const member={id,key,seen:now,actions:[]},b={state,users:[member]};
  for(let i=0;i<4;i++){const code=codeGen(),res=await db.prepare('INSERT OR IGNORE INTO rooms (code,touched,payload) VALUES (?,?,?)').bind(code,now,JSON.stringify(b)).run();if(res.meta.changes===1)return publish(code,b,member,1)}
  return problem('Повторите создание комнаты',503)
 }
 const code=d.code;if(typeof code!=='string'||!/^R[A-Z2-9]{9}$/.test(code))return problem('Нужен код нового региона из 10 символов');
 for(let i=0;i<8;i++){
  const row=await db.prepare('SELECT rev,touched,payload FROM rooms WHERE code=?').bind(code).first();
  if(!row||row.touched<now-life)return problem('Комната не найдена',404);
  const b=JSON.parse(row.payload),s=b.state;
  if(!s.region)return problem('Это комната старой версии',409);
  let member=b.users.find(u=>u.key===key),changed=false;
  if(!member){if(d.op!=='join')return problem('Ключ игрока не найден',401);
   try{const id=rtAddPlayer(s,d.name,{country:d.country});member={id,key,seen:now,actions:[]};b.users.push(member);changed=true}catch(e){return problem(e.message)}
  }
  changed=rtTick(s,now)||changed;
  if(d.op==='act'&&!member.actions.includes(d.requestId)){
   if(now-(member.window||0)>10000){member.window=now;member.count=0}
   if((member.count||0)>=45)return problem('Слишком много приказов',429);
   try{rtCommand(s,member.id,d.cmd)}catch(e){return problem(e instanceof TypeError?'Проверьте приказ':e.message)}
   member.actions.push(d.requestId);member.actions=member.actions.slice(-40);member.count=(member.count||0)+1;changed=true
  }
  if(now-member.seen>4500){member.seen=now;changed=true}
  if(!changed)return publish(code,b,member,row.rev);
  const res=await db.prepare('UPDATE rooms SET rev=rev+1,touched=?,payload=? WHERE code=? AND rev=?').bind(now,JSON.stringify(b),code,row.rev).run();
  if(res.meta.changes===1)return publish(code,b,member,row.rev+1)
 }
 return problem('Одновременные приказы. Повторите попытку.',409)
}
