export const R_COUNTRIES=['Украина','США','Европейский союз','Япония','Канада','Великобритания','Южная Корея','Австралия'];
export const R_MAPS={valley:'Речная долина',plains:'Открытые равнины',highlands:'Горное плато',islands:'Архипелаг'};
export const R_RES={food:'Провизия',wood:'Древесина',metal:'Металл',fuel:'Топливо',cash:'Кредиты'};
export const R_BUILD={
 hq:{name:'Штаб',cost:{wood:220,metal:180},hp:1100,time:18,cap:12,train:['worker','scout','trader']},
 house:{name:'Жилой модуль',cost:{wood:45},hp:220,time:5,cap:8},
 depot:{name:'Склад',cost:{wood:65,metal:20},hp:300,time:5,drop:true},
 barracks:{name:'Казармы',cost:{wood:110,metal:50},hp:440,time:9,train:['inf','eng']},
 factory:{name:'Танковый завод',cost:{metal:150,wood:70},hp:650,time:14,train:['tank','scout']},
 farm:{name:'Ферма',cost:{wood:55},hp:200,time:5},
 refinery:{name:'Нефтепереработка',cost:{metal:95,wood:65},hp:350,time:10,drop:true},
 market:{name:'Торговый терминал',cost:{wood:100,metal:40},hp:400,time:8,train:['trader']},
 port:{name:'Порт',cost:{wood:140,metal:70},hp:500,time:10,drop:true,train:['boat','transport']},
 tower:{name:'Сторожевая вышка',cost:{metal:75,wood:25},hp:400,time:7,range:5,damage:15},
 wall:{name:'Укрепление',cost:{metal:30},hp:530,time:4},
 bridge:{name:'Мост',cost:{metal:75,wood:30},hp:400,time:7}
};
export const R_UNIT={
 worker:{name:'Рабочий',hp:75,speed:1.75,sight:4.7,cost:{food:45},time:5},
 inf:{name:'Пехотинец',hp:110,speed:2.15,sight:5.2,range:3,damage:14,cost:{food:45,metal:20},time:5},
 scout:{name:'Разведчик',hp:92,speed:3.5,sight:8,range:2.6,damage:8,cost:{metal:35,fuel:20},time:5},
 tank:{name:'Танк',hp:295,speed:1.8,sight:5.8,range:4.7,damage:32,cost:{metal:100,fuel:55},time:9},
 eng:{name:'Инженер',hp:105,speed:1.95,sight:5,cost:{food:30,metal:35},time:6},
 trader:{name:'Грузовик',hp:100,speed:3.15,sight:4,cost:{metal:35,fuel:15},time:5},
 boat:{name:'Патрульный катер',hp:210,speed:2.8,sight:7,range:5,damage:23,water:true,cost:{metal:85,fuel:40},time:8},
 transport:{name:'Транспортное судно',hp:240,speed:2.6,sight:6,water:true,cost:{metal:75,fuel:30},time:7}
};
const rtClamp=(x,a,b)=>Math.min(b,Math.max(a,x)),rtD=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rtIdx=(s,x,y)=>y*s.size+x;
const rtInside=(s,x,y)=>x>=0&&y>=0&&x<s.size&&y<s.size;
const rtCell=(s,x,y)=>rtInside(s,Math.floor(x),Math.floor(y))?s.terrain[rtIdx(s,Math.floor(x),Math.floor(y))]:null;
const rtPlayer=(s,id)=>s.players.find(p=>p.id===id);
export const rtAllied=(s,a,b)=>a===b||!!(a&&b&&rtPlayer(s,a)?.team===rtPlayer(s,b)?.team);
const rtReady=b=>b&&b.hp>0&&b.progress>=1;
const rtRng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const rtHash=(x,y,seed)=>{let a=Math.imul(x+991,374761393)^Math.imul(y+787,668265263)^seed;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296};
const rtNoise=(x,y,seed)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return (rtHash(i,j,seed)*(1-u)+rtHash(i+1,j,seed)*u)*(1-v)+(rtHash(i,j+1,seed)*(1-u)+rtHash(i+1,j+1,seed)*u)*v};
export function rtMap(seed=12345,preset='valley',size=56){
 size=[48,56,72].includes(size)?size:56;preset=R_MAPS[preset]?preset:'valley';
 const sp=[{x:8.5,y:8.5},{x:size-8.5,y:size-8.5},{x:size-8.5,y:8.5},{x:8.5,y:size-8.5}];
 const terrain=[],nodes=[],points=[],rng=rtRng(seed);
 const crossing=[Math.floor(size*.24),Math.floor(size*.51),Math.floor(size*.77)];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const p={x:x+.5,y:y+.5},near=Math.min(...sp.map(q=>rtD(p,q)));
  const n=rtNoise(x/8,y/8,seed),f=rtNoise(x/4,y/4,seed+73);
  let h=Math.round((n*.75+f*.25)*5)*.23,type='grass';
  const ry=size/2+Math.sin(x*.16+seed%5)*2.7;
  if(preset==='valley'&&Math.abs(y+.5-ry)<1.45){type=crossing.some(c=>Math.abs(x-c)<1.5)?'ford':'water';h=0}
  if(preset==='islands'){
   const r=Math.min(...sp.map(q=>rtD(p,q))),middle=Math.hypot(x-size*.5,y-size*.5);
   if(r>size*.245+(n-.5)*6&&middle>size*.14+(f-.5)*4){type='water';h=0}
  }
  if(type==='grass'&&near>6&&preset!=='plains'&&preset!=='islands'&&n>(preset==='highlands'?.66:.79)){type='rock';h=2.1+f*1.5}
  if(type==='grass'&&near>6.5&&f>.72&&n<.66)type='forest';
  if(type==='grass'&&near>5.5&&((Math.abs(y-x)<1.15)||(Math.abs(x+y-size+1)<1.15)))type='road';
  if(near<5.8){type='grass';h=.35}
  terrain.push({type,h:Math.round(h*100)/100,v:Math.floor(f*8)})
 }
 const add=(x,y,type,amount)=>{x=Math.floor(x);y=Math.floor(y);if(!rtInside({size},x,y)||nodes.some(n=>rtD(n,{x:x+.5,y:y+.5})<1.5))return;const c=terrain[y*size+x];if(c.type==='water'||c.type==='rock')return;
  if(type==='wood')c.type='forest';else if(c.type==='forest')c.type='grass';
  nodes.push({id:'r'+nodes.length,x:x+.5,y:y+.5,type,amount,max:amount})};
 for(const p of sp){const dx=p.x<size/2?1:-1,dy=p.y<size/2?1:-1;
  add(p.x+dx*5,p.y-2*dy,'wood',800);add(p.x-2*dx,p.y+dy*5,'metal',800);
  add(p.x+dx*5,p.y+dy*3,'fuel',650);add(p.x-3*dx,p.y-3*dy,'food',520);
 }
 for(let i=0;i<Math.floor(size*1.1);i++){const x=3+rng()*(size-6),y=3+rng()*(size-6);if(sp.some(p=>rtD(p,{x,y})<7))continue;
  const type=['wood','metal','fuel','food'][i%4];add(x,y,type,Math.round(450+rng()*550))}
 for(let k=0;k<3;k++){let x=Math.floor(size*(.29+.21*k)), y=Math.floor(size/2+(k%2?-5:5));
  if(preset==='islands'){x=Math.floor(size/2+(k-1)*3);y=Math.floor(size/2+(k%2?3:-3))}
  let c=terrain[y*size+x];if(c.type==='water'||c.type==='rock'){
   const ar=terrain.map((t,i)=>({t,i})).filter(q=>q.t.type==='grass'&&Math.hypot(q.i%size-x,Math.floor(q.i/size)-y)<9).sort((a,b)=>Math.hypot(a.i%size-x,Math.floor(a.i/size)-y)-Math.hypot(b.i%size-x,Math.floor(b.i/size)-y));if(ar.length){x=ar[0].i%size;y=Math.floor(ar[0].i/size);c=ar[0].t}
  }
  if(c.type!=='water'){c.type='grass';points.push({id:'p'+k,x:x+.5,y:y+.5,owner:0,capture:0,claim:0})}
 }
 return {seed,preset,size,terrain,nodes,points,sp}
}
export function rtFresh(opts={},now=Date.now()){
 const map=rtMap(Number(opts.seed)>>>0||Math.floor(now%4294967295),opts.preset,Number(opts.size));
 return {...map,region:1,mode:opts.mode==='2v2'?'2v2':'free',players:[],units:[],buildings:[],clock:0,last:now,next:1,hold:{},winner:0,events:[],shots:[],requests:[],explored:{},seen:{},visionTick:-1}
}
function rtLog(s,t){s.events.unshift({at:s.clock,text:t});s.events=s.events.slice(0,12)}
function rtNewBuilding(s,pid,type,x,y,progress=1){
 const b={id:'b'+s.next++,pid,type,x,y,hp:Math.max(1,R_BUILD[type].hp*progress),progress,queue:[],rally:null};s.buildings.push(b);return b
}
function rtSpawn(s,pid,type,x,y){
 const u={id:'u'+s.next++,pid,type,x,y,hp:R_UNIT[type].hp,path:[],goal:null,order:null,buildQueue:[],cargo:0,kind:null,cd:0,yaw:0};s.units.push(u);return u
}
export function rtAddPlayer(s,name,{bot=false,country,level='normal'}={}){
 if(s.players.length>=4||s.winner)throw Error('Нет свободных мест');
 const id=s.players.length+1,team=s.mode==='2v2'?(id<=2?1:3):id,slot=s.sp[id-1];
 country=R_COUNTRIES.includes(country)?country:R_COUNTRIES[id-1];
 const p={id,name:String(name||country).trim().slice(0,26)||country,country,bot,team,level,stock:{food:290,wood:320,metal:270,fuel:180,cash:100},ai:0};
 s.players.push(p);const {x,y}=slot,dx=x<s.size/2?1:-1,dy=y<s.size/2?1:-1;
 rtNewBuilding(s,id,'hq',x,y);rtNewBuilding(s,id,'house',x-dx*2,y+dy*2);rtNewBuilding(s,id,'barracks',x+dx*2,y-dy*2);
 for(let i=0;i<5;i++)rtSpawn(s,id,'worker',x+dx*(1.2+(i%3)*.58),y+dy*(1.0+Math.floor(i/3)*.6));
 rtSpawn(s,id,'scout',x+dx*3.2,y+dy*.5);for(let i=0;i<3;i++)rtSpawn(s,id,'inf',x-dx*(1.2+i*.55),y-dy*1.25);
 s.explored[id]=[];s.seen[id]=[];rtVision(s,true);rtLog(s,p.name+' · '+country+' вошёл в регион');return id
}
function rtCost(p,cost){return Object.entries(cost).every(([k,v])=>p.stock[k]>=v)}
function rtPay(p,cost){if(!rtCost(p,cost))throw Error('Недостаточно ресурсов');for(const [k,v] of Object.entries(cost))p.stock[k]-=v}
export function rtPop(s,pid){return {used:s.units.filter(u=>u.pid===pid&&u.hp>0).length+s.buildings.filter(b=>b.pid===pid&&b.hp>0).reduce((a,b)=>a+b.queue.length,0),cap:Math.min(90,s.buildings.filter(b=>b.pid===pid&&rtReady(b)).reduce((a,b)=>a+(R_BUILD[b.type].cap||0),0))}}
function rtSolid(s,x,y,water=false){
 const c=rtCell(s,x,y);if(!c)return true;
 const b=s.buildings.find(b=>b.hp>0&&Math.floor(b.x)===Math.floor(x)&&Math.floor(b.y)===Math.floor(y));
 if(water)return c.type!=='water'||!!(b&&b.type!=='port');
 if(c.type==='water'&&!(b?.type==='bridge'&&rtReady(b)))return true;
 if(c.type==='rock'||c.type==='forest')return true;
 return !!(b&&b.type!=='bridge')
}
const rtSteps=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.415],[-1,1,1.415],[1,-1,1.415],[-1,-1,1.415]];
export function rtPath(s,from,to,water=false){
 const sx=rtClamp(Math.floor(from.x),0,s.size-1),sy=rtClamp(Math.floor(from.y),0,s.size-1),ex=rtClamp(Math.floor(to.x),0,s.size-1),ey=rtClamp(Math.floor(to.y),0,s.size-1);
 const start=rtIdx(s,sx,sy),end=rtIdx(s,ex,ey),n=s.size*s.size,dist=new Float32Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1),closed=new Uint8Array(n);
 const solid=new Uint8Array(n);for(let i=0;i<n;i++){const c=s.terrain[i];solid[i]=water?+(c.type!=='water'): +(c.type==='water'||c.type==='rock'||c.type==='forest')}
 for(const b of s.buildings){if(b.hp<=0)continue;const i=rtIdx(s,Math.floor(b.x),Math.floor(b.y));if(b.type==='bridge'){if(!water&&rtReady(b))solid[i]=0;else if(water)solid[i]=1}else if(!water||b.type!=='port')solid[i]=1}
 const heuristic=i=>Math.hypot(i%s.size-ex,Math.floor(i/s.size)-ey),open=[{i:start,f:heuristic(start)}];let best=start,bestH=heuristic(start),vis=0;
 dist[start]=0;
 while(open.length&&vis++<n*2){
  let k=0;for(let j=1;j<open.length;j++)if(open[j].f<open[k].f)k=j;const i=open[k].i;open[k]=open.at(-1);open.pop();
  if(closed[i])continue;closed[i]=1;const h=heuristic(i);if(h<bestH){best=i;bestH=h}if(i===end)break;
  const x=i%s.size,y=Math.floor(i/s.size);
  for(const [dx,dy,cost] of rtSteps){const X=x+dx,Y=y+dy;if(!rtInside(s,X,Y))continue;const j=rtIdx(s,X,Y);if(solid[j]||closed[j])continue;if(dx&&dy&&(solid[rtIdx(s,X,y)]||solid[rtIdx(s,x,Y)]))continue;
   const g=dist[i]+cost*(s.terrain[j].type==='road'?.78:1);if(g>=dist[j])continue;dist[j]=g;prev[j]=i;open.push({i:j,f:g+heuristic(j)*.77})}
 }
 const path=[];for(let i=best;i!==start&&i>=0;i=prev[i])path.push({x:i%s.size+.5,y:Math.floor(i/s.size)+.5});path.reverse();
 if(best===end&&!solid[end]){const p={x:rtClamp(to.x,ex+.13,ex+.87),y:rtClamp(to.y,ey+.13,ey+.87)};if(path.length)path[path.length-1]=p;else if(rtD(from,p)>.05)path.push(p)}
 return path
}
function rtTarget(s,u,p){u.goal={x:p.x,y:p.y};u.path=rtPath(s,u,p,!!R_UNIT[u.type].water);u.repath=s.clock+1.5}
function rtWalk(s,u,dt){
 if(!u.path.length)return;
 let distance=R_UNIT[u.type].speed*dt*(rtCell(s,u.x,u.y)?.type==='road'?1.25:1);
 while(distance>0&&u.path.length){const p=u.path[0];if(rtSolid(s,p.x,p.y,!!R_UNIT[u.type].water)){u.path=[];if(u.goal)rtTarget(s,u,u.goal);break}
  const d=rtD(u,p);if(d<.00001){u.path.shift();continue}const step=Math.min(d,distance);u.yaw=Math.atan2(p.y-u.y,p.x-u.x);u.x+=(p.x-u.x)*step/d;u.y+=(p.y-u.y)*step/d;distance-=step;if(step===d)u.path.shift()}
}
function rtMoveNear(s,u,target,range=1.35){
 if(rtD(u,target)<=range){u.path=[];return true}
 if((!u.path.length||!u.goal||rtD(u.goal,target)>.85)&&s.clock>=(u.repath||0)){rtTarget(s,u,target)}
 return false
}
function rtDrop(s,u){return s.buildings.filter(b=>b.pid===u.pid&&rtReady(b)&&(b.type==='hq'||R_BUILD[b.type].drop)).sort((a,b)=>rtD(u,a)-rtD(u,b))[0]}
function rtVisible(s,pid,obj){const idx=rtIdx(s,Math.floor(obj.x),Math.floor(obj.y));return (s.seen[pid]||[]).includes(idx)}
export function rtCanBuild(s,pid,type,x,y){
 const spec=R_BUILD[type],c=rtCell(s,x,y);if(!spec||!c||!rtVisible(s,pid,{x,y}))return false;
 if(type==='bridge'&&c.type!=='water')return false;
 if(type==='port'&&(c.type!=='grass'&&c.type!=='road'&&c.type!=='ford'||![[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dy])=>rtCell(s,x+dx,y+dy)?.type==='water')))return false;
 if(type!=='bridge'&&type!=='port'&&['water','rock','forest'].includes(c.type))return false;
 if(s.nodes.some(n=>n.amount>0&&rtD(n,{x,y})<.75)||s.points.some(p=>rtD(p,{x,y})<.75))return false;
 if(s.buildings.some(b=>b.hp>0&&rtD(b,{x,y})<.95)||s.units.some(u=>u.hp>0&&!u.aboard&&rtD(u,{x,y})<.35))return false;
 return s.buildings.filter(b=>b.pid===pid&&b.hp>0).length<130
}
function rtIds(s,pid,ids){if(!Array.isArray(ids)||!ids.length||ids.length>90)throw Error('Выберите отряды');const picked=s.units.filter(u=>ids.includes(u.id)&&u.hp>0&&!u.aboard&&u.pid===pid);if(!picked.length)throw Error('Выберите свои подразделения');return picked}
function rtPoint(s,c){if(!Number.isFinite(c.x)||!Number.isFinite(c.y)||!rtInside(s,c.x,c.y))throw Error('Точка вне карты');return {x:c.x,y:c.y}}
// Build orders are stored on each worker, not on the client. Old saves without
// buildQueue are migrated lazily. The sites are reserved and paid for at placement.
export const R_BUILD_QUEUE_LIMIT=16;
function rtPendingBuild(s,u,id){return s.buildings.find(b=>b.id===id&&b.pid===u.pid&&b.hp>0&&b.progress<1)}
function rtBuildQueue(s,u){const old=Array.isArray(u.buildQueue)?u.buildQueue:[];u.buildQueue=[...new Set(old)].filter(id=>id!==u.order?.id&&rtPendingBuild(s,u,id));return u.buildQueue}
function rtClearBuild(u){u.buildQueue=[]}
function rtNextBuild(s,u){const queue=rtBuildQueue(s,u);let b;while(queue.length&&!b)b=rtPendingBuild(s,u,queue.shift());u.order=null;u.path=[];u.goal=null;if(b){u.order={type:'build',id:b.id};rtTarget(s,u,b)}return b}
function rtAssignBuild(s,u,b,enqueue=false){
 if(!enqueue){rtClearBuild(u);u.order={type:'build',id:b.id};rtTarget(s,u,b);return}
 let current=u.order?.type==='build'&&rtPendingBuild(s,u,u.order.id);
 if(!current){if(u.order?.type==='build')current=rtNextBuild(s,u);else rtClearBuild(u)}
 if(current){if(current.id!==b.id&&!rtBuildQueue(s,u).includes(b.id))u.buildQueue.push(b.id)}
 else{u.order={type:'build',id:b.id};rtTarget(s,u,b)}
}
export function rtCommand(s,pid,c){
 const p=rtPlayer(s,pid);if(!p||s.winner)throw Error('Матч завершён');
 if(!c||typeof c.type!=='string')throw Error('Нет команды');
 if(c.type==='build'){
  const pt=rtPoint(s,c),x=Math.floor(pt.x)+.5,y=Math.floor(pt.y)+.5;
  const u=rtIds(s,pid,c.ids).filter(u=>u.type==='worker'||u.type==='eng');
  if(!u.length)throw Error('Нужен рабочий или инженер');
  if(!rtCanBuild(s,pid,c.kind,x,y))throw Error('Здесь нельзя строить');
  if(c.enqueue===true&&u.some(a=>rtBuildQueue(s,a).length>=R_BUILD_QUEUE_LIMIT))throw Error('Очередь строительства заполнена');
  rtPay(p,R_BUILD[c.kind].cost);const b=rtNewBuilding(s,pid,c.kind,x,y,0);
  for(const a of u)rtAssignBuild(s,a,b,c.enqueue===true);return
 }
 if(c.type==='train'||c.type==='rally'){
  const b=s.buildings.find(b=>b.id===c.id&&b.pid===pid&&rtReady(b));if(!b||!R_BUILD[b.type].train)throw Error('Выберите производственное здание');
  if(c.type==='rally'){b.rally=rtPoint(s,c);return}
  if(!R_BUILD[b.type].train.includes(c.kind)||b.queue.length>=5)throw Error('Нельзя обучить здесь');
  const pop=rtPop(s,pid);if(pop.used>=pop.cap)throw Error('Постройте жилые здания');
  rtPay(p,R_UNIT[c.kind].cost);b.queue.push({kind:c.kind,left:R_UNIT[c.kind].time});return
 }
 if(c.type==='ally'){
  const q=rtPlayer(s,c.pid);if(!q||q.id===pid||s.mode==='2v2')throw Error('Союзы фиксированы в 2 на 2');
  if(q.team===p.team)return;
  const request=s.requests.find(r=>r.from===q.id&&r.to===pid);
  if(q.bot||request){const old=q.team;for(const t of s.players)if(t.team===old)t.team=p.team;s.requests=s.requests.filter(r=>!(r.from===q.id&&r.to===pid));rtLog(s,p.name+' и '+q.name+' заключили союз')}
  else if(!s.requests.some(r=>r.from===pid&&r.to===q.id))s.requests.push({from:pid,to:q.id});
  return
 }
 if(c.type==='exchange'){const b=s.buildings.find(b=>b.id===c.id&&b.pid===pid&&rtReady(b)&&b.type==='market');if(!b||!['food','wood','metal','fuel'].includes(c.kind))throw Error('Выберите собственный терминал');rtPay(p,{cash:40});p.stock[c.kind]+=70;return}
 if(c.type==='bot'){if(pid!==1)throw Error('Только хозяин комнаты');return rtAddPlayer(s,'Бот '+(s.players.length+1),{bot:true,level:c.level})}
 if(c.type==='stop'){for(const u of rtIds(s,pid,c.ids)){rtClearBuild(u);u.order=null;u.path=[];u.goal=null}return}
 if(c.type==='clearbuildqueue'){for(const u of rtIds(s,pid,c.ids))rtClearBuild(u);return}
 const units=rtIds(s,pid,c.ids);
 if(c.type==='move'||c.type==='attackmove'||c.type==='unload'){
  const pt=rtPoint(s,c);
  for(const [i,u] of units.entries()){const dx=(i%5-2)*.42,dy=(Math.floor(i/5)-Math.floor(units.length/10))*.42;
   const dest=units.length===1?pt:{x:rtClamp(pt.x+dx,.15,s.size-.15),y:rtClamp(pt.y+dy,.15,s.size-.15)};
   if(c.type==='unload'&&u.type!=='transport')continue;
   rtClearBuild(u);u.order={type:c.type,...dest};rtTarget(s,u,dest)}return
 }
 const target=s.units.find(u=>u.id===c.id&&u.hp>0&&!u.aboard)||s.buildings.find(b=>b.id===c.id&&b.hp>0)||s.nodes.find(n=>n.id===c.id&&n.amount>0);
 if(!target||!rtVisible(s,pid,target))throw Error('Цель не обнаружена');
 if(c.type==='buildwork'&&c.enqueue===true&&units.some(u=>['worker','eng'].includes(u.type)&&u.order?.id!==target.id&&!rtBuildQueue(s,u).includes(target.id)&&u.buildQueue.length>=R_BUILD_QUEUE_LIMIT))throw Error('Очередь строительства заполнена');
 for(const u of units){
  if(c.type==='gather'&&u.type==='worker'&&target.id.startsWith('r')){rtClearBuild(u);u.order={type:'gather',id:target.id};rtTarget(s,u,target)}
  else if(c.type==='repair'&&u.type==='eng'&&target.pid&&rtAllied(s,pid,target.pid)&&target.id!==u.id){rtClearBuild(u);u.order={type:'repair',id:target.id};rtTarget(s,u,target)}
  else if(c.type==='attack'&&R_UNIT[u.type].damage&&target.pid&&!rtAllied(s,pid,target.pid)){rtClearBuild(u);u.order={type:'attack',id:target.id};rtTarget(s,u,target)}
  else if(c.type==='trade'&&u.type==='trader'&&target.type==='market'&&rtAllied(s,pid,target.pid)&&target.pid!==pid){rtClearBuild(u);u.order={type:'trade',id:target.id,back:false};rtTarget(s,u,target)}
  else if(c.type==='board'&&target.type==='transport'&&target.pid===pid&&!R_UNIT[u.type].water){rtClearBuild(u);u.order={type:'board',id:target.id};rtTarget(s,u,target)}
  else if(c.type==='buildwork'&&(u.type==='worker'||u.type==='eng')&&target.pid===pid&&target.progress<1)rtAssignBuild(s,u,target,c.enqueue===true)
 }
}
function rtStrike(s,u,target,damage,range,dt){
 if(!rtAllied(s,u.pid,target.pid)&&rtD(u,target)<=range+.05&&u.cd<=0){
  const h=rtCell(s,u.x,u.y)?.h||0,th=rtCell(s,target.x,target.y)?.h||0;
  target.hp=Math.max(0,target.hp-damage*(h+.4<th?.85:1));u.cd=u.type==='tank'?1.15:.72;u.aim=target.id;
  s.shots.push({x:u.x,y:u.y,tx:target.x,ty:target.y,at:s.clock,pid:u.pid,type:u.type});return true
 }return false
}
function rtAI(s,p){
 if(s.clock<p.ai)return;p.ai=s.clock+(p.level==='hard'?1.6:p.level==='easy'?4:2.6);
 const us=s.units.filter(u=>u.pid===p.id&&u.hp>0),bs=s.buildings.filter(b=>b.pid===p.id&&b.hp>0),hq=bs.find(b=>b.type==='hq');
 if(!hq)return;
 const attempt=c=>{try{rtCommand(s,p.id,c)}catch{}};
 const workers=us.filter(u=>u.type==='worker'),war=us.filter(u=>R_UNIT[u.type].damage),enemy=s.players.filter(q=>!rtAllied(s,p.id,q.id));
 const free=workers.filter(u=>!u.order||u.order.type==='move'||u.order.type==='gather'&&!s.nodes.some(n=>n.id===u.order.id&&n.amount>0));
 for(const [i,u] of free.entries()){
  const kind=['wood','metal','food','fuel'][i%4],n=s.nodes.filter(n=>n.amount>0&&n.type===kind&&rtVisible(s,p.id,n)).sort((a,b)=>rtD(u,a)-rtD(u,b))[0];if(n)attempt({type:'gather',ids:[u.id],id:n.id})
 }
 const build=kind=>{const w=workers.find(u=>u.order?.type!=='build');if(!w||!rtCost(p,R_BUILD[kind].cost))return;
  for(let d=2;d<7;d++)for(let j=0;j<12;j++){const x=Math.floor(hq.x+Math.cos(j*6.28/12)*d)+.5,y=Math.floor(hq.y+Math.sin(j*6.28/12)*d)+.5;if(rtCanBuild(s,p.id,kind,x,y)){attempt({type:'build',kind,x,y,ids:[w.id]});return}}
 };
 const pop=rtPop(s,p.id);if(pop.cap-pop.used<3&&!bs.some(b=>b.type==='house'&&!rtReady(b)))build('house');
 if(workers.length<7)attempt({type:'train',id:hq.id,kind:'worker'});
 if(s.clock>30&&!bs.some(b=>b.type==='factory'))build('factory');
 if(s.clock>28&&!bs.some(b=>b.type==='tower'))build('tower');
 if(s.clock>38&&!bs.some(b=>b.type==='market'))build('market');
 if(s.preset==='islands'&&s.clock>25&&!bs.some(b=>b.type==='port')){const w=workers.find(u=>u.order?.type!=='build');if(w){let cells=(s.seen[p.id]||[]).map(i=>({x:i%s.size+.5,y:Math.floor(i/s.size)+.5})).filter(q=>rtCanBuild(s,p.id,'port',q.x,q.y)).sort((a,b)=>rtD(a,hq)-rtD(b,hq));if(cells.length)attempt({type:'build',kind:'port',ids:[w.id],...cells[0]})}}
 for(const b of bs.filter(rtReady)){if(b.queue.length>=1)continue;if(b.type==='barracks'){if(s.clock>25&&us.filter(u=>u.type==='eng').length<2)attempt({type:'train',id:b.id,kind:'eng'});else if(war.filter(u=>u.type==='inf').length<12)attempt({type:'train',id:b.id,kind:'inf'})}if(b.type==='factory'&&war.filter(u=>u.type==='tank').length<5)attempt({type:'train',id:b.id,kind:'tank'});if(b.type==='port'&&war.filter(u=>u.type==='boat').length<4)attempt({type:'train',id:b.id,kind:'boat'});if(b.type==='market'&&us.filter(u=>u.type==='trader').length<1)attempt({type:'train',id:b.id,kind:'trader'})}
 const threat=s.units.filter(u=>u.hp>0&&!rtAllied(s,p.id,u.pid)&&rtD(u,hq)<10&&rtVisible(s,p.id,u)).sort((a,b)=>rtD(a,hq)-rtD(b,hq))[0];
 const point=s.points.filter(q=>!rtAllied(s,p.id,q.owner)).sort((a,b)=>rtD(a,hq)-rtD(b,hq))[0];
 const target=threat||point||(enemy.length?s.sp[enemy[0].id-1]:null);
 if(target&&(threat||s.clock>24&&war.length>=4))for(const [i,u] of war.entries())if(!u.order||u.order.type==='attackmove'&&!u.path.length||threat&&rtD(u,target)>4){
  const x=rtClamp(target.x+(i%3-.8)*.45,.2,s.size-.2),y=rtClamp(target.y+(Math.floor(i/3)%3-.8)*.45,.2,s.size-.2);attempt({type:'attackmove',ids:[u.id],x,y})
 }
 for(const u of us.filter(u=>u.type==='trader'&&!u.order)){const t=s.buildings.find(b=>b.type==='market'&&b.pid!==p.id&&rtAllied(s,p.id,b.pid)&&rtReady(b));if(t)attempt({type:'trade',ids:[u.id],id:t.id})}
 for(const u of us.filter(u=>u.type==='eng')){const t=us.find(v=>v.type==='tank'&&v.hp<R_UNIT.tank.hp*.8&&rtD(u,v)<10);if(t)attempt({type:'repair',ids:[u.id],id:t.id})}
}
export function rtVision(s,force=false){
 if(!force&&s.clock-s.visionTick<.75)return;s.visionTick=s.clock;
 for(const p of s.players){
  const seen=new Set(),known=new Set(s.explored[p.id]||[]);
  const sources=[...s.units.filter(u=>u.hp>0&&!u.aboard&&rtAllied(s,p.id,u.pid)).map(u=>({...u,sight:R_UNIT[u.type].sight})),...s.buildings.filter(b=>rtReady(b)&&rtAllied(s,p.id,b.pid)).map(b=>({...b,sight:b.type==='tower'?8:5.7}))];
  for(const v of sources){
   const c=rtCell(s,v.x,v.y),r=v.sight+(c?.h||0)*.45;
   for(let y=Math.max(0,Math.floor(v.y-r));y<Math.min(s.size,Math.ceil(v.y+r));y++)for(let x=Math.max(0,Math.floor(v.x-r));x<Math.min(s.size,Math.ceil(v.x+r));x++){
    const d=Math.hypot(x+.5-v.x,y+.5-v.y);if(d>r)continue;
    if(d>2.4&&s.terrain[rtIdx(s,x,y)].type==='forest'&&v.type!=='scout'&&v.type!=='tower')continue;
    const id=rtIdx(s,x,y);seen.add(id);known.add(id)
   }
  }
  s.seen[p.id]=[...seen];s.explored[p.id]=[...known]
 }
}
function rtStep(s,dt){
 if(s.winner)return;s.clock+=dt;
 const units=s.units.filter(u=>u.hp>0),buildings=s.buildings.filter(b=>b.hp>0),targets=new Map([...units,...buildings,...s.nodes].map(o=>[o.id,o]));
 rtVision(s);for(const p of s.players.filter(p=>p.bot))rtAI(s,p);
 for(const b of buildings){
  if(!rtReady(b))continue;b.cd=Math.max(0,(b.cd||0)-dt);
  if(b.queue.length){const q=b.queue[0];q.left-=dt;if(q.left<=0){
   const water=!!R_UNIT[q.kind].water;
   let dst=null;for(const [dx,dy] of rtSteps){const x=b.x+dx,y=b.y+dy;if(!rtSolid(s,x,y,water)){dst={x,y};break}}
   if(dst){const u=rtSpawn(s,b.pid,q.kind,dst.x,dst.y);b.queue.shift();if(b.rally){u.order={type:'move',...b.rally};rtTarget(s,u,b.rally)}}
   else q.left=0
  }}
  if(R_BUILD[b.type].damage){const t=units.find(u=>!u.aboard&&u.hp>0&&!rtAllied(s,b.pid,u.pid)&&rtD(b,u)<=R_BUILD[b.type].range&&rtVisible(s,b.pid,u));if(t)rtStrike(s,b,t,R_BUILD[b.type].damage,R_BUILD[b.type].range,dt)}
  if(b.type==='farm')rtPlayer(s,b.pid).stock.food+=dt*1.1;
  if(b.type==='refinery')rtPlayer(s,b.pid).stock.fuel+=dt*.8;
 }
 for(const u of units){
  if(u.hp<=0)continue;if(u.aboard){const boat=targets.get(u.aboard);if(boat?.hp>0){u.x=boat.x;u.y=boat.y}else u.hp=0;continue}
  const spec=R_UNIT[u.type],p=rtPlayer(s,u.pid);u.cd=Math.max(0,u.cd-dt);u.aim=null;
  const order=u.order,t=order&&targets.get(order.id);let active=false;
  if(order?.type==='gather'){
   const node=t;if(!node||node.amount<=0&&u.cargo<=0){u.order=null;u.path=[]}
   else if(u.cargo>=20||node.amount<=0){const drop=rtDrop(s,u);if(drop&&rtMoveNear(s,u,drop,1.5)){if(u.kind)p.stock[u.kind]+=u.cargo;u.cargo=0;u.kind=null;u.repath=0;rtTarget(s,u,node)}}
   else if(rtMoveNear(s,u,node,1.6)){const earned=Math.min(node.amount,dt*5,20-u.cargo);if(u.kind&&u.kind!==node.type){u.cargo=0}u.kind=node.type;u.cargo+=earned;node.amount-=earned}
  }else if(order?.type==='build'){
   if(!t||t.hp<=0||t.progress>=1){rtNextBuild(s,u)}
   else if(rtMoveNear(s,u,t,1.65)){const d=Math.min(1-t.progress,dt/R_BUILD[t.type].time*(u.type==='eng'?1.3:1));t.progress+=d;t.hp=Math.min(R_BUILD[t.type].hp,t.hp+d*R_BUILD[t.type].hp);if(t.progress>=.99999){t.progress=1;rtLog(s,p.name+': '+R_BUILD[t.type].name+' готово');rtNextBuild(s,u)}}
  }else if(order?.type==='repair'){
   const max=R_UNIT[t?.type]?.hp||R_BUILD[t?.type]?.hp||0;
   if(!t||t.hp<=0||t.hp>=max){u.order=null;u.path=[]}
   else if(rtMoveNear(s,u,t,1.6)&&p.stock.metal>=dt){p.stock.metal-=dt;t.hp=Math.min(max,t.hp+dt*13)}
  }else if(order?.type==='trade'){
   const home=buildings.filter(b=>b.pid===u.pid&&rtReady(b)&&['market','hq'].includes(b.type)).sort((a,b)=>rtD(a,u)-rtD(b,u))[0],dest=order.back?home:t;
   if(!dest||!t||t.hp<=0){u.order=null;u.path=[]}else if(rtMoveNear(s,u,dest,1.6)){if(order.back)p.stock.cash+=Math.max(15,Math.round(rtD(t,home)*2.1));order.back=!order.back;rtTarget(s,u,order.back?home:t)}
  }else if(order?.type==='board'){
   if(!t||t.hp<=0){u.order=null;u.path=[]}else if(rtMoveNear(s,u,t,1.65)&&units.filter(v=>v.aboard===t.id).length<8){u.aboard=t.id;u.path=[];u.order=null}
  }else if(order?.type==='unload'){
   if(rtD(u,order)<2||!u.path.length){let count=0;for(const v of units.filter(v=>v.aboard===u.id)){for(let i=0;i<12;i++){const x=Math.floor(u.x+Math.cos(i*.52)*1.85)+.5,y=Math.floor(u.y+Math.sin(i*.52)*1.85)+.5;if(!rtSolid(s,x,y,false)){v.aboard=null;v.x=x+(count%3)*.1;v.y=y;count++;break}}}u.order=null}
  }
  if(spec.damage){
   let enemy=order?.type==='attack'&&t&&t.hp>0&&!rtAllied(s,u.pid,t.pid)&&rtVisible(s,u.pid,t)?t:null;
   if(order?.type==='attack'&&!enemy){u.order=null;u.path=[]}
   if(enemy){if(rtMoveNear(s,u,enemy,spec.range*.96)){active=true;rtStrike(s,u,enemy,spec.damage,spec.range,dt)}}
   else if(!order||order.type==='attackmove'){
    const foe=[...units,...buildings].filter(v=>v.hp>0&&!v.aboard&&!rtAllied(s,u.pid,v.pid)&&rtD(u,v)<=spec.range&&rtVisible(s,u.pid,v)).sort((a,b)=>rtD(u,a)-rtD(u,b))[0];
    if(foe){active=true;rtStrike(s,u,foe,spec.damage,spec.range,dt)}
   }
  }
  if(!active)rtWalk(s,u,dt);
  if(u.order?.type==='move'&&!u.path.length){u.order=null;u.goal=null}
 }
 for(const n of s.nodes)if(n.type==='wood'&&n.amount<=0){const c=rtCell(s,n.x,n.y);if(c?.type==='forest')c.type='grass'}
 for(const point of s.points){
  const teams=new Set(units.filter(u=>u.hp>0&&!u.aboard&&R_UNIT[u.type].damage&&rtD(u,point)<2.1).map(u=>rtPlayer(s,u.pid).team));
  if(teams.size===1){const team=[...teams][0];if(point.claim!==team){point.claim=team;point.capture=0}point.capture=Math.min(1,point.capture+dt/8);if(point.capture>=1)point.owner=s.players.find(p=>p.team===team).id}
  else if(!teams.size)point.capture=Math.max(0,point.capture-dt*.12)
 }
 const teams=[...new Set(s.players.map(p=>p.team))];for(const team of teams){
  if(s.points.length>=2&&s.points.filter(q=>q.owner&&rtPlayer(s,q.owner).team===team).length>=2&&teams.length>=2){s.hold[team]=(s.hold[team]||0)+dt;if(s.hold[team]>=45){s.winner=team;rtLog(s,'Победа: контроль стратегических объектов')}}
  else s.hold[team]=0
 }
 if(teams.length>=2&&s.clock>30){const alive=teams.filter(team=>s.buildings.some(b=>b.hp>0&&b.type==='hq'&&rtPlayer(s,b.pid).team===team)||s.units.some(u=>u.hp>0&&rtPlayer(s,u.pid).team===team&&u.type==='worker'));if(alive.length===1){s.winner=alive[0];rtLog(s,'Победа: последняя действующая команда')}}
 s.units=s.units.filter(u=>u.hp>0);s.buildings=s.buildings.filter(b=>b.hp>0);s.shots=s.shots.filter(a=>s.clock-a.at<.8).slice(-120)
}
export function rtAdvance(s,dt){let d=Math.min(15,Math.max(0,dt));while(d>1e-6){const k=Math.min(.25,d);rtStep(s,k);d-=k}return s}
export function rtTick(s,now=Date.now()){const delta=Math.max(0,(now-s.last)/1000);if(delta<.25)return false;rtAdvance(s,delta);s.last=now;return true}
export function rtSnapshot(s,pid){
 rtVision(s,true);const seen=new Set(s.seen[pid]),known=new Set(s.explored[pid]),vis=o=>seen.has(rtIdx(s,Math.floor(o.x),Math.floor(o.y)))||o.pid&&rtAllied(s,pid,o.pid);
 const clean=o=>{const {path,repath,cd,buildQueue,...rest}=o;return o.pid===pid&&Array.isArray(buildQueue)?{...rest,buildQueue:buildQueue.filter(id=>rtPendingBuild(s,o,id))}:rest};
 return {region:1,preset:s.preset,seed:s.seed,size:s.size,mode:s.mode,clock:s.clock,winner:s.winner,hold:s.hold,
 terrain:s.terrain,points:s.points,nodes:s.nodes.filter(n=>known.has(rtIdx(s,Math.floor(n.x),Math.floor(n.y)))),
 players:s.players.map(p=>({...p,stock:rtAllied(s,pid,p.id)?p.stock:null})),units:s.units.filter(o=>!o.aboard&&vis(o)).map(clean),
 buildings:s.buildings.filter(vis).map(clean),seen:[...seen],explored:[...known],events:s.events.filter(e=>e.text.startsWith(rtPlayer(s,pid).name+':')||e.text.startsWith('Победа')||e.text.includes('союз')),shots:s.shots.filter(o=>vis(o)&&vis({x:o.tx,y:o.ty})),requests:s.requests.filter(r=>r.to===pid||r.from===pid)}
}

