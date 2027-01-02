import {R_COUNTRIES,R_MAPS,R_RES,R_UNIT,R_BUILD,R_BUILD_QUEUE_LIMIT,rtFresh,rtAddPlayer,rtAdvance,rtCommand,rtSnapshot,rtCanBuild,rtAllied,rtPop} from './core.mjs?v=29';
import {RegionRenderer,terrainHeight,palette} from './render.mjs?v=30';
const $=id=>document.getElementById(id),canvas=$('overlay'),mini=$('minimap');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={food:'✚',wood:'♠',metal:'◆',fuel:'◉',cash:'¤',pop:'♟',worker:'⛏',inf:'♟',scout:'▰',tank:'▣',eng:'⚒',trader:'▤',boat:'⛴',transport:'▱',hq:'⌂',house:'⌂',depot:'▤',barracks:'▥',factory:'⚙',farm:'♠',refinery:'◉',market:'¤',port:'⚓',tower:'♜',wall:'▦',bridge:'═'};
const terrainColor={grass:'#80965f',road:'#9ca39a',forest:'#446e43',rock:'#b0b2a5',water:'#448a9b',ford:'#a1b7a0'};
let renderer,mode='solo',preset='valley',me=1,local=null,state=null,view=null,room=null,token='',rev=0,session=0,paused=false,busy=false,stopPoll=false,last=performance.now(),acc=0,uiTime=0,selection=new Set(),roster=null,selectedBuilding=null,placement=null,commandMode=null,drag=null,pan=null,pointer=null,keys=new Set(),toastTimer=0,saveTimer=0,mapFrame=0;
let queueMode=false,placementEpoch=0,singlePending=false;
let edgePointer=null,edgeKey='',edgeSince=0,miniDrag=null,touchPoints=new Map(),touchGesture=null,touchConsumed=false;
const groupDigits=[1,2,3,4,5,6,7,8,9,0],emptyGroups=()=>Array.from({length:10},()=>[]);
let controlGroups=emptyGroups(),groupStoreKey='',groupMatch='',lastGroupRecall=null;
const store={get:k=>{try{return localStorage.getItem('wd.region.'+k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem('wd.region.'+k,v)}catch{}}};
const key=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
const player=()=>state?.players.find(p=>p.id===me),friendly=id=>state&&rtAllied(state,me,id),getObj=id=>state?.units.find(u=>u.id===id)||state?.buildings.find(b=>b.id===id)||state?.nodes.find(n=>n.id===id);
const ownUnits=()=>state?.units.filter(u=>u.pid===me&&selection.has(u.id)&&!u.aboard)||[];
const unitsIds=()=>ownUnits().map(u=>u.id);
const builders=()=>ownUnits().filter(u=>['worker','eng'].includes(u.type));
const idleBuilders=()=>state?.units.filter(u=>u.pid===me&&u.hp>0&&!u.aboard&&['worker','eng'].includes(u.type)&&!u.order)||[];
const pendingJobs=u=>[...(u.order?.type==='build'?[u.order.id]:[]),...(u.buildQueue||[])].map(getObj).filter(b=>b&&b.progress<1&&b.pid===me);
const stats=()=>({used:state.units.filter(u=>u.pid===me).length+state.buildings.filter(b=>b.pid===me).reduce((a,b)=>a+b.queue.length,0),cap:Math.min(90,state.buildings.filter(b=>b.pid===me&&b.progress===1).reduce((a,b)=>a+(R_BUILD[b.type].cap||0),0))});
const canPay=c=>Object.entries(c||{}).every(([k,n])=>(player()?.stock?.[k]||0)>=n);
const toGame=s=>{for(const u of s.units)u._max=R_UNIT[u.type].hp;for(const b of s.buildings)b._max=R_BUILD[b.type].hp;return s};
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3000)}
// Groups belong to the player and match. They're a local selection shortcut,
// not a game command; saving or recalling them never changes unit orders.
function saveGroups(){if(groupStoreKey)store.set(groupStoreKey,JSON.stringify({match:groupMatch,groups:controlGroups}))}
function initGroups(s,resume){
 groupStoreKey=room?'groups.room.'+room+'.'+me:'groups.solo';
 groupMatch=[s.seed,s.preset,s.size,s.mode,me].join(':');controlGroups=emptyGroups();lastGroupRecall=null;
 if(resume){try{
  const saved=JSON.parse(store.get(groupStoreKey));
  if(saved?.match===groupMatch&&Array.isArray(saved.groups))
   controlGroups=groupDigits.reduce((groups,n)=>{const ids=saved.groups[n];if(Array.isArray(ids))groups[n]=[...new Set(ids.filter(id=>typeof id==='string'&&/^u\d+$/.test(id)))].slice(0,90);return groups},emptyGroups());
 }catch{}}
 saveGroups()
}
function pruneLocalGroups(){
 // The offline simulation knows embarked units as well as destroyed units.
 // Online snapshots hide passengers, so keep their IDs and filter at recall.
 if(!local)return;const live=new Set(local.units.filter(u=>u.pid===me&&u.hp>0).map(u=>u.id));let changed=false;
 for(const n of groupDigits){const prev=controlGroups[n],next=prev.filter(id=>live.has(id));if(next.length!==prev.length){controlGroups[n]=next;changed=true}}
 if(changed)saveGroups()
}
function groupMembers(n){
 const ids=new Set(controlGroups[n]||[]);return state?.units.filter(u=>ids.has(u.id)&&u.pid===me&&u.hp>0&&!u.aboard)||[]
}
function matchesGroup(members,own=ownUnits()){
 return members.length>0&&members.length===own.length&&!selectedBuilding&&members.every(u=>selection.has(u.id))
}
function assignGroup(n,append=false){
 if(!state||!groupDigits.includes(n))return;
 const ids=ownUnits().filter(u=>u.hp>0).map(u=>u.id);
 if(!ids.length){toast('Сначала выделите свои войска или рабочих');return}
 controlGroups[n]=[...new Set([...(append?controlGroups[n]:[]),...ids])].slice(0,90);
 lastGroupRecall=null;saveGroups();panel();
 toast('Группа '+n+' · '+groupMembers(n).length+' отрядов')
}
function focusGroup(members){
 if(!members.length)return;const c=renderer.camera,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);
 const xs=members.map(u=>u.x*cs+u.y*sn),ys=members.map(u=>u.y*cs-u.x*sn);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const top=$('topbar').getBoundingClientRect().bottom,bottom=$('commandbar').getBoundingClientRect().top;
 // Keep zoom for a compact formation, zoom out only when the group wouldn't fit.
 const usableW=Math.max(120,innerWidth-130),usableH=Math.max(100,bottom-top-68);
 c.zoom=clamp(Math.min(c.zoom,usableW/(x1-x0+1.4),usableH/((y1-y0+1.4)*c.tilt)),Math.min(5,fitZoom()),105);
 const x=(x0+x1)/2,y=(y0+y1)/2-((top+bottom)/2-renderer.oy)/(c.zoom*c.tilt);
 c.x=clamp(x*cs-y*sn,0,state.size);c.y=clamp(x*sn+y*cs,0,state.size);clearEdge()
}
function recallGroup(n,append=false){
 if(!state||!groupDigits.includes(n))return;
 const members=groupMembers(n);if(!members.length){lastGroupRecall=null;toast('Группа '+n+' пуста');return}
 const now=performance.now(),focus=!append&&matchesGroup(members)&&lastGroupRecall?.n===n&&now-lastGroupRecall.time<460;
 const ids=members.map(u=>u.id),previous=append?ownUnits().filter(u=>u.hp>0).map(u=>u.id):[];
 roster=null;selectedBuilding=null;placement=null;commandMode=null;queueMode=false;placementEpoch++;
 selection=new Set([...previous,...ids]);canvas.style.cursor='default';
 if(focus)focusGroup(members);
 lastGroupRecall=append?null:{n,time:now};panel()
}
function selectIdleBuilder(){
 const idle=idleBuilders();if(!idle.length){toast('Все рабочие и инженеры заняты');return}
 const current=idle.findIndex(u=>selection.has(u.id)),next=idle[(current+1)%idle.length];
 select(next);lastGroupRecall=null;focusGroup([next]);
}
function filterSelectedType(kind){
 const chosen=ownUnits().filter(u=>u.type===kind&&u.hp>0);if(!chosen.length)return;
 selection=new Set(chosen.map(u=>u.id));selectedBuilding=null;roster=null;placement=null;commandMode=null;queueMode=false;placementEpoch++;lastGroupRecall=null;canvas.style.cursor='default';panel();
}
function setMap(which){preset=which;document.querySelectorAll('[data-map]').forEach(b=>b.classList.toggle('on',b.dataset.map===which));if(!state)previewMap()}
function modePick(v){mode=v;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===v));$('codefield').hidden=v!=='join';$('mapsettings').hidden=v==='join';$('code').required=v==='join';$('onlinepairs').hidden=v!=='online';$('bots').disabled=v==='pairs'||v==='online'&&$('teamMode').value==='2v2';if(v==='pairs')$('bots').value=3;if(v==='solo'&&$('bots').value==='0')$('bots').value=3;
 $('launch').textContent=v==='join'?'Войти в комнату':v==='online'?'Создать комнату':v==='pairs'?'Начать 2 на 2':'Начать сражение';$('setupmsg').textContent='';
 $('resume').hidden=!(v==='join'||v==='online'?store.get('lastRoom'):store.get('solo'))}
