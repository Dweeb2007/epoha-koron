/* M2b: shared atlas with authenticated server expeditions. All content and the assigned home come from an authenticated server snapshot. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const el=$('atlas'), canvas=$('atlasCanvas'), ctx=canvas.getContext('2d');
 let snapshot=null, request=null, turn=0, loading=false, active=false,live=null,clock0=0,clockLocal=0,poll=null,anim=null,messageTimer=null,tickBusy=false,commandBusy=false,pending=null,allianceSignature='';
 const statusNames={idle:'На стоянке',travel:'В рейсе',gather:'Добыча',combat:'Бой',repair:'Ремонт',rescued:'Спасательная буксировка',capture:'Контроль участка',tow:'Буксировка маяка'};
 const resName={wood:'Дерево',metal:'Металл',crystal:'Кристаллы'};
 const msgCodes={DEPARTED:'Корабль отправлен',GATHERING:'Добыча началась',VICTORY:'Победа! Награда доступна в порту',SALVO:'Залп завершён',DEFEAT:'Флот выведен из строя. Возврат в порт',PVP_SALVO:'Сражение флотов',REPAIRING:'Ремонт начат',ALLIANCE_CREATED:'Альянс создан',ALLIANCE_JOINED:'Вы вступили в альянс',ALLIANCE_LEFT:'Вы вышли из альянса',CAPTURING:'Удерживайте участок до конца окна',CAPTURE_LEFT:'Флот покинул зону контроля',VOTED:'Голос принят',ALREADY_OWNED:'Этот участок уже ваш',FLEET_BUSY:'Флот занят. Дождитесь завершения',REPAIR_REQUIRED:'Сначала отремонтируйте корабль',CARGO_FULL:'Трюм полон. Вернитесь домой',DEPLETED:'Ресурс исчерпан',RESPAWNING:'Враг восстанавливается',MAP_LOCKED:'Доступ откроется в следующей главе',BAD_TARGET:'Недоступная цель',NO_ROUTE:'Нет открытого маршрута',NOT_ENOUGH_METAL:'Недостаточно металла для ремонта',AT_HOME_REQUIRED:'Нужно вернуться в порт',FULL_HP:'Корабль уже исправен',BAD_NAME:'Тег: 3–5 латинских букв/цифр. Название: 2–24 символа',TAG_TAKEN:'Тег уже занят',NO_ALLIANCE:'Альянс не найден',ALLIANCE_FULL:'В альянсе нет мест',ALREADY_MEMBER:'Вы уже в альянсе',JOIN_ALLIANCE:'Сначала вступите в альянс',TRANSFER_LEADERSHIP:'Сначала передайте лидерство',LEADER_ONLY:'Доступно лидеру',PVP_LOCKED:'PvP доступно в зоне контроля с главы 6',SAFE_ZONE:'Здесь бой с игроком запрещён',FRIENDLY:'Союзников атаковать нельзя',INACTIVE_BEACON:'Маяк сейчас на другой стоянке',BEACON_BUSY:'Идёт голосование или доставка маяка',NO_VOTE:'Голосование закрыто',NO_TOW:'Буксировка недоступна',TOW_TOO_LATE:'Не успеть доставить маяк в срок',RATE_LIMIT:'Подождите несколько секунд',ID_REUSED:'Команда уже использована'};
 const srv=()=>clock0+Math.max(0,performance.now()-clockLocal);
 const totalCargo=f=>Object.values(f?.cargo||{}).reduce((a,b)=>a+(Number(b)||0),0);
 const timeLeft=t=>{let sec=Math.max(0,Math.ceil((t-srv())/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
 function tell(text){const m=$('atlasMessage');m.textContent=text;m.hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>m.hidden=true,4000)}
 function fleetPos(f){if(!f)return null;if(['travel','tow','rescued'].includes(f.status)&&f.path?.length>1){let t=Math.max(0,srv()-f.start);for(let i=1;i<f.path.length;i++){const a=f.path[i-1],b=f.path[i];if(t<=b.ms||i===f.path.length-1){const q=Math.max(0,Math.min(1,(t-a.ms)/Math.max(1,b.ms-a.ms)));return {x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q}}}}return f.position||nodes.get(f.node)}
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
  if(live){const others=(live.others||[]).map(o=>({f:o,pos:o.position,own:false}));const self=live.fleet;others.push({f:self,pos:fleetPos(self),own:true});
   for(const {f,pos,own} of others){if(!pos)continue;const [x,y]=screen(pos.x,pos.z);if(x<-60||x>W+60||y<-60||y>H+60)continue;const size=own?Math.max(35,Math.min(65,view.s*130)):36;const img=shipSprite(f.tier);
    ctx.beginPath();ctx.ellipse(x,y+size*.15,size*.55,size*.22,0,0,Math.PI*2);ctx.strokeStyle=own?'#ffdf7e':f.hostile?'#ff7b83':'#7ae4f0';ctx.lineWidth=2.5;ctx.stroke();
    if(img.complete&&img.naturalWidth)ctx.drawImage(img,x-size*.5,y-size*.70,size,size);else{ctx.fillStyle=own?'#ffe08b':'#92faff';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x-9,y+9);ctx.lineTo(x+9,y+9);ctx.closePath();ctx.fill()}
    ctx.fillStyle='#102643';ctx.fillRect(x-size*.36,y-size*.76,size*.72,4);ctx.fillStyle=own?'#7be8ab':'#fd9986';ctx.fillRect(x-size*.36,y-size*.76,size*.72*Math.max(0,Math.min(1,f.hp/f.maxHp)),4);
    if(view.s>.1||own)label(x,y+size*.22,own?'Мой флот':(f.alliance?'['+f.alliance+'] ':'')+f.name,own)
   }
  }
 }
 function select(id){
  selected=id;const n=nodes.get(id),city=cities.get(id);if(!n)return;const own=id===snapshot.home,f=live?.fleet,at=f?.node===id&& !['travel','tow','rescued'].includes(f.status),idle=f?.status==='idle'&&f.until<=srv(),busy=commandBusy||!!pending;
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
   if(at&&capture&&['idle','capture'].includes(f.status))for(const o of live.others||[]){if(o.node===id&&o.hostile)button(actions,'Атака · '+o.name,()=>command('attack_player',{home:o.home}),'danger',busy||f.hp<=0)}
   if(beacon?.mine&&beacon.voteUntil>srv()){line(actions,'Голосование '+timeLeft(beacon.voteUntil));for(const stop of beacon.candidates||[])button(actions,(beacon.voted===stop?'✓ ':'')+(nodes.get(stop)?.name.split(' · ').at(-1)||stop),()=>command('beacon_vote',{beacon:beacon.id,node:stop}),'',busy)}
   if(beacon?.mine&&beacon.towTarget&&beacon.towUntil>srv()){line(actions,'Доставка до: '+(nodes.get(beacon.towTarget)?.name||beacon.towTarget)+' · '+timeLeft(beacon.towUntil));if(at&&idle)button(actions,'Буксировать',()=>command('beacon_tow',{beacon:beacon.id}),'primary',busy)}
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
 function updateBar(){if(!live?.fleet)return;const f=live.fleet;const rem=f.until>srv()? ' '+timeLeft(f.until):'';const prizes=Object.values(live.prizes||{}).some(n=>n>0)?' · награда ждёт в порту':'';$('atlasFleetReadout').textContent='Флот '+f.tier+' · '+f.hp+'/'+f.maxHp+' HP · груз '+totalCargo(f)+'/'+f.capacity+' · '+(statusNames[f.status]||f.status)+rem+prizes;$('atlasReturn').hidden=f.node===f.home||f.status!=='idle';$('atlasReturn').disabled=commandBusy||!!pending;$('atlasRetry').hidden=!pending;$('atlasFleetBar').hidden=false}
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
 function applyLive(j){if(!j?.fleet||live&&j.serverTime<live.serverTime)return;live=j;clock0=j.serverTime;clockLocal=performance.now();$('atlasStatus').textContent='Экспедиции · '+(j.alliance?'['+j.alliance.tag+'] '+j.alliance.name:'Без альянса')+' · дерево '+j.wallet.wood+' / металл '+j.wallet.metal+' / кристаллы '+j.wallet.crystal;updateBar();if(selected&&nodes.has(selected))select(selected);alliancePanel();drawSoon()}
 async function tick(){if(!active||!snapshot||loading||tickBusy||commandBusy||pending)return;tickBusy=true;const gen=turn;try{const j=await request({op:'map_tick'});if(active&&gen===turn){if(j.ok)applyLive(j.live);else if(j.code!=='RATE_LIMIT')$('atlasStatus').textContent=msgCodes[j.code]||'Сервер экспедиций недоступен'}}catch(e){if(active&&gen===turn)$('atlasStatus').textContent='Связь прервана. Сервер сохранит флот.'}finally{if(gen===turn)tickBusy=false}}
 async function command(action,args={}){
  if(!active||commandBusy||!live)return;
  if(!pending)pending={op:'map_action',id:'map-'+crypto.randomUUID(),action,args};else if(action!==pending.action)return tell('Сначала повторите запрос');
  commandBusy=true;const gen=turn;updateBar();if(selected)select(selected);
  try{const j=await request(pending);if(!active||gen!==turn)return;pending=null;applyLive(j.live);tell((msgCodes[j.code]|| (j.ok?'Готово':'Команда отклонена'))+(Number.isFinite(j.damage)?' · урон '+j.damage+' · потери HP '+j.lost:'')+(j.duration?' · '+Math.ceil(j.duration/1000)+' с':''));alliancePanel(true)}
  catch(e){if(active&&gen===turn)tell('Ответ потерян. Повторите тот же запрос без двойного действия.')}
  finally{if(active&&gen===turn){commandBusy=false;updateBar();if(selected)select(selected);alliancePanel(true);drawSoon()}}
 }
 function close(){active=false;turn++;loading=false;tickBusy=false;commandBusy=false;clearInterval(poll);clearInterval(anim);clearTimeout(messageTimer);el.hidden=true;snapshot=null;live=null;pending=null;selected=null;nodes.clear();cities.clear();pointers.clear();$('atlasFleetBar').hidden=true;$('atlasMessage').hidden=true;$('atlasAlliance').hidden=true;if(frame){cancelAnimationFrame(frame);frame=0}}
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
  request=fetchSnapshot;onReturn=back;active=true;allianceView=researchScope==='season'?'season':researchScope==='alliance'?'alliance':'members';$('atlasAlliance').hidden=!researchScope;snapshot=null;live=null;pending=null;nodes.clear();cities.clear();filter='all';allianceSignature='';$('atlasFilter').value='all';$('atlasTitle').textContent='Глобальная карта';$('atlasInfo').hidden=true;$('atlasHome').disabled=true;$('atlasOverview').disabled=true;el.hidden=false;resize();canvas.focus({preventScroll:true});if(researchScope)alliancePanel(true);refresh(true);clearInterval(poll);clearInterval(anim);poll=setInterval(tick,3000);anim=setInterval(()=>{if(active&&live){updateBar();if(['travel','tow','rescued'].includes(live.fleet?.status))drawSoon()}},180)
 }
 function nearest(kind){const p=fleetPos(live?.fleet)||nodes.get(snapshot.home);if(!p)return;let best=null,d=Infinity;for(const n of nodes.values()){if(n.kind!==kind)continue;const x=Math.hypot(n.x-p.x,n.z-p.z);if(x<d){best=n;d=x}}if(best){filter='all';$('atlasFilter').value='all';view={x:best.x,z:best.z,s:Math.max(minScale(),Math.min(.6,Math.min(W,H)/800))};clamp();select(best.id);drawSoon()}}
 function focusFleet(){const f=live?.fleet,p=fleetPos(f);if(!p)return;view={x:p.x,z:p.z,s:Math.max(minScale(),Math.min(.65,Math.min(W,H)/950))};clamp();select(f.node);drawSoon()}
 $('atlasClose').onclick=close;$('atlasHome').onclick=goHome;$('atlasFleet').onclick=focusFleet;$('atlasAllianceBtn').onclick=()=>{allianceView='members';$('atlasAlliance').hidden=false;alliancePanel(true)};$('atlasAllianceClose').onclick=()=>{$('atlasAlliance').hidden=true};$('atlasReturn').onclick=()=>command('return');$('atlasRetry').onclick=()=>{if(pending)command(pending.action,pending.args)};$('atlasOverview').onclick=overview;$('atlasReload').onclick=()=>refresh(!snapshot);$('atlasPlus').onclick=()=>zoom(1.4);$('atlasMinus').onclick=()=>zoom(1/1.4);$('atlasInfoClose').onclick=()=>{$('atlasInfo').hidden=true;selected=null;drawSoon()};$('atlasInfoHome').onclick=()=>{close();onReturn()};$('atlasFilter').onchange=e=>{filter=e.target.value;drawSoon()};window.addEventListener('resize',()=>{if(active)resize()});document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){if(!$('atlasAlliance').hidden)$('atlasAlliance').hidden=true;else close()}});
 window.KVAtlas={open,close};
})();
