/* M2b: shared atlas with authenticated server expeditions. All content and the assigned home come from an authenticated server snapshot. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const el=$('atlas'), canvas=$('atlasCanvas'), ctx=canvas.getContext('2d');
 let snapshot=null, request=null, turn=0, loading=false, active=false,live=null,clock0=0,clockLocal=0,poll=null,anim=null,messageTimer=null,tickBusy=false,commandBusy=false,pending=null,allianceSignature='';
 const statusNames={idle:'На стоянке',travel:'В рейсе',gather:'Добыча',combat:'Бой',repair:'Ремонт',rescued:'Спасательная буксировка',capture:'Контроль участка',tow:'Буксировка маяка',building:'Строится',upgrading:'Модернизация',trade:'Торговый рейс',contract:'Доставка альянса',season:'Межмировой фронт'};
 const resName={wood:'Дерево',metal:'Металл',crystal:'Кристаллы'};
 const msgCodes={DEPARTED:'Корабль отправлен',GATHERING:'Добыча началась',VICTORY:'Победа! Награда доступна в порту',SALVO:'Залп завершён',DEFEAT:'Флот выведен из строя. Возврат в порт',PVP_SALVO:'Сражение флотов',REPAIRING:'Ремонт начат',ALLIANCE_CREATED:'Альянс создан',ALLIANCE_JOINED:'Вы вступили в альянс',ALLIANCE_LEFT:'Вы вышли из альянса',CAPTURING:'Удерживайте участок до конца окна',CAPTURE_LEFT:'Флот покинул зону контроля',VOTED:'Голос принят',ALREADY_OWNED:'Этот участок уже ваш',FLEET_BUSY:'Флот занят. Дождитесь завершения',REPAIR_REQUIRED:'Сначала отремонтируйте корабль',CARGO_FULL:'Трюм полон. Вернитесь домой',DEPLETED:'Ресурс исчерпан',RESPAWNING:'Враг восстанавливается',MAP_LOCKED:'Доступ откроется в следующей главе',BAD_TARGET:'Недоступная цель',NO_ROUTE:'Нет открытого маршрута',NOT_ENOUGH_METAL:'Недостаточно металла для ремонта',AT_HOME_REQUIRED:'Нужно вернуться в порт',FULL_HP:'Корабль уже исправен',BAD_NAME:'Тег: 3–5 латинских букв/цифр. Название: 2–24 символа',TAG_TAKEN:'Тег уже занят',NO_ALLIANCE:'Альянс не найден',ALLIANCE_FULL:'В альянсе нет мест',ALREADY_MEMBER:'Вы уже в альянсе',JOIN_ALLIANCE:'Сначала вступите в альянс',TRANSFER_LEADERSHIP:'Сначала передайте лидерство',LEADER_ONLY:'Доступно лидеру',PVP_LOCKED:'PvP доступно в зоне контроля с главы 6',SAFE_ZONE:'Здесь бой с игроком запрещён',FRIENDLY:'Союзников атаковать нельзя',INACTIVE_BEACON:'Маяк сейчас на другой стоянке',BEACON_BUSY:'Идёт голосование или доставка маяка',NO_VOTE:'Голосование закрыто',NO_TOW:'Буксировка недоступна',TOW_TOO_LATE:'Не успеть доставить маяк в срок',RATE_LIMIT:'Подождите несколько секунд',ID_REUSED:'Команда уже использована'};
 const srv=()=>clock0+Math.max(0,performance.now()-clockLocal);
 const totalCargo=f=>Object.values(f?.cargo||{}).reduce((a,b)=>a+(Number(b)||0),0);
 const timeLeft=t=>{let sec=Math.max(0,Math.ceil((t-srv())/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
 function tell(text){const m=$('atlasMessage');m.textContent=text;m.hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>m.hidden=true,4000)}
 function fleetPos(f){if(!f)return null;if(['travel','tow','rescued','trade','contract'].includes(f.status)&&f.path?.length>1){let t=Math.max(0,srv()-f.start);for(let i=1;i<f.path.length;i++){const a=f.path[i-1],b=f.path[i];if(t<=b.ms||i===f.path.length-1){const q=Math.max(0,Math.min(1,(t-a.ms)/Math.max(1,b.ms-a.ms)));return {x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q}}}}return f.position||nodes.get(f.node)}
 function shipSprite(tier){const k='ship-'+tier;if(!images.has(k)){const img=new Image();img.onload=drawSoon;img.onerror=drawSoon;images.set(k,img);img.src='kv/ship/frigate_'+Math.max(1,Math.min(5,tier||1))+'.webp'}return images.get(k)}
 function ownerColor(tag){let h=0;for(const c of tag||'')h=(h*31+c.charCodeAt(0))%360;return 'hsl('+h+' 80% 65% / '}
 function button(parent,label,fn,kind='',disabled=false){const b=document.createElement('button');b.type='button';b.className='atlasBtn '+kind;b.textContent=label;b.disabled=disabled;b.onclick=fn;parent.append(b);return b}
 function line(parent,value){const e=document.createElement('span');e.className='details';e.textContent=value;parent.append(e)}

 let nodes=new Map(),cities=new Map(),images=new Map(),shown=[],selected=null,view={x:0,z:0,s:1},W=1,H=1,dpr=1,frame=0,filter='all',pointers=new Map(),drag=null,gesture=false;
 const colors={resource:'#85e8a8',pirate_base:'#ff9b91',beacon_stop:'#ffe397',alliance_site:'#cfbaff',city_slot:'#9fdbef',story_buoy:'#f5e9a1',boss_arena:'#ff958c'};
 const names={resource:'Ресурсный остров',pirate_base:'Пиратская база',beacon_stop:'Стоянка маяка',alliance_site:'Место для постройки альянса',city_slot:'Остров для города',story_buoy:'Измерительный буй',story_station:'Станция',starter_hub:'Стартовый порт',harbor:'Гавань',boss_arena:'Арена босса',portal:'Переход'};
 const citySprite={blue:'city_blue',green:'city_green',red:'city_red',amber:'capital_gold'};
 const isBeacon=n=>n.kind==='beacon_stop'||n.kind==='story_buoy'||n.sprite==='lighthouse'||n.sprite==='relay_beacon';
 const matches=n=>filter==='all'||cities.has(n.id)||filter==='beacons'&&isBeacon(n)||n.kind===filter;
 const minScale=()=>Math.min(W,H)/9700, maxScale=()=>Math.max(.95,minScale()*15);
 const clamp=()=>{view.s=Math.max(minScale(),Math.min(maxScale(),view.s));view.x=Math.max(-4800,Math.min(4800,view.x));view.z=Math.max(-4800,Math.min(4800,view.z));};
 const screen=(x,z)=>[(x-view.x)*view.s+W/2,(z-view.z)*view.s+H/2];
 const world=(x,y)=>[(x-W/2)/view.s+view.x,(y-H/2)/view.s+view.z];
 function drawSoon(){if(!active||frame)return;frame=requestAnimationFrame(()=>{frame=0;draw()})}
 function resize(){const r=canvas.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);clamp();drawSoon()}
 function sprite(key){if(!/^[a-z0-9_]+$/.test(key||''))key='island_grass';if(!images.has(key)){const img=new Image();img.onload=drawSoon;img.onerror=drawSoon;images.set(key,img);img.src=['island_snow','island_autumn','island_desert'].includes(key)?'atlas/'+key+'.png':'kv/map/'+key+'.webp'} return images.get(key)}
 function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
 function label(x,y,text,own=false){ctx.font=(own?'700 ':'600 ')+'12px system-ui,sans-serif';const w=Math.min(190,ctx.measureText(text).width+14);rounded(x-w/2,y,w,22,7);ctx.fillStyle=own?'#f8db8a':'rgba(8,39,71,.91)';ctx.fill();ctx.strokeStyle=own?'#fff2c1':'#6d99b7';ctx.lineWidth=1;ctx.stroke();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=own?'#3e2b12':'#fff';ctx.fillText(text,x,y+11,w-8)}
 function draw(){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);shown=[];
  if(!snapshot)return;
  const grid=600*view.s;if(grid>20){ctx.strokeStyle='rgba(224,249,255,.13)';ctx.lineWidth=1;ctx.beginPath();const [ox,oy]=screen(0,0);for(let x=(ox%grid+grid)%grid;x<W;x+=grid){ctx.moveTo(x,0);ctx.lineTo(x,H)}for(let y=(oy%grid+grid)%grid;y<H;y+=grid){ctx.moveTo(0,y);ctx.lineTo(W,y)}ctx.stroke()}
  for(const r of snapshot.regions){ctx.beginPath();r.polygon.forEach(([x,z],i)=>{const p=screen(x,z);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.closePath();ctx.fillStyle=r.color+'29';ctx.fill();ctx.strokeStyle=r.color+'ae';ctx.lineWidth=1.4;ctx.stroke()}
  if(view.s<.1){for(const r of snapshot.regions.filter(r=>r.kind==='starter'||r.kind==='neutral')){const xs=r.polygon.map(p=>p[0]),ys=r.polygon.map(p=>p[1]);const [x,y]=screen((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2);ctx.font='700 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#effbff';ctx.fillText(r.name.split(' · ')[0],x,y+(r.kind==='starter'?-10:0),150)}}
  if(view.s>.035){ctx.lineWidth=view.s<.08?.65:1;ctx.strokeStyle=view.s<.08?'rgba(235,246,255,.17)':'rgba(235,246,255,.28)';ctx.setLineDash([4,4]);ctx.beginPath();for(const [a,b] of [...snapshot.edges,...(live?.shortcuts||[])]){const n=nodes.get(a),m=nodes.get(b);if(!n||!m)continue;const [x,y]=screen(n.x,n.z),[xx,yy]=screen(m.x,m.z);if(Math.max(x,xx)<0||Math.min(x,xx)>W||Math.max(y,yy)<0||Math.min(y,yy)>H)continue;ctx.moveTo(x,y);ctx.lineTo(xx,yy)}ctx.stroke();ctx.setLineDash([])}
  if(live){for(const c of live.claims||[]){if(!c.owner)continue;const n=nodes.get(c.node);if(!n)continue;const [x,y]=screen(n.x,n.z);ctx.beginPath();ctx.arc(x,y,Math.max(9,c.radius*view.s),0,Math.PI*2);ctx.fillStyle=ownerColor(c.owner)+'.23)';ctx.fill();ctx.strokeStyle=ownerColor(c.owner)+'.9)';ctx.stroke();label(x,y-13,'['+c.owner+']')}
   for(const c of live.beacons||[]){const n=nodes.get(c.node);if(!n)continue;const [x,y]=screen(n.x,n.z);ctx.beginPath();ctx.arc(x,y,Math.max(12,n.r*view.s*.85),0,Math.PI*2);ctx.strokeStyle=c.owner?ownerColor(c.owner)+'1)':'#ffe5a4';ctx.lineWidth=2.2;ctx.stroke();if(c.owner)label(x,y-18,'['+c.owner+']')}
   const route=live.fleet?.path||[];if(route.length>1){ctx.beginPath();route.forEach((n,i)=>{const p=screen(n.x,n.z);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.strokeStyle='#ffe49c';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.stroke();ctx.setLineDash([])}
  }
  const sorted=snapshot.nodes.filter(matches).sort((a,b)=>Number(cities.has(a.id))-Number(cities.has(b.id))||a.z-b.z);
  for(const n of sorted){
   const city=cities.get(n.id),own=n.id===snapshot.home,[x,y]=screen(n.x,n.z),close=view.s>.14;
   if(x<-100||y<-100||x>W+100||y>H+100)continue;
   const empty=n.kind==='city_slot'&&!city;
   let size=own?Math.max(29,Math.min(94,n.r*view.s*2.4)):city?Math.max(23,Math.min(80,n.r*view.s*2.3)):empty?Math.max(2,Math.min(44,n.r*view.s*2)):Math.max(4,Math.min(86,n.r*view.s*2.1));
   if(own||selected===n.id){ctx.beginPath();ctx.ellipse(x,y+size*.12,Math.max(14,size*.62),Math.max(8,size*.31),0,0,Math.PI*2);ctx.strokeStyle=own?'#ffe39a':'#b2fcff';ctx.lineWidth=2.5;ctx.shadowBlur=12;ctx.shadowColor=ctx.strokeStyle;ctx.stroke();ctx.shadowBlur=0}
   if(close||city||own||(!empty&&size>=13)){
    const img=sprite(city?citySprite[city.school]:n.sprite);
    if(img.complete&&img.naturalWidth){ctx.drawImage(img,x-size*.5,y-size*.65,size,size)}else{ctx.fillStyle=colors[n.kind]||'#eaf5ff';ctx.beginPath();ctx.arc(x,y,Math.max(2,size*.21),0,Math.PI*2);ctx.fill()}
   }else{ctx.fillStyle=empty?'rgba(166,225,235,.55)':colors[n.kind]||'#eee7c5';ctx.beginPath();ctx.arc(x,y,Math.max(1.2,size*.3),0,Math.PI*2);ctx.fill()}
   shown.push({n,x,y,r:Math.max(5,size*.5),city});
   if(own||city&&view.s>.12||selected===n.id||(!empty&&view.s>.36))label(x,y+size*.3,city?city.name+' · ур. '+city.hall:n.name,own);
  }
  if(live){const others=(live.others||[]).map(o=>({f:o,pos:o.position,own:false}));const ownFleet=live.fleets||[live.fleet];for(const self of ownFleet)if(self.status!=='season')others.push({f:self,pos:fleetPos(self),own:true});
   for(const {f,pos,own} of others){if(!pos)continue;let [x,y]=screen(pos.x,pos.z);if(own&&f.no>1){x+=(f.no-1)*12;y-=(f.no-1)*9;}if(x<-60||x>W+60||y<-60||y>H+60)continue;const size=own?Math.max(35,Math.min(65,view.s*130)):36;const img=shipSprite(f.tier);
    ctx.beginPath();ctx.ellipse(x,y+size*.15,size*.55,size*.22,0,0,Math.PI*2);ctx.strokeStyle=own?'#ffdf7e':f.hostile?'#ff7b83':'#7ae4f0';ctx.lineWidth=2.5;ctx.stroke();
    if(img.complete&&img.naturalWidth)ctx.drawImage(img,x-size*.5,y-size*.70,size,size);else{ctx.fillStyle=own?'#ffe08b':'#92faff';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x-9,y+9);ctx.lineTo(x+9,y+9);ctx.closePath();ctx.fill()}
    ctx.fillStyle='#102643';ctx.fillRect(x-size*.36,y-size*.76,size*.72,4);ctx.fillStyle=own?'#7be8ab':'#fd9986';ctx.fillRect(x-size*.36,y-size*.76,size*.72*Math.max(0,Math.min(1,f.hp/f.maxHp)),4);
    if(view.s>.1||own)label(x,y+size*.22,own?'Флот №'+(f.no||1):(f.alliance?'['+f.alliance+'] ':'')+f.name,own)
   }
  }
 }
 function select(id){
  selected=id;const n=nodes.get(id),city=cities.get(id);if(!n)return;const own=id===snapshot.home,f=live?.fleet,at=f?.node===id&& !['travel','tow','rescued','trade','contract'].includes(f.status),idle=f?.status==='idle'&&f.until<=srv(),busy=commandBusy||!!pending;
  $('atlasInfo').hidden=false;$('atlasInfoTitle').textContent=city?city.name:n.name;$('atlasInfoKind').textContent=own?'Ваш город · защищённый участок':city?'Город игрока · защищённый участок':names[n.kind]||'Остров';
  let text=city?'Зал порта: '+city.hall+' · корабль: '+city.tier:n.kind==='city_slot'?'Участок защищён от нападений.':'Отправьте экспедиционный флот на этот остров.';
  const t=live?.targets?.find(i=>i.node===id),claim=live?.claims?.find(i=>i.node===id),beacon=live?.beacons?.find(i=>i.node===id),capture=live?.capture?.find(i=>i.node===id);
  if(t){if(t.kind==='resource')text=resName[t.config.resource]+' · уровень '+t.config.tier+' · остаток '+t.remaining+'/'+t.config.capacity;else text=t.config.name+' · HP '+t.remaining+'/'+t.config.hp; if(t.respawn>srv())text+=' · восстановление '+timeLeft(t.respawn)}
  else if(['resource','pirate_base','boss_arena'].includes(n.kind))text='Точный остаток и здоровье станут видны рядом с флотом.';
  if(claim)text='Владелец: '+(claim.owner?'['+claim.owner+']':'нет')+' · '+(claim.site==='fortress'?'Крепость':'Опорный пункт');
  if(n.kind==='beacon_stop')text=beacon?'Активный маяк · владелец '+(beacon.owner?'['+beacon.owner+']':'нет'):'Потенциальная стоянка маяка';
  if(capture)text+=' · бой за контроль '+timeLeft(capture.end);
  $('atlasInfoText').textContent=text;$('atlasInfoCoord').textContent='X '+n.x+' · Z '+n.z;$('atlasInfoHome').hidden=!own;
  const actions=$('atlasActions');actions.replaceChildren();
  if(f){
   if(!at&&idle&&f.hp>0&&(n.kind!=='city_slot'||own))button(actions,own?'Лететь в порт':'Лететь сюда',()=>command(own?'return':'move',own?{}:{node:id}),'primary',busy);
   if(at&&idle&&t?.kind==='resource')button(actions,'Собирать',()=>command('gather'),'primary',busy||t.remaining<=0||totalCargo(f)>=f.capacity);
   if(at&&idle&&['pirate','boss'].includes(t?.kind))button(actions,'Атаковать',()=>command('attack'),'danger',busy||t.remaining<=0||f.hp<=0);
   if(at&&idle&&(claim||beacon))button(actions,capture?'Вступить в контроль':'Захватить',()=>command('capture'),'primary',busy||!live.alliance||f.hp<=0);
   if(at&&f.status==='capture')button(actions,'Покинуть бой',()=>command('capture_leave'),'',busy);
   if(at&&own&&idle&&f.hp<f.maxHp)button(actions,'Ремонт · '+Math.ceil((f.maxHp-f.hp)/100)*5+' металла',()=>command('repair'),'primary',busy);
   if(at&&own&&idle){button(actions,'Ближайший ресурс',()=>nearest('resource'));button(actions,'Пираты рядом',()=>nearest('pirate_base'))} if(at&&own&&totalCargo(f)>0)button(actions,'Выгрузить',()=>command('unload'),'',busy);
   if(at&&capture&&['idle','capture'].includes(f.status))for(const o of live.others||[]){if(o.node===id&&o.hostile)button(actions,'Атака · '+o.name+' / №'+(o.no||1),()=>command('attack_player',{home:o.home,enemyFleet:String(o.no||1)}),'danger',busy||f.hp<=0)}
   if(beacon?.mine&&beacon.voteUntil>srv()){line(actions,'Голосование '+timeLeft(beacon.voteUntil));for(const stop of beacon.candidates||[])button(actions,(beacon.voted===stop?'✓ ':'')+(nodes.get(stop)?.name.split(' · ').at(-1)||stop),()=>command('beacon_vote',{beacon:beacon.id,node:stop}),'',busy)}
   if(beacon?.mine&&beacon.towTarget&&beacon.towUntil>srv()){line(actions,'Доставка до: '+(nodes.get(beacon.towTarget)?.name||beacon.towTarget)+' · '+timeLeft(beacon.towUntil));if(at&&idle)button(actions,'Буксировать',()=>command('beacon_tow',{beacon:beacon.id}),'primary',busy)}
   if(live.stage4?.commandLevel&&live.alliance&&f.node!==f.home&&idle&&f.hp>0&&!stageMember(f)&&(claim||beacon||['pirate','boss'].includes(t?.kind)||['pirate_base','boss','boss_site'].includes(n.kind)))
    button(actions,'Собрать эскадру',()=>{openStage('rallies');command('rally_create',{node:id})},'primary',busy);
   if(capture&&Object.keys(capture.scores||{}).length)line(actions,Object.entries(capture.scores).map(([k,v])=>'['+k+'] '+Math.round(v/1000)+' c').join(' · '));
   if(at&&f.status!=='idle'&&f.status!=='capture')line(actions,(statusNames[f.status]||f.status)+' · '+timeLeft(f.until));
  }
  drawSoon();
 }
 function goHome(){if(!snapshot)return;const n=nodes.get(snapshot.home);if(n){view={x:n.x,z:n.z,s:Math.max(minScale(),Math.min(.4,Math.min(W,H)/1500))};clamp();select(n.id);drawSoon()}}
 function overview(){view={x:0,z:0,s:minScale()};$('atlasInfo').hidden=true;selected=null;drawSoon()}
 function zoom(f,x=W/2,y=H/2){const before=world(x,y);view.s*=f;clamp();const after=world(x,y);view.x+=before[0]-after[0];view.z+=before[1]-after[1];clamp();drawSoon()}
 function hit(x,y){let best=null,score=Infinity;for(const item of shown){const d=Math.hypot(x-item.x,y-item.y);if(d<=item.r+8&&d+(item.city?-3:0)<score){score=d+(item.city?-3:0);best=item.n}}if(best)select(best.id);else{$('atlasInfo').hidden=true;selected=null;drawSoon()}}
 function local(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,local(e));drag=local(e);if(pointers.size===1)gesture=false;else gesture=true});
 canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const p=local(e),old=pointers.get(e.pointerId);if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(p.x-other.x,p.y-other.y);if(a>5)zoom(b/a,(p.x+other.x)/2,(p.y+other.y)/2);gesture=true}else if(drag&&Math.hypot(p.x-drag.x,p.y-drag.y)>5||gesture){view.x-=(p.x-old.x)/view.s;view.z-=(p.y-old.y)/view.s;clamp();gesture=true;drawSoon()}pointers.set(e.pointerId,p)});
 canvas.addEventListener('pointerup',e=>{if(!gesture&&pointers.size===1){const p=local(e);hit(p.x,p.y)}pointers.delete(e.pointerId);drag=pointers.size?[...pointers.values()][0]:null});
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);drag=null;gesture=true});
 canvas.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);zoom(Math.exp(-e.deltaY*.0015),p.x,p.y)},{passive:false});
 canvas.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoom(1.3);else if(e.key==='-')zoom(1/1.3);else if(e.key==='ArrowLeft')view.x-=100/view.s;else if(e.key==='ArrowRight')view.x+=100/view.s;else if(e.key==='ArrowUp')view.z-=100/view.s;else if(e.key==='ArrowDown')view.z+=100/view.s;else return;e.preventDefault();clamp();drawSoon()});
 let onReturn=()=>{};
 function updateBar(){if(!live?.fleet)return;const f=live.fleet;const rem=f.until>srv()? ' '+timeLeft(f.until):'';const prizes=Object.values(live.prizes||{}).some(n=>n>0)?' · награда ждёт в порту':'';$('atlasFleetReadout').textContent='Флот №'+(f.no||1)+' · T'+f.tier+' · '+f.hp+'/'+f.maxHp+' HP · груз '+totalCargo(f)+'/'+f.capacity+' · '+(statusNames[f.status]||f.status)+rem+prizes;$('atlasReturn').hidden=f.node===f.home||f.status!=='idle';$('atlasReturn').disabled=commandBusy||!!pending;$('atlasRetry').hidden=!pending;$('atlasFleetBar').hidden=false}
 let allianceView='members',sharedBranch={alliance:'supply',season:'supply'};
 const sharedNames={supply:'Снабжение',fleet:'Флот',war:'Военное дело',support:'Поддержка',explore:'Разведка',hull:'Корпус',arms:'Вооружение',wind:'Навигация',rescue:'Спасение',repair:'Ремонт',hunt:'Охота',beacon:'Маяки'};
 const techMessages={TECH_SELECTED:'Выбрана технология альянса',TECH_DONATED:'Вклад принят',TECH_SEASON_STARTED:'Сезонное исследование начато',TECH_BUSY:'Очередь исследований занята',TECH_MAX:'Максимальный уровень',TECH_PRE:'Не изучена предыдущая технология',TECH_NO_FUNDING:'Нет активного сбора для этой технологии',TECH_DAILY_LIMIT:'Лимит 10 вкладов в сутки',TECH_RESOURCES:'Не хватает ресурсов',TECH_POINTS:'Не хватает эфирных знаков',TECH_ACADEMY:'Повысьте уровень академии',TECH_SEASON_END:'До конца сезона недостаточно времени',OFFICER_ONLY:'Выбор делает лидер или офицер'};
 Object.assign(msgCodes,techMessages);
 function techLabel(d,lv){const g=window.KVG?.EFFECTS?.[d.effect],v=lv>0?d.value+(lv-1)*(d.step||0):0;return (g?.n||d.effect)+' '+(d.effect.endsWith('_reduction')?'−':'+')+(d.effect.endsWith('_units')?Number(v.toFixed(2))+' ед.':Number((v*100).toFixed(2))+'%')}
 function groupResearch(root,scope){
  const cat=window.KVG?.SHARED_TECH;if(!cat||!live?.research){line(root,'Синхронизируем дерево исследований…');return;}
  const state=live.research[scope],defs=Object.entries(cat).filter(([id,d])=>d.scope===scope);
  if(!state){line(root,'Сначала создайте альянс или вступите в существующий.');button(root,'К альянсу',()=>{allianceView='members';alliancePanel(true)},'primary');return;}
  const levels=state.levels||{},job=state.job,branch=sharedBranch[scope],isAlliance=scope==='alliance';
  line(root,isAlliance?'Прогресс альянса: '+Object.values(levels).reduce((n,x)=>n+x,0)+'/150 ступеней. Каждый вклад 40 дерева, 25 металла, 2 кристалла.':'Сезон '+state.number+' · эфирные знаки '+state.points+' · до конца '+Math.ceil((state.end-srv())/86400000)+' д. · '+Object.values(levels).reduce((n,x)=>n+x,0)+'/200 ступеней.');
  line(root,isAlliance?'Доступно вкладов сегодня: '+(10-state.donatedToday)+'. Лидер или офицер выбирает проект; вклад могут делать все участники.':'Знаки выдаются за добычу и доставленные боевые награды. Бонусы сезона действуют на глобальной карте и сбрасываются при смене 28-дневного цикла.');
  if(job){const active=document.createElement('div');active.className='tech-active';const d=cat[job.id];line(active,(d?.n||job.id)+' · уровень '+job.to);
   if(job.end>0)line(active,'Завершение через '+timeLeft(job.end));else{line(active,'Вклады: '+job.funded+'/'+job.required);button(active,'Внести вклад',()=>command('alliance_donate',{tech:job.id}),'primary',commandBusy||!!pending||state.donatedToday>=10||live.wallet.wood<40||live.wallet.metal<25||live.wallet.crystal<2)}
   root.append(active);
  }
  const nav=document.createElement('div');nav.className='tech-nav';for(const b of [...new Set(defs.map(([,d])=>d.branch))])button(nav,sharedNames[b]||b,()=>{sharedBranch[scope]=b;alliancePanel(true)},branch===b?'primary':'');root.append(nav);
  const grid=document.createElement('div');grid.className='atlas-tech-grid';
  for(const [id,d] of defs.filter(([,d])=>d.branch===branch)){
   const lv=levels[id]||0,done=lv>=5,card=document.createElement('article');card.className='atlas-tech-card';const h=document.createElement('strong');h.textContent=d.n+' · '+lv+'/5';card.append(h);
   line(card,lv?techLabel(d,lv):'Не изучено');if(!done){line(card,'Следующий уровень: '+techLabel(d,lv+1));
    const pre=d.pre&&!levels[d.pre],need=Math.min(25,d.gate+lv),cost=d.points*(lv+1);
    let why=pre?'Сначала: '+cat[d.pre].n:job?'Очередь занята':isAlliance?!['leader','officer'].includes(state.role)?'Выбирает лидер или офицер':'':live.research.academyLevel<need?'Академия уровня '+need:state.points<cost?'Не хватает знаков':srv()+d.sec*(lv+1)*1000>=state.end?'Сезон близок к концу':'';
    line(card,isAlliance?'Требуется вкладов: '+(d.points+2*lv)+' · '+d.sec*(lv+1)+' с':'Знаки: '+cost+' · академия '+need+' · '+d.sec*(lv+1)+' с');
    button(card,isAlliance?'Выбрать проект':'Изучить',()=>command(isAlliance?'alliance_research':'season_research',{tech:id}),'primary',!!why||commandBusy||!!pending);
    if(why)line(card,why);
   }else line(card,'✓ Полностью изучено');
   grid.append(card);
  }
  root.append(grid);
 }
 function alliancePanel(force=false){
  if($('atlasAlliance').hidden)return;
  const a=live?.alliance,dir=live?.alliances||[],sig=JSON.stringify([a,dir,allianceView,live?.research,allianceView==='alliance'?live?.wallet:null,(allianceView!=='members'&&live?.research?.[allianceView]?.job?.end>0)?Math.floor(srv()/3000):0]);if(!force&&sig===allianceSignature)return;allianceSignature=sig;const root=$('atlasAllianceContent');root.replaceChildren();
  const tabs=document.createElement('div');tabs.className='tech-nav';for(const [mode,label] of [['members','Альянс'],['alliance','Исследования альянса'],['season','Сезонные исследования']])button(tabs,label,()=>{allianceView=mode;alliancePanel(true)},allianceView===mode?'primary':'');root.append(tabs);
  if(allianceView!=='members'){groupResearch(root,allianceView);return;}
  const row=(v)=>{const r=document.createElement('div');r.className='arow';const strong=document.createElement('strong');strong.textContent=v;r.append(strong);root.append(r);return r};
  if(a){row('['+a.tag+'] '+a.name+' · '+a.count+'/30');const roles={leader:'Лидер',officer:'Офицер',member:'Участник'};for(const m of a.members||[]){const r=row(m.name+' · '+roles[m.role]);if(a.role==='leader'&&m.role!=='leader'){button(r,'Офицер',()=>command('alliance_promote',{home:m.home}));button(r,'Передать лидерство',()=>{if(confirm('Передать лидерство этому игроку?'))command('alliance_transfer',{home:m.home})})}}button(root,'Покинуть альянс',()=>{if(confirm('Покинуть альянс?'))command('alliance_leave')},'danger')}
  else{row('Создать свой альянс');const r=document.createElement('div');r.className='arow';const tag=document.createElement('input');tag.placeholder='Тег SKY';tag.maxLength=5;const name=document.createElement('input');name.placeholder='Название';name.maxLength=24;r.append(tag,name);button(r,'Создать',()=>command('alliance_create',{tag:tag.value,name:name.value}),'primary');root.append(r);
   row('Вступить в альянс');const j=document.createElement('div');j.className='arow';const jt=document.createElement('input');jt.placeholder='Тег';jt.maxLength=5;j.append(jt);button(j,'Вступить',()=>command('alliance_join',{tag:jt.value}),'primary');root.append(j);
   for(const a of dir){const r=row('['+a.tag+'] '+a.name+' · '+a.count+'/30');button(r,'Вступить',()=>command('alliance_join',{tag:a.tag}),'',a.count>=30)}
  }
 }
 let stageView='fleet',chosenFleet=1,stageSignature='',contractTier=1;
 const crewNames={deck:'Палубная команда',marines:'Канониры',navigator:'Штурманы',engineers:'Инженеры',traders:'Грузчики'};
 const crewEffects={marines:'Урон',navigator:'Скорость',engineers:'Прочность и броня',traders:'Вместимость'};
 const capEffects={attack:'Урон',armor:'Броня',hp:'Прочность',cargo:'Трюм',speed:'Скорость'};
 const stageMessages={
  FLEET_BUILDING:'Строительство флота начато',FLEET_UPGRADING:'Модернизация начата',FLEET_SLOT_LOCKED:'Нет свободного места флота',FLEET_TIER_LOCKED:'Улучшите флагман и верфь',FLEET_MISSING:'Этот флот ещё не построен',SHIP_QUEUE:'Верфь занята другим флотом',NOT_ENOUGH_RESOURCES:'Не хватает ресурсов',CAPTAIN_HIRED:'Капитан нанят',CAPTAIN_OWNED:'Капитан уже в команде',CAPTAIN_LOCKED:'Нужны таверна и нужная глава',CAPTAIN_ASSIGNED:'Назначение: проверьте список флотов',CAPTAIN_REMOVED:'Капитан освобождён',CREW_TRAINED:'Команда обучена',CREW_LOCKED:'Повысьте таверну',
  RALLY_LOCKED:'Нужен штаб и глава 6',RALLY_CREATED:'Сбор эскадры открыт',RALLY_JOINED:'Вы вступили в эскадру',RALLY_LEFT:'Эскадра покинута / распущена',RALLY_MEMBER:'Флот в эскадре: сначала покиньте её',RALLY_NEUTRAL:'Соберите эскадру на нейтральном острове',RALLY_MISSING:'Эскадра недоступна',RALLY_STAGE:'Нужна готовая эскадра на точке сбора',RALLY_FULL:'Эскадра заполнена',RALLY_NEED_TWO:'Нужно хотя бы два участника',RALLY_LAUNCHED:'Эскадра отправлена',RALLY_CAPTURING:'Эскадра захватывает цель',RALLY_SALVO:'Совместный залп',RALLY_VICTORY:'Победа эскадры',RALLY_NO_TARGET:'Нет готовых флотов или противников',
  TRADE_LOCKED:'Постройте рынок',TRADE_LIMIT:'Достигнут лимит сделок',TRADE_MISSING:'Сделка недоступна',TRADE_EMPTY_HOLD:'Нужен здоровый корабль с пустым трюмом',TRADE_POSTED:'Предложение опубликовано, груз зарезервирован',TRADE_CANCELLED:'Предложение отменено, средства возвращены',TRADE_DEPARTED:'Торговый рейс отправлен',
  CONTRACT_LOCKED:'Нужны рынок, глава и ратуша требуемого уровня',CONTRACT_DONE:'Альянс уже принял этот заказ сегодня',CONTRACT_LIMIT:'Заняты места альянсовых доставок',CONTRACT_ITEMS:'Не хватает товаров',CONTRACT_DEPARTED:'Доставка альянса началась',
  FRONT_LOCKED:'Постройте штаб и откройте главу 6',FRONT_DEPLOYED:'Флот отправлен на межмировой фронт',FRONT_RETURNING:'Флот возвращается',FRONT_NOT_DEPLOYED:'Флот не находится на фронте',FRONT_SALVO:'Межмировой залп',FRONT_REWARD:'Награда уже получена или вклад ещё мал',FRONT_REWARDED:'Сезонная награда получена'
 };
 Object.assign(msgCodes,stageMessages);
 const stageTabs=[['fleet','Флоты'],['captains','Капитаны'],['crew','Экипажи'],['rallies','Эскадры'],['trade','Торговля'],['contracts','Контракты'],['front','Межмировой фронт']];
 const tradeDraft={give:'wood',giveQty:'30',ask:'metal',askQty:'20',scope:'world'};
 const busyStage=()=>commandBusy||!!pending;
 const docked=f=>!!f&&f.node===f.home&&f.status==='idle'&&f.until<=srv();
 const stageMember=f=>live?.stage4?.rallies?.find(r=>r.members?.some(m=>m.mine&&m.fleet===f?.no));
 const siteName=id=>nodes.get(id)?.name||id||'—';
 const stageText=(parent,txt)=>{let p=document.createElement('p');p.textContent=txt;parent.append(p);return p};
 function stageCard(parent,title,description){const c=document.createElement('article');c.className='stage4-card';const h=document.createElement('h3');h.textContent=title;c.append(h);if(description)stageText(c,description);parent.append(c);return c}
 function stageGrid(root){let g=document.createElement('div');g.className='stage4-grid';root.append(g);return g}
 function stageSelect(parent,caption,options,value,change){const label=document.createElement('label');label.className='stage4-field';const span=document.createElement('span');span.textContent=caption;const s=document.createElement('select');for(const [v,name] of options){const o=document.createElement('option');o.value=v;o.textContent=name;s.append(o)}s.value=value;s.onchange=()=>change(s.value);label.append(span,s);parent.append(label);return s}
 function stageInput(parent,caption,value,change){const l=document.createElement('label');l.className='stage4-field';const span=document.createElement('span');span.textContent=caption;const i=document.createElement('input');i.type='number';i.min='1';i.max='5000';i.step='1';i.value=value;i.oninput=()=>change(i.value);l.append(span,i);parent.append(l);return i}
 function selectFleet(n){
  if(!live||commandBusy||pending||!live.fleets?.some(f=>f.no===n))return;
  chosenFleet=n;live.fleet=live.fleets.find(f=>f.no===n);live.targets=[];live.others=[];stageSignature='';
  updateBar();if(selected)select(selected);stagePanel(true);drawSoon();tick();
 }
 function openStage(mode='fleet'){stageView=stageTabs.some(([v])=>v===mode)?mode:'fleet';stageSignature='';$('atlasAlliance').hidden=true;$('atlasStage4').hidden=false;$('atlasStage4').scrollTop=0;stagePanel(true)}
 function stagePanel(force=false){
  const panel=$('atlasStage4');if(panel.hidden)return;
  const root=$('atlasStage4Content'),d=live?.stage4,f=live?.fleet,busy=busyStage();
  if(!force&&root.contains(document.activeElement)&&['INPUT','SELECT'].includes(document.activeElement.tagName))return;
  const part=stageView==='fleet'?d?.slots:stageView==='captains'?d?.captains:stageView==='crew'?d?.tavernLevel:stageView==='rallies'?d?.rallies:stageView==='trade'?[d?.trades,d?.credits]:stageView==='contracts'?d?.contracts:d?.front;
  const sig=JSON.stringify([stageView,chosenFleet,live?.fleets,part,live?.wallet,live?.alliance?.tag,busy,contractTier]);
  if(!force&&sig===stageSignature)return;stageSignature=sig;const scroll=panel.scrollTop;root.replaceChildren();
  const nav=document.createElement('div');nav.className='tech-nav';for(const [mode,name] of stageTabs)button(nav,name,()=>openStage(mode),stageView===mode?'primary':'');root.append(nav);
  if(!d||!f){stageText(root,'Синхронизируем данные флота…');return;}
  const current=()=>f.no||1;
  const eligible=docked(f)&&!stageMember(f);
  const selector=document.createElement('div');selector.className='tech-nav stage4-select';for(const ship of live.fleets||[f])button(selector,'Флот №'+ship.no+' · T'+ship.tier,()=>selectFleet(ship.no),ship.no===current()?'primary':'',busy);root.append(selector);
  if(stageView==='fleet'){
   stageText(root,'Места флота: '+(live.fleets?.length||1)+' / '+d.slots+' · штаб '+d.commandLevel+' · ратуша '+d.hall+'. Построенные корабли действуют независимо.');
   const g=stageGrid(root);for(const ship of live.fleets||[f]){
    let c=stageCard(g,(ship.no===1?'Флагман':'Флот №'+ship.no)+' · T'+ship.tier,(statusNames[ship.status]||ship.status)+(ship.until>srv()?' · '+timeLeft(ship.until):''));
    const hp=document.createElement('progress');hp.max=Math.max(1,ship.maxHp);hp.value=ship.hp;hp.setAttribute('aria-label','Прочность');c.append(hp);
    line(c,ship.hp+'/'+ship.maxHp+' HP · урон '+ship.attack+' · броня '+ship.armor);line(c,'Скорость '+Number(ship.speed.toFixed(1))+' · трюм '+totalCargo(ship)+'/'+ship.capacity);
    line(c,(d.captains.find(x=>x.id===ship.captain)?.name||'Без капитана')+' · '+(crewNames[ship.crew]||'Команда')+' '+ship.crewLevel);
    button(c,ship.no===current()?'Выбран':'Выбрать',()=>selectFleet(ship.no),ship.no===current()?'primary':'',busy||ship.no===current());
   }
   const next=(live.fleets?.length||1)+1,queue=(live.fleets||[]).some(z=>['building','upgrading'].includes(z.status));
   let c=stageCard(root,'Верфь экспедиционного флота',next<=d.slots?'Новый корабль T1 · '+300*(next-1)+' дерева · '+200*(next-1)+' металла · '+15*(next-1)+' кристаллов.':'Флот 2: ратуша III и штаб I. Флот 3: ратуша V и штаб III.');
   button(c,'Построить следующий флот',()=>command('fleet_build'),'primary',busy||!eligible||next>d.slots||queue);
   if(current()>1&&f.tier<5)button(c,'Улучшить T'+f.tier+' → T'+(f.tier+1)+' · '+250*f.tier+' дерева / '+150*f.tier+' металла / '+12*f.tier+' кристаллов',()=>command('fleet_upgrade'),'primary',busy||!eligible||queue||f.tier>=Math.min(d.flagshipTier,d.shipyardLevel));
   if(current()===1)line(c,'Первый флот получает уровень от основного корабля в городской верфи.');
  }else if(stageView==='captains'){
   stageText(root,'Капитаны получают опыт за добычу, сражения и доставку. Уровни 1–30; назначение только в порту и только на один флот.');
   const g=stageGrid(root);for(const cap of d.captains||[]){
    let c=stageCard(g,cap.name,cap.role+' · '+(cap.owned?'уровень '+cap.level:'Не нанят'));
    if(cap.owned){const next=cap.level>=30?'Максимум опыта':cap.xp+' / '+(100*cap.level*(cap.level+1)/2)+' опыта';line(c,next+' · '+capEffects[cap.bonus]+' +'+(2.5+.4*cap.level).toFixed(1)+'%');
     if(cap.fleet)line(c,'Назначен: флот №'+cap.fleet);
     if(cap.fleet===current())button(c,'Снять назначение',()=>command('captain_unassign'),'',busy||!eligible);
     else button(c,'Назначить на флот №'+current(),()=>command('captain_assign',{captain:cap.id}),'primary',busy||!eligible||!!cap.fleet);
    }else{line(c,'Глава '+cap.chapter+' · '+cap.price+' дерева / '+Math.floor(cap.price/2)+' металла / 10 кристаллов');
     button(c,'Нанять',()=>command('captain_hire',{captain:cap.id}),'primary',busy||!d.tavernLevel||live.chapter<cap.chapter);}
   }
  }else if(stageView==='crew'){
   stageText(root,'Таверна: уровень '+d.tavernLevel+'. Выбранный флот: '+crewNames[f.crew]+' '+f.crewLevel+'. Обучение и смена специальности выполняются в порту.');
   const g=stageGrid(root);for(const k of Object.keys(crewEffects)){const lv=f.crew===k?f.crewLevel+1:1;const c=stageCard(g,crewNames[k],crewEffects[k]+' +'+(2.5*Math.min(5,lv))+'% на уровне '+Math.min(5,lv));line(c,'Цена: '+60*lv+' дерева, '+40*lv+' металла, '+4*lv+' кристалла');
    button(c,f.crew===k?'Повысить до '+lv:'Обучить',()=>command('crew_train',{crew:k}),'primary',busy||!eligible||lv>d.tavernLevel||lv>5);}
  }else if(stageView==='rallies'){
   stageText(root,'Собирайте участников на одном нейтральном острове. Лидер запускает общий рейс; скорость группы определяется самым медленным кораблём.');
   if(!live.alliance){stageText(root,'Для эскадры нужен альянс.');button(root,'Создать или вступить',()=>{$('atlasStage4').hidden=true;allianceView='members';$('atlasAlliance').hidden=false;alliancePanel(true)},'primary');}
   else{
    const target=nodes.get(selected);if(target&&['pirate_base','boss','boss_site','alliance_site','beacon','beacon_stop'].includes(target.kind)||target&&(live.claims||[]).some(z=>z.node===target.id)||(target&&(live.beacons||[]).some(z=>z.node===target.id))){button(root,'Собрать эскадру к цели «'+target.name+'»',()=>command('rally_create',{node:target.id}),'primary',busy||!d.commandLevel||f.status!=='idle'||f.hp<=0||f.node===f.home||!!stageMember(f));}
    else stageText(root,'Выберите на карте пиратов, босса, маяк или территорию как цель.');
    for(const r of d.rallies||[]){const me=r.members?.find(m=>m.mine),c=stageCard(root,siteName(r.target),(r.status==='forming'?'Сбор':r.status==='march'?'Общий рейс':'Сражение')+' · '+(r.members?.length||0)+'/'+r.capacity+' · лидер '+r.leaderName);line(c,'Точка сбора: '+siteName(r.stage)+' · '+timeLeft(r.deadline));for(const m of r.members||[])line(c,(m.mine?'Вы':m.name)+' · флот '+m.fleet+' · '+(statusNames[m.status]||m.status)+' · '+m.hp+' HP');
     if(r.status==='forming'&&!me){if(f.node!==r.stage){button(c,'Показать сбор',()=>{panel.hidden=true;select(r.stage);const n=nodes.get(r.stage);if(n){view.x=n.x;view.z=n.z;drawSoon()}},'');button(c,'Лететь к сбору',()=>command('move',{node:r.stage}),'primary',busy||f.status!=='idle'||!!stageMember(f));}else button(c,'Вступить выбранным флотом',()=>command('rally_join',{rally:r.id}),'primary',busy||f.status!=='idle'||!!stageMember(f));}
     if(me&&r.status!=='march')button(c,r.leader?'Распустить':'Покинуть',()=>command('rally_leave',{rally:r.id}),'',busy||me.fleet!==current());
     if(r.leader&&r.status==='forming')button(c,'Начать совместный рейс',()=>command('rally_launch',{rally:r.id}),'primary',busy||(r.members?.length||0)<2);
     if(r.leader&&r.status==='battle'){button(c,'Совместный залп',()=>command('rally_strike',{rally:r.id}),'danger',busy);if((live.claims||[]).some(z=>z.node===r.target)||(live.beacons||[]).some(z=>z.node===r.target))button(c,'Общий захват',()=>command('rally_capture',{rally:r.id}),'primary',busy);}
    }
    if(!d.rallies?.length)stageText(root,'Активных эскадр пока нет.');
   }
  }else if(stageView==='trade'){
   stageText(root,'Обмен с игроками в своём мире. Ресурсы продавца резервируются; покупатель отправляет настоящий рейс к порту продавца и обратно. Обе стороны получают груз после возвращения.');
   if(!d.marketLevel)stageText(root,'Постройте рынок, чтобы размещать предложения и принимать сделки.');
   const form=stageCard(root,'Новое предложение');const fields=document.createElement('div');fields.className='stage4-fields';form.append(fields);
   stageSelect(fields,'Отдаю',Object.entries(resName),tradeDraft.give,v=>tradeDraft.give=v);stageInput(fields,'Количество',tradeDraft.giveQty,v=>tradeDraft.giveQty=v);
   stageSelect(fields,'Получаю',Object.entries(resName),tradeDraft.ask,v=>tradeDraft.ask=v);stageInput(fields,'Количество',tradeDraft.askQty,v=>tradeDraft.askQty=v);
   stageSelect(form,'Доступ', [['world','Весь мир'],['alliance','Только альянс']],tradeDraft.scope,v=>tradeDraft.scope=v);
   button(form,'Разместить обмен',()=>{if(tradeDraft.give===tradeDraft.ask||!/^\d{1,4}$/.test(tradeDraft.giveQty)||!/^\d{1,4}$/.test(tradeDraft.askQty))return tell('Укажите разные ресурсы и целые количества.');command('trade_offer',{...tradeDraft})},'primary',busy||!d.marketLevel);
   if(Object.values(d.credits||{}).some(n=>n>0))stageText(root,'В резерве до появления свободного места склада: '+Object.entries(d.credits).map(([k,n])=>resName[k]+' '+n).join(' · '));
   for(const o of d.trades||[]){if(['cancelled','complete'].includes(o.status)&&!o.own&&!o.buyer)continue;let c=stageCard(root,(o.own?'Моё предложение':o.seller)+' · '+(o.scope==='alliance'?'Альянс':'Мир'),resName[o.give]+' '+o.giveQty+' ↔ '+resName[o.ask]+' '+o.askQty);
    line(c,o.status==='open'?'Открыто':o.status==='transit'?'В пути · '+timeLeft(o.eta):o.status==='complete'?'Доставлено':'Отменено');
    if(o.own&&o.status==='open')button(c,'Отменить и вернуть груз',()=>command('trade_cancel',{offer:o.id}),'',busy);
    if(!o.own&&o.status==='open')button(c,'Принять · отправить флот №'+current(),()=>command('trade_accept',{offer:o.id}),'primary',busy||!d.marketLevel||!eligible||f.hp<=0||totalCargo(f)>0||Math.max(o.giveQty,o.askQty)>f.capacity);
   }
  }else if(stageView==='contracts'){
   stageText(root,'50 ежедневных заказов альянса. Один заказ — один участник, две точки доставки и возврат. Товары расходуются при отправлении, награда — после рейса.');
   const levels=document.createElement('div');levels.className='tech-nav';for(let i=1;i<=5;i++)button(levels,'Уровень '+i,()=>{contractTier=i;stagePanel(true)},contractTier===i?'primary':'');root.append(levels);
   if(!live.alliance)stageText(root,'Вступите в альянс для выполнения заказов.');const g=stageGrid(root);
   for(const c of (d.contracts||[]).filter(z=>z.tier===contractTier)){const x=stageCard(g,c.name.replace('Доставка: ',''),'Товар: '+(window.KVG?.ITEM?.[c.item]?.n||c.item)+' · '+c.available+'/'+c.qty);line(x,'Награда: '+c.wood+' дерева / '+c.metal+' металла / '+c.crystal+' кристаллов · опыт '+c.xp);if(c.status){line(x,c.status==='complete'?'Доставлено альянсом':'В пути · '+timeLeft(c.eta));if(c.mine&&c.first)line(x,siteName(c.first)+' → '+siteName(c.second));}
    else button(x,'Отправить флот №'+current(),()=>command('contract_start',{contract:c.id}),'primary',busy||!live.alliance||!eligible||!d.marketLevel||d.hall<c.hall||live.chapter<c.chapter||c.available<c.qty||f.hp<=0||totalCargo(f)>0);}
  }else if(stageView==='front'){
   const front=d.front;if(!front){stageText(root,'Межмировой фронт недоступен.');return;}
   stageText(root,'Сезон '+front.cycle+' · до конца '+Math.max(0,Math.ceil((front.end-srv())/86400000))+' д. Четыре мира борются за шесть портов: время бесспорного контроля приносит очки миру и участникам.');
   const rank=stageCard(root,'Рейтинг миров');for(const q of front.ranking||[])line(rank,'Мир '+q.world.split('_').pop()+(q.world===live.world?' (ваш)':'')+' · '+Math.floor(q.score/1000)+' очков');
   for(const p of front.personal||[]){const c=stageCard(root,'Личный вклад · сезон '+p.cycle,Math.floor(p.score/1000)+' очков контроля · '+p.damage+' урона');button(c,p.claimed?'Награда получена':'Получить награду',()=>command('front_claim',{cycle:String(p.cycle)}),'primary',busy||p.claimed||(p.score<60000&&p.damage<100));}
   const dep=front.deployments?.find(z=>z.fleet===current());if(dep){const c=stageCard(root,'Флот №'+current()+' на фронте',dep.return?'Возвращается · '+timeLeft(dep.return):dep.arrival>srv()?'Прибытие · '+timeLeft(dep.arrival):'На посту · '+dep.hp+'/'+dep.maxHp+' HP');if(!dep.return)button(c,'Вернуться в порт',()=>command('front_return'),'primary',busy);}
   const g=stageGrid(root);for(const s of front.sites||[]){const c=stageCard(g,s.name,'Вес контроля ×'+s.weight);line(c,Object.keys(s.forces||{}).length?Object.entries(s.forces).map(([w,n])=>'Мир '+w.split('_').pop()+': '+n+' фл.').join(' · '):'Нет прибывших флотов');if(Object.keys(s.scores||{}).length)line(c,Object.entries(s.scores).map(([w,n])=>'Мир '+w.split('_').pop()+' '+Math.floor(n/1000)).join(' · '));
    if(!dep)button(c,'Отправить выбранный флот',()=>command('front_deploy',{site:s.id}),'primary',busy||!eligible||!d.commandLevel||live.chapter<6||f.hp<=0);
    if(dep&&dep.site===s.id&&!dep.return&&dep.arrival<=srv())for(const e of s.enemies||[]){line(c,e.name+' · мир '+e.world.split('_').pop()+' · '+e.hp+'/'+e.maxHp+' HP');button(c,'Атаковать '+e.name,()=>command('front_attack',{enemy:e.id}),'danger',busy||dep.cooldown>srv()||e.cooldown>srv()||dep.hp<=0);}
   }
  }
  panel.scrollTop=scroll;
 }
 function applyLive(j){if(!j?.fleet||live&&j.serverTime<live.serverTime)return;live=j;chosenFleet=j.fleet.no||1;clock0=j.serverTime;clockLocal=performance.now();$('atlasStatus').textContent='Экспедиции · '+(j.alliance?'['+j.alliance.tag+'] '+j.alliance.name:'Без альянса')+' · дерево '+j.wallet.wood+' / металл '+j.wallet.metal+' / кристаллы '+j.wallet.crystal;updateBar();if(selected&&nodes.has(selected))select(selected);alliancePanel();stagePanel();drawSoon()}
 async function tick(){if(!active||!snapshot||loading||tickBusy||commandBusy||pending)return;tickBusy=true;const gen=turn,slot=chosenFleet;try{const j=await request(slot===1?{op:'map_tick'}:{op:'map_tick',fleet:String(slot)});if(active&&gen===turn&&slot===chosenFleet){if(j.ok||j.code==='FLEET_MISSING'&&j.live)applyLive(j.live);else if(j.code!=='RATE_LIMIT')$('atlasStatus').textContent=msgCodes[j.code]||'Сервер экспедиций недоступен'}}catch(e){if(active&&gen===turn)$('atlasStatus').textContent='Связь прервана. Сервер сохранит флот.'}finally{if(gen===turn)tickBusy=false}}
 async function command(action,args={}){
  if(!active||commandBusy||!live)return;
  if(!pending)pending={op:'map_action',id:'map-'+crypto.randomUUID(),action,args:chosenFleet===1?args:{...args,fleet:String(chosenFleet)}};else if(action!==pending.action)return tell('Сначала повторите запрос');
  commandBusy=true;const gen=turn;updateBar();if(selected)select(selected);stagePanel(true);
  try{const j=await request(pending);if(!active||gen!==turn)return;pending=null;applyLive(j.live);tell((msgCodes[j.code]|| (j.ok?'Готово':'Команда отклонена'))+(Number.isFinite(j.damage)?' · урон '+j.damage+' · потери HP '+j.lost:'')+(j.duration?' · '+Math.ceil(j.duration/1000)+' с':''));alliancePanel(true);stagePanel(true)}
  catch(e){if(active&&gen===turn)tell('Ответ потерян. Повторите тот же запрос без двойного действия.')}
  finally{if(active&&gen===turn){commandBusy=false;updateBar();if(selected)select(selected);alliancePanel(true);stagePanel(true);drawSoon()}}
 }
 function close(){active=false;turn++;loading=false;tickBusy=false;commandBusy=false;clearInterval(poll);clearInterval(anim);clearTimeout(messageTimer);el.hidden=true;snapshot=null;live=null;pending=null;selected=null;nodes.clear();cities.clear();pointers.clear();$('atlasFleetBar').hidden=true;$('atlasMessage').hidden=true;$('atlasAlliance').hidden=true;$('atlasStage4').hidden=true;if(frame){cancelAnimationFrame(frame);frame=0}}
 async function refresh(initial=false){
  if(!active||loading||commandBusy)return;loading=true;const current=++turn;tickBusy=false;$('atlasReload').disabled=true;$('atlasStatus').textContent='Получаем карту с сервера…';
  try{const j=await request({op:'map'});if(!active||current!==turn)return;
   if(!j.ok){$('atlasStatus').textContent=({MAP_LOCKED:'Карта откроется после 3-й главы.',WORLD_FULL:'В стартовом архипелаге нет свободных участков.',RATE_LIMIT:'Подождите несколько секунд и обновите карту.',NO_PORT:'Сначала создайте порт.'})[j.code]||'Карта пока недоступна.';return}
   if(!Array.isArray(j.nodes)||!Array.isArray(j.regions)||!Array.isArray(j.edges)||!Array.isArray(j.cities))throw Error('snapshot');
   snapshot=j;nodes=new Map(j.nodes.map(n=>[n.id,n]));cities=new Map(j.cities.map(c=>[c.node,c]));
   $('atlasTitle').textContent=j.name+' · мир '+j.world.split('_').pop();$('atlasStatus').textContent='Подключаем экспедиционный флот…';$('atlasHome').disabled=!nodes.has(j.home);$('atlasOverview').disabled=false;
   if(initial)goHome();else if(selected&&nodes.has(selected))select(selected);drawSoon();
  }catch(e){if(active&&current===turn)$('atlasStatus').textContent='Нет связи с сервером карты. Нажмите «Обновить».'}
  finally{if(active&&current===turn){loading=false;$('atlasReload').disabled=false;tick()}}
 }
 function open(fetchSnapshot,back,researchScope=null){
  request=fetchSnapshot;onReturn=back;active=true;chosenFleet=1;stageSignature='';const stage=typeof researchScope==='string'&&researchScope.startsWith('stage-');allianceView=researchScope==='season'?'season':researchScope==='alliance'?'alliance':'members';$('atlasAlliance').hidden=!researchScope||stage;$('atlasStage4').hidden=!stage;if(stage)stageView=researchScope.slice(6);snapshot=null;live=null;pending=null;nodes.clear();cities.clear();filter='all';allianceSignature='';$('atlasFilter').value='all';$('atlasTitle').textContent='Глобальная карта';$('atlasInfo').hidden=true;$('atlasHome').disabled=true;$('atlasOverview').disabled=true;el.hidden=false;resize();canvas.focus({preventScroll:true});if(stage)stagePanel(true);else if(researchScope)alliancePanel(true);refresh(true);clearInterval(poll);clearInterval(anim);poll=setInterval(tick,3000);anim=setInterval(()=>{if(active&&live){updateBar();if(['travel','tow','rescued','trade','contract'].includes(live.fleet?.status))drawSoon()}},180)
 }
 function nearest(kind){const p=fleetPos(live?.fleet)||nodes.get(snapshot.home);if(!p)return;let best=null,d=Infinity;for(const n of nodes.values()){if(n.kind!==kind)continue;const x=Math.hypot(n.x-p.x,n.z-p.z);if(x<d){best=n;d=x}}if(best){filter='all';$('atlasFilter').value='all';view={x:best.x,z:best.z,s:Math.max(minScale(),Math.min(.6,Math.min(W,H)/800))};clamp();select(best.id);drawSoon()}}
 function focusFleet(){const f=live?.fleet,p=fleetPos(f);if(!p)return;view={x:p.x,z:p.z,s:Math.max(minScale(),Math.min(.65,Math.min(W,H)/950))};clamp();select(f.node);drawSoon()}
 $('atlasClose').onclick=close;$('atlasHome').onclick=goHome;$('atlasFleet').onclick=focusFleet;$('atlasCommandBtn').onclick=()=>openStage('fleet');$('atlasStage4Close').onclick=()=>{$('atlasStage4').hidden=true};$('atlasAllianceBtn').onclick=()=>{$('atlasStage4').hidden=true;allianceView='members';$('atlasAlliance').hidden=false;alliancePanel(true)};$('atlasAllianceClose').onclick=()=>{$('atlasAlliance').hidden=true};$('atlasReturn').onclick=()=>command('return');$('atlasRetry').onclick=()=>{if(pending)command(pending.action,pending.args)};$('atlasOverview').onclick=overview;$('atlasReload').onclick=()=>refresh(!snapshot);$('atlasPlus').onclick=()=>zoom(1.4);$('atlasMinus').onclick=()=>zoom(1/1.4);$('atlasInfoClose').onclick=()=>{$('atlasInfo').hidden=true;selected=null;drawSoon()};$('atlasInfoHome').onclick=()=>{close();onReturn()};$('atlasFilter').onchange=e=>{filter=e.target.value;drawSoon()};window.addEventListener('resize',()=>{if(active)resize()});document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){if(!$('atlasStage4').hidden)$('atlasStage4').hidden=true;else if(!$('atlasAlliance').hidden)$('atlasAlliance').hidden=true;else close()}});
 window.KVAtlas={open,close};
})();