function previewMap(){
 const s=rtFresh({seed:59247,preset,size:Number($('mapsize').value)},1);
 rtAddPlayer(s,'Украина',{country:'Украина'});rtAddPlayer(s,'Союз',{country:'Европейский союз'});rtAddPlayer(s,'США',{country:'США'});
 view=toGame({...s,seen:[],explored:[]});renderer.camera.x=s.size*.34;renderer.camera.y=s.size*.38;renderer.camera.zoom=clamp(Math.min(innerWidth,innerHeight)/25,24,48);renderer.camera.yaw=-.45;renderer.map(view,true)
}
function home(){const hq=state?.buildings.find(b=>b.pid===me&&b.type==='hq')||state?.units.find(u=>u.pid===me);if(hq){renderer.camera.x=hq.x;renderer.camera.y=hq.y;renderer.camera.zoom=clamp(innerHeight/13.5,32,66)}}
function fitZoom(){const usable=$('commandbar').getBoundingClientRect().top-$('topbar').getBoundingClientRect().bottom;return Math.max(2,Math.min(innerWidth/(state.size*1.5),usable/(state.size*1.05)))}
function fit(){if(!state)return;renderer.camera.x=renderer.camera.y=state.size/2;renderer.camera.zoom=fitZoom()}
function clearEdge(){edgePointer=null;edgeKey='';edgeSince=0}
function resetCameraInput(){clearEdge();pointer=null;drag=null;pan=null;miniDrag=null;touchPoints.clear();touchGesture=null;touchConsumed=false;keys.clear()}
function save(){if(local)store.set('solo',JSON.stringify(local))}
function snap(s){state=toGame(s);view=state;renderer.map(state,false);for(const id of selection)if(!getObj(id))selection.delete(id);if(selectedBuilding&&!getObj(selectedBuilding))selectedBuilding=null;pruneLocalGroups()}
function start(s,{id=1,code=null,resumeGroups=false}={}){me=id;room=code;selection.clear();roster=null;selectedBuilding=null;placement=null;queueMode=false;placementEpoch++;singlePending=false;commandMode=null;paused=false;stopPoll=false;resetCameraInput();initGroups(s,resumeGroups);
 $('lobby').hidden=true;$('game').hidden=false;$('room').hidden=!room;$('room').textContent=room?'Комната '+room:'';$('pause').hidden=!!room;$('pause').textContent='Ⅱ';$('victory').textContent='';
 snap(s);home();updateUI(true);toast('Выберите рабочего и отправьте его за ресурсами');}
function offline(s,resumeGroups=false){local=s;session++;start(rtSnapshot(local,1),{resumeGroups});save()}
const API=location.hostname.endsWith('github.io')?'https://qbmgppgibffqimfaqcrf.supabase.co/functions/v1/wd-region':'/api';
async function rpc(d){const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d),signal:AbortSignal.timeout(12000),cache:'no-store'});let data;try{data=await r.json()}catch{throw Error('Нет ответа сервера')}if(!r.ok||!data.state)throw Error(data.error||'Нет связи с сервером');return data}
function ingest(r){if(r.rev<rev)return;rev=r.rev;snap(r.state);updateUI()}
async function onlineStart(op,resume=false){
 const code=resume?store.get('lastRoom'):$('code').value.toUpperCase().replace(/\s/g,'');
 const country=$('country').value,name=$('nickname').value.trim()||'Командир';
 token=op==='create'?key(32):store.get('key.'+code)||key(32);
 const teamMode=$('teamMode').value,bots=teamMode==='2v2'?3:Number($('bots').value),data=op==='create'?{op,token,country,name,bots,mode:teamMode,preset,size:Number($('mapsize').value),level:$('level').value}:{op,token,code,country,name};
 const r=await rpc(data);local=null;rev=r.rev;session++;store.set('key.'+r.code,token);store.set('lastRoom',r.code);store.set('nick',name);
 history.replaceState(null,'',location.pathname+'#region='+r.code);start(r.state,{id:r.me,code:r.code,resumeGroups:op!=='create'});poll(session)
}
async function poll(id){if(id!==session||stopPoll||!room)return;if(!busy){busy=true;try{const r=await rpc({op:'sync',code:room,token});if(id===session)ingest(r)}catch(e){if(id===session)toast('Сеть: '+e.message)}finally{busy=false}}
 setTimeout(()=>poll(id),document.hidden?4200:950)
}
let queue=Promise.resolve();
function send(c){
 if(!state||state.winner)return Promise.resolve(false);
 if(local){try{rtCommand(local,me,c);snap(rtSnapshot(local,me));updateUI(true);return Promise.resolve(true)}catch(e){toast(e.message);return Promise.resolve(false)}}
 const id=session;const work=async()=>{if(id!==session||!room)return false;while(busy&&id===session)await new Promise(r=>setTimeout(r,50));if(id!==session)return false;busy=true;
  try{const data={op:'act',token,code:room,cmd:c,requestId:key(16)};let result;try{result=await rpc(data)}catch(e){if(e.message.includes('Одновременные'))result=await rpc(data);else throw e}if(id===session)ingest(result);return true}catch(e){toast(e.message);return false}finally{busy=false}};
 queue=queue.then(work,work);return queue
}
// Original illustrated unit and structure portraits. Rendering is purely presentational.
const unitArt=['worker','inf','scout','tank','eng','trader','boat','transport'];
const buildArt=['hq','house','depot','barracks','factory','farm','refinery','market','port','tower','wall','bridge'];
const resourceArt=['food','wood','metal','fuel','cash','pop'];
const hasArt=k=>unitArt.includes(k)||buildArt.includes(k)||resourceArt.includes(k);
function art(k,sym,cls='sym'){
 if(!hasArt(k))return '<span class="'+cls+'" aria-hidden="true">'+(sym||'◆')+'</span>';
 return '<span class="art '+(unitArt.includes(k)?'unit-art':buildArt.includes(k)?'build-art':'resource-art')+'" data-art="'+k+'" aria-hidden="true"></span>';
}
function action(label,sym,act,cost='',disabled=false,active=false){
 const [verb,id]=act.split(':'),kind=['train','build','exchange'].includes(verb)?id:verb==='roster'?(id==='army'?'inf':id):verb==='hq'?'hq':null;
 const short=verb==='build'?({house:'Жил. модуль',factory:'Танк. завод',refinery:'НПЗ',market:'Терминал',tower:'Вышка',wall:'Укрепл.'}[id]||label):verb==='train'?({boat:'Катер',transport:'Транспорт'}[id]||label):label;
 const price=cost&&typeof cost==='object'?Object.entries(cost):null,priceLabel=price?price.map(([k,n])=>R_RES[k]+': '+n).join(', '):cost;
 const missing=price?.filter(([k,n])=>(player()?.stock?.[k]||0)<n)||[],tooltip=label+(priceLabel?' · '+priceLabel:'')+(missing.length?' · Не хватает: '+missing.map(([k,n])=>R_RES[k]+' '+Math.ceil(n-(player()?.stock?.[k]||0))).join(', '):'');
 const priceMarkup=price?'<small class="action-price">'+price.map(([k,n])=>'<span class="price-part'+(missing.some(([m])=>m===k)?' shortage':'')+'">'+art(k,icons[k])+'<span>'+n+'</span></span>').join('')+'</small>':cost?'<small>'+esc(cost)+'</small>':'';
 return '<button class="action'+(hasArt(kind)?' art-action':'')+(active?' active':'')+'" data-act="'+act+'" title="'+esc(tooltip)+'" aria-label="'+esc(tooltip)+'" '+(disabled?'disabled':'')+'>'+art(kind,sym)+'<strong>'+esc(short)+'</strong>'+priceMarkup+'</button>';
}
function baseCard(b){
 const name=R_BUILD[b.type].name,status=b.progress<1?'Стройка '+Math.round(b.progress*100)+'%':b.queue?.length?'Обучение · '+b.queue.length:'Готово';
 return '<button class="action art-action base-card" data-act="building:'+b.id+'" title="'+esc(name+' · '+status)+'" aria-label="'+esc(name+' · '+status)+'">'+art(b.type,icons[b.type])+'<strong>'+esc(name)+'</strong><small>'+esc(status)+'</small></button>'
}
function setPanelHtml(el,html){if(el._rendered===html)return;const sc=el.scrollTop,left=el.scrollLeft;el.innerHTML=html;el._rendered=html;el.scrollTop=sc;el.scrollLeft=left;}
function renderControlGroups(own){
 const el=$('controlgroups'),html=groupDigits.map(n=>{
  const members=groupMembers(n);if(!members.length)return '';
  const counts={};for(const u of members)counts[u.type]=(counts[u.type]||0)+1;
  const kind=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0],active=matchesGroup(members,own);
  const label='Группа '+n+' · '+members.length+' отрядов';
  return '<button type="button" class="group-slot'+(active?' active':'')+'" data-act="group:'+n+'" data-group="'+n+'" aria-pressed="'+active+'" aria-label="'+esc(label)+'" title="'+esc(label+' · '+n+' — выбрать · Ctrl+'+n+' — изменить · два нажатия — камера')+'"><strong>'+n+'</strong>'+art(kind,icons[kind])+'<span class="group-count">'+members.length+'</span></button>'
 }).join('');
 setPanelHtml(el,html);el.hidden=!html
}
function renderSelectionTools(own){
 const idle=idleBuilders().length,button=$('idleworkers');$('idlecount').textContent=idle;button.disabled=!idle;button.classList.toggle('available',idle>0);button.setAttribute('aria-label','Свободные рабочие и инженеры: '+idle+'. Найти следующего (F)');
 const counts=Object.create(null);if(!selectedBuilding)for(const u of own)counts[u.type]=(counts[u.type]||0)+1;
 const entries=Object.entries(counts),html=entries.length>1?entries.map(([kind,count])=>'<button type="button" class="type-filter" data-act="selecttype:'+kind+'" title="'+esc('Оставить в выделении: '+R_UNIT[kind].name+' · '+count)+'" aria-label="'+esc('Выбрать выделенные '+R_UNIT[kind].name+' '+count)+'">'+art(kind,icons[kind])+'<strong>'+count+'</strong></button>').join(''):'';
 const row=$('selectedtypes');setPanelHtml(row,html);row.hidden=!html;
}
function unitCard(u,{selected=false,list=false,index=0}={}){
 const spec=R_UNIT[u.type],status={build:'Строит',gather:'Добывает',move:'В пути',attackmove:'В пути',repair:'Ремонт',attack:'В бою',trade:'Торгует',board:'В пути'}[u.order?.type]||'Свободен';
 const label=spec.name+' '+(index+1),short=({inf:'Пехота',scout:'Развед.',eng:'Инженер',trader:'Грузовик',transport:'Транс.'}[u.type]||spec.name)+' '+(index+1);return '<button class="unitcard has-art individual'+(selected?' chosen':'')+(list?' roster-card':'')+'" data-act="pick:'+u.id+'" aria-pressed="'+selected+'" title="'+esc(label+' · '+status+' · '+Math.ceil(u.hp)+' HP')+'">'+art(u.type,icons[u.type],'ico')+'<strong>'+esc(short)+'</strong><span class="unitstatus">'+status+'</span><span class="life"><i style="width:'+clamp(u.hp/spec.hp*100,0,100)+'%"></i></span></button>';
}
function renderBuildQueue(){
 const el=$('buildqueue'),chosen=builders(),b=selectedBuilding&&getObj(selectedBuilding);let html='';
 if(b?.pid===me&&b.queue?.length){
  html='<div class="queueheading">Обучение · '+b.queue.length+'</div><div class="queueitems">'+b.queue.map((q,i)=>'<div class="queuejob'+(i===0?' building':'')+'" title="'+esc(R_UNIT[q.kind].name+' · '+Math.ceil(q.left)+' с')+'"><span class="jobindex">'+(i+1)+'</span>'+art(q.kind,icons[q.kind])+'<div><strong>'+esc(R_UNIT[q.kind].name)+'</strong><small>'+(i===0?Math.ceil(q.left)+' с':'Ожидает')+'</small></div></div>').join('')+'</div>';
 }else if(chosen.length===1){
  const jobs=pendingJobs(chosen[0]),current=chosen[0].order?.type==='build'?chosen[0].order.id:null;
  if(jobs.length)html='<div class="queueheading">Строительство · '+jobs.length+'</div><div class="queueitems">'+jobs.map((b,i)=>'<div class="queuejob'+(b.id===current?' building':'')+'" title="'+esc((i+1)+'. '+R_BUILD[b.type].name+' · '+(b.id===current?Math.round(b.progress*100)+'%':'В очереди'))+'"><span class="jobindex">'+(i+1)+'</span>'+art(b.type,icons[b.type])+'<div><strong>'+esc(R_BUILD[b.type].name)+'</strong><small>'+(b.id===current?Math.round(b.progress*100)+'%':'Ожидает')+'</small></div></div>').join('')+'</div>';
 }
 el.hidden=!html;if(!html)return;
 const sc=el.querySelector('.queueitems')?.scrollLeft||0;if(el._rendered!==html){el.innerHTML=html;el._rendered=html;el.querySelector('.queueitems').scrollLeft=sc}
}

function panel(){
 const own=ownUnits(),b=selectedBuilding&&getObj(selectedBuilding),n=selection.size===1&&getObj([...selection][0]),details=$('detail');let title='',cards='',actions='',orders='',subtitle='Приказы';
 if(b){const spec=R_BUILD[b.type];title=spec.name+(b.pid===me?'':' · '+state.players.find(p=>p.id===b.pid)?.name);cards='<button class="unitcard has-art" title="'+esc(spec.name)+'">'+art(b.type,icons[b.type],'ico')+'<strong>'+Math.ceil(b.hp)+' / '+spec.hp+'</strong><span class="life"><i style="width:'+b.hp/spec.hp*100+'%"></i></span></button>';
  let text=b.progress<1?'Строится: '+Math.round(b.progress*100)+'%':b.queue.length?'Очередь: '+b.queue.map(q=>R_UNIT[q.kind].name+' '+Math.ceil(q.left)+'с').join(', '):'Готово';details.textContent=text;
  if(b.pid===me&&b.progress===1&&spec.train){subtitle='Производство';for(const type of spec.train){const t=R_UNIT[type];actions+=action(t.name,icons[type],'train:'+type,t.cost,!canPay(t.cost)||b.queue.length>=5||stats().used>=stats().cap)}orders+=action('Точка сбора','⚑','rally','','',commandMode==='rally');if(b.type==='market')for(const kind of ['food','wood','metal','fuel'])actions+=action('+70 '+R_RES[kind],icons[kind],'exchange:'+kind,{cash:40},player()?.stock?.cash<40)}
 }else if(own.length){
  title=own.length===1?R_UNIT[own[0].type].name:'Выбрано: '+own.length;
  cards=own.map(u=>unitCard(u,{selected:true,index:state.units.filter(v=>v.pid===me&&v.type===u.type&&!v.aboard).findIndex(v=>v.id===u.id)})).join('');
  details.textContent=own.length===1?(Math.ceil(own[0].hp)+' / '+R_UNIT[own[0].type].hp+' HP'+(own[0].cargo?' · Груз '+Math.floor(own[0].cargo):'')+(own[0].order?' · Выполняет приказ':'')):'Щёлкните карточку — один отряд. Shift — добавить или убрать.';
  orders+=action('Движение','➤','move','','',commandMode==='move')+action('Стоп','■','stop');if(own.some(u=>R_UNIT[u.type].damage))orders+=action('Атака по пути','⚔','attackmove','','',commandMode==='attackmove');
  if(own.some(u=>u.type==='worker'||u.type==='eng')){
   subtitle='Строительство';
   if(own.some(u=>u.type==='worker'))orders+=action('Добыча','⛏','gather','','',commandMode==='gather');
   if(own.some(u=>u.type==='eng'))orders+=action('Ремонт','⚒','repair','','',commandMode==='repair');
   orders+=action('Очередь','≡','queue','','',queueMode);if(builders().some(u=>u.buildQueue?.length))orders+=action('Очистить очередь','×','clearbuildqueue');
   for(const [kind,v] of Object.entries(R_BUILD))actions+=action(v.name,icons[kind],'build:'+kind,v.cost,!canPay(v.cost),placement===kind)
  }
  if(own.some(u=>u.type==='trader'))orders+=action('Торговый рейс','¤','trade','','',commandMode==='trade');
  if(own.some(u=>u.type==='transport'))orders+=action('Высадка','⚓','unload','','',commandMode==='unload');
 }else if(n){const spec=R_UNIT[n.type],name=spec?.name||R_RES[n.type]||n.type;title=name;if(n.amount!=null){cards='<div class="unitcard has-art">'+art(n.type,icons[n.type],'ico')+'<strong>'+Math.ceil(n.amount)+'</strong></div>';details.textContent='Рабочие добывают ресурс и относят его на склад.'}else{details.textContent='Обнаруженный юнит';cards='<div class="unitcard'+(hasArt(n.type)?' has-art':'')+'">'+art(n.type,icons[n.type],'ico')+'<strong>'+Math.ceil(n.hp)+' HP</strong></div>'}}
 else{title='Нет выбранных отрядов';details.textContent='';cards='';if(!roster){subtitle='Здания на базе';actions=state.buildings.filter(b=>b.pid===me&&b.hp>0).map(baseCard).join('')}}
 if(roster&&!b){
  const units=state.units.filter(u=>u.pid===me&&!u.aboard&&(roster==='worker'?['worker','eng'].includes(u.type):R_UNIT[u.type].damage));
  title=(roster==='worker'?'Строители':'Армия')+' · выбрано '+own.length;
  cards=units.map(u=>unitCard(u,{selected:selection.has(u.id),list:true,index:state.units.filter(v=>v.pid===me&&v.type===u.type&&!v.aboard).findIndex(v=>v.id===u.id)})).join('');
  details.textContent=units.length?'Нажмите карточку одного отряда. Shift — выбрать несколько.':'Нет доступных отрядов.';
 }
 const selectionPanel=$('selection'),actionsPanel=$('actions');
 selectionPanel.classList.toggle('roster-panel',!!roster&&!b);selectionPanel.classList.toggle('single-selection',!roster&&!!(b||n));$('selectiontitle').textContent=title;setPanelHtml($('unitcards'),cards);
 for(const btn of $('quicknav').querySelectorAll('[data-act]')){const active=btn.dataset.act==='hq'?b?.type==='hq'&&b.pid===me:btn.dataset.act==='roster:'+roster;btn.setAttribute('aria-pressed',String(!!active));btn.classList.toggle('active',!!active)}
 $('actiontitle').textContent=subtitle;setPanelHtml($('orderstrip'),orders);$('orderstrip').hidden=!orders;setPanelHtml($('actiongrid'),actions);$('actiongrid').hidden=!actions;actionsPanel.classList.toggle('orders-only',!actions&&!!orders);
 $('actionempty').hidden=!!(orders||actions);$('actionempty').textContent=own.length||b||n?'Нет доступных приказов':'Выберите отряд или здание на карте';
 renderBuildQueue();renderControlGroups(own);renderSelectionTools(own);$('hint').textContent=placement?'ЛКМ — построить · Shift+ЛКМ — очередь · Shift+ПКМ — следующая стройка':builders().length?'ПКМ — начать стройку · Shift+ПКМ по стройке — после текущей':own.length?'ПКМ — приказ · Ctrl+цифра — сохранить группу · Цифра — выбрать':'ЛКМ — выбор · ПКМ — приказ · F — свободный рабочий · WASD — камера';
}
function updateUI(force=false){
 if(!state)return;const p=player(),pop=stats();$('mycountry').innerHTML='<strong>'+esc(p.country)+'</strong>'+esc(p.name);
 const gatherers={};for(const u of state.units){if(u.pid!==me||u.aboard||u.type!=='worker'||u.order?.type!=='gather')continue;const k=state.nodes.find(n=>n.id===u.order.id)?.type;if(k)gatherers[k]=(gatherers[k]||0)+1}
 const resourceHtml=Object.entries(R_RES).map(([k,n])=>'<div class="resource '+k+'" title="'+esc(n+(gatherers[k]?' · Рабочих на добыче: '+gatherers[k]:''))+'">'+art(k,icons[k],'symbol')+'<div><b>'+Math.floor(p.stock[k])+'</b><small>'+esc(n)+'</small></div>'+(gatherers[k]?'<span class="gather-count" aria-label="Рабочих на добыче: '+gatherers[k]+'">'+gatherers[k]+'</span>':'')+'</div>').join('')+'<div class="resource pop'+(pop.used>=pop.cap?' cap-full':pop.cap-pop.used<=2?' cap-near':'')+'" title="'+esc('Население: '+pop.used+' из '+pop.cap+(pop.used>=pop.cap?' · Постройте жилой модуль':''))+'">'+art('pop','♟','symbol')+'<div><b>'+pop.used+'/'+pop.cap+'</b><small>Население</small><span class="pop-meter"><i style="width:'+clamp(pop.cap?pop.used/pop.cap*100:100,0,100)+'%"></i></span></div></div>';setPanelHtml($('resources'),resourceHtml);
 const minutes=Math.floor(state.clock/60),seconds=Math.floor(state.clock%60);$('clock').textContent=minutes+':'+String(seconds).padStart(2,'0');
 setPanelHtml($('teams'),state.players.map(q=>'<div class="player"><i style="background:'+palette[q.id]+'"></i><span title="'+esc(q.name)+'">'+esc(q.country)+'<small>'+esc(q.id===me?'Вы':friendly(q.id)?'Союзник':q.bot?'Бот':q.name)+'</small></span>'+(q.id!==me&&!friendly(q.id)&&state.mode!=='2v2'?'<button data-ally="'+q.id+'">'+(state.requests.some(r=>r.to===me&&r.from===q.id)?'Принять':state.requests.some(r=>r.from===me&&r.to===q.id)?'…':'Союз')+'</button>':'')+'</div>').join('')+(room&&me===1&&state.players.length<4?'<button id="addbot">+ Бот</button>':''));
 const invites=state.requests.filter(r=>r.to===me).length;setPanelHtml($('teamcount'),String(state.players.length)+(invites?'<span class="invite-count" title="Входящие приглашения в союз">'+invites+'</span>':''));$('teamstoggle').classList.toggle('incoming',invites>0);$('teamstoggle').setAttribute('aria-label','Дипломатия · '+state.players.length+' игроков'+(invites?' · Приглашений в союз: '+invites:''));$('workercount').textContent=state.units.filter(u=>u.pid===me&&!u.aboard&&['worker','eng'].includes(u.type)).length;$('armycount').textContent=state.units.filter(u=>u.pid===me&&!u.aboard&&R_UNIT[u.type].damage).length;
 const owned=state.points.filter(o=>o.owner&&friendly(o.owner)).length,held=Math.floor(state.hold[p.team]||0);
 $('objectives').innerHTML='Объекты: <strong>'+owned+' / '+state.points.length+'</strong><br>Удержите 2 объекта · '+held+' / 45 с<div class="objectivebar"><i style="width:'+clamp(held/45*100,0,100)+'%"></i></div>';
 $('victory').textContent=state.winner?(state.winner===p.team?'ПОБЕДА':'ПОРАЖЕНИЕ'):'';
 $('mapname').textContent=R_MAPS[state.preset];panel()
}
function minimap(){
 if(!state)return;const ctx=mini.getContext('2d'),w=mini.width,h=mini.height,n=state.size,cw=w/n,ch=h/n,seen=new Set(state.seen),known=new Set(state.explored);
 ctx.clearRect(0,0,w,h);for(let i=0;i<n*n;i++){ctx.fillStyle=known.has(i)?terrainColor[state.terrain[i].type]:'#10202a';ctx.fillRect(i%n*cw,Math.floor(i/n)*ch,cw+1,ch+1);if(known.has(i)&&!seen.has(i)){ctx.fillStyle='#091a2866';ctx.fillRect(i%n*cw,Math.floor(i/n)*ch,cw+1,ch+1)}}
 for(const b of state.buildings){ctx.fillStyle=palette[b.pid];ctx.fillRect(b.x*cw-2,b.y*ch-2,4,4)}for(const u of state.units){ctx.fillStyle=palette[u.pid];ctx.fillRect(u.x*cw-1,u.y*ch-1,2,2)}
 for(const p of state.points){ctx.strokeStyle=p.owner?palette[p.owner]:'#e3c57b';ctx.lineWidth=1.6;ctx.strokeRect(p.x*cw-3,p.y*ch-3,6,6)}
 const top=$('topbar').getBoundingClientRect().bottom,bottom=$('commandbar').getBoundingClientRect().top,points=[[0,top],[innerWidth,top],[innerWidth,bottom],[0,bottom]].map(([x,y])=>renderer.ground(x,y,state));ctx.strokeStyle='#f8e6b0';ctx.lineWidth=1;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x*cw,p.y*ch):ctx.moveTo(p.x*cw,p.y*ch));ctx.closePath();ctx.stroke();
}
function select(o,shift=false){
 roster=null;queueMode=false;placementEpoch++;
 if(!shift){selection.clear();selectedBuilding=null}
 if(o){if(o.id.startsWith('b')){selectedBuilding=o.id;selection.clear()}else{selectedBuilding=null;if(shift&&selection.has(o.id))selection.delete(o.id);else selection.add(o.id)}}
 placement=null;commandMode=null;canvas.style.cursor='default';panel()
}
// Resolve the construction site independently of soldiers, workers and resource
// icons standing in front of it. Shift is an append command, not a move order.
function constructionAt(x,y){
 const pick=renderer.hit(x,y,o=>o.pid===me&&o.progress!=null&&o.progress<1&&o.hp>0);
 const b=pick&&getObj(pick.id);return b?.pid===me&&b.progress<1&&b.hp>0?b:null
}
function assignConstruction(b,enqueue){
 const selected=builders();if(!selected.length||!b)return false;
 const chosen=enqueue?selected.filter(u=>u.order?.id!==b.id&&!(u.buildQueue||[]).includes(b.id)):selected;
 commandMode=null;placement=null;placementEpoch++;canvas.style.cursor='default';panel();
 if(!chosen.length){toast(R_BUILD[b.type].name+' уже в очереди');return true}
 const continuing=chosen.some(u=>u.order?.type==='build');
 send({type:'buildwork',ids:chosen.map(u=>u.id),id:b.id,enqueue}).then(ok=>{
  if(!ok)return;
  const current=getObj(b.id);
  if(!current||current.hp<=0){toast('Стройка больше недоступна');return}
  if(current.progress>=1){toast(R_BUILD[b.type].name+' уже готово');return}
  toast((enqueue&&continuing?'Следующая стройка в очереди: ':'Строители направлены: ')+R_BUILD[b.type].name);
  panel()
 });return true
}
function queueExistingAt(x,y){return builders().length?assignConstruction(constructionAt(x,y),true):false}
function executePoint(x,y,append=false){
 if(!state)return;const pt=renderer.ground(x,y,state);if(pt.x<0||pt.y<0||pt.x>=state.size||pt.y>=state.size)return;
 const hit=renderer.hit(x,y),ids=unitsIds();
 if(placement){const selected=builders(),chosen=selected.map(u=>u.id),enqueue=append||queueMode;if(!chosen.length){toast('Выберите конкретного рабочего или инженера');return}if(!enqueue&&singlePending)return;if(enqueue&&selected.some(u=>(u.buildQueue?.length||0)>=R_BUILD_QUEUE_LIMIT)){toast('Очередь заполнена');return}const kind=placement,epoch=placementEpoch;const pretend={...state,seen:{[me]:state.seen}};if(!canPay(R_BUILD[kind].cost)||!rtCanBuild(pretend,me,kind,Math.floor(pt.x)+.5,Math.floor(pt.y)+.5)){toast('Здесь нельзя строить или не хватает ресурсов');return}if(!enqueue)singlePending=true;send({type:'build',kind,ids:chosen,enqueue,...pt}).then(ok=>{if(!enqueue)singlePending=false;if(ok&&epoch===placementEpoch&&kind===placement){if(enqueue){toast('Добавлено в очередь: '+R_BUILD[kind].name)}else{placement=null;placementEpoch++;canvas.style.cursor='default'}panel()}});return}
 if(selectedBuilding){const b=getObj(selectedBuilding);if(b?.pid===me&&R_BUILD[b.type].train){send({type:'rally',id:b.id,...pt});toast('Точка сбора назначена');commandMode=null;panel()}return}
 if(!ids.length){toast('Сначала выберите свои войска или рабочих');return}
 if(!commandMode&&(append||queueMode)&&queueExistingAt(x,y))return;
 if(!commandMode&&append&&builders().length===ids.length&&builders().some(u=>u.order?.type==='build')){toast('Shift+ПКМ — укажите незавершённую стройку; ПКМ — новый приказ');return}
 let type=commandMode;
 if(type==='rally')type=null;
 if(!type&&hit){if(hit.amount!=null)type='gather';else if(hit.pid&&!friendly(hit.pid))type='attack';else if(hit.progress!=null&&hit.progress<1&&hit.pid===me)type='buildwork';else if(hit.type==='market'&&hit.pid!==me&&friendly(hit.pid)&&ownUnits().some(u=>u.type==='trader'))type='trade';else if(hit.type==='transport'&&hit.pid===me)type='board';else if(hit.pid&&friendly(hit.pid)&&ownUnits().some(u=>u.type==='eng'))type='repair'}
 if(type==='buildwork'){if(!assignConstruction(hit,append||queueMode))toast('Выберите рабочего или инженера');return}
 if(['gather','repair','attack','trade','board'].includes(type)){if(!hit){toast('Укажите объект');return}send({type,ids,id:hit.id})}
 else send({type:type==='attackmove'?'attackmove':type==='unload'?'unload':'move',ids,...pt});
 commandMode=null;canvas.style.cursor='default';panel()
}
function zoom(f,x=renderer.W/2,y=renderer.oy){const c=renderer.camera,old=renderer.ground(x,y,view);c.zoom=clamp(c.zoom*f,Math.min(5,fitZoom()),105);const p=renderer.ground(x,y,view);c.x=clamp(c.x+old.x-p.x,0,view.size);c.y=clamp(c.y+old.y-p.y,0,view.size)}
function panScreen(dx,dy){
 const c=renderer.camera,x=dx/c.zoom,y=dy/(c.zoom*c.tilt),cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);
 c.x=clamp(c.x-x*cs+y*sn,0,view.size);c.y=clamp(c.y-y*cs-x*sn,0,view.size)
}
function edgeMotion(now){
 if(!edgePointer||drag||pan||miniDrag!==null||touchPoints.size||!$('help').hidden){edgeKey='';return [0,0]}
 const {x,y}=edgePointer,top=$('topbar').getBoundingClientRect().bottom,bottom=$('commandbar').getBoundingClientRect().top;
 if(x<0||x>=innerWidth||y<top||y>=bottom){edgeKey='';return [0,0]}
 const margin=22,axis=(v,lo,hi)=>v-lo<margin?-clamp((margin-v+lo)/margin,.22,1):hi-v<margin?clamp((margin-hi+v)/margin,.22,1):0;
 const dx=axis(x,0,innerWidth),dy=axis(y,top,bottom),tag=Math.sign(dx)+','+Math.sign(dy);
 if(!dx&&!dy||document.elementFromPoint(x,y)!==canvas){edgeKey='';return [0,0]}
 if(tag!==edgeKey){edgeKey=tag;edgeSince=now}
 if(now-edgeSince<130)return [0,0];
 return [dx,dy]
}
function miniPoint(e){
 const r=mini.getBoundingClientRect();
 return {x:clamp((e.clientX-r.left)/r.width*state.size,.15,state.size-.15),y:clamp((e.clientY-r.top)/r.height*state.size,.15,state.size-.15)}
}
function miniCamera(e){const pt=miniPoint(e);renderer.camera.x=pt.x;renderer.camera.y=pt.y;clearEdge();pointer=null}
function miniOrder(e){
 if(placement){placement=null;placementEpoch++;canvas.style.cursor='default';panel();return}
 if(e.shiftKey){toast('Shift — очередь строительства на основной карте');return}
 const pt=miniPoint(e),ids=unitsIds();
 if(ids.length){
  if(commandMode&&!['move','attackmove'].includes(commandMode)){toast('Укажите цель на основной карте');return}
  send({type:commandMode==='attackmove'?'attackmove':'move',ids,...pt});commandMode=null;canvas.style.cursor='default';panel();return
 }
 if(selectedBuilding){const b=getObj(selectedBuilding);if(b?.pid===me&&R_BUILD[b.type]?.train){send({type:'rally',id:b.id,...pt});commandMode=null;panel()}}
}
function touchMetrics(){const [a,b]=[...touchPoints.values()];return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}:null}
function touchEnd(e){
 if(e.pointerType!=='touch')return false;
 touchPoints.delete(e.pointerId);
 if(!touchConsumed)return false;
 if(touchPoints.size<2)touchGesture=null;else touchGesture=touchMetrics();
 if(!touchPoints.size)touchConsumed=false;
 return true
}
function initUI(){
 $('country').innerHTML=R_COUNTRIES.map(c=>'<option>'+esc(c)+'</option>').join('');$('nickname').value=store.get('nick')||'Командир';
 $('mapcards').innerHTML=Object.entries(R_MAPS).map(([id,name])=>'<button type="button" data-map="'+id+'"><i class="preview '+id+'"></i>'+name+'</button>').join('');
 $('modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(b)modePick(b.dataset.mode)};
 $('mapcards').onclick=e=>{const b=e.target.closest('[data-map]');if(b)setMap(b.dataset.map)};$('mapsize').onchange=previewMap;$('teamMode').onchange=()=>{if($('teamMode').value==='2v2')$('bots').value=3;modePick('online')};
 $('setup').onsubmit=async e=>{e.preventDefault();$('launch').disabled=true;$('setupmsg').textContent='Подготовка региона…';try{
  if(mode==='online'||mode==='join'){await onlineStart(mode==='online'?'create':'join')}
  else{const s=rtFresh({preset,size:+$('mapsize').value,mode:mode==='pairs'?'2v2':'free'},Date.now()),country=$('country').value;
   rtAddPlayer(s,$('nickname').value,{country});const choices=R_COUNTRIES.filter(c=>c!==country);for(let i=0;i<(mode==='pairs'?3:+$('bots').value);i++)rtAddPlayer(s,'Бот '+choices[i],{bot:true,country:choices[i],level:$('level').value});offline(s)}
  $('setupmsg').textContent=''
 }catch(e){$('setupmsg').textContent=e.message}finally{$('launch').disabled=false}};
 $('resume').onclick=async()=>{try{if(mode==='online'||mode==='join')await onlineStart('sync',true);else{const s=JSON.parse(store.get('solo'));if(!s?.region)throw Error('Нет сохранения');offline(s,true)}}catch(e){$('setupmsg').textContent=e.message}};
 $('exit').onclick=()=>{if(local)save();session++;stopPoll=true;local=null;state=null;room=null;selection.clear();roster=null;resetCameraInput();$('game').hidden=true;$('lobby').hidden=false;history.replaceState(null,'',location.pathname);modePick('solo');previewMap()};
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ';toast(paused?'Пауза':'Игра продолжается')};
 $('room').onclick=async()=>{const link=location.origin+location.pathname+'#region='+room;try{await navigator.clipboard.writeText(link);toast('Ссылка скопирована: '+room)}catch{toast('Код комнаты: '+room)}};
 $('helpbtn').onclick=()=>{resetCameraInput();$('help').hidden=false};$('closehelp').onclick=()=>{$('help').hidden=true};
 const showTeams=open=>{$('teams').hidden=!open;$('teamstoggle').setAttribute('aria-expanded',String(open))};
 showTeams(false);$('teamstoggle').onclick=()=>showTeams($('teams').hidden);
 $('teams').onclick=e=>{const b=e.target.closest('[data-ally]');if(b)send({type:'ally',pid:+b.dataset.ally});if(e.target.id==='addbot')send({type:'bot',level:'normal'})};
 $('commandbar').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const [a,k]=b.dataset.act.split(':');
  if(a==='group'){if(e.ctrlKey||e.metaKey||e.altKey)assignGroup(+k,e.shiftKey);else recallGroup(+k,e.shiftKey);return}
  if(a==='idle'){selectIdleBuilder();return}
  if(a==='selecttype'){filterSelectedType(k);return}
  if(a==='train')send({type:'train',id:selectedBuilding,kind:k});else if(a==='exchange')send({type:'exchange',id:selectedBuilding,kind:k});
  else if(a==='build'){if(!builders().length){toast('Сначала выберите рабочего');return}placement=k;placementEpoch++;commandMode=null;canvas.style.cursor='crosshair';toast('Выберите место: '+R_BUILD[k].name+' · Shift — очередь');panel()}
  else if(a==='queue'){queueMode=!queueMode;toast(queueMode?'Очередь включена — размещайте здания или указывайте стройки':'Очередь выключена · Shift+ПКМ добавляет стройку');panel()}
  else if(a==='clearbuildqueue'){send({type:'clearbuildqueue',ids:builders().map(u=>u.id)}).then(ok=>{if(ok)toast('Очередь очищена; площадки остались')});panel()}
  else if(a==='stop'){send({type:'stop',ids:unitsIds()});commandMode=null;placement=null;queueMode=false;placementEpoch++;panel()}
  else if(a==='pick'){const u=getObj(k);if(!u||u.pid!==me||u.aboard||!R_UNIT[u.type])return;const multi=e.shiftKey||e.ctrlKey||e.metaKey;if(!multi)selection.clear();if(multi&&selection.has(k))selection.delete(k);else selection.add(k);selectedBuilding=null;placement=null;queueMode=false;placementEpoch++;commandMode=null;canvas.style.cursor='default';if(!multi){const p=renderer.project(u.x,u.y,terrainHeight(state,u.x,u.y));if(p.x<20||p.x>innerWidth-20||p.y<65||p.y>$('commandbar').getBoundingClientRect().top-12){renderer.camera.x=u.x;renderer.camera.y=u.y}}panel()}
  else if(a==='roster'){selection.clear();selectedBuilding=null;placement=null;queueMode=false;placementEpoch++;commandMode=null;roster=k;canvas.style.cursor='default';panel()}
  else if(a==='hq'){const hq=state.buildings.find(b=>b.pid===me&&b.type==='hq');if(hq){select(hq);home()}}
  else if(a==='building'){const building=getObj(k);if(building?.pid===me&&R_BUILD[building.type]){select(building);renderer.camera.x=building.x;renderer.camera.y=building.y}}
  else{commandMode=a;placement=null;canvas.style.cursor='crosshair';toast('Укажите цель на карте');panel()}
 };
 mini.oncontextmenu=e=>e.preventDefault();
 mini.onpointerdown=e=>{if(!state)return;e.preventDefault();clearEdge();if(e.button===2){miniOrder(e);return}if(e.button!==0||miniDrag!==null)return;miniDrag=e.pointerId;mini.setPointerCapture(e.pointerId);miniCamera(e)};
 mini.onpointermove=e=>{if(state&&miniDrag===e.pointerId)miniCamera(e)};
 mini.onpointerup=e=>{if(miniDrag===e.pointerId){if(state)miniCamera(e);miniDrag=null}};
 mini.onpointercancel=mini.onlostpointercapture=e=>{if(miniDrag===e.pointerId)miniDrag=null};
 canvas.oncontextmenu=e=>{e.preventDefault()};
 canvas.onpointerleave=()=>{clearEdge();if(!drag&&!pan)pointer=null};
 canvas.onpointerdown=e=>{
  if(!state)return;canvas.setPointerCapture(e.pointerId);clearEdge();pointer={x:e.clientX,y:e.clientY};
  if(e.pointerType==='touch'){
   touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(touchPoints.size>=2||touchConsumed){touchConsumed=true;touchGesture=touchMetrics();drag=null;pan=null;pointer=null;return}
  }
  if(e.button===1){e.preventDefault();pan={x:e.clientX,y:e.clientY};return}
  if(e.button===2){if(e.shiftKey&&queueExistingAt(e.clientX,e.clientY))return;if(placement){placement=null;placementEpoch++;canvas.style.cursor='default';panel()}else executePoint(e.clientX,e.clientY,e.shiftKey);return}
  if(e.button===0)drag={x:e.clientX,y:e.clientY,X:e.clientX,Y:e.clientY,shift:e.shiftKey}
 };
 canvas.onpointermove=e=>{
  if(!state)return;
  if(e.pointerType==='touch'&&touchPoints.has(e.pointerId)){
   touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(touchConsumed){const next=touchMetrics();if(next&&touchGesture){zoom(next.d/touchGesture.d,touchGesture.x,touchGesture.y);panScreen(next.x-touchGesture.x,next.y-touchGesture.y)}touchGesture=next;pointer=null;return}
  }
  pointer={x:e.clientX,y:e.clientY};
  if(e.pointerType==='mouse'&&!e.buttons&&!drag&&!pan)edgePointer=pointer;else clearEdge();
  if(pan){panScreen(e.clientX-pan.x,e.clientY-pan.y);pan={x:e.clientX,y:e.clientY}}else if(drag){drag.X=e.clientX;drag.Y=e.clientY}
 };
 canvas.onpointerup=e=>{if(touchEnd(e))return;if(e.button===1){pan=null;return}if(e.button!==0||!drag)return;const d=drag;drag=null;const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(Math.hypot(dx,dy)>7&&!placement&&!commandMode){roster=null;queueMode=false;placementEpoch++;if(!d.shift)selection.clear();selectedBuilding=null;for(const p of renderer.picks){if(p.obj.pid===me&&p.obj.id.startsWith('u')&&p.x>=Math.min(d.x,d.X)&&p.x<=Math.max(d.x,d.X)&&p.y>=Math.min(d.y,d.Y)&&p.y<=Math.max(d.y,d.Y))selection.add(p.obj.id)}panel()}
  else if(placement||commandMode)executePoint(e.clientX,e.clientY,d.shift||e.shiftKey);
  else{const o=renderer.hit(e.clientX,e.clientY);if((d.shift||e.shiftKey||queueMode)&&(!o||o.id.startsWith('b'))&&queueExistingAt(e.clientX,e.clientY))return;if(e.pointerType==='touch'&&selection.size&&!o)executePoint(e.clientX,e.clientY);else select(o,e.shiftKey)}
 };
 canvas.onpointercancel=e=>{touchEnd(e);drag=null;pan=null;clearEdge();pointer=null};
 canvas.onwheel=e=>{if(!state)return;e.preventDefault();clearEdge();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)};
 window.addEventListener('keydown',e=>{
  if(!state||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  if(!$('help').hidden){if(e.code==='Escape')$('help').hidden=true;return}
  const digit=/^(?:Digit|Numpad)([0-9])$/.exec(e.code);
  if(digit){e.preventDefault();e.stopPropagation();if(e.repeat)return;const n=+digit[1];
   if(e.ctrlKey||e.metaKey||e.altKey)assignGroup(n,e.shiftKey);else recallGroup(n,e.shiftKey);
   return
  }
  if(e.code==='KeyA'&&e.ctrlKey){e.preventDefault();roster=null;selectedBuilding=null;placement=null;commandMode=null;queueMode=false;placementEpoch++;selection=new Set(state.units.filter(u=>u.pid===me&&!u.aboard&&R_UNIT[u.type].damage).map(u=>u.id));panel();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyF'){e.preventDefault();if(!e.repeat)selectIdleBuilder();return}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Home','End','KeyQ','KeyE'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(e.code==='Escape'){placementEpoch++;if(placement||commandMode){placement=null;commandMode=null}else{selection.clear();selectedBuilding=null;roster=null;queueMode=false}canvas.style.cursor='default';panel()}
  if(e.code==='Space'||e.code==='Home'){clearEdge();home()}
  if(e.code==='End'){clearEdge();fit()}
  if(!e.repeat&&(e.code==='KeyQ'||e.code==='KeyE')){clearEdge();renderer.camera.yaw+=(e.code==='KeyQ'?-1:1)*Math.PI/4}
 },true);
 window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',resetCameraInput);window.addEventListener('resize',()=>{resetCameraInput();renderer.resize()});document.addEventListener('visibilitychange',()=>{if(document.hidden)resetCameraInput()});window.addEventListener('beforeunload',save);
 setMap('valley');const match=location.hash.match(/^#region=(R[A-Z2-9]{9})$/i);if(match){$('code').value=match[1];modePick('join')}else modePick('solo')
}
function frame(now){
 const dt=Math.min(.15,(now-last)/1000);last=now;
 if(local&&!paused&&!local.winner){acc+=dt;if(acc>=.25){rtAdvance(local,acc);acc=0;snap(rtSnapshot(local,me));if(now-saveTimer>5000){saveTimer=now;save()}}}
 if(state){let dx=0,dy=0;if($('help').hidden){if(keys.has('KeyW')||keys.has('ArrowUp'))dy--;if(keys.has('KeyS')||keys.has('ArrowDown'))dy++;if(keys.has('KeyA')||keys.has('ArrowLeft'))dx--;if(keys.has('KeyD')||keys.has('ArrowRight'))dx++;const [ex,ey]=edgeMotion(now);dx=clamp(dx+ex,-1,1);dy=clamp(dy+ey,-1,1)}
  const magnitude=Math.max(1,Math.hypot(dx,dy));if(dx||dy)panScreen(-dx*dt*430/magnitude,-dy*dt*430/magnitude);
  if(now-uiTime>500){uiTime=now;updateUI()}if(now-mapFrame>125){mapFrame=now;minimap()}
 }
 let ghost=null;if(state&&placement&&pointer){const pt=renderer.ground(pointer.x,pointer.y,state),x=Math.floor(pt.x),y=Math.floor(pt.y);if(x>=0&&y>=0&&x<state.size&&y<state.size){const pretend={...state,seen:{[me]:state.seen}};ghost={x,y,kind:placement,pid:me,label:R_BUILD[placement].name,ok:builders().length>0&&canPay(R_BUILD[placement].cost)&&rtCanBuild(pretend,me,placement,x+.5,y+.5)}}}
 if(view)renderer.render(view,now/1000,selectedBuilding?new Set([selectedBuilding]):selection,!state,ghost,drag&&Math.hypot(drag.X-drag.x,drag.Y-drag.y)>7?drag:null);requestAnimationFrame(frame)
}
try{renderer=new RegionRenderer($('world'),canvas);initUI();requestAnimationFrame(frame)}catch(e){$('setupmsg').textContent=e.message;$('launch').disabled=true;console.error(e)}

