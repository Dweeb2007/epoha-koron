// Visual menu vocabulary shared by city sheets and the world map.
const HarborUI=(()=>{
 const icons=[[/друз|дипломат|договор/,'action_friend'],[/чат|сообщен/,'action_chat'],[/достижен|турнир|рейтинг|побед/,'item_trophy'],[/звёзд|звезд/,'item_star'],[/флаг|территори/,'item_banner'],[/золото|золотой рудник/,'resource_gold'],[/еда|пшениц|продовольств|зерно/,'resource_food'],[/камень|камен|карьер/,'resource_stone'],[/^vip|привилеги|коронац|трон/,'item_crown'],[/сумк|инвентар/,'action_bag'],[/^экипажи$/,'action_alliance'],[/^плей-офф$/,'stat_armor'],[/^фронт$/,'action_map'],[/^войны$/,'action_rally'],[/^ферма$/,'resource_wood'],[/^почта$/,'action_mail'],[/^запись/,'action_mail'],[/^подарок|ежедневный подарок/,'item_chest'],
 [/^ника\b|^ника /,'cap/nika'],[/^брам /,'cap/bram'],[/^ива /,'cap/iva'],[/^тихон /,'cap/tikhon'],[/^клим/,'cap/klim'],[/^мира /,'cap/mira'],
 [/дерево|древес|лесопил/,'resource_wood'],[/металл|рудник/,'resource_metal'],[/кристалл/,'resource_crystal'],
 [/атак|урон|войн|арен|бои|канонир|удар|вызов/,'stat_attack'],[/брон|защит|оборон|стен/,'stat_armor'],[/леч|спас|врач|здоров/,'stat_health'],
 [/скорост|ускор|перехват/,'stat_speed'],[/врем|сезон|обнов|ежеднев|недел/,'item_speedup'],
 [/маяк|фронт|событи|плей-офф/,'map_beacon_icon'],[/альянс|договор|союз|вступ|пригла|создать/,'action_alliance'],
 [/исслед|техн|академ|навык|наук/,'tech_crystal'],[/полководец|назнач|нанять|экипаж|обуч|команд/,'action_captain'],
 [/армий|сбор|общее небо|помощь|позвать/,'action_rally'],[/письм|почт|отправить код/,'action_mail'],
 [/журнал|контракт|задани|глав|цели|задач/,'action_quests'],[/меню|настрой|звук|выйти|заново|установ|громк/,'action_settings'],
 [/стро|улучш|ремонт|казармы|мастер|почин/,'item_hammer'],[/порт|город|домой|ратуш|база/,'action_home'],
 [/рейс|курс|лететь|путь|маршрут|навигац|экспед/,'item_compass'],[/карт|весь мир|миров/,'action_map'],
 [/торг|склад|обмен|награ|получ|забра|добы|рын|достиж|снабж|груз|запас/,'item_chest'],
 [/армия|кораб|флагман|судн/,'action_fleet'],[/развед|обзор|смотр/,'action_scout']
 ];
 function paint(el,key){
  if(!el||!key)return;
  if(key.startsWith('cap/')&&window.CrownArt42?.paint(el,key.slice(4)))return;
  el.classList.remove('portrait-art42');
  el.style.setProperty('--harbor-art','url("kv/'+(key.includes('/')?key:'ui/'+key)+'.webp")');
  el.classList.add('harbor-art')
 }
 function mark(el,fallback){
  if(!el||el.querySelector('img,svg')||el.classList.contains('harbor-art'))return;
  const t=el.textContent.trim().toLowerCase();
  if(!t||t==='×'||t==='✕')return;
  paint(el,icons.find(([re])=>re.test(t))?.[1]||fallback)
 }
 const branches={economy:'resource_wood',construction:'item_hammer',shipyard:'action_fleet',armament:'stat_attack',command:'action_captain',observatory:'item_compass',commerce:'item_chest',engineering:'tech_crystal'};
 const mapFilter=document.getElementById('atlasFilter');
 if(mapFilter){
  const open=document.createElement('button'),dialog=document.createElement('dialog');
  open.type='button';open.className='atlasBtn';open.setAttribute('aria-haspopup','dialog');
  dialog.id='islandChoices';dialog.setAttribute('aria-label','Показать на карте');
  dialog.innerHTML='<button class="atlasBtn" type="button" aria-label="Закрыть">×</button><h3>Показать на карте</h3><div></div>';
  dialog.firstChild.onclick=()=>dialog.close();
  dialog.onkeydown=e=>e.stopPropagation();
  mapFilter.parentElement.hidden=true;mapFilter.parentElement.after(open);document.body.append(dialog);
  const pick={all:'action_map',resource:'item_chest',pirate_base:'stat_attack',beacons:'map_beacon_icon',alliance_site:'action_alliance',city_slot:'action_home'};
  for(const o of mapFilter.options){
   const b=document.createElement('button');b.className='atlasBtn';b.textContent=o.text;b.value=o.value;paint(b,pick[o.value]);
   b.onclick=()=>{mapFilter.value=o.value;mapFilter.dispatchEvent(new Event('change',{bubbles:true}));dialog.close()};
   dialog.lastChild.append(b)
  }
  function sync(){open.textContent=mapFilter.selectedOptions[0].text;paint(open,pick[mapFilter.value]);for(const b of dialog.lastChild.children)b.setAttribute('aria-pressed',b.value===mapFilter.value)}
  open.onclick=()=>{sync();dialog.showModal()};mapFilter.addEventListener('change',sync);mapFilter.syncChoice=sync;sync()
 }
 document.addEventListener('error',e=>{
  const img=e.target;
  if(img.tagName==='IMG'&&img.closest('#shB .citycard-title,#shB .pic,#onb .pic')&&!img.dataset.fallback){img.dataset.fallback='1';img.src=img.classList.contains('pic')?'kv/ui/action_home.webp':'kv/ui/item_chest.webp'}
 },true);
 function decorate(root){
  root.querySelectorAll('[data-a=research-tab]').forEach(b=>paint(b,branches[b.dataset.v]));
  const active=root.querySelector('[data-a=research-tab].go');
  if(active&&branches[active.dataset.v])for(const img of root.querySelectorAll('.citycard-title>img[src$="item_compass.webp"]')){
   const path='kv/ui/'+branches[active.dataset.v]+'.webp';
   if(img.getAttribute('src')!==path)img.src=path
  }

  root.querySelectorAll('#shT,.citycard-title,.li:not(:has(.pic)),.tech-nav button,.citytabs button:not([data-a=market-tier]),.atlas-tech-card strong,.arow>strong,.stage4-card h3').forEach(e=>mark(e,'item_compass'));
  root.querySelectorAll('.btn:not(.x),.atlasBtn:not([id]),#atlasTools button').forEach(e=>mark(e))
 }
 for(const id of ['shP','onb','ncard','mP','atlasInfo','atlasAllianceContent','atlasStage4Content','atlasActions','betaPanel']){
  const el=document.getElementById(id);if(!el)continue;
  new MutationObserver(()=>{
   const h=el.querySelector('#shT');if(h)h.classList.remove('harbor-art');
   decorate(el)
  }).observe(el,{childList:true,subtree:true});
 }
 decorate(document);
 return {paint,mark}
})();
/* M2b: shared atlas with authenticated server expeditions. All content and the assigned home come from an authenticated server snapshot. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const el=$('atlas'), canvas=$('atlasCanvas'), ctx=canvas.getContext('2d');
 let snapshot=null, request=null, turn=0, loading=false, active=false,live=null,clock0=0,clockLocal=0,poll=null,anim=null,messageTimer=null,tickBusy=false,commandBusy=false,pending=null,allianceSignature='',nextPoll=0,pollFailures=0,accountId=null;
 const statusNames={idle:'На стоянке',travel:'В рейсе',gather:'Добыча',combat:'Бой',repair:'Ремонт',rescued:'Спасательная буксировка',capture:'Контроль участка',tow:'Буксировка маяка',building:'Строится',upgrading:'Модернизация',trade:'Торговый рейс',contract:'Доставка альянса',season:'Межмировой фронт',mission:'Экспедиция'};
 const resName={wood:'Дерево',metal:'Металл',crystal:'Кристаллы'};
 const msgCodes={PORT_SAFE:'Порт защищён. Проверьте купол и разведданные.',BREACH:'Стены разрушены. Итоги в почте.',DEF_OK:'Оборона обновлена',CHIEF_BUSY:'Сначала освободите коменданта в разделе «Оборона».',DOME_ACTIVE:'Сначала снимите купол',DEF_WAIT:'Действие пока недоступно',PORT_BUSY:'Порт синхронизируется. Повторите залп.',DOME_HOME:'Верните все армии домой и дождитесь остановки.',YARD_LIMIT:'Проверьте очередь, вместимость и уровень академии.',PAIR_BUSY:'Полководец уже назначен. Сначала снимите его с должности.',CAP_LIMIT:'Проверьте уровень и материалы.',CAP_UPDATED:'Полководец обновлён',DEPARTED:'Отряд отправлен',GATHERING:'Добыча началась',VICTORY:'Победа! Награда доступна в городе',SALVO:'Залп завершён',DEFEAT:'Армия выведен из строя. Возврат в порт',PVP_SALVO:'Сражение армий',REPAIRING:'Ремонт начат',ALLIANCE_CREATED:'Альянс создан',ALLIANCE_JOINED:'Вы вступили в альянс',ALLIANCE_LEFT:'Вы вышли из альянса',CAPTURING:'Удерживайте участок до конца окна',CAPTURE_LEFT:'Армия покинул зону контроля',VOTED:'Голос принят',ALREADY_OWNED:'Этот участок уже ваш',FLEET_BUSY:'Армия занят. Дождитесь завершения',REPAIR_REQUIRED:'Сначала отремонтируйте отряд',CARGO_FULL:'Обоз полон. Вернитесь домой',DEPLETED:'Ресурс исчерпан',RESPAWNING:'Враг восстанавливается',MAP_LOCKED:'Доступ откроется в следующей главе',BAD_TARGET:'Недоступная цель',NO_ROUTE:'Нет открытого маршрута',NOT_ENOUGH_METAL:'Недостаточно металла для ремонта',AT_HOME_REQUIRED:'Нужно вернуться в порт',FULL_HP:'Отряд уже исправен',BAD_NAME:'Тег: 3–5 латинских букв/цифр. Название: 2–24 символа',TAG_TAKEN:'Тег уже занят',NO_ALLIANCE:'Альянс не найден',ALLIANCE_FULL:'В альянсе нет мест',ALREADY_MEMBER:'Вы уже в альянсе',JOIN_ALLIANCE:'Сначала вступите в альянс',TRANSFER_LEADERSHIP:'Сначала передайте лидерство',LEADER_ONLY:'Доступно лидеру',PVP_LOCKED:'С главы 6 нужен активный захват или война альянсов',SAFE_ZONE:'Здесь бой с игроком запрещён',FRIENDLY:'Союзников атаковать нельзя',INACTIVE_BEACON:'Маяк сейчас на другой стоянке',BEACON_BUSY:'Идёт голосование или доставка маяка',NO_VOTE:'Голосование закрыто',NO_TOW:'Буксировка недоступна',TOW_TOO_LATE:'Не успеть доставить маяк в срок',RATE_LIMIT:'Подождите несколько секунд',ID_REUSED:'Команда уже использована'};
 const srv=()=>clock0+Math.max(0,performance.now()-clockLocal);
 const totalCargo=f=>Object.values(f?.cargo||{}).reduce((a,b)=>a+(Number(b)||0),0);
 const timeLeft=t=>{let sec=Math.max(0,Math.ceil((t-srv())/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
 function tell(text){if(harborChat.open&&!radio.hidden){status9.textContent=text;status9.title=text;return}const m=$('atlasMessage');m.textContent=text;m.hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>m.hidden=true,4000)}
 function fleetPos(f){if(!f)return null;if(['travel','tow','rescued','trade','contract','mission'].includes(f.status)&&f.path?.length>1){let t=Math.max(0,srv()-f.start);for(let i=1;i<f.path.length;i++){const a=f.path[i-1],b=f.path[i];if(t<=b.ms||i===f.path.length-1){const q=Math.max(0,Math.min(1,(t-a.ms)/Math.max(1,b.ms-a.ms)));return {x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q}}}}return f.position||nodes.get(f.node)}
 function shipSprite(tier){const k='ship-'+tier;if(!images.has(k)){const img=new Image();img.onload=drawSoon;img.onerror=drawSoon;images.set(k,img);img.src='kv/ship/frigate_'+Math.max(1,Math.min(5,tier||1))+'.webp'}return images.get(k)}
 function ownerColor(tag){let h=0;for(const c of tag||'')h=(h*31+c.charCodeAt(0))%360;return 'hsl('+h+' 80% 65% / '}
 function button(parent,label,fn,kind='',disabled=false){const b=document.createElement('button');b.type='button';b.className='atlasBtn '+kind;b.textContent=label;b.disabled=disabled;b.onclick=fn;parent.append(b);return b}
 function line(parent,value){const e=document.createElement('span');e.className='details';e.textContent=value;parent.append(e)}

 let nodes=new Map(),cities=new Map(),images=new Map(),shown=[],selected=null,view={x:0,z:0,s:1},W=1,H=1,dpr=1,frame=0,filter='all',pointers=new Map(),drag=null,gesture=false;
 const colors={resource:'#85e8a8',pirate_base:'#ff9b91',beacon_stop:'#ffe397',alliance_site:'#cfbaff',city_slot:'#9fdbef',story_buoy:'#f5e9a1',boss_arena:'#ff958c'};
 const names={resource:'Ресурсный остров',pirate_base:'Разбойничья база',beacon_stop:'Стоянка маяка',alliance_site:'Место для постройки альянса',city_slot:'Остров для города',story_buoy:'Измерительный буй',story_station:'Станция',starter_hub:'Стартовый порт',harbor:'Гавань',boss_arena:'Арена босса',portal:'Переход'};
 const citySprite={blue:'city_blue',green:'city_green',red:'city_red',amber:'capital_gold'};
 const isBeacon=n=>n.kind==='beacon_stop'||n.kind==='story_buoy'||n.sprite==='lighthouse'||n.sprite==='relay_beacon';
 const matches=n=>filter==='all'||cities.has(n.id)||filter==='beacons'&&isBeacon(n)||n.kind===filter;
 const minScale=()=>Math.min(W,H)/9700, maxScale=()=>Math.max(tactical18?3:.95,minScale()*15);
 const clamp=()=>{view.s=Math.max(minScale(),Math.min(maxScale(),view.s));view.x=Math.max(-4800,Math.min(4800,view.x));view.z=Math.max(-4800,Math.min(4800,view.z));};
 const screen=(x,z)=>[(x-view.x)*view.s+W/2,(z-view.z)*view.s+H/2];
 const world=(x,y)=>[(x-W/2)/view.s+view.x,(y-H/2)/view.s+view.z];
 function drawSoon(){if(el.hidden||!active||frame)return;frame=requestAnimationFrame(()=>{frame=0;draw()})}
 function resize(){const r=canvas.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);dpr=window.Mobile30?.ratio(W,H)||Math.min(2,window.devicePixelRatio||1);if(canvas.width!==Math.round(W*dpr))canvas.width=Math.round(W*dpr);if(canvas.height!==Math.round(H*dpr))canvas.height=Math.round(H*dpr);clamp();drawSoon()}
 function sprite(key){if(!/^[a-z0-9_]+$/.test(key||''))key='island_grass';if(!images.has(key)){const img=new Image();img.onload=drawSoon;img.onerror=drawSoon;images.set(key,img);img.src=['island_snow','island_autumn','island_desert'].includes(key)?'atlas/'+key+'.png':'kv/map/'+key+'.webp'} return images.get(key)}
 function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
 function label(x,y,text,own=false){ctx.font=(own?'700 ':'600 ')+'12px system-ui,sans-serif';const w=Math.min(190,ctx.measureText(text).width+14);rounded(x-w/2,y,w,22,7);ctx.fillStyle=own?'#f8db8a':'rgba(8,39,71,.91)';ctx.fill();ctx.strokeStyle=own?'#fff2c1':'#6d99b7';ctx.lineWidth=1;ctx.stroke();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=own?'#3e2b12':'#fff';ctx.fillText(text,x,y+11,w-8)}
 const belts15=['','Тихие острова','Разбойничья окраина','Спорные перевалы','Кристальный пояс','Цепь крепостей','Древние руины','Королевский трон'];
 const palette15=['','#73efc6','#a8da7d','#ffcd73','#6edaff','#fc948a','#ceafff','#ffde80'];
 const weather15=['Ветер на восток →','Гроза','Ветер на запад ←','Густые облака','Ураган','Ясное небо'];
 const effect15=['На восток до +20% скорости, обратно до −20%.','Обзор армии сокращён на 35%.','На запад до +20% скорости, обратно до −20%.','Дальность обзора армии вдвое меньше. Можно скрыть подход.','Быстрые пути закрыты. Скорость −15%, обзор −20%.','Все наземные трассы открыты.'];
 const desc15={trader:'Обмен 100 дерева на 70 металла',yard:'Бесплатный ремонт до 400 HP',raider:'Патруль корсаров',pass:'Захват альянсом · быстрый проход между гаванями',mine:'Кристаллы V · до 720',light:'Захват альянсом · радиус 340',capital:'Разбойничья крепость · 6 200 HP',gate:'Короткий путь к трону с главы 12 · 3 кристалла',maze:'Начало цепочки · 60 опыта полководцам',secret:'Второй ключ · 100 дерева и 50 металла',vault:'Финал цепочки · 15 кристаллов',temple:'Мировой босс · 28 000 HP',citadel:'Центральная цель альянсов · радиус 420'};
 const visit15={trader:'Обменять',yard:'Починить',gate:'Собрать эфир',maze:'Пройти лабиринт',secret:'Исследовать',vault:'Открыть сокровищницу'};
 Object.assign(msgCodes,{SKY_SAFE:'Во внешнем поясе перехваты запрещены',SKY_KEY:'Пройдите лабиринт и тайный остров в этом секторе',SKY_USED:'Вернитесь после полуночи UTC',SKY_CLOSED:'Ураган закрыл штормовые врата',SKY_TRADER:'Получено 70 металла',SKY_YARD:'Корпус восстановлен',SKY_MAZE:'Открыт тайный остров этого сектора',SKY_SECRET:'Путь к сокровищнице открыт',SKY_VAULT:'Сокровищница · +15 кристаллов',SKY_GATE:'Эфир · +3 кристалла'});
 function belt15(n){const r=Math.max(Math.abs(n.x),Math.abs(n.z));return r>=4000?1:r>=3150?2:r>=2450?3:r>=1700?4:r>=750?5:r>=350?6:7}
 function hidden15(n){return n.sky==='secret'&&!live?.sky?.visited.includes(n.id.replace('_secret','_maze'))}
 function overlay15(){
  const sky=live?.sky;if(!sky)return;
  ctx.save();
  const [x,y]=screen(0,0);
  const bands=[4800,4000,3150,2450,1700,750,350,0];
  for(let i=1;i<=7;i++){
   const a=bands[i-1]*view.s,b=bands[i]*view.s;
   ctx.beginPath();ctx.rect(x-a,y-a,2*a,2*a);ctx.rect(x-b,y-b,2*b,2*b);
   ctx.fillStyle=palette15[i]+'17';ctx.fill('evenodd');
   ctx.lineWidth=1;ctx.strokeStyle=palette15[i]+'99';ctx.setLineDash([8,5]);ctx.strokeRect(x-a,y-a,2*a,2*a);
  }
  ctx.setLineDash([6,5]);ctx.strokeStyle=sky.weather===4?'#ff846d':'#52ffed';ctx.lineWidth=2;
  for(const [a,b] of sky.lanes){
   const n=nodes.get(a),m=nodes.get(b);if(!n||!m)continue;
   ctx.beginPath();ctx.moveTo(...screen(n.x,n.z));ctx.lineTo(...screen(m.x,m.z));ctx.stroke()
  }
  ctx.restore()
 }
 const detail15=n=>n.id===live?.sky?.merchant?'Летучий торговец · 100 дерева на 100 металла до смены погоды':desc15[n.sky];
 let region15=0;
 function forecast15(){
  const s=live.sky;if(!s)return;
  const p=fleetPos(live.fleet)||nodes.get(live.fleet.home),wx=s.weather;
  const header=info10(weather15[wx]+' · '+belts15[belt15(p)],effect15[wx]+' Далее '+weather15[(wx+1)%6].toLowerCase()+' в '+new Date(s.until).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})+'. Бирюзовые трассы открыты, красные закрыты.');
  header.className='forecast15';
  const nav=document.createElement('div');nav.className='belts15';board10.append(nav);
  for(let i=1;i<=7;i++){
   const b=button(nav,String(i),()=>{region15=i;openFront()},region15===i?'primary':'');
   b.style.borderColor=palette15[i];b.title=belts15[i];b.setAttribute('aria-label',i+' · '+belts15[i]);
  }
  const ch=[0,4,4,6,7,8,9,12][region15];
  info10(region15+' · '+belts15[region15],live.chapter<ch?'Новые точки откроются в главе '+ch:['','Внешняя граница · перехваты запрещены.','Охота и восстановление армии.','Занимайте перевалы с союзниками.','Богатые месторождения кристаллов.','Маяки и столицы с главы 8, врата с главы 9.','Лабиринт → остров → сокровищница в одном секторе. Сброс в 00:00 UTC. Храмы с главы 10.','Захватите цитадель вместе с альянсом.'][region15]);
  const dist=n=>Math.hypot(n.x-p.x,n.z-p.z);
  for(const n of [...nodes.values()].filter(n=>n.belt===region15&&!hidden15(n)).sort((a,b)=>dist(a)-dist(b))){
   const c=info10(n.name,detail15(n)+' · '+Math.round(dist(n))+' ед.'+(s.visited.includes(n.id)?' · выполнено':''));
   const img=document.createElement('img');img.src=sprite(n.sprite).src;img.alt='';img.className='skyThumb';c.prepend(img);
   button(c,'На карте',()=>{board10.close();jump9(n.id)},'primary')
  }
  board10.scrollTop=0
 }
 let tactical18=false;
 const seen18=new Map();
 function fire18(){
  const now=performance.now();
  ctx.save();
  if(tactical18){
   const p=fleetPos(live.fleet),[x,y]=screen(p.x,p.z);
   ctx.beginPath();ctx.arc(x,y,60*view.s,0,Math.PI*2);ctx.strokeStyle='#84ffdf';ctx.lineWidth=1.5;ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([]);
  }
  for(const shot of live.shots18||[]){
   if(!seen18.has(shot.id))seen18.set(shot.id,now);
   const t=(now-seen18.get(shot.id))/1250;if(t>=1)continue;
   const [x,y]=screen(shot.a.x,shot.a.z),[u,v]=screen(shot.b.x,shot.b.z);
   if(![x,y,u,v].every(Number.isFinite))continue;
   const color=shot.flank?'#66fbff':'#ffb041';
   ctx.shadowColor=color;ctx.shadowBlur=9;
   for(let i=-1;i<=1;i++){
    const q=Math.min(1,Math.max(0,(t-.07*(i+1))*2.3));
    if(q<=0||q>=1)continue;
    const path=a=>[x+(u-x)*a+Math.sin(a*Math.PI)*i*21,y+(v-y)*a-Math.sin(a*Math.PI)*32];
    ctx.beginPath();ctx.moveTo(...path(Math.max(0,q-.23)));ctx.lineTo(...path(q));ctx.lineWidth=3;ctx.strokeStyle=color;ctx.stroke();
    ctx.fillStyle='#fffbd4';ctx.beginPath();ctx.arc(...path(q),3,0,Math.PI*2);ctx.fill()
   }
   if(t>.44){
    const q=(t-.44)/.56;ctx.globalAlpha=1-q;ctx.strokeStyle=color;ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(u,v,4+q*28,0,Math.PI*2);ctx.stroke();
    ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.strokeStyle='#351a21';
    const msg=(shot.flank?'Охват ':'')+'−'+shot.hit;ctx.strokeText(msg,u,v-22-30*q);ctx.fillText(msg,u,v-22-30*q);ctx.globalAlpha=1
   }
   drawSoon()
  }
  for(const [id,start] of seen18)if(now-start>30000)seen18.delete(id);
  ctx.restore()
 }
 function air18(targets){
  const f=live.fleet,ready=live.reload18||0;
  const c=info10('Наземный бой · '+targets.length,'Зелёный круг — дальность 60. Коснитесь карты в боевом режиме для смены курса. Два игрока одного альянса с разных сторон (от 120°) получают +25% урона при охвате с дистанции 5–60.');
  button(c,tactical18?'Завершить манёвры':'Боевой режим',()=>{
   tactical18=!tactical18;board10.close();focusFleet();selected=null;$('atlasInfo').hidden=true;sync10(live);
   if(tactical18){view.s=Math.min(3,Math.min(W,H)/155);clamp();tell('Касание карты меняет курс · меню боя сверху')}
   drawSoon()
  },'primary');
  info10('Построение','Клин и линия усиливают огонь, щит и кольцо — защиту. Веер снижает потери эскорта. Стрела ускоряет следующий курс на 20%.');
  const formBar=document.createElement('nav');board10.append(formBar);
  for(const [form,label] of Object.entries({wedge:'Клин',line:'Линия',shield:'Щит',ring:'Кольцо',arrow:'Стрела',spread:'Веер'})){
   button(formBar,label,async()=>{await command('wing_form',{form});if(board10.open)openFront()},f.wing?.form===form?'primary':'')
  }
  const note=info10('Перехват · '+(ready>srv()?timeLeft(ready):'готов'),'Только во время войны. Залп по группе — до 3 целей в радиусе 35 от первой, 65% урона каждой. Каждая отвечает. Перезарядка 6 с.');
  if(ready>srv())setTimeout(()=>{if(note.isConnected&&board10.open&&frontMode==='air')openFront()},Math.max(50,ready-srv()+50));
  button(note,'Обновить',async()=>{await tick(true);if(board10.open)openFront()});
  for(const o of targets){
   const row=info10(o.name+' · №'+o.no,'HP '+o.hp+' / '+o.maxHp);
   const args={node:o.home,enemyFleet:String(o.no)};
   button(row,'Перехватить',()=>run10('intercept',args),'danger');
   button(row,'По группе',()=>run10('broadside',args),'danger')
  }
 }
 function draw(){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);shown=[];
  if(!snapshot)return;
  const grid=600*view.s;if(grid>20){ctx.strokeStyle='rgba(224,249,255,.13)';ctx.lineWidth=1;ctx.beginPath();const [ox,oy]=screen(0,0);for(let x=(ox%grid+grid)%grid;x<W;x+=grid){ctx.moveTo(x,0);ctx.lineTo(x,H)}for(let y=(oy%grid+grid)%grid;y<H;y+=grid){ctx.moveTo(0,y);ctx.lineTo(W,y)}ctx.stroke()}
  for(const r of snapshot.regions){ctx.beginPath();r.polygon.forEach(([x,z],i)=>{const p=screen(x,z);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.closePath();ctx.fillStyle=r.color+'29';ctx.fill();ctx.strokeStyle=r.color+'ae';ctx.lineWidth=1.4;ctx.stroke()}
  if(view.s<.1){for(const r of snapshot.regions.filter(r=>r.kind==='starter'||r.kind==='neutral')){const xs=r.polygon.map(p=>p[0]),ys=r.polygon.map(p=>p[1]);const [x,y]=screen((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2);ctx.font='700 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#effbff';ctx.fillText(r.name.split(' · ')[0],x,y+(r.kind==='starter'?-10:0),150)}}
  if(view.s>.035){ctx.lineWidth=view.s<.08?.65:1;ctx.strokeStyle=view.s<.08?'rgba(235,246,255,.17)':'rgba(235,246,255,.28)';ctx.setLineDash([4,4]);ctx.beginPath();for(const [a,b] of [...snapshot.edges,...(live?.shortcuts||[])]){const n=nodes.get(a),m=nodes.get(b);if(!n||!m||hidden15(n)||hidden15(m))continue;const [x,y]=screen(n.x,n.z),[xx,yy]=screen(m.x,m.z);if(Math.max(x,xx)<0||Math.min(x,xx)>W||Math.max(y,yy)<0||Math.min(y,yy)>H)continue;ctx.moveTo(x,y);ctx.lineTo(xx,yy)}ctx.stroke();ctx.setLineDash([])}
  fog10();overlay15();
  if(live){for(const c of live.claims||[]){if(!c.owner)continue;const n=nodes.get(c.node);if(!n)continue;const [x,y]=screen(n.x,n.z);ctx.beginPath();ctx.arc(x,y,Math.max(9,c.radius*view.s),0,Math.PI*2);ctx.fillStyle=ownerColor(c.owner)+'.23)';ctx.fill();ctx.strokeStyle=ownerColor(c.owner)+'.9)';ctx.stroke();label(x,y-38,'['+c.owner+'] '+(['','Аванпост','Крепость'][c.base]||''))}
   for(const c of live.beacons||[]){const n=nodes.get(c.node);if(!n)continue;const [x,y]=screen(n.x,n.z);ctx.beginPath();ctx.arc(x,y,Math.max(12,n.r*view.s*.85),0,Math.PI*2);ctx.strokeStyle=c.owner?ownerColor(c.owner)+'1)':'#ffe5a4';ctx.lineWidth=2.2;ctx.stroke();if(c.owner)label(x,y-18,'['+c.owner+']')}
   const route=live.fleet?.path||[];if(route.length>1){ctx.beginPath();route.forEach((n,i)=>{const p=screen(n.x,n.z);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.strokeStyle='#ffe49c';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.stroke();ctx.setLineDash([])}
  }
  const sorted=snapshot.nodes.filter(n=>matches(n)&&!hidden15(n)).sort((a,b)=>Number(cities.has(a.id))-Number(cities.has(b.id))||a.z-b.z);
  for(const n of sorted){
   const city=cities.get(n.id),own=n.id===snapshot.home,[x,y]=screen(n.x,n.z),close=view.s>.14;
   if(x<-100||y<-100||x>W+100||y>H+100)continue;
   const empty=n.kind==='city_slot'&&!city;
   let size=own?Math.max(29,Math.min(94,n.r*view.s*2.4)):city?Math.max(23,Math.min(80,n.r*view.s*2.3)):empty?Math.max(2,Math.min(44,n.r*view.s*2)):Math.max(4,Math.min(86,n.r*view.s*2.1));
   if(city&&!own&&person(n.id)?.rel==='friend'){
    ctx.beginPath();ctx.arc(x,y,Math.max(15,size*.63),0,Math.PI*2);ctx.strokeStyle=person(n.id).online?'#65ffbd':'#aecbff';ctx.lineWidth=3;ctx.stroke();
    label(x,y-size*.72-20,person(n.id).online?'● Друг в сети':'Друг')
   }
   if(own||selected===n.id){ctx.beginPath();ctx.ellipse(x,y+size*.12,Math.max(14,size*.62),Math.max(8,size*.31),0,0,Math.PI*2);ctx.strokeStyle=own?'#ffe39a':'#b2fcff';ctx.lineWidth=2.5;ctx.shadowBlur=12;ctx.shadowColor=ctx.strokeStyle;ctx.stroke();ctx.shadowBlur=0}
   if(close||city||own||(!empty&&size>=13)){
    const hall19=Realm3D.icon(own?live?.realm?.id:city?.realm19,"hall",Math.min(5,city?.hall||1));
    const img=sprite(city?citySprite[city.school]:n.sprite);
    if(hall19)ctx.drawImage(hall19,x-size*.6,y-size*.75,size*1.2,size*1.2);else if(img.complete&&img.naturalWidth){ctx.drawImage(img,x-size*.5,y-size*.65,size,size)}else{ctx.fillStyle=colors[n.kind]||'#eaf5ff';ctx.beginPath();ctx.arc(x,y,Math.max(2,size*.21),0,Math.PI*2);ctx.fill()}
   }else{ctx.fillStyle=empty?'rgba(166,225,235,.55)':colors[n.kind]||'#eee7c5';ctx.beginPath();ctx.arc(x,y,Math.max(1.2,size*.3),0,Math.PI*2);ctx.fill()}
   if(n.sky){
    ctx.save();ctx.strokeStyle=palette15[n.belt];ctx.lineWidth=n.sky==='citadel'?3:1.6;ctx.beginPath();ctx.ellipse(x,y,Math.max(6,size*.61),Math.max(4,size*.38),0,0,Math.PI*2);ctx.stroke();ctx.restore();
   }
   const ward=own?live?.defense:live?.fleet?.node===n.id?live?.fort:null;
   if(ward?.blocked){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.lineWidth=.03;ctx.strokeStyle='#82fcff';ctx.fillStyle='#48dbff40';
    ctx.beginPath();ctx.arc(0,0,.69,Math.PI,2*Math.PI);ctx.ellipse(0,0,.69,.22,0,0,Math.PI);ctx.stroke();ctx.fill();
    if(ward.fire>srv())for(let i=-1;i<=1;i++){
     ctx.fillStyle='#ff6530';ctx.beginPath();ctx.moveTo(i*.26-.12,-.22);ctx.lineTo(i*.26,-.86+Math.abs(i)*.18+(window.Sky28?.flicker(i)||0));ctx.lineTo(i*.26+.13,-.18);ctx.fill();
     ctx.fillStyle='#ffe373';ctx.beginPath();ctx.arc(i*.26,-.27,.08,0,Math.PI*2);ctx.fill()
    }
    ctx.restore()
   }
   if(marked9.has(n.id)||live?.guild14?.posts?.some(o=>o.loc===n.id&&o.kind==='order')){
    ctx.fillStyle='#ffe074';ctx.beginPath();ctx.moveTo(x-7,y-33);ctx.lineTo(x+7,y-33);ctx.lineTo(x,y-19);ctx.fill();
   }
   shown.push({n,x,y,r:Math.max(5,size*.5),city});
   if(own||city&&view.s>.12||selected===n.id||(!empty&&view.s>.36))label(x,y+size*.3,city?city.name+' · ур. '+city.hall:n.name,own);
  }
  if(live){const others=(live.others||[]).map(o=>({f:o,pos:position34(o),own:false}));const ownFleet=live.fleets||[live.fleet];for(const self of ownFleet)if(self.status!=='season')others.push({f:self,pos:fleetPos(self),own:true});
   for(const {f,pos,own} of others){if(!pos)continue;let [x,y]=screen(pos.x,pos.z);if(own&&f.no>1){x+=(f.no-1)*12;y-=(f.no-1)*9;}if(x<-60||x>W+60||y<-60||y>H+60)continue;const size=own?Math.max(35,Math.min(65,view.s*130)):36;const img=shipSprite(f.tier);
    window.Wings?.escort(ctx,img,f,x,y-size*.2,size*.83,!own&&f.hostile,0,true);
    ctx.beginPath();ctx.ellipse(x,y+size*.15,size*.55,size*.22,0,0,Math.PI*2);ctx.strokeStyle=own?'#ffdf7e':f.hostile?'#ff7b83':'#7ae4f0';ctx.lineWidth=2.5;ctx.stroke();
    window.Sky28?.tier(ctx,x,y-size*.2,size,f.tier,srv()/1000);
    const hull19=Realm3D.icon(own?live.realm?.id:f.realm19,"ship",f.tier);
    if(hull19)ctx.drawImage(hull19,x-size*.6,y-size*.8,size*1.2,size*1.2);else if(img.complete&&img.naturalWidth)ctx.drawImage(img,x-size*.5,y-size*.70,size,size);else{ctx.fillStyle=own?'#ffe08b':'#92faff';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x-9,y+9);ctx.lineTo(x+9,y+9);ctx.closePath();ctx.fill()}
    ctx.fillStyle='#102643';ctx.fillRect(x-size*.36,y-size*.76,size*.72,4);ctx.fillStyle=own?'#7be8ab':'#fd9986';ctx.fillRect(x-size*.36,y-size*.76,size*.72*Math.max(0,Math.min(1,f.hp/f.maxHp)),4);
    if(view.s>.1||own)label(x,y+size*.22,own?'Армия №'+(f.no||1):(f.alliance?'['+f.alliance+'] ':'')+f.name,own)
   }
   if(view.s>.12)for(const o of live.market?.routes||[]){
    if(o.done||o.eta<=srv())continue;
    const [x,y]=screen(o.pos.x,o.pos.z);
    ctx.save();ctx.beginPath();ctx.arc(x,y,24,0,2*Math.PI);ctx.strokeStyle=o.guard?'#63edff':'#ffb743';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    label(x,y-50,o.guard?'Караван · охрана':'Экспресс',o.own)
   }
   fire18()
  }
 }
 const frontBtn=button($('atlasTools'),'Территории',openFront,'primary');
 $('atlasTools').prepend(frontBtn);HarborUI.paint(frontBtn,'map_beacon_icon');
 const board10=document.createElement('dialog');board10.id='front10';document.body.append(board10);
 board10.onkeydown=e=>e.stopPropagation();
 const mist=document.createElement('canvas'),mask=mist.getContext('2d');
 let choosing=false,frontMode='lands';
 Object.assign(msgCodes,{MOVE_WAIT:'Город можно переносить раз в сутки',MOVE_UNSAFE:'Верните армии, завершите сделки, сборы и войну',MOVE_SLOT:'Участок занят или принадлежит другой школе',MOVED_PORT:'Город перенесён',BUILT_POST:'Укрепления построены',INTERCEPTED:'Перехват',OUT_OF_RANGE:'Цель вышла из радиуса 60',WAR_NEEDED:'Нужна активная война альянсов',SALVO_WAIT:'Перезарядка перехвата · 6 с'});
 function fog10(){
  const v=live?.vision;if(!v)return;
  const p=fleetPos(live.fleet),h=nodes.get(live.fleet.home);if(!p||!h)return;
  if(mist.width!==Math.round(W)||mist.height!==Math.round(H)){mist.width=W;mist.height=H}
  mask.globalCompositeOperation='source-over';mask.clearRect(0,0,W,H);mask.fillStyle='#061c3d83';mask.fillRect(0,0,W,H);
  mask.globalCompositeOperation='destination-out';
  for(const z of [...v.zones,{...p,r:v.range},{...h,r:v.home}]){
   const [x,y]=screen(z.x,z.z),r=Math.max(4,z.r*view.s);
   if(x+r<0||x-r>W||y+r<0||y-r>H)continue;
   const g=mask.createRadialGradient(x,y,r*.77,x,y,r);g.addColorStop(0,'#000');g.addColorStop(1,'transparent');mask.fillStyle=g;mask.fillRect(x-r,y-r,2*r,2*r)
  }
  ctx.drawImage(mist,0,0,W,H)
 }
 function start10(){
  board10.replaceChildren();button(board10,'Закрыть',()=>board10.close());
  if(!board10.open)board10.showModal()
 }
 function info10(title,body){
  const c=document.createElement('article'),d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');
  b.textContent=title;s.textContent=body;d.append(b,s);c.append(d);board10.append(c);return c
 }
 async function run10(action,args){
  board10.close();choosing=false;frontBtn.textContent='Территории';
  const reply=await command(action,args);
  if(reply?.ok){$('atlasInfo').hidden=true;selected=null;if(action==='relocate')goHome();else if(action==='course'&&!tactical18)focusFleet()}
 }
 function course10(x,z,id=''){return run10('course',{x:String(Math.round(x)),z:String(Math.round(z)),node:id})}
 function free10(x,y){
  choosing=false;frontBtn.textContent='Территории';start10();
  const [a,b]=world(x,y).map(Math.round);
  const c=info10('Патруль · X '+a+' / Z '+b,'10 минут на позиции, затем автоматическое возвращение в город. Курс можно изменить в походе.');
  button(c,'Лететь сюда',()=>course10(a,b),'primary')
 }
 function relocate10(id){
  start10();const c=info10('Перенести город?',where9(id)+' · Бесплатно раз в 24 часа. Все армии должны быть в городе. Во время войны и активных сделок перенос закрыт.');
  for(const [code,n] of Object.entries(live.bag?.stock||{}))if(code.startsWith('22.')&&n)button(c,'Телепорт · '+grade21[code.split('.')[1]],()=>{board10.close();dest21=id;pick21=code;openStage('bag')});
  button(c,'Подтвердить перенос',()=>run10('relocate',{node:id}),'primary')
 }
 function enemies10(){
  if(!live?.fleet)return [];
  const p=fleetPos(live.fleet);
  return live.others.filter(o=>belt15(p)!==1&&belt15(o.position)!==1&&o.hostile&&o.status==='travel'&&Math.hypot(o.position.x-p.x,o.position.z-p.z)<=60)
 }
 function throne16(){
  const r=live.throne,id='home_01:sky_citadel',fight=live.capture?.find(c=>c.node===id);
  if(!r)return info10('Трон','Обновите карту');
  board10.dataset.realm=JSON.stringify([r,fight]);
  const titles={admiral:'Адмирал · +40 металла',builder:'Зодчий · +60 дерева',sage:'Мудрец · +1 кристалл'};
  const laws={forest:'Леса · +100 дерева',forge:'Кузни · +75 металла',star:'Звёзды · +2 кристалла'};
  const send=async(op,value='',home='')=>{
   const j=await command('throne',{op,value,home});
   if(!board10.open||frontMode!=='throne'||!j)return;
   openFront();
   const note=info10(j.ok?op==='crown'?'Коронация состоялась':'Готово':'Действие отклонено',j.ok?op==='daily'?'Получено '+j.wood16+' дерева, '+j.iron16+' металла, '+j.gem16+' крист.':'Состояние державы обновлено':'Проверьте права, казну и занятые титулы');
   board10.querySelector('nav').after(note);board10.scrollTop=0
  };
  const head=info10('👑 Королевский трон · '+(r.tag?'['+r.tag+']':'свободен'),r.king?'Император '+r.king+' · с '+new Date(r.since).toLocaleString('ru'):'Лидер победившего альянса R5 может принять корону после боя.');
  head.className='royal16';
  if(r.eligible)button(head,'Короноваться',()=>send('crown'),'primary',!!fight);
  const war=info10(fight?'Бой за трон · '+timeLeft(fight.end):'Цитадель · глава 12',fight?Object.entries(fight.scores).map(([a,b])=>a+' '+Math.floor(b/1000)+' с').join(' · ')||'Сбор армий':'Прилетите с альянсом и начните захват. Бой длится 3 минуты. При смене владельца казна остаётся, титулы и указы сбрасываются.');
  button(war,'На карте',()=>{board10.close();jump9(id)},'primary',live.chapter<12);
  const daily=info10('Казна · '+r.bank+' дерева   |   Налог '+r.tax+'%','Всем игрокам ежедневно с 00:00 UTC после коронации · '+(200-2*r.tax)+' дерева и 100 металла. В казну уходит '+2*r.tax+' дерева. '+(r.edict?laws[r.edict]+' до '+new Date(r.until).toLocaleString('ru'):'Действующих указов нет.'));
  button(daily,r.taken?'Получено':'Забрать',()=>send('daily'),'primary',!r.king||r.taken);
  if(r.mine){
   const tax=info10('Ставка','Только с базовых 200 дерева');
   for(const n of [0,5,10])button(tax,n+'%',()=>send('tax',String(n)),n===r.tax?'primary':'',n===r.tax);
   info10('Указ на 24 часа · 20 дерева','Бонус добавляется к ежедневной награде всех игроков мира.');
   for(const [k,label] of Object.entries(laws))button(info10(label,''),'Издать',()=>send('edict',k),'',!!r.edict||r.bank<20);
  }
  for(const [k,label] of Object.entries(titles)){
   const holder=r.court[k],card=info10(label,holder?(holder.me?'Ваш титул · ':'')+holder.name:'Свободно · бонус к награде');
   if(!r.mine)continue;
   if(holder)button(card,'Снять',()=>send('remove',k));
   else{
    const sel=document.createElement('select');sel.setAttribute('aria-label',label);
    for(const p of live.guild14?.roster||[])if(!p.self)sel.add(new Option(p.name+' · R'+p.grade,p.home));
    if(sel.length){card.firstChild.append(sel);button(card,'Назначить',()=>send('title',k,sel.value))}
   }
  }
 }
 let preview19=0;
 function realmPanel19(){
  const d=live.realm;
  if(!d)return info10('Державы','Получаем данные сервера');
  const send=async(op,value='')=>{
   const j=await command('realm',{op,value:String(value)});
   if(!board10.open||frontMode!=='realm')return;
   if(j?.ok){preview19=0;openFront();board10.scrollTop=0}
   else{
    const a=info10('Действие недоступно',({AT_HOME_REQUIRED:'Верните все армии домой и дождитесь готовности',ACADEMY19:'Улучшите академию',SKY_USED:'Доход уже собран'})[j?.code]||'Проверьте ресурсы и соединение');
    board10.querySelector('nav').after(a);board10.scrollTop=0
   }
  };
  if(!d.id)info10('Выберите королевскую державу','Выбор бесплатный и постоянный. Все армии должны быть готовы в городе. Город, школа, полководцы и уровень отрядов сохранятся.');
  const grid=document.createElement('div');grid.className='r19grid';board10.append(grid);
  for(const r of d.options){
   if(preview19&&!d.id&&preview19!==r.id)continue;
   const a=document.createElement('section');grid.append(a);
   const title=document.createElement('strong');title.textContent=r.name;a.append(title);
   const art=document.createElement('div');art.className='r19art';a.append(art);
   for(const kind of ['hall','ship','flag']){
    const img=new Image();img.src=(kind==='flag'?RealmArt.art(r.id,kind):Realm3D.icon(r.id,kind,live.fleet.tier)).toDataURL();img.alt=kind==='hall'?r.city:kind==='ship'?r.ship:'Флаг';art.append(img)
   }
   const w=d.war||0,e=d.eco||0;
   for(const text of [r.city+' · «'+r.ship+'»','Полководец · '+r.hero,'Атака +'+(r.atk+2*w)+'% · броня +'+(r.def+2*w)+'%','Скорость +'+(r.spd+e)+'% · обоз +'+(r.hold+3*e)+'%',(r.wood*(1+e))+' дерева и '+(r.iron*(1+e))+' металла ежедневно']){
    const l=document.createElement('small');l.textContent=text;a.append(l)
   }
   if(!d.id){
    if(!preview19)button(a,'Подробнее',()=>{preview19=r.id;openFront();board10.scrollTop=0},'primary');
    else{
     info10(r.wartech+' · '+r.trade,'До трёх уровней каждой технологии. После подтверждения сменить державу нельзя.');
     button(a,'Выбрать навсегда',()=>send('join',r.id),'primary');
     button(a,'Назад',()=>{preview19=0;openFront()})
    }
   }else{
    button(a,d.taken?'Доход собран':'Собрать доход',()=>send('income'),'primary',d.taken);
    button(a,'Полководец',()=>{board10.close();capPick='realm'+r.id;capMode=0;openStage('captains')});
    for(const [key,name,lvl,desc] of [['war',r.wartech,w,'Атака и броня +2 п. п.'],['eco',r.trade,e,'Скорость +1 п. п., обоз +3 п. п. и ещё одна базовая порция дохода']]){
     const n=lvl+1;
     const c=info10(name+' · '+lvl+'/3',lvl===3?'Полностью изучено':desc+' · академия '+n+' · '+200*n+' дерева, '+120*n+' металла');
     if(lvl<3)button(c,'Изучить',()=>send(key,n),'primary')
    }
    info10('Снабжение','Доход обновляется в 00:00 UTC. Улучшения распространяются на армии глобальной карты. Переназначить полководца можно в городе.')
   }
  }
 }
 function openFront(){
  if(choosing){choosing=false;frontBtn.textContent='Территории';return}
  if(!live?.vision)return tell('Получаем границы территорий');
  start10();
  const f=live.fleet,p=fleetPos(f),nav=document.createElement('nav');board10.append(nav);
  for(const [k,name,icon] of [['realm','Державы','action_alliance'],['kvk','KvK','action_fleet'],['throne','Трон','map_beacon_icon'],['lands','Владения','map_beacon_icon'],['sky','7 зон','action_map'],['fly','Поход','action_fleet'],['air','Перехват','stat_attack'],['city','Перенос','action_home']]){
   const b=button(nav,name,()=>{frontMode=k;openFront()},k===frontMode?'primary':'');HarborUI.paint(b,icon)
  }
  if(frontMode==='realm'){realmPanel19();return}
  if(frontMode==='kvk'){board10.close();frontMode='lands';openStage('front');return}
  if(frontMode==='throne'){throne16();return}
  if(frontMode==='sky'){if(!region15)region15=belt15(p);forecast15();return}
  if(frontMode==='fly'){
   const c=info10('Свободный курс','Коснитесь точки в открытом регионе. Для посадки выберите остров на карте. Светлые зоны показывают обзор армии, города и альянса.');
   button(c,'Выбрать точку',()=>{board10.close();selected=null;$('atlasInfo').hidden=true;choosing=true;frontBtn.textContent='Отмена курса';tell('Коснитесь карты. Для отмены нажмите «Поиск».')},'primary');
   if(f.status==='travel'){button(info10('Армия в походе','Можно сменить курс или вернуться домой.'),'В порт',()=>course10(0,0,f.home))}
  }else if(frontMode==='air'){
   const targets=enemies10();
   air18(targets)
  }else if(frontMode==='city'){
   const left=live.vision.moved+86400000-srv();
   info10('Свободные участки вашей школы',left>0?'До переноса '+timeLeft(live.vision.moved+86400000):'Нажмите на участок, чтобы осмотреть его перед переносом. С главы 6.');
   for(const id of live.vision.slots||[])if(nodes.has(id))button(info10(nodes.get(id).name,where9(id)),'Осмотреть',()=>{board10.close();jump9(id)})
  }else{
   info10('Контроль территорий · '+live.vision.zones.length,'Удерживайте точку без врагов дольше соперника за 3 минуты. Защита в зоне 5%, с аванпостом 10%, с крепостью 15%. Подкрепления могут вступать в бой до конца отсчёта.');
   const dist=c=>Math.hypot(nodes.get(c.node).x-p.x,nodes.get(c.node).z-p.z);
   for(const c of live.claims.filter(c=>nodes.has(c.node)).sort((a,b)=>Number(!!b.mine)-Number(!!a.mine)||dist(a)-dist(b))){
    const cap=live.capture.find(x=>x.node===c.node);
    const r=info10((c.owner?'['+c.owner+'] ':'')+nodes.get(c.node).name,(cap?'Бой · '+timeLeft(cap.end)+' · ':'')+(c.owner?['Участок','Аванпост','Крепость'][c.base]+' · радиус '+c.radius:'Свободно')+' · '+Math.round(dist(c))+' ед.');
    button(r,'На карте',()=>{board10.close();jump9(c.node)})
   }
  }
 }
 function sync10(j){
  if(!j.vision||!snapshot)return;
  snapshot.home=j.fleet.home;cities.clear();
  for(const q of j.social.players)if(nodes.has(q.port))cities.set(q.port,{realm19:q.realm19,name:q.nick,hall:q.hall,school:q.school,tier:q.tier,node:q.port,own:q.port===snapshot.home});
  if(board10.open&&frontMode==='throne'&&board10.dataset.realm!==JSON.stringify([j.throne,j.capture?.find(c=>c.node==='home_01:sky_citadel')]))openFront()
  if(board10.open&&frontMode==='sky'&&j.sky&&board10.dataset.sky!==JSON.stringify(j.sky)){board10.dataset.sky=JSON.stringify(j.sky);openFront()}
  if(!choosing){const n=enemies10().length;frontBtn.textContent=tactical18?'Бой · '+n:n?'Перехват · '+n:'Территории';if(!board10.open&&(n||tactical18))frontMode='air';else if(!n&&frontMode==='air'&&!board10.open)frontMode='lands'}
 }
 let marks43=new Set(),saving43=false;
 async function load43(){
  const owner=accountId;marks43.clear();
  try{const j=await window.city43({op:'list'});if(active&&owner===accountId){marks43=new Set(j.tokens||[]);if(selected&&nodes.has(selected))select(selected)}}catch{}
 }
 function saved43(){
  const g=sheet34('Закладки','Города игроков в вашем мире. Выберите город для перехода.');
  for(const p of social().players)if(!p.remote&&marks43.has(p.token))tile34(g,'home',p.nick,()=>jump9(p.port),p.guild||'Без альянса');
  if(!g.children.length)g.textContent='Откройте город и нажмите «В закладки».'
 }
 function gift43(p){
  const g=sheet34('Передача · '+p.nick,'Друзьям и союзникам своего мира. Если склад заполнен, остаток поступит при освобождении места.');
  g.className='gift43';
  const form=document.createElement('form');g.append(form);
  const fields=['wood','metal','crystal'];
  for(const [i,k] of fields.entries()){
   const l=document.createElement('label'),img=document.createElement('img'),n=document.createElement('input');
   img.src='kv/ui/resource_'+k+'.webp';img.alt='';n.type='number';n.inputMode='numeric';n.min='0';n.max=live.wallet[k];n.name=k;n.placeholder='0';
   l.append(img,['Дерево','Металл','Кристаллы'][i]+' · '+live.wallet[k],n);form.append(l)
  }
  const out=document.createElement('output'),send=document.createElement('button');send.textContent='Передать';form.append(out,send);
  let payload;
  form.onsubmit=async e=>{
   e.preventDefault();if(saving43)return;
   if(!payload){
    const q=fields.map(k=>Number(form.elements[k].value));
    if(!q.some(Boolean)){out.textContent='Укажите количество';return}
    if(!confirm('Передать игроку '+p.nick+'? Дерево '+q[0]+', металл '+q[1]+', кристаллы '+q[2]+'.'))return;
    payload={op:'send',target:p.token,receipt_id:crypto.randomUUID(),wood:q[0],metal:q[1],crystal:q[2]};
    for(const k of fields)form.elements[k].readOnly=true
   }
   saving43=true;send.disabled=true;
   try{
    const j=await window.city43(payload);
    if(j.ok){out.textContent='Груз отправлен · '+p.nick;send.hidden=true;tick(true);return}
    out.textContent=({FUNDS:'Недостаточно ресурсов',ALLY:'Нужна дружба или общий альянс',TARGET:'Игрок недоступен'})[j.error]||'Перевод отклонён';
    payload=null;for(const k of fields)form.elements[k].readOnly=false
   }catch{out.textContent='Ответ не получен. Повторите здесь с тем же номером перевода.';send.textContent='Проверить перевод'}
   finally{saving43=false;send.disabled=false}
  }
 }
 function menu43(actions,p,at,idle,busy){
  const id=p.port,ally=!!live.alliance&&p.tag===live.alliance.tag,marked=marks43.has(p.token);
  const grid=document.createElement('div');grid.className='cityGrid43';actions.append(grid);
  function tile(label,art,fn){
   const b=document.createElement('button'),img=document.createElement('img'),caption=document.createElement('span');
   b.type='button';img.src='kv/ui/'+art+'.webp';img.alt='';caption.textContent=label;b.append(img,caption);grid.append(b);
   b.onclick=()=>{if(person(id)?.token!==p.token)return tell('Город переместился. Обновите карту.');fn()};return b
  }
  const portrait=tile('Профиль','action_captain',()=>visit42(p));portrait.firstChild.remove();
  badge20(portrait,{...p,style20:p.style20?[p.style20[0],p.style20[1],'',p.style20[3]]:[0,0,'',0]});
  const guard=()=>{if(live.chapter<6)return 'Военные действия с главы 6';if(!live.alliance)return 'Вступите в альянс';if(!p.tag)return 'У города нет альянса';if(busy)return 'Дождитесь ответа сервера'};
  const deploy=help=>{
   const why=guard();if(why)return tell(why);
   if(ally!==help)return tell(help?'Можно помочь только своему альянсу':'Нельзя атаковать союзника');
   if(at){
    if(help)return tell('Армия уже у города союзника');
    if(live.fort?.blocked)return tell('Город под защитой');
    return wings?.open()
   }
   if(!idle||!live.fleet.hp)return tell('Нужен свободный исправный армия');
   if(confirm((help?'Отправить подкрепление к ':'Отправиться к городу для осады · ')+p.nick+'? Требуется активная война.'))command('move',{node:id})
  };
  tile('Разведка','item_compass',async()=>{const why=guard();if(why||ally)return tell(why||'Это союзный город');const j=await send9('scout',id);if(j?.ok&&social().intel?.port===id)sheet34('Разведка · '+p.nick,intel13(social().intel))});
  tile(at?'Осада':'Атака','stat_attack',()=>deploy(false));
  tile('Сбор армий','action_rally',async()=>{
   const why=guard();if(why||ally)return tell(why||'Нельзя объявить осаду союзника');
   show44(id)
  });
  tile('Помощь','stat_armor',()=>deploy(true));
  tile('Ресурсы','item_chest',()=>ally||p.rel==='friend'?gift43(p):tell('Передача доступна друзьям и союзникам'));
  tile('Написать','action_mail',()=>{if(p.blocked20)return tell('Игрок заблокирован');open9('dm',id);entry.focus()});
  tile(({friend:'В друзьях',invite:'Принять',sent:'Заявка'})[p.rel]||'В друзья','action_alliance',()=>p.rel==='friend'||p.rel==='sent'?open9('people',id):send9(p.rel==='invite'?'accept':'friend',id));
  tile('В чат','action_map',()=>{open9(live.alliance?'guild':'world');attach20={loc:id};composer20()});
  tile(marked?'Убрать ★':'В закладки','map_beacon_icon',async()=>{
   const owner=accountId;
   try{const j=await window.city43({op:marked?'remove':'mark',target:p.token});if(!active||accountId!==owner)return;if(!j.ok)throw Error();
    if(marked)marks43.delete(p.token);else marks43.add(p.token);
    if(selected===id)select(id);tell(marked?'Закладка удалена':'Добавлено · Поиск → Закладки')
   }catch{tell('Не удалось изменить закладки')}
  });
  if(social().intel?.port===id)line(actions,intel13(social().intel));
  if(at&&live.fort?.blocked)line(actions,'Город под защитой');
  if(live.guild14?.grade>=3)button(actions,'Приказ',()=>{mode14='order';target14=id;$('atlasAllianceBtn').click();allianceView='board';alliancePanel(true)});
  if(ally)button(actions,'Позвать подкрепления',()=>send9('pin',id,'Нужны подкрепления'))
 }

 function select(id){
  if(nodes.has(id)&&hidden15(nodes.get(id)))return tell('Сначала пройдите лабиринт');
  selected=id;const n=nodes.get(id),city=cities.get(id);if(!n)return;const own=id===snapshot.home,f=live?.fleet,at=f?.node===id&& !['travel','tow','rescued','trade','contract','mission'].includes(f.status),idle=f?.status==='idle'&&f.until<=srv(),busy=commandBusy||!!pending;
  $('atlasInfo').hidden=false;$('atlasInfoTitle').textContent=city?city.name:n.name;$('atlasInfoKind').textContent=own?'Ваш город · осада только в войне':city?'Город игрока · осада только в войне':names[n.kind]||'Остров';
  let text=city?'Зал порта: '+city.hall+' · отряд: '+city.tier:n.kind==='city_slot'?'Участок защищён от нападений.':'Отправьте экспедиционный армия на этот остров.';
  const t=live?.targets?.find(i=>i.node===id),claim=live?.claims?.find(i=>i.node===id),beacon=live?.beacons?.find(i=>i.node===id),capture=live?.capture?.find(i=>i.node===id);
  if(t){if(t.kind==='resource')text=resName[t.config.resource]+' · уровень '+t.config.tier+' · остаток '+t.remaining+'/'+t.config.capacity;else text=t.config.name+' · HP '+t.remaining+'/'+t.config.hp; if(t.respawn>srv())text+=' · восстановление '+timeLeft(t.respawn)}
  else if(['resource','pirate_base','boss_arena'].includes(n.kind))text='Точный остаток и здоровье станут видны рядом с армией.';
  if(claim)text=claim.owner?'['+claim.owner+'] · '+['Владение','Аванпост','Крепость'][claim.base||0]+' · радиус '+claim.radius:'Свободная территория · захват 3 мин';
  if(n.kind==='beacon_stop')text=beacon?'Активный маяк · владелец '+(beacon.owner?'['+beacon.owner+']':'нет'):'Потенциальная стоянка маяка';
  if(capture)text+=' · бой за контроль '+timeLeft(capture.end);
  if(n.sky){
   $('atlasInfoKind').textContent='Зона '+n.belt+' · '+belts15[n.belt];
   text=detail15(n)+(claim||t?' · '+text:'');
   if(n.sky==='gate'&&live?.sky?.weather===4)text+=' · Врата закрыты';
  }
  $('atlasInfoText').textContent=text;$('atlasInfoCoord').textContent='X '+n.x+' · Z '+n.z;$('atlasInfoHome').hidden=!own;
  const actions=$('atlasActions');actions.replaceChildren();
  const peer43=city&&!own&&live?.social&&person(id);
  $('atlasInfo').classList.toggle('city43',!!peer43);
  if(peer43){$('atlasInfoKind').textContent=(peer43.tag?'['+peer43.tag+'] ':'')+'Мощь '+peer43.score+' · Зал '+peer43.hall;menu43(actions,peer43,at,idle,busy);drawSoon();return}
  if(live?.sky&&at&&visit15[n.sky]){
   const used=live.sky.visited.includes(id),need=n.sky==='vault'&&!live.sky.visited.includes(id.replace('_vault','_secret'));
   button(actions,used?'Выполнено сегодня':need?'Сначала тайный остров':visit15[n.sky],()=>command('sky_visit'),'primary',busy||used||need||!idle||n.sky==='gate'&&live.sky.weather===4);
   if(used&&['maze','secret'].includes(n.sky))button(actions,'Далее по цепочке',()=>jump9(id.replace('_'+n.sky,n.sky==='maze'?'_secret':'_vault')));
  }
  if(live?.social){
   if(own)button(actions,'Оборона города',()=>openStage('defense'),'primary');
   if(city&&!own&&live.alliance&&person(id)?.tag&&person(id).tag!==live.alliance.tag&&live.chapter>=6){
    button(actions,'Разведать гарнизон',()=>send9('scout',id),'',busy);
    if(live.social.intel?.port===id)line(actions,intel13(live.social.intel)+' · '+when(live.social.intel.time));
   }
   if(person(id)){avatar42(actions,person(id));button(actions,'Профиль',()=>visit42(person(id)))}
   if(live.guild14?.grade>=3)button(actions,'Приказ / сбор',()=>{mode14='order';target14=id;$('atlasAllianceBtn').click();allianceView='board';alliancePanel(true);$('atlasAlliance').scrollTop=0});
   button(actions,'В чат',()=>{open9(live.alliance?'guild':'world');attach20={loc:id};composer20()});
   if(live.alliance)button(actions,'Метка альянса',()=>open9('pin','',id));
   if(city&&live.alliance&&live.chapter>=6&&person(id)?.tag){
    const call=person(id).tag===live.alliance.tag?'Нужны подкрепления':'Сбор на осаду';
    button(actions,call,async()=>{if((await send9('pin',id,call))?.ok)open9('pin')});
   }
   if(at&&live.fort?.blocked)line(actions,'Город защищён. Атаки временно закрыты.');
   else if(at&&live.fort)line(actions,'До трёх союзников у города усиливают залп на 15% или защиту на 20% каждый.');
  }
  if(live?.vision){
   if(at&&claim?.mine&&!capture&&claim.base<2)button(actions,claim.base?'Крепость · 400 дер. / 200 мет.':'Аванпост · 200 дер. / 100 мет.',()=>command('fortify'),'primary',busy||!idle);
   if(!city&&live.vision.slots?.includes(id))button(actions,'Перенести город',()=>relocate10(id),'primary',live.chapter<6||busy);
   if(f.status==='travel'&&(own||n.kind!=='city_slot'))button(actions,'Изменить курс',()=>course10(n.x,n.z,id),'primary',busy);
  }
  if(at&&f.wing)button(actions,live.fort&&!live.fort.own&&!live.fort.blocked?'Начать осаду':'Боевая армия',()=>wings.open(),'primary');
  if(f){
   if(city&&!own&&!at&&idle&&live.alliance&&live.chapter>=6)button(actions,person(id)?.tag===live.alliance.tag?'Подкрепление · война':'К осаде · война',()=>command('move',{node:id}),'primary',busy);
   if(!at&&idle&&f.hp>0&&(n.kind!=='city_slot'||own))button(actions,own?'Лететь в порт':'Лететь сюда',()=>command(own?'return':'move',own?{}:{node:id}),'primary',busy);
   const raid=live?.raids?.find(x=>!x.past&&x.node===id);
   if(raid)button(actions,'Рейд · '+raid.name,()=>{mode23=group23(raid);focus23=raid.id;news23='';openStage('raids')},'primary');
   if(at&&idle&&t?.kind==='resource')button(actions,'Собирать',()=>command('gather'),'primary',busy||t.remaining<=0||totalCargo(f)>=f.capacity);
   if(at&&idle&&['pirate','boss'].includes(t?.kind))button(actions,'Атаковать',()=>command('attack'),'danger',busy||t.remaining<=0||f.hp<=0);
   if(at&&idle&&(claim||beacon))button(actions,capture?'Вступить в контроль':'Захватить',()=>command('capture'),'primary',busy||!live.alliance||f.hp<=0);
   if(at&&f.status==='capture')button(actions,'Покинуть бой',()=>command('capture_leave'),'',busy);
   if(at&&own&&idle&&f.hp<f.maxHp)button(actions,'Ремонт · '+Math.ceil((f.maxHp-f.hp)/100)*5+' металла',()=>command('repair'),'primary',busy);
   if(at&&own&&idle){button(actions,'Ближайший ресурс',()=>nearest('resource'));button(actions,'Разбойники рядом',()=>nearest('pirate_base'))} if(at&&own&&totalCargo(f)>0)button(actions,'Выгрузить',()=>command('unload'),'',busy);
   if(at&&capture&&['idle','capture'].includes(f.status))for(const o of live.others||[]){if(o.node===id&&o.hostile)button(actions,'Атака · '+o.name+' / №'+(o.no||1),()=>command('attack_player',{home:o.home,enemyFleet:String(o.no||1)}),'danger',busy||f.hp<=0)}
   if(beacon?.mine&&beacon.voteUntil>srv()){line(actions,'Голосование '+timeLeft(beacon.voteUntil));for(const stop of beacon.candidates||[])button(actions,(beacon.voted===stop?'✓ ':'')+(nodes.get(stop)?.name.split(' · ').at(-1)||stop),()=>command('beacon_vote',{beacon:beacon.id,node:stop}),'',busy)}
   if(beacon?.mine&&beacon.towTarget&&beacon.towUntil>srv()){line(actions,'Доставка до: '+(nodes.get(beacon.towTarget)?.name||beacon.towTarget)+' · '+timeLeft(beacon.towUntil));if(at&&idle)button(actions,'Буксировать',()=>command('beacon_tow',{beacon:beacon.id}),'primary',busy)}
   if(live.stage4?.commandLevel&&live.alliance&&f.node!==f.home&&idle&&f.hp>0&&!stageMember(f)&&(claim||beacon||['pirate','boss'].includes(t?.kind)||['pirate_base','boss','boss_site'].includes(n.kind)))
    button(actions,'Собрать армию',()=>{openStage('rallies');command('rally_create',{node:id})},'primary',busy);
   if(capture&&Object.keys(capture.scores||{}).length)line(actions,Object.entries(capture.scores).map(([k,v])=>'['+k+'] '+Math.round(v/1000)+' c').join(' · '));
   if(at&&f.status!=='idle'&&f.status!=='capture')line(actions,(statusNames[f.status]||f.status)+' · '+timeLeft(f.until));
  }
  drawSoon();
 }
 function goHome(){if(!snapshot)return;const n=nodes.get(snapshot.home);if(n){view={x:n.x,z:n.z,s:Math.max(minScale(),Math.min(.4,Math.min(W,H)/1500))};clamp();select(n.id);drawSoon()}}
 function overview(){view={x:0,z:0,s:minScale()};$('atlasInfo').hidden=true;selected=null;drawSoon()}
 function zoom(f,x=W/2,y=H/2){const before=world(x,y);view.s*=f;clamp();const after=world(x,y);view.x+=before[0]-after[0];view.z+=before[1]-after[1];clamp();drawSoon()}
 function hit(x,y){if(choosing)return free10(x,y);if(tactical18){const [a,b]=world(x,y);return course10(a,b)}let best=null,score=Infinity;for(const item of shown){const d=Math.hypot(x-item.x,y-item.y);if(d<=item.r+8&&d+(item.city?-3:0)<score){score=d+(item.city?-3:0);best=item.n}}if(best)select(best.id);else{$('atlasInfo').hidden=true;selected=null;drawSoon()}}
 function local(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,local(e));drag=local(e);if(pointers.size===1)gesture=false;else gesture=true});
 canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const p=local(e),old=pointers.get(e.pointerId);if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(p.x-other.x,p.y-other.y);if(a>5)zoom(b/a,(p.x+other.x)/2,(p.y+other.y)/2);gesture=true}else if(drag&&Math.hypot(p.x-drag.x,p.y-drag.y)>5||gesture){view.x-=(p.x-old.x)/view.s;view.z-=(p.y-old.y)/view.s;clamp();gesture=true;drawSoon()}pointers.set(e.pointerId,p)});
 canvas.addEventListener('pointerup',e=>{if(!gesture&&pointers.size===1){const p=local(e);hit(p.x,p.y)}pointers.delete(e.pointerId);drag=pointers.size?[...pointers.values()][0]:null});
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);drag=null;gesture=true});
 canvas.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);zoom(Math.exp(-e.deltaY*.0015),p.x,p.y)},{passive:false});
 canvas.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoom(1.3);else if(e.key==='-')zoom(1/1.3);else if(e.key==='ArrowLeft')view.x-=100/view.s;else if(e.key==='ArrowRight')view.x+=100/view.s;else if(e.key==='ArrowUp')view.z-=100/view.s;else if(e.key==='ArrowDown')view.z+=100/view.s;else return;e.preventDefault();clamp();drawSoon()});
 let onReturn=()=>{};
 function updateBar(){retryState46();if(!live?.fleet)return;const f=live.fleet;const rem=f.until>srv()? ' '+timeLeft(f.until):'';const prizes=Object.values(live.prizes||{}).some(n=>n>0)?' · награда ждёт в городе':'';$('atlasFleetReadout').textContent='Армия №'+(f.no||1)+' · T'+f.tier+' · '+f.hp+'/'+f.maxHp+' HP · груз '+totalCargo(f)+'/'+f.capacity+' · '+(statusNames[f.status]||f.status)+rem+prizes;$('atlasReturn').hidden=f.node===f.home||f.status!=='idle';$('atlasReturn').disabled=commandBusy||!!pending;$('atlasRetry').hidden=!pending;$('atlasFleetBar').hidden=false}
 let allianceView='members',sharedBranch={alliance:'supply',season:'supply'};
 const sharedNames={supply:'Снабжение',fleet:'Армия',war:'Военное дело',support:'Поддержка',explore:'Разведка',hull:'Корпус',arms:'Вооружение',wind:'Навигация',rescue:'Спасение',repair:'Ремонт',hunt:'Охота',beacon:'Маяки'};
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
 const grades14=['','Новобранец','Полководец','Офицер','Адмирал','Верховный адмирал'];
 const verbs14={rank:'Смена ранга',give:'Взнос',gift:'Личный подарок',grant:'Выдача со склада',salary:'Зарплата',shop:'Покупка',assist:'Помощь',expand:'Расширение',lab:'Мастерская',notice:'Объявление',order:'Приказ',event:'Сбор',poll:'Голосование',delete:'Удалено',league:'Коалиция',vassal:'Вассалитет',land:'Передача владения',subsidy:'Поставка 100 / 50',accept:'Принято',end:'Отозвано',peace:'Перемирие',alliance_promote:'Назначение',alliance_transfer:'Передача лидерства',alliance_research:'Исследование',war_invite:'Вызов',war_accept:'Начало войны',war_decline:'Отмена войны',war_truce:'Запрос мира',pact_offer:'Предложение договора',pact_accept:'Договор',pact_end:'Конец договора'};
 Object.assign(msgCodes,{G14_OK:'Готово',HELP_DONE:'Этой очереди уже помогли',GUILD_FUNDS:'Проверьте запасы казны и личные знаки',PAY_WAIT:'Зарплата раз в сутки за два действия',DATE_INVALID:'Выберите будущее время в пределах 30 дней',LINK_BUSY:'Проверьте действующие связи и заявки',BOARD_FULL:'Сначала снимите старые публикации',VOTED:'Голос уже учтён',OFFICER_ONLY:'Для этого действия нужен более высокий ранг'});
 let draft14='',date14='',mode14='',target14='',page14=0;
 function guild14(root,a,z){
  const busy=busyStage(),chief=z.grade===5,admin=z.grade>=4;
  const run=(op,target='',value='',body='')=>command('guild',{op,target,value,body});
  const ask=(msg,fn)=>{if(confirm(msg))return fn()};
  const act=(c,title,fn,off=false,cls='')=>button(c,title,fn,cls,busy||off);
  const card=(p,title,sub,key)=>{const c=stageCard(p,title,sub);if(key)HarborUI.paint(c.querySelector('h3'),key);return c};
  const sel=(c,label,rows)=>{const e=document.createElement('select');e.className='chief13';e.setAttribute('aria-label',label);for(const [id,name] of rows)e.add(new Option(name,id));c.append(e);return e};
  const open=key=>{$('atlasAlliance').hidden=true;openStage(key)};
  const jump=id=>{if(!harborChat.open)$('atlasAlliance').hidden=true;jump9(id)};
  const go=key=>{allianceView=key;page14=0;alliancePanel(true);$('atlasAlliance').scrollTop=0};
  const bar=document.createElement('div');bar.className='g14bar';bar.textContent='['+a.tag+'] '+a.name+' · '+a.count+'/'+z.seats+' · R'+z.grade+' '+grades14[z.grade]+' · '+z.medals+' знаков';root.append(bar);
  if(allianceView==='members'){
   const top=card(root,'Команда','R1 · помощь и взносы. R2 · опросы. R3 · приказы. R4 · выдачи, исследования и совет. R5 · ранги, союз и территории.','action_alliance');
   act(top,'Помощь · '+z.roster.filter(p=>!p.self&&(p.job||p.tech)).length,()=>go('help'));
   act(top,'Приказы и совет · '+z.posts.length,()=>go('board'));
   act(top,'Покинуть',()=>ask('Покинуть альянс? Знаки сгорят. Последний участник удалит альянс вместе с казной.',()=>command('alliance_leave')),false,'danger');
   const call=z.posts.find(p=>p.kind==='order'||p.kind==='event');
   if(call)act(top,verbs14[call.kind]+' · '+siteName(call.loc)+' · '+when(call.starts),()=>jump(call.loc),false,'primary');
   const pages=Math.ceil(z.roster.length/10);page14=Math.max(0,Math.min(page14,pages-1));
   if(pages>1){act(top,'‹ Назад',()=>{page14--;alliancePanel(true)},page14===0);act(top,(page14+1)+' / '+pages+' Вперёд ›',()=>{page14++;alliancePanel(true)},page14+1===pages)}
   const grid=stageGrid(root);
   for(const p of z.roster.slice(page14*10,page14*10+10)){
    const c=card(grid,p.name+(p.self?' · Вы':''),'R'+p.grade+' · '+grades14[p.grade],'action_captain');
    act(c,'На карте',()=>jump(p.home));if(p.self)continue;
    act(c,'Подарок · 100 / 50',()=>ask('Подарить из личных запасов 100 дерева и 50 металла игроку '+p.name+'?',()=>run('gift',p.home)));
    if(admin)act(c,'Со склада · 100 / 50',()=>ask('Выдать ресурсы альянса игроку '+p.name+'?',()=>run('grant',p.home)));
    if(chief){
     const r=sel(c,'Ранг '+p.name,[1,2,3,4].map(i=>[i,'R'+i+' · '+grades14[i]]));r.value=p.grade;
     act(c,'Изменить ранг',()=>run('rank',p.home,r.value));
     act(c,'Передать R5',()=>ask('Передать лидерство игроку '+p.name+'?',()=>command('alliance_transfer',{home:p.home})),false,'danger');
    }
   }
  }else if(allianceView==='bank'){
   const grid=stageGrid(root);
   const c=card(grid,'Казна и общий склад',z.wood+' дерева · '+z.metal+' металла','item_chest');
   line(c,'У вас '+live.wallet.wood+' дерева и '+live.wallet.metal+' металла.');
   act(c,'Внести 100 / 50 · +5 знаков',()=>run('give'),false,'primary');
   if(chief)act(c,'+20 мест · 500 / 250',()=>run('expand'),z.seats>=150);
   const b=card(grid,'Зарплата · '+z.effort+' / 2','За взнос, помощь или вклад в исследование — 5 знаков. Два действия открывают выплату из казны до полуночи UTC.','action_quests');
   act(b,z.paid?'Получено':'Получить 60 / 30',()=>run('salary'),z.paid||z.effort<2,'primary');
   const shop=card(grid,'Магазин · '+z.medals+' знаков','Товары выдаются со склада альянса. Излишек придёт при освобождении места в городе.','resource_wood');
   for(const [id,label,cost] of [['wood','70 дерева',10],['metal','35 металла',10],['supply','100 дерева и 50 металла',20]])act(shop,label+' · '+cost+' зн.',()=>run('shop','',id),z.medals<cost);
   const lab=card(grid,'Мастерская · '+z.workshop+'/5','Каждый уровень увеличивает предел помощи на 6 секунд.','item_hammer');
   if(admin&&z.workshop<5)act(lab,'Улучшить · '+300*(z.workshop+1)+' / '+150*(z.workshop+1),()=>run('lab'));
   act(lab,'Технологии',()=>go('alliance'));
  }else if(allianceView==='help'){
   stageText(root,'Сократите оставшееся время на 10%, до '+(30+6*z.workshop)+' с. Каждой очереди могут помочь пять разных участников.');
   const grid=stageGrid(root);
   for(const p of z.roster.filter(p=>!p.self&&(p.job||p.tech))){
    const c=card(grid,p.name,'Помощь · +5 знаков','item_speedup');
    if(p.job)act(c,'Ускорить стройку',()=>run('assist',p.home,'job'));
    if(p.tech)act(c,'Ускорить исследование',()=>run('assist',p.home,'techJob'));
   }
   if(!grid.childElementCount)stageText(root,'Сейчас нет доступных очередей.');
  }else if(allianceView==='board'){
   if(z.grade>=2){
    const c=card(root,'Совет альянса и календарь','Приказ виден всей коалиции. Время сбора местное. Для другой цели выберите остров на карте.','action_map');
    const kind=sel(c,'Вид публикации',(admin?['notice','poll','event','order']:z.grade===3?['order','poll']:['poll']).map(k=>[k,verbs14[k]]));
    if([...kind.options].some(o=>o.value===mode14))kind.value=mode14;
    const input=document.createElement('input');input.placeholder='Текст до 160 символов';input.maxLength=160;input.value=draft14;input.oninput=()=>draft14=input.value;c.append(input);
    const date=document.createElement('input');date.type='datetime-local';date.value=date14;date.oninput=()=>date14=date.value;c.append(date);
    const point=target14||selected||live.fleet.home;
    const loc=document.createElement('div');loc.textContent='Цель · '+siteName(point);c.append(loc);
    const sync=()=>{mode14=kind.value;date.hidden=mode14!=='event';loc.hidden=!['event','order'].includes(mode14)};kind.onchange=sync;sync();
    act(c,'Опубликовать',async()=>{
     if(input.value.trim().length<2)return tell('Добавьте текст');
     if(kind.value==='event'&&!(Date.parse(date.value)>srv()))return tell('Укажите время будущего сбора');
     const result=await run(kind.value,loc.hidden?'':point,date.hidden?'':String(Date.parse(date.value)),input.value.trim());
     if(result?.ok){draft14='';date14='';target14='';alliancePanel(true)}
    },false,'primary');
   }
   const grid=stageGrid(root);
   for(const p of [...z.posts].sort((x,y)=>Number(y.kind==='event')-Number(x.kind==='event')||(x.kind==='event'?x.starts-y.starts:y.id-x.id))){
    const c=card(grid,verbs14[p.kind]+' · '+p.tag+' · '+p.author,p.body,p.kind==='order'?'stat_attack':'action_mail');
    line(c,when(p.starts)+(p.loc?' · '+siteName(p.loc):''));
    if(p.loc)act(c,'К цели',()=>jump(p.loc));
    if(p.kind==='poll')for(const k of ['yes','no'])act(c,(k==='yes'?'За':'Против')+' · '+p[k],()=>run('vote',String(p.id),k),p.voted!=null,p.voted===(k==='yes')?'primary':'');
    if(admin&&p.tag===a.tag)act(c,'Снять',()=>run('delete',String(p.id)));
   }
   if(!z.posts.length)stageText(root,'Публикаций пока нет.');
  }else if(allianceView==='diplomacy'){
   const c=card(root,'Дипломатия · '+z.root,'Коалиция объединяет приказы и запрещает взаимные атаки. Вассалам и сюзерену доступны добровольные поставки. Взаимное перемирие действует 24 часа.','action_alliance');
   act(c,'Войны и перемирие',()=>open('wars'));act(c,'Торговые договоры',()=>open('pacts'));
   if(chief){
    const others=live.alliances.filter(b=>b.tag!==a.tag);
    if(others.length){
     const dest=sel(c,'Альянс',others.map(b=>[b.tag,'['+b.tag+'] '+b.name]));
     act(c,'В коалицию',()=>run('league',dest.value));act(c,'Предложить вассалитет',()=>run('vassal',dest.value));
     const mine=live.claims.filter(x=>x.mine);
     if(mine.length){
      const land=sel(c,'Владение',mine.map(x=>[x.node,siteName(x.node)]));
      act(c,'Предложить территорию',()=>ask('При согласии '+dest.value+' вы потеряете участок. Укрепления будут сняты.',()=>run('land',dest.value,'',land.value)));
     }
    }else line(c,'В этом мире пока нет других альянсов.');
   }
   const grid=stageGrid(root);
   for(const l of z.links){
    const b=card(grid,verbs14[l.kind]+' · '+l.src+' → '+l.dst,(l.active?'Действует':(l.kind==='peace'?'До ':'Заявка до ')+when(l.expires))+(l.loc?' · '+siteName(l.loc):''));
    if(!chief||l.kind==='peace'||![l.src,l.dst].includes(a.tag))continue;
    if(!l.active&&l.dst===a.tag)act(b,'Принять',()=>run('accept',String(l.id)),false,'primary');
    if(l.kind==='vassal'&&l.active)act(b,'Отправить 100 / 50',()=>run('subsidy',l.src===a.tag?l.dst:l.src));
    act(b,l.active?'Выйти из союза':'Отклонить / отозвать',()=>ask('Прекратить договорённость?',()=>run('end',String(l.id))));
   }
  }else if(allianceView==='journal'){
   for(const e of z.events)stageText(root,when(e.tm)+' · '+e.actor+' · '+(verbs14[e.op]||e.op)+' '+e.detail);
   if(!z.events.length)stageText(root,'Журнал пока пуст.');
  }
 }
 function alliancePanel(force=false){
  if($('atlasAlliance').hidden)return;
  if(!force&&$('atlasAllianceContent').contains(document.activeElement)&&['INPUT','SELECT'].includes(document.activeElement.tagName))return;
  if(!live?.alliance&&!['members','alliance','season'].includes(allianceView))allianceView='members';
  const a=live?.alliance,dir=live?.alliances||[],sig=JSON.stringify([a,dir,live?.guild14,allianceView,live?.research,allianceView==='alliance'?live?.wallet:null,(allianceView!=='members'&&live?.research?.[allianceView]?.job?.end>0)?Math.floor(srv()/3000):0]);if(!force&&sig===allianceSignature)return;allianceSignature=sig;const root=$('atlasAllianceContent');root.replaceChildren();
  const tabs=document.createElement('div');tabs.className='tech-nav';for(const [mode,label] of [['members','Альянс'],...(a?[['bank','Казна'],['help','Помощь'],['board','Совет'],['diplomacy','Дипломатия'],['journal','Журнал']]:[]),['alliance','Технологии'],['season','Сезон']])button(tabs,label,()=>{page14=0;allianceView=mode;alliancePanel(true);$('atlasAlliance').scrollTop=0},allianceView===mode?'primary':'');root.append(tabs);
  if(a&&live.guild14&&!['alliance','season'].includes(allianceView)){guild14(root,a,live.guild14);return}
  if(allianceView!=='members'){groupResearch(root,allianceView);return;}
  const row=(v)=>{const r=document.createElement('div');r.className='arow';const strong=document.createElement('strong');strong.textContent=v;r.append(strong);root.append(r);return r};
  if(a){row('Синхронизируем альянс…')}
  else{row('Создать свой альянс');const r=document.createElement('div');r.className='arow';const tag=document.createElement('input');tag.placeholder='Тег SKY';tag.maxLength=5;const name=document.createElement('input');name.placeholder='Название';name.maxLength=24;r.append(tag,name);button(r,'Создать',()=>command('alliance_create',{tag:tag.value,name:name.value}),'primary');root.append(r);
   row('Вступить в альянс');const j=document.createElement('div');j.className='arow';const jt=document.createElement('input');jt.placeholder='Тег';jt.maxLength=5;j.append(jt);button(j,'Вступить',()=>command('alliance_join',{tag:jt.value}),'primary');root.append(j);
   for(const a of dir){const r=row('['+a.tag+'] '+a.name+' · '+a.count+'/'+(a.seats||30));button(r,'Вступить',()=>command('alliance_join',{tag:a.tag}),'',a.count>=(a.seats||30))}
  }
 }
 let stageView='fleet',chosenFleet=1,stageSignature='',contractTier=1;
 const crewNames={deck:'Палубная команда',marines:'Канониры',navigator:'Разведчики',engineers:'Инженеры',traders:'Грузчики'};
 const crewEffects={marines:'Урон',navigator:'Скорость',engineers:'Прочность и броня',traders:'Вместимость'};
 const capEffects={attack:'Урон',armor:'Броня',hp:'Прочность',cargo:'Обоз',speed:'Скорость'};
 const stageMessages={
  FLEET_BUILDING:'Строительство армии начато',FLEET_UPGRADING:'Модернизация начата',FLEET_SLOT_LOCKED:'Нет свободного места армии',FLEET_TIER_LOCKED:'Улучшите флагман и казармы',FLEET_MISSING:'Этот армия ещё не построен',SHIP_QUEUE:'Казармы занята другим армией',NOT_ENOUGH_RESOURCES:'Не хватает ресурсов',CAPTAIN_HIRED:'Полководец нанят',CAPTAIN_OWNED:'Полководец уже в команде',CAPTAIN_LOCKED:'Нужны таверна и нужная глава',CAPTAIN_ASSIGNED:'Назначение: проверьте список армий',CAPTAIN_REMOVED:'Полководец освобождён',CREW_TRAINED:'Команда обучена',CREW_LOCKED:'Повысьте таверну',
  RALLY_LOCKED:'Нужен штаб и глава 6',RALLY_CREATED:'Сбор армии открыт',RALLY_JOINED:'Вы вступили в армию',RALLY_LEFT:'Армия покинута / распущена',RALLY_MEMBER:'Армия в армии: сначала покиньте её',RALLY_NEUTRAL:'Соберите армию на нейтральной территории',RALLY_MISSING:'Армия недоступна',RALLY_STAGE:'Нужна готовая армия на точке сбора',RALLY_FULL:'Армия заполнена',RALLY_NEED_TWO:'Нужно хотя бы два участника',RALLY_LAUNCHED:'Армия отправлена',RALLY_CAPTURING:'Армия захватывает цель',RALLY_SALVO:'Совместный залп',RALLY_VICTORY:'Победа армии',RALLY_NO_TARGET:'Нет готовых армий или противников',
  TRADE_LOCKED:'Постройте рынок',TRADE_LIMIT:'Достигнут лимит сделок',TRADE_MISSING:'Сделка недоступна',TRADE_EMPTY_HOLD:'Нужен здоровый отряд без груза',TRADE_POSTED:'Предложение опубликовано, груз зарезервирован',TRADE_CANCELLED:'Предложение отменено, средства возвращены',TRADE_DEPARTED:'Торговый рейс отправлен',
  CONTRACT_LOCKED:'Нужны рынок, глава и ратуша требуемого уровня',CONTRACT_DONE:'Альянс уже принял этот заказ сегодня',CONTRACT_LIMIT:'Заняты места альянсовых доставок',CONTRACT_ITEMS:'Не хватает товаров',CONTRACT_DEPARTED:'Доставка альянса началась',
  FRONT_LOCKED:'Постройте штаб и откройте главу 6',FRONT_DEPLOYED:'Армия отправлен на межмировой фронт',FRONT_RETURNING:'Армия возвращается',FRONT_NOT_DEPLOYED:'Армия не находится на фронте',FRONT_SALVO:'Межмировой залп',FRONT_REWARD:'Награда уже получена или вклад ещё мал',FRONT_REWARDED:'Сезонная награда получена'
 };
 Object.assign(msgCodes,stageMessages);
 // Inventory ids are shared with kv.use21. Server checks costs and grants.
 const goods21=['','Древесина','Металл','Кристаллы','Караван ресурсов','Сундук порта','Сундук полководца','Сундук небес','Стройка','Исследование','Ремонт эскорта','Улучшение флагмана','Мастерская','Боевой порох','Бронепластины','Попутный ветер','Расширение обоза','Фрагменты полководца','Книги опыта','Материалы кузницы','Чертежи дружины','Защитный купол','Телепорт города','Ремкомплект','Наставник','Талон выбора'];
 const grade21=['','Обычная','Необычная','Редкая','Эпическая','Легендарная','Мифическая'];
 const icons21=['','resource_wood','resource_metal','resource_crystal','item_chest','item_chest','action_captain','item_chest','item_hammer','tech_crystal','stat_health','action_fleet','item_speedup','stat_attack','stat_armor','stat_speed','item_chest','action_captain','action_quests','item_hammer','action_fleet','stat_armor','action_map','stat_health','action_captain','action_mail'];
 const categories21={'Всё':[],Сундуки:[5,6,7,25],Ресурсы:[1,2,3,4],Время:[8,9,10,11,12],Армия:[13,14,15,16,20,23],Полководцы:[17,18,19,24],Город:[21,22]};
 let pick21='',cat21='Всё',show21=false,notice21='',dest21='';
 Object.assign(msgCodes,{EMPTY21:'Не хватает предметов',TIMER21:'Нет подходящей задачи. Проверьте первую позицию очереди.',EXCESS21:'Выберите меньше ускорителей',LIMIT21:'Достигнут предел или предмет пока недоступен',HEAL21:'Нужен повреждённый армия в городе. Проверьте количество.'});
 const title21=id=>{const [k,r]=id.split('.');return goods21[k]+' · '+grade21[r]};
 async function use21(op,id='1.1',qty=1,target=''){
  const [kind,rank]=id.split('.');
  const j=await command('inventory',{op,kind,rank,qty:String(qty),target});
  if(!j?.ok)return;
  const drops=Object.entries(j.drops||{}).map(([key,n])=>title21(key)+' ×'+n);
  notice21=drops.length?'Получено · '+drops.join(', '):op==='daily'?'Снабжение получено':op==='battle'?'Награда за бой получена':op==='merge'?'Создано · '+goods21[kind]+' ×'+qty+' · '+grade21[+rank+1]:j.saved?'Сэкономлено '+Math.ceil(j.saved/1000)+' с. Вернитесь в порт для обновления очереди.':'Использовано · '+goods21[kind]+' ×'+qty;
  if(kind==='22'&&op==='use'){selected=null;$('atlasInfo').hidden=true;goHome();dest21=''}
  pick21='';show21=false;
  if(stageView==='bag')stagePanel(true)
 }
 function bag21(root,d,busy){
  const b=live.bag;if(!b)return stageText(root,'Ожидаем данные инвентаря');
  const redraw=()=>{stagePanel(true);$('atlasStage4').scrollTop=0};
  const jump=key=>{pick21=key;notice21='';redraw()};
  const btn=(el,label,fn,off=false)=>button(el,label,fn,'primary',busy||off);
  if(pick21){
   const [k,r]=pick21.split('.').map(Number),m=2**(r-1),count=b.stock[pick21]||0;
   const desc=['',100*m+' дерева',60*m+' металла',m+' крист.',100*m+' дерева и '+60*m+' металла','Ресурсы или ускоритель','Фрагменты, книги, опыт или материалы','Кристаллы, усиление, чертежи, купол, перенос или ремонт',...['стройка','исследование','ремонт эскорта','улучшение отряда','изготовление'].map((v,i)=>v+' · −'+(i===2?10*m+' с':m+' мин')+' с текущего таймера. Излишек времени сгорает.'),...['Атака','Броня','Скорость','Обоз'].map(x=>x+' +10% на '+5*m+' мин. Продление до 24 ч.'),m+' фрагм. для повышения звёзд',m+' книг для обучения',m+' планов ковки снаряжения',m+' черт. · каждые 10 дают +1% к атаке всех армий. Собрано '+b.plans+'/100.',[0,3,4,6,8,12,18][r]+' ч защиты с главы 6. Все армии дома. Общий перерыв между куполами 24 ч.','Перенос на свободный участок с главы 6, даже в период ожидания. До бесплатного переноса после него '+[0,24,22,20,16,12,0][r]+' ч. Во время войны недоступен.',100*m+' HP выбранному армии в городе',100*m+' опыта полководцу','Получите один предмет той же редкости на выбор.'];
   const c=stageCard(root,title21(pick21)+' ×'+count,desc[k]);HarborUI.paint(c.querySelector('h3'),icons21[k]);
   if(k>=5&&k<=7)line(c,'Один случайный предмет. Шанс на ступень выше 10%, кроме мифических.');
   const select=(label,items)=>{const s=document.createElement('select');s.setAttribute('aria-label',label);for(const [key,name] of items)s.add(new Option(name,key));c.append(s);return s};
   let target;
   if([17,18,19,24].includes(k))target=select('Полководец',d.captains.filter(x=>x.owned).map(x=>[x.id,x.name]));
   if(k===25)target=select('Предмет',goods21.slice(1,25).map((name,i)=>[String(i+1),name]));
   if(k===22){
    const ids=(live.vision.slots||[]).filter(x=>nodes.has(x)&&!cities.has(x)&&x!==live.fleet.home);
    target=select('Свободный участок',ids.map(x=>[x,where9(x)]));
    if(ids.includes(dest21))target.value=dest21;
    if(!ids.length)line(c,'Нет свободных участков');
   }
   if(count){
    const multi=![21,22].includes(k);
    const qty=multi?select('Количество',Array.from({length:Math.min(count,50)},(_,i)=>[i+1,'Количество · '+(i+1)])):null;
    btn(c,k>=5&&k<=7?'Открыть':'Использовать',()=>{
     if(k===22&&!confirm('Перенести город на участок '+where9(target.value)+'?'))return;
     use21('use',pick21,Number(qty?.value||1),target?.value||'')
    },target&&!target.length);
    if(r<6&&count>=3){
     const n=Math.min(50,Math.floor(count/3));
     btn(c,'Объединить 3 → 1 · '+grade21[r+1],()=>use21('merge',pick21));
     if(n>1)btn(c,'Объединить '+3*n+' → '+n,()=>use21('merge',pick21,n))
    }
   }else line(c,'Нет в наличии. Используйте талон выбора или объедините три предмета предыдущей редкости.');
   button(c,'‹ К предметам',()=>jump(''));return
  }
  if(notice21)stageText(root,notice21);
  if(b.relics24?.some(Boolean))button(root,'Артефакты · '+b.relics24.map((v,j)=>v?relics24[j+1]+' ×'+v:'').filter(Boolean).join(', '),()=>openStage('smith'));
  const bar=document.createElement('div');bar.className='tech-nav';root.append(bar);
  if(b.daily)btn(bar,b.new?'Получить стартовый набор':'Забрать снабжение',()=>use21('daily'));
  if(b.battle)btn(bar,'Забрать боевой сундук',()=>use21('battle'));
  button(bar,show21?'Мои предметы':'Каталог · 150',()=>{show21=!show21;redraw()});
  for(const [k,t] of Object.entries(b.buffs))if(t>srv())line(root,goods21[k]+' · до '+when(t));
  const waiting=Object.entries(b.waiting||{}).filter(([k,n])=>n>0).map(([k,n])=>resName[k]+' '+n);
  if(waiting.length)stageText(root,'Ожидает места на складе · '+waiting.join(', '));
  const nav=document.createElement('div');nav.className='tech-nav';root.append(nav);
  nav.classList.add('cats35');
  for(const key of Object.keys(categories21))button(nav,key,()=>{cat21=key;redraw()},key===cat21?'primary':'');
  nav.scrollLeft=Math.max(0,(nav.querySelector('.primary')?.offsetLeft||0)-80);
  const grid=document.createElement('div');grid.className='bag21';root.append(grid);
  for(let k=1;k<=25;k++)for(let r=1;r<=6;r++){
   if(cat21!=='Всё'&&!categories21[cat21].includes(k))continue;
   const id=k+'.'+r,count=b.stock[id]||0;if(!show21&&!count)continue;
   const cell=button(grid,goods21[k],()=>jump(id));cell.dataset.good=id;cell.style.borderColor=['','#bfc8d1','#79df88','#59caff','#c390ff','#ffa73d','#ff628c'][r];HarborUI.paint(cell,icons21[k]);
   const small=document.createElement('small');small.textContent=grade21[r]+' ×'+count;small.style.color=cell.style.borderColor;cell.append(small)
  }
  if(!grid.childElementCount)stageText(root,'Пока пусто. Откройте каталог или смените категорию.');
  stageText(root,'Снабжение обновляется в 00:00 UTC. За первый бой дня с уроном на глобальной карте — королевский сундук. Сюжетные вещи находятся в журнале порта.')
 }
 let tab22=0,boards22=null,stamp22=0,notice22='';
 Object.assign(msgCodes,{EXPIRED22:'Наступил новый день. Проверьте задания.',GOAL22:'Условие награды ещё не выполнено'});
 function festival22(root,busy){
  const b=live.festival;if(!b)return stageText(root,'Обновляем календарь…');
  const {day,week,counts,points,taken}=b,idx=day-week,focus=day%5;
  const themes=['Гонка ветров','Золотые рудники','Гроза небес','Портовая ярмарка','Союз караванов'];
  const tasks=['Отправьте армия в путь','Начните сбор ресурсов','Нанесите урон в бою на карте','Используйте предмет в инвентаре','Начните рейс, сделайте взнос в исследование альянса или примите сделку'];
  const date=n=>new Date(n*86400000).toLocaleDateString('ru-RU',{day:'numeric',month:'short',timeZone:'UTC'});
  const card=(parent,title,sub,k)=>{const c=stageCard(parent,title,sub);HarborUI.paint(c.querySelector('h3'),icons21[k]);return c};
  const grid=()=>{const g=document.createElement('div');g.className='festival22';root.append(g);return g};
  const bar=(c,n,max)=>{const p=document.createElement('progress');p.max=max;p.value=Math.min(n,max);p.setAttribute('aria-label',n+' из '+max);c.append(p)};
  const send=async op=>{
   const j=await command('festival',{op,day:String(day)});
   if(!j?.ok)return;
   if(j.boards){boards22=j.boards;stamp22=week}
   if(j.prize)notice22='В инвентаре · '+title21(j.prize);
   if(stageView==='festival')stagePanel(true)
  };
  const prize=(c,code,ready,label='Получить')=>{
   const done=(['solo','team'].includes(code)?b.prizes:taken).includes(code);
   button(c,done?'✓ Получено':label,()=>send(code),'primary',busy||!ready||done)
  };
  const nav=document.createElement('div');nav.className='tech-nav';root.append(nav);
  ['Сегодня','Календарь','Турнир','Альянсы'].forEach((x,i)=>button(nav,x,()=>{
   tab22=i;stagePanel(true);$('atlasStage4').scrollTop=0;if(i>=2)send('board')
  },i===tab22?'primary':'',busy));
  if(notice22)stageText(root,notice22);
  if(tab22===0){
   const c=card(root,themes[focus]+' · '+points+'/20 очков',date(day)+' · до 00:00 UTC. Двойные очки за задание «'+tasks[focus]+'». В зачёт идут первые пять действий каждого вида за день.',25);
   c.classList.add('capital17');bar(c,points,20);prize(c,'event',points>=20,'Забрать необычный талон');
   const g=grid();
   tasks.forEach((name,i)=>{
    const n=i?1:2,k=[8,4,7,5,6][i],count=counts[i];
    const a=card(g,(i===focus?'×2 · ':'')+name,'+'+[2,6,8,3,10][i]*(i===focus?2:1)+' очк. за действие · '+count+'/5 за день',k);
    bar(a,count,n);prize(a,'q'+(i+1),count>=n,goods21[k]+' · '+Math.min(n,count)+'/'+n);
    if(i===3||i===4)button(a,i===3?'В инвентарь':'К рейсам',()=>openStage(i===3?'bag':'missions'),' ',busy)
   });
  }else if(tab22===1){
   stageText(root,'Неделя с '+date(week)+' по '+date(week+6)+' · новый подарок в 00:00 UTC. Пропущенные дни не сбрасывают календарь.');
   const g=grid();
   [5,8,6,4,7,25,7].forEach((k,i)=>{
    const c=card(g,['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]+' · '+date(week+i),title21(k+'.'+(1+Math.floor(i/3))),k);
    if(i===idx){c.classList.add('capital17');prize(c,'login',true,'Забрать подарок')}
    else line(c,b.calendar.includes(i)?'✓ Получено':i<idx?'Пропущено':'Впереди · '+themes[(week+i)%5])
   })
  }else{
   const team=tab22===3,j=team?1:0;
   const c=card(root,(team?'Кубок альянсов':'Турнир полководцев')+' · '+date(week)+' — '+date(week+6),team?'Ваш вклад · '+b.shared+' очк. '+(b.banner?'['+b.banner+']':'')+' За неделю очки идут только первому альянсу, за который вы набрали баллы.':'Ваши очки за неделю · '+b.weekPoints+'. Выполняйте задания во вкладке «Сегодня».',team?6:7);
   line(c,'Все миры · итоги в понедельник в 00:00 UTC. Заберите приз за прошлую неделю до следующего понедельника.');
   button(c,'Обновить рейтинг',()=>send('board'),'primary',busy);
   if(!boards22||stamp22!==week)return;
   const g=grid();
   for(const offset of [0,2]){
    const t=boards22[j+offset],a=card(g,offset?'Итоги прошлой недели':'Лидеры недели',t.rank?'Ваше место · '+t.rank+'  /  '+t.score+' очк.':'Вы вне зачёта',team?6:7);
    if(offset&&t.rank)prize(a,team?'team':'solo',true,'Забрать · '+title21((team?'6.':'7.')+(t.rank===1?5:t.rank<=3?4:t.rank<=10?3:2)));
    if(!t.top.length)line(a,'Участников пока нет');
    for(const p of t.top)line(a,(p.mine?'★ ':'')+p.rank+'. '+p.name+' · '+p.score)
   }
   stageText(root,'Приз · '+goods21[team?6:7]+'. Редкость за 1 место — легендарная, за 2–3 — эпическая, за 4–10 — редкая, остальным участникам — необычная.')
  }
 }
 let mode23='fort',focus23='',draft23={},news23='';
 const group23=r=>r.past?'past':r.id==='boss'?'boss':['ice','fire'].includes(r.id)?'cave':'fort';
 Object.assign(msgCodes,{ROOM23:'Проверьте код, мир и подземелье. В группе до пяти полководцев.',PRIZE23:'Нужны победа и личный урон. Приз выдаётся один раз.',CLEARED23:'Цель уже побеждена'});
 function raids23(root,f,busy){
  const rows=live.raids||[],ready=f.status==='idle'&&f.until<=srv()&&f.hp>0&&!stageMember(f);
  const nav=document.createElement('div');nav.className='tech-nav';root.append(nav);
  for(const [id,title] of [['fort','Крепости'],['boss','Мировой босс'],['cave','Подземелья'],['past','Вчерашние призы']]){
   if(id==='past'&&!rows.some(x=>x.past))continue;
   button(nav,title,()=>{mode23=id;focus23=news23='';stagePanel(true)},id===mode23?'primary':'',busy)
  }
  stageText(root,'Армия №'+f.no+' · '+f.hp+' HP · '+(ready?'готов к выходу':f.until>srv()?timeLeft(f.until):'занят или требует ремонта'));
  if(news23)stageText(root,news23);
  stageText(root,mode23==='cave'?'До 5 полководцев одного мира. Создайте группу или введите код друга. На каждое подземелье доступна одна группа в день. Пройти можно и одному.':mode23==='past'?'Заберите награды до 00:00 UTC.':'Общее здоровье цели для всего мира. Нанесите урон до победы, чтобы получить приз.');
  const g=document.createElement('div');g.className='festival22';root.append(g);
  for(const x of rows.filter(x=>group23(x)===mode23).sort((a,b)=>Number(b.id===focus23)-Number(a.id===focus23))){
   const cave=['ice','fire'].includes(x.id),boss=x.id==='boss',at=f.node===x.node;
   const title=cave?['Врата','Зал стражей','Хранитель ядра'][x.stage-1]:boss?['Пробуждение','Шторм','Ярость'][Math.min(2,Math.floor((x.max-x.hp)*3/x.max))]:x.hp*2>x.max?'Батареи форта':'Последний рубеж';
   const c=stageCard(g,x.name,(cave?'Этаж '+x.stage+'/3 · ':'')+(x.hp?title:'Победа')+' · '+x.hp+'/'+x.max+' HP');
   HarborUI.paint(c.querySelector('h3'),boss?'stat_attack':cave?'tech_crystal':'stat_armor');
   if(at||x.id===focus23)c.classList.add('capital17');
   const bar=document.createElement('progress');bar.max=x.max;bar.value=x.hp;bar.setAttribute('aria-label','Здоровье цели');c.append(bar);
   line(c,where9(x.node)+' · Участников '+x.count+' · Ваш урон '+x.mine);
   line(c,'Приз · '+title21(cave?'6.5':boss?'7.5':'7.3')+(boss?' + '+relics24[1+x.day%3]:''));
   const send=async(op,room=x.room)=>{
    const j=await command('raid',{op,room,day:String(x.day),site:x.id});
    if(!j?.ok)return;
    news23=j.prize?'В инвентаре · '+title21(j.prize)+(j.relic?' + '+relics24[j.relic]:''):j.room?'Группа собрана · '+j.room:(j.cleared?'Победа! ':'')+'Урон '+j.damage+' · Потери '+j.lost+' HP · Поддержка +'+j.bonus+'%';
    if(x.past&&!live.raids.some(y=>y.past))mode23='fort';
    if(stageView==='raids')stagePanel(true)
   };
   if(!x.hp){
    if(x.claimed||!x.mine)line(c,x.claimed?'✓ Приз получен':'Без участия · обновление в 00:00 UTC');
    else button(c,'Забрать сундук',()=>send('claim'),'primary',busy);
    continue
   }
   if(live.chapter<x.chapter){line(c,'Откроется в главе '+x.chapter);continue}
   button(c,'На карте',()=>{if(!harborChat.open)$('atlasStage4').hidden=true;jump9(x.node)});
   if(cave&&!x.room){
    button(c,'Создать группу',()=>send('create'),'primary',busy);
    const input=document.createElement('input');input.placeholder='Код друга';input.maxLength=10;input.setAttribute('aria-label','Код · '+x.name);input.value=draft23[x.id]||'';input.oninput=()=>draft23[x.id]=input.value;input.autocomplete='off';c.append(input);
    button(c,'Войти по коду',()=>send('join',input.value.trim().toUpperCase()),'',busy);continue
   }
   if(cave){
    line(c,'Код группы · '+x.room);
    for(const m of x.crew||[])line(c,m.nick+' · '+m.hit+' урона');
    button(c,'Скопировать код',async()=>{try{await navigator.clipboard.writeText(x.room);tell('Код скопирован')}catch{prompt('Код группы',x.room)}})
   }
   if(at)button(c,ready?'Дать залп':'Армия занят',()=>send('hit'),'danger',busy||!ready);
   else button(c,'Лететь к цели',()=>command('move',{node:x.node}),'primary',busy||!ready);
   if(social()&&(!cave||live.alliance))button(c,live.alliance?'Позвать альянс':'Позвать в чате мира',()=>{
    $('atlasStage4').hidden=true;open9(live.alliance?'guild':'world');attach20={loc:x.node};entry.value='Рейд · '+x.name+(x.room?' · Код группы '+x.room:'');composer20()
   })
  }
  stageText(root,'Совместный залп даёт +12% за каждого другого полководца, ударившего за последние 30 с, до +48%. Цели меняются в 00:00 UTC. После победы приз доступен до конца следующего дня.')
 }
 const relics24=['','Клык дракона','Панцирь Левиафана','Сердце грифона'];
 const forgeStats=['','Урон','Броня','Корпус','Скорость','Обоз'];
 const items24=['Фуражка','Мундир','Сабля','Перчатки','Сапоги','Талисман'];
 const sets24=['','Гроза','Бастион','Попутный ветер'];
 const gems24=['','Рубин','Сапфир','Изумруд','Опал','Янтарь'];
 let slot24=0,smith24='';
 msgCodes.NO_RELIC='Артефакт не найден на складе';
 function forge24(g,a,train,lock){
  if(!a.sets24)return stageText(g,'Обновите данные полководца');
  const i=slot24,n=a.gear[i],p=a.polish24[i],set=a.sets24[i],gem=a.gems24[i];
  const b=stageCard(g,'Снаряжение · '+a.plans+' черт.','Ранг ограничен звёздами. За 250 опыта в походах и боях вы получаете чертёж.');
  HarborUI.paint(b.querySelector('h3'),'item_hammer');
  const nav=document.createElement('div');nav.className='tech-nav';b.append(nav);
  items24.forEach((label,j)=>{
   const btn=button(nav,label+' · '+a.gear[j]+'/5',()=>{slot24=j;stagePanel(true)},j===i?'primary':'');
   HarborUI.paint(btn,['gear_helmet','gear_armor','gear_saber','gear_glove','gear_boots','gear_medal'][j]);
   btn.style.borderColor=colors11[a.gear[j]]||'#8094aa'
  });
  button(b,'+1 чертёж · 40 дерева, 80 металла, 2 кристалла',()=>train('plan'),'',lock);
  button(b,'Материалы из инвентаря',()=>{pick21='';cat21='Полководцы';openStage('bag')});
  const h=stageCard(g,items24[i]+' +'+p,(n?grade21[n]:'Не выковано')+' · '+forgeStats[[2,3,1,5,4,1][i]]+' +'+(n*6+p*2)/10+'%');
  HarborUI.paint(h.querySelector('h3'),['gear_helmet','gear_armor','gear_saber','gear_glove','gear_boots','gear_medal'][i]);
  if(n===5)h.classList.add('capital17');
  if(n<5){
   button(h,(n?'Повысить ранг':'Выковать')+' · 1 чертёж, '+30*(n+1)+' дерева, '+50*(n+1)+' металла',()=>train('forge',i+1),'primary',lock||!a.plans||n>=a.stars);
   if(n>=a.stars)line(h,'Нужно звёзд · '+(n+1))
  }
  if(n){
   line(h,'Заточка +'+p+' / '+(2*n)+' · успех 100%, +0,2% за уровень');
   if(p<2*n)button(h,'Заточить до +'+(p+1)+' · '+25*(p+1)+' металла, '+(p+1)+' крист.',()=>train('polish',i+1),'primary',lock);
   const gemCard=stageCard(g,'Самоцвет · '+(gems24[gem]||'пусто'),'Вставка или замена · 40 металла и 5 кристаллов. Старый камень расходуется. Эффект растёт с рангом вещи.');
   HarborUI.paint(gemCard.querySelector('h3'),['gear_gem','gem_ruby','gem_sapphire','gem_emerald','gem_opal','gem_amber'][gem]||'gear_gem');
   gems24.slice(1).forEach((name,j)=>button(gemCard,(gem===j+1?'✓ ':'')+name+' · '+forgeStats[j+1]+' +'+n*2/10+'%',()=>{if(!gem||confirm('Заменить камень «'+gems24[gem]+'» на «'+name+'»?'))train('gem'+(j+1),i+1)},gem===j+1?'primary':'',lock||gem===j+1))
  }
  const group=stageCard(g,'Комплект · '+(sets24[set]||'нет'),'+1,5% за 2 вещи, +3,5% за 4, +6,5% за 6. Перековка сохраняет заточку и камень. Цена · 60 дерева, 90 металла и 2 кристалла.');
  line(group,'Общий ранг шести вещей · +'+Math.min(...a.gear)*4/10+'% ко всем характеристикам.');
  sets24.slice(1).forEach((name,j)=>{
   const count=a.sets24.filter(z=>z===j+1).length;
   button(group,(set===j+1?'✓ ':'')+name+' · '+count+'/6 · '+forgeStats[[1,2,4][j]]+' +'+[0,1.5,3.5,6.5][Math.floor(count/2)]+'%',()=>train('set'+(j+1),i+1),set===j+1?'primary':'',lock||!n||set===j+1)
  });
  const r=stageCard(g,'Артефакт · '+(relics24[a.relic24]||'не надет'),'Отдельный слот. Заберите сундук мирового босса после победы. При замене артефакт возвращается на склад.');
  HarborUI.paint(r.querySelector('h3'),'gear_medal');
  relics24.slice(1).forEach((name,j)=>{
   const qty=live.bag?.relics24?.[j]||0,on=a.relic24===j+1;
   button(r,(on?'Снять · ':qty?'Надеть · ':'')+name+' · '+forgeStats[j+1]+' +5% · на складе '+qty,()=>train('relic',on?0:j+1),on?'primary':'',lock||(!on&&!qty))
  });
  button(r,'К мировому боссу',()=>{mode23='boss';news23='';openStage('raids')});
 }
 function smithPanel24(root,d,f,busy,eligible){
  const list=d.captains.filter(z=>z.growth);
  const x=list.find(z=>z.id===smith24)||list.find(z=>z.fleet===f.no)||list[0];
  if(!x)return stageText(root,'Сначала наймите полководца в таверне.');
  const top=stageCard(root,'Кузница · '+x.name,'Звёзды · '+x.growth.stars+' / 6. Бонусы полководца с учётом экипировки. Помощник даёт половину.');
  HarborUI.paint(top.querySelector('h3'),'cap/'+x.id);
  const sel=document.createElement('select');sel.setAttribute('aria-label','Выберите полководца');
  list.forEach(z=>sel.add(new Option(z.name+(z.fleet?' · Армия №'+z.fleet:z.assistant?' · Помощник №'+z.assistant:''),z.id)));
  sel.value=x.id;sel.onchange=()=>{smith24=sel.value;stagePanel(true)};top.append(sel);
  line(top,x.growth.stats.map((v,j)=>forgeStats[j+1]+' +'+v/10+'%').join(' · '));
  const assigned=x.fleet||x.assistant,wrong=assigned&&assigned!==f.no,chief=x.id===live.defense?.chief;
  if(!eligible||wrong||chief)line(top,chief?'Сначала снимите коменданта.':wrong?'Выберите армия №'+assigned:'Верните свободную армию в город.');
  button(top,'Развитие полководца',()=>{capPick=x.id;capMode=0;openStage('captains')});
  forge24(stageGrid(root),x.growth,(kind,i=0)=>command('captain_train',{kind,slot:String(i),captain:x.id}),busy||!eligible||wrong||chief)
 }
 let book27=null,section27='story',page27=0,loading27=false,attempt27=false;
 const titles27=['Без титула',...(window.Book27?.titles||[])];
 const thresholds27=[0,1,5,15,30,60,100,150,200];
 async function request27(op='view',id=0){
  if(loading27||!active||!live)return;
  loading27=true;attempt27=true;const session=turn;
  try{
   const r=await command('journal',{op,id:String(id),day:String(book27?.day||0)});
   if(session!==turn)return;
   if(r?.journal)book27=r.journal;
   else if(r?.code==='EXPIRED22'){book27=null;attempt27=false}
  }finally{if(turn===session){loading27=false;if(stageView==='journal')stagePanel(true)}}
 }
 function journalPanel27(root,d,busy){
  if(!window.Book27)return stageText(root,'Не загрузился каталог. Обновите страницу.');
  const b=book27,{metrics,arcs,rows}=window.Book27;
  const nav=()=>{const el=document.createElement('div');el.className='tech-nav';root.append(el);return el};
  const go=(mode,p=0)=>{section27=mode;page27=p;stagePanel(true);$('atlasStage4').scrollTop=0};
  const tabs=nav();
  for(const [code,name] of [['story','Дерево заданий'],['day','Сегодня'],['week','Неделя'],['secret','Тайны'],['medal','Достижения'],['album','Коллекции'],['title','Медали и титулы'],['ready','К выдаче']])
   button(tabs,name,()=>go(code),code===section27?'primary':'');
  button(tabs,'Обновить журнал',()=>request27(),'',busy||loading27);
  if(!b){
   stageText(root,loading27||!attempt27?'Сверяем журнал походов…':'Нажмите «Обновить журнал» для повторного запроса.');
   if(!busy&&!attempt27&&!loading27)queueMicrotask(()=>request27());
   return
  }
  const done=new Set(b.done),count=(a,z)=>b.done.filter(n=>n>=a&&n<=z).length,medals=count(301,500);
  const progress=id=>{
   const [cat,i,n,r,prev,k]=rows[id-1],key=metrics[i][0];
   const value=cat==='daybox'?count(201,230):cat==='weekbox'?count(231,280):Number((cat==='day'?b.today:cat==='week'?b.week:b.life)[key]||0);
   return {cat,i,n,r,prev,k,value,done:done.has(id),locked:prev>0&&!done.has(prev),ready:!done.has(id)&&value>=n&&(!prev||done.has(prev))}
  };
  const ids=rows.map((_,i)=>i+1),ready=ids.filter(id=>progress(id).ready);
  stageText(root,'Цепочки '+count(1,200)+'/200 · тайны '+count(281,300)+'/20 · достижения '+medals+'/200 · доступно наград '+ready.length);
  if(b.reward)stageText(root,'Получено · '+title21(b.reward));
  const mode=section27;
  if(mode==='title'){
   const c=stageCard(root,'Медали · '+medals+' / 200','За каждое полученное достижение выдаётся медаль. Выбранный титул виден в игровом чате.');
   titles27.forEach((title,i)=>button(c,(b.title===i?'✓ ':'')+title+(i?' · '+thresholds27[i]+' мед.':''),()=>request27('title',i),b.title===i?'primary':'',busy||loading27||b.title===i||medals<thresholds27[i]));
   const g=stageGrid(root);
   metrics.forEach((m,i)=>{const a=301+5*i,total=count(a,a+4);if(total){const z=stageCard(g,m[2],total+' / 5 · '+'◆'.repeat(total));button(z,'К серии',()=>go('medal',Math.floor(i/2)))}})
   return
  }
  if(mode==='album'){
   const c=stageCard(root,'Полководцы · '+b.owned.length+' / '+d.captains.length,'Отмечены нанятые полководцы. Нажмите на портрет для развития или найма.');
   const grid=document.createElement('div');grid.className='album27';c.append(grid);
   for(const p of d.captains){
    const btn=button(grid,(b.owned.includes(p.id)?'✓ ':'')+p.name,()=>{capPick=p.id;capMode=0;openStage('captains')},b.owned.includes(p.id)?'primary':'');
    HarborUI.paint(btn,window.CrownArt42?.has(p.id)?'cap/'+p.id:'action_captain')
   }
   const h=stageCard(root,'Разновидности войск · '+b.ships.length+' / 40','Выберите основной класс и ранг в казармах при наличии эскорта. Собранные варианты сохраняются после смены строя.');
   Object.entries({guard:'Тяжёлая пехота',jet:'Кавалерия',gun:'Артиллерия',bomb:'Осадные войска',medic:'Ремонтные',scout:'Разведчики',haul:'Транспорт',board:'Штурмовые'}).forEach(([k,label])=>line(h,label+' · '+[1,2,3,4,5].map(i=>(b.ships.includes(k+'.'+i)?'◆':'◇')+'T'+i).join(' ')));
   button(h,'К армиям',()=>openStage('fleet'),'primary');return
  }
  const days=mode==='day',period=days||mode==='week';
  if(period)stageText(root,(days?'Ежедневные поручения · '+count(201,230)+'/30. Обновление каждый день':'Еженедельные поручения · '+count(231,280)+'/50. Обновление в понедельник')+' в 00:00 UTC. Забирайте награды за поручения, чтобы открыть сундуки.');
  const list=mode==='ready'?ready:ids.filter(id=>rows[id-1][0]===mode);
  const pages=Math.ceil(list.length/10);page27=Math.min(page27,Math.max(0,pages-1));
  if(!list.length){stageText(root,'Все доступные награды получены.');return}
  const pageNav=nav();
  button(pageNav,'‹',()=>go(mode,page27-1),'',page27===0);
  const select=document.createElement('select');select.setAttribute('aria-label','Раздел журнала');
  for(let p=0;p<pages;p++){
   const group=list.slice(p*10,p*10+10);
   select.add(new Option((p+1)+'. '+(mode==='story'?arcs[p][0]:mode==='medal'?metrics[p*2][2]+' / '+metrics[p*2+1][2]:'Ступень '+(p+1))+' · '+group.filter(n=>done.has(n)).length+'/'+group.length,String(p)))
  }
  select.value=String(page27);select.onchange=()=>go(mode,+select.value);pageNav.append(select);
  button(pageNav,'›',()=>go(mode,page27+1),'',page27+1>=pages);
  if(mode==='story'){
   const head=stageCard(root,arcs[page27][0],arcs[page27][1]);head.classList.add('capital17');
   const nodes=document.createElement('div');nodes.className='path27';head.append(nodes);
   for(let j=1;j<=10;j++){
    const id=10*page27+j,p=progress(id);
    button(nodes,p.done?'✓':String(j),()=>document.getElementById('log27-'+id)?.scrollIntoView({block:'center'}),p.ready?'primary':'')
   }
  }
  const render=(g,id)=>{
   const p=progress(id),m=metrics[p.i],box=p.cat.endsWith('box'),hidden=p.cat==='secret'&&!p.done&&!p.ready;
   const prefix=p.cat==='story'?arcs[Math.floor((id-1)/10)][0]+' · '+((id-1)%10+1):p.cat==='medal'?m[2]+' · '+['I','II','III','IV','V'][p.r-1]:p.cat==='secret'?'Тайна '+(id-280):p.cat.startsWith('day')?'День':'Неделя';
   const name=hidden?'Запечатано · '+m[2]:box?'Сундук активности':p.cat==='medal'?prefix:m[1];
   const c=stageCard(g,name,hidden?'Подсказка · '+['Маршруты','Сбор','Доставка','Урон','Залпы','Инвентарь','Рейды','Походы','Ремонт','Разбойники','Академия','Строительство','Арена босса','Армии','Маяки','Жители','Союзники','Аукцион','Подземелья','Мировые боссы'][p.i]:p.cat==='medal'?m[1]:prefix);
   c.id='log27-'+id;HarborUI.paint(c.querySelector('h3'),icons21[p.k]);
   if(hidden)return;
   if(p.ready)c.classList.add('capital17');
   s5Progress(c,p.done?p.n:Math.min(p.value,p.n),p.n);
   line(c,title21(p.k+'.'+p.r));
   if(p.locked)line(c,'Сначала получите предыдущую награду цепочки.');
   else if(p.done)line(c,'✓ Получено');
   else if(p.ready)button(c,'Забрать награду',()=>request27('take',id),'primary',busy||loading27);
   else{
    const dest=({use27:'bag',raid27:'raids',dungeon27:'raids',world27:'raids',contract_delivered:'trade',trade27:'trade',caps:'captains',gear:'smith',stars:'captains',mission27:'missions',rally_completed:'rallies',ships:'fleet'})[m[0]];
    if(dest&&!box)button(c,'Перейти',()=>openStage(dest))
   }
  };
  if(period){const boxes=stageGrid(root);for(const id of days?[501,502,503]:[504,505,506])render(boxes,id)}
  const g=stageGrid(root);for(const id of list.slice(page27*10,page27*10+10))render(g,id)
 }
 const stageTabs=[['journal','Журнал походов'],['smith','Кузница'],['raids','Рейды'],['festival','Фестиваль'],['bag','Инвентарь'],['fleet','Армии'],['defense','Оборона'],['captains','Полководцы'],['crew','Экипажи'],['rallies','Армии'],['trade','Торговля'],['contracts','Контракты'],['front','Межмировой фронт']];
 const stage5Tabs=[['season','Сезон'],['cup','Плей-офф'],['pacts','Договоры'],['arena','Арена 4×4'],['goals','Задания'],['achievements','Достижения'],['events','События'],['missions','Походы'],['skills','Навыки'],['wars','Войны'],['front','KvK']];
 let goalKind='daily',achievementTier=1,skillTarget='',warTarget='',frontPick='crown';
 const goalCatalog=window.KVStage5Data?.catalog||[],skillCatalog=window.KVStage5Data?.skills||[];
 const s5Names={rescue:'Спасение жителей',scout:'Разведка разбойников',storm:'Экспедиция через перевал',auria:'Почта к Аурии',help:'Помощь союзнику'};
 const skillInfo={
 nika_quiet_passage:'Сокращает остаток текущего перелёта на 20% один раз за рейс.',nika_route_reader:'Пассивно +15 к радиусу обзора.',nika_hidden_star:'+80 к обзору на 12 секунд.',nika_star_wake:'+5% к скорости похода.',
 bram_tow_boost:'Ускоряет текущую буксировку или спасательный возврат на 20%.',bram_tension_limit:'+10% к скорости буксировки.',bram_station_guard:'Сокращает оставшееся время буксировки на 10%.',bram_winch_master:'+20% к скорости буксировки.',
 iva_field_repair:'Восстанавливает 15% прочности своей или союзной цели на позиции.',iva_workshop:'Время ремонта в городе −15%.',iva_hull_patch:'Восстанавливает 10% собственного максимума HP.',iva_aether_arc:'Получаемое полевое лечение +5%.',
 tikhon_rescue_launch:'Ускоряет возвращение спасательного рейса / буксира на 25%.',tikhon_recovery:'Время спасательной буксировки −20%.',tikhon_triage:'Восстанавливает 10% прочности цели на той же позиции.',tikhon_safe_boarding:'Посадка жителей в спасательном рейсе на 15% быстрее.',
 klim_intercept:'Ускоряет текущий рейс на 10% либо даёт скорость +15% на 6 секунд.',klim_ropes:'+10% к скорости буксировки.',klim_decoy:'Броня +25% на 10 секунд.',klim_safe_deal:'Походы альянсовых контрактов на 10% быстрее.',
 mira_signal:'+15 к обзору на 10 секунд.',mira_weather_report:'Пассивно +15 к радиусу обзора.',mira_echo:'+60 к обзору на 60 секунд.',mira_homing:'Урон +2% (адаптация дальности).'
 };
 Object.assign(msgCodes,{ARENA_QUEUED:'Вы в очереди: ждём восемь игроков',ARENA_STARTED:'Тренировочный матч начался',ARENA_MOVING:'Отряд направлен к станции',ARENA_SHOT:'Залп арены',ARENA_BUSY:'Дождитесь прибытия, возрождения или перезарядки',ARENA_ACTIVE:'У вас уже идёт матч',ARENA_MISSING:'Нет активного матча',ARENA_LEFT:'Вы покинули матч',ARENA_CANCELLED:'Очередь отменена',LIVEOPS_REWARD:'Награда получена',LOGIN_REWARD:'Ежедневный подарок получен',REWARD_LOCKED:'Задание ещё недоступно',REWARD_CLAIMED:'Награда уже получена',REWARD_PREVIOUS:'Сначала получите предыдущую ступень',REWARD_INCOMPLETE:'Задание ещё не выполнено',MISSION_STARTED:'Экспедиция началась',MISSION_LOCKED:'Сначала откройте нужную главу или вступите в альянс',MISSION_LIMIT:'Дневной лимит рейсов исчерпан',SKILL_LOCKED:'Навык ещё закрыт или полководец не назначен',SKILL_CONTEXT:'Навык недоступен в текущей ситуации',SKILL_COOLDOWN:'Навык перезаряжается',SKILL_USED:'Навык уже применён в этом рейсе',SKILL_USED_OK:'Навык применён',PORT_CONTESTED:'Порт оспаривают другие миры',PORT_COMPLETE:'Все три этапа порта завершены',PORT_WORK:'Вклад в восстановление принят',WAR_LOCKED:'Война доступна альянсу после главы 6',WAR_BUSY:'У одного из альянсов уже есть война или вызов',WAR_INVITED:'Вызов отправлен',WAR_STARTED:'Война началась на 24 часа',WAR_DECLINED:'Вызов отклонён',WAR_TRUCE:'Решение о перемирии записано',WAR_MISSING:'Война недоступна',NAV_VOTED:'Голос принят',VOTE_CAST:'Вы уже проголосовали',VOTE_LOCKED:'Голосование откроется в главе 19',STAGE5_LOCKED:'Откроется после главы 3'});
 const s5Prize=r=>r?[r.wood&&r.wood+' дерева',r.metal&&r.metal+' металла',r.crystal&&r.crystal+' кристаллов',r.xp&&r.xp+' опыта'].filter(Boolean).join(' · '):'';
 function s5Progress(c,n,max){const p=document.createElement('progress');p.max=Math.max(1,max);p.value=Math.max(0,Math.min(max,n));p.setAttribute('aria-label','Прогресс');c.append(p);line(c,Math.floor(n)+' / '+max)}
 function s5Goal(c,def,status,busy,extra=''){const card=stageCard(c,def.name_ru,extra||undefined);s5Progress(card,status?.n||0,def.target_count);if(def.reward)line(card,'Награда: '+s5Prize(def.reward));if(!status?.open)line(card,'Открывается: глава '+def.chapter_min);else if(!status.previous)line(card,'Сначала предыдущая ступень');if(def.reward)button(card,status?.claimed?'Получено':'Получить награду',()=>command('goal_claim',{id:def.id}),'primary',busy||!status?.open||!status.previous||status.claimed||status.n<def.target_count);return card}
 const stationName=n=>n===1?'Станция «Рассвет»':n===2?'Станция «Ветер»':'База';
 function arenaBoard(parent,m,me,busy){
   const board=document.createElement('div');board.className='s5-arena-board';parent.append(board);
   for(const [n,x] of [[1,35],[2,65]]){
    const zone=document.createElement('button');zone.type='button';zone.className='s5-station';zone.style.left=x+'%';zone.style.top='50%';zone.title=stationName(n);zone.setAttribute('aria-label','Лететь: '+stationName(n));zone.disabled=busy||!!m.finished||me.hp<=0||me.arrival>srv()||me.station===n;zone.onclick=()=>command('arena_move',{station:String(n)});
    const pic=document.createElement('img');pic.src='kv/map/relay_beacon.webp';pic.alt='';zone.append(pic);const label=document.createElement('span');label.textContent=stationName(n);zone.append(label);
    const present=m.players.filter(p=>p.station===n&&p.hp>0&&p.arrival<=srv());const teams=new Set(present.map(p=>p.team));if(teams.size===1)zone.dataset.team=String(present[0].team);if(teams.size>1)zone.classList.add('contested');
    board.append(zone);
   }
   for(const p of m.players){const team=p.team===1,idx=m.players.filter(z=>z.team===p.team).findIndex(z=>z.slot===p.slot);
    const ship=document.createElement('button');ship.type='button';ship.className='s5-vessel '+(team?'blue':'red')+(p.slot===me.slot?' mine':'');const selected=p.slot===me.slot;
    let x=team?9:91,y=15+idx*22;
    if(p.hp>0){if(p.arrival>srv()){x=p.destination===1?26:p.destination===2?74:team?18:82;y=16+idx*22;}
     else if(p.station){x=(p.station===1?35:65)+(team?-9:9);y=14+idx*22;}}
    ship.dataset.slot=String(p.slot);
    if(p.arrival>srv()&&p.hp>0){
     const target=(p.destination===1?35:65)+(team?-9:9),start=team?9:91;
     const progress=Math.min(1,Math.max(0,1-(p.arrival-srv())/8000));
     x=start+(target-start)*progress;
     ship.animate?.([{left:x+'%'},{left:target+'%'}],{duration:Math.max(1,p.arrival-srv()),fill:'forwards'});
    }
    ship.style.left=x+'%';ship.style.top=y+'%';ship.disabled=selected||p.team===me.team||busy||!!m.finished||me.hp<=0||me.ready>srv()||me.arrival>srv()||p.hp<=0||p.arrival>srv()||!me.station||p.station!==me.station;
    ship.setAttribute('aria-label',(selected?'Ваш отряд':p.team===me.team?'Союзник ':'Атаковать ')+p.name);
    ship.onclick=()=>command('arena_attack',{slot:String(p.slot)});if(p.hp<=0)ship.classList.add('destroyed');
    const img=document.createElement('img');img.src='kv/ship/frigate_3.webp';img.alt='';ship.append(img);
    const label=document.createElement('span');label.textContent=selected?'Вы':p.name;ship.append(label);const hp=document.createElement('progress');hp.value=p.hp;hp.max=1200;hp.title=p.hp+' HP';ship.append(hp);board.append(ship);
   }
   window.KVSeason?.arena(board,m);
 }
 msgCodes.PAIR_BUSY='Сначала отмените приглашение или выйдите из коалиции';
 function kvk17(root,front,busy){
  const z=live.kvk;if(!z)return;
  const world=w=>w?'Мир '+w.slice(-2):'Нет владельца';
  const act=(op,tag='',value='')=>command('kvk',{op,tag,value});
  const sides=Object.keys(front.sites.find(s=>s.id==='crown')?.forces||{});
  const card=stageCard(root,'👑 Сердце небес · '+world(z.owner),sides.length>1?'Бой за столицу · отсчёт сброшен':z.side&&z.ms<180000?world(z.side)+' · '+Math.floor(z.ms/1000)+' из 180 с':'Для захвата удерживайте столицу 3 минуты без противников. Владелец сохраняет её до перезахвата или конца сезона.');
  card.classList.add('capital17');s5Progress(card,z.ms,180000);
  line(card,'За 60 очков контроля или 100 урона после сезона получите 5 кристаллов. Ещё 10 — участникам мира, владеющего столицей в конце сезона.');
  if(front.cycle>1)line(card,'Прошлый сезон · '+world(z.last));
  if(z.reward)button(card,'Забрать '+z.reward+' крист.',()=>act('prize','',String(front.cycle-1)),'primary',busy);
  const pair=z.pairs.find(p=>p.active);
  const c=stageCard(root,pair?'Коалиция · '+live.alliance?.tag+' + '+pair.tag:'Коалиция альянсов',z.boost?'Бонус активен · +10% урона на общей цели':'Лидеры двух альянсов одного мира могут объединиться до конца сезона. На общей цели армии обоих альянсов вместе наносят на 10% больше урона.');
  for(const p of z.pairs){
   line(c,p.active?'Общая цель · '+front.sites.find(s=>s.id===p.goal)?.name:(p.incoming?'Приглашение от ':'Приглашён ')+p.tag);
   if(p.active)button(c,'Выбрать цель на карте',()=>{frontPick=p.goal;stagePanel(true);root.querySelector('.s5-front-board')?.scrollIntoView({block:'center'})});
   if(!z.leader)continue;
   if(p.active&&frontPick!==p.goal)button(c,'Назначить цель · '+front.sites.find(s=>s.id===frontPick)?.name,()=>act('goal',p.tag,frontPick),'primary',busy);
   if(!p.active&&p.incoming)button(c,'Принять '+p.tag,()=>act('accept',p.tag),'primary',busy);
   button(c,p.active?'Выйти из коалиции':p.incoming?'Отклонить '+p.tag:'Отменить',()=>act('leave',p.tag),'',busy)
  }
  if(z.leader&&!pair&&!z.pairs.some(p=>!p.incoming)){
   const sel=document.createElement('select');sel.setAttribute('aria-label','Альянс для коалиции');
   for(const g of live.alliances||[])if(g.tag!==live.alliance?.tag)sel.add(new Option(g.tag+' · '+g.name,g.tag));
   if(sel.length){c.append(sel);button(c,'Пригласить в коалицию',()=>act('invite',sel.value),'primary',busy)}
   else line(c,'Нет других альянсов для приглашения.')
  }
 }
 function frontBoard(parent,front,dep,busy,eligible){
  const board=document.createElement('div');board.className='s5-front-board';parent.append(board);
  const coords={north:[50,17],east:[83,45],south:[50,82],west:[17,45],cloud:[32,72],crown:[62,43]};
  for(const site of front.sites||[]){const p=coords[site.id]||[50,50],b=document.createElement('button');b.type='button';b.className='s5-port'+(frontPick===site.id?' active':'');b.style.left=p[0]+'%';b.style.top=p[1]+'%';b.setAttribute('aria-label','Порт '+site.name);b.onclick=()=>{frontPick=site.id;stagePanel(true)};
   const i=document.createElement('img');i.alt='';i.src='kv/map/'+(site.id==='crown'?'ancient_ruins':site.id==='north'?'relay_beacon':'island_grass')+'.webp';b.append(i);const title=document.createElement('span');title.textContent=site.id==='crown'?'👑 Столица':site.name;b.append(title);
   const flags=document.createElement('div');flags.className='s5-flags';for(const [w,n] of Object.entries(site.forces||{})){const flag=document.createElement('span');flag.className='world-'+w.split('_').pop();flag.textContent=w.split('_').pop()+': '+n;flags.append(flag)}if(dep?.site===site.id){const flag=document.createElement('span');flag.className='mine-flag';flag.textContent='Ваш армия';flags.append(flag)}b.append(flags);board.append(b);
  }
  const site=front.sites?.find(x=>x.id===frontPick)||front.sites?.[0];if(!site)return;
  const c=stageCard(parent,site.name,'Вес контроля ×'+site.weight+' · '+(Object.keys(site.forces||{}).length?'Миры: '+Object.entries(site.forces).map(([w,n])=>w.split('_').pop()+' ('+n+' армий)').join(' · '):'Крепость свободна'));
  const f=live.fleet;
  if(!dep)button(c,'Отправить армию №'+f.no,()=>command('front_deploy',{site:site.id}),'primary',busy||!eligible||!live.stage4.commandLevel||live.chapter<6||f.hp<=0);
  if(dep&&dep.site===site.id&&!dep.return){line(c,dep.arrival>srv()?'Прибытие через '+timeLeft(dep.arrival):'Ваш армия на позиции: '+dep.hp+'/'+dep.maxHp+' HP');const own=live.stage5?.portWork?.find(x=>x.site===site.id&&x.world===live.world)?.work||0;s5Progress(c,own,300);line(c,'Восстановление: три этапа по 100 работы · вклад 20 дерева / 10 металла');
   button(c,'Внести 20 работы',()=>command('port_supply'),'primary',busy||live.chapter<9||dep.arrival>srv()||dep.hp<=0||Object.keys(site.forces||{}).some(w=>w!==live.world)||own>=300||(live.stage5?.portToday||0)>=3);
   for(const enemy of site.enemies||[]){line(c,enemy.name+' · мир '+enemy.world.split('_').pop()+' · '+enemy.hp+'/'+enemy.maxHp+' HP');button(c,'Атаковать '+enemy.name,()=>command('front_attack',{enemy:enemy.id}),'danger',busy||dep.cooldown>srv()||enemy.cooldown>srv()||dep.arrival>srv()||dep.hp<=0);}
  }
 }
 msgCodes.PACT_WAR='Сначала завершите войну или договор';
 function stage5Content(root,mode,busy){
  if(['season','cup','pacts'].includes(mode)){
   const z=live.stage7;if(!z){const c=stageCard(root,'Сервер сезона пока не подключён','Арена и межмировой фронт доступны.');button(c,'На фронт',()=>openStage('front'),'primary');const b=button(c,window.KVSeason.label(),()=>window.KVSeason.alerts(b));return}
   if(mode==='season'){
    const c=stageCard(root,'Война четырёх миров','До конца сезона '+timeLeft(z.end)+' · контроль шести портов');
    z.worlds.forEach((x,i)=>line(c,(i+1)+'. Мир '+x.world.slice(-2)+' · '+Math.floor(x.points/1000)+' очков'));
    line(c,z.delay?'Диспетчерский выход через '+Math.ceil(z.delay/1000)+' с':'Выход на фронт доступен сейчас');
    line(c,'Голосование прошлого сезона определяет отправление сразу или в начале каждой минуты.');
    button(c,'На фронт',()=>openStage('front'),'primary');
    const n=stageCard(root,'Уведомления','Бои и договоры при открытой карте. В приложении можно запланировать напоминание о прибытии. В браузере оставьте страницу открытой.');
    const b=button(n,window.KVSeason?.label()||'Уведомления',()=>window.KVSeason?.alerts(b));return
   }
   if(mode==='cup'){
    const c=stageCard(root,['Отбор','Полуфиналы','Финал'][z.day<5?0:z.day-4],'Пн–Пт отбор · Сб полуфиналы · Вс финал (UTC). Рейтинговая победа +3, ничья +1. При равенстве в отборе решает урон, затем посев даёт преимущество.');
    const pair=(a,b,k)=>[a,b].map(x=>x?x.player+' ('+x[k]+')':'Свободно').join('  —  ');
    for(const [a,b] of [[0,3],[1,2]])line(c,pair(z.cup[a],z.cup[b],z.day<5?'pts':'sf'));
    if(z.day===6){const f=z.cup.filter(x=>x.r===1);line(c,'Финал · '+pair(f[0],f[1],'final'))}
    const winner=z.previous.find(x=>x.place===1);if(winner)line(c,'Чемпион прошлой недели · '+winner.player);
    button(c,'На арену',()=>openStage('arena'),'primary');return
   }
   stageCard(root,'Торговля и ненападение','Лидеры заключают договор на 7 дней. Походы между партнёрами на 20% короче. Предложение действует сутки.');
   if(!z.partners.length)stageText(root,live.alliance?'Других альянсов в этом мире пока нет.':'Вступите в альянс.');
   for(const x of z.partners){const c=stageCard(root,x.name,x.expires?(x.active?'Действует':x.incoming?'Входящее':'Отправлено')+' · '+timeLeft(x.expires):'Нет договора');
    if(z.leader){const act=(id,title)=>button(c,title,()=>command(id,{alliance:x.id}),'primary',busy);
     if(!x.expires)act('pact_offer','Предложить');else{if(x.incoming&&!x.active)act('pact_accept','Принять');act('pact_end',x.active?'Расторгнуть':'Отклонить / отозвать')}}
   }return
  }
  const d=live?.stage5,f=live?.fleet;if(!d||!f){stageText(root,'Подключаем сервер событий…');return}
  const eligible=docked(f)&&!stageMember(f),byId=new Map(d.goals.map(g=>[g.id,g]));
  if(mode==='arena'){
   const a=d.arena;stageText(root,'Матч 10 минут · 4 против 4 · одинаковые отряды III уровня. За контроль каждой станции начисляются очки. Домашние ресурсы и отряды не расходуются.');
   const m=a.match,me=m?.players.find(p=>p.slot===m.mine),active=m&&!m.finished;
   if(a.queued&&!active){const c=stageCard(root,'Ожидание игроков',Math.min(8,a.queueCount)+'/8 полководцев в очереди');button(c,'Отменить поиск',()=>command('arena_cancel'),'',busy);}
   if(!active&&!a.queued){const c=stageCard(root,'Выбрать режим');button(c,'Найти матч 4×4',()=>command('arena_queue'),'primary',busy);button(c,'Тренировка с ботами',()=>command('arena_practice'),'',busy);line(c,'Тренировка: один игрок и семь учебных ботов. Без рейтинга и наград.');}
   if(m&&me){const c=stageCard(root,m.practice?'Тренировочный бой':'Рейтинговый бой',active?'До окончания '+timeLeft(m.ends):m.winner===0?'Ничья':m.winner===me.team?'Победа':'Поражение');
    const score=document.createElement('div');score.className='s5-score';const left=document.createElement('strong'),right=document.createElement('strong');left.textContent='Синие '+Math.floor(m.a/1000);right.textContent=Math.floor(m.b/1000)+' Красные';score.append(left,right);c.append(score);
    arenaBoard(c,m,me,busy);
    line(c,'Ваш отряд: '+me.hp+'/1200 HP · '+(me.hp===0?me.respawn>m.ends?'Покинул бой':'Возрождение '+timeLeft(me.respawn):me.arrival>srv()?'В пути '+timeLeft(me.arrival):stationName(me.station))+' · урон '+me.damage+' · победы над отрядами '+me.kills);
    if(active){const g=document.createElement('div');g.className='tech-nav';for(const n of [1,2,0])button(g,n?'Лететь: '+stationName(n):'Вернуться на базу',()=>command('arena_move',{station:String(n)}),'',busy||me.hp<=0||me.arrival>srv()||me.station===n);c.append(g);
     for(const enemy of m.players.filter(p=>p.team!==me.team&&p.station&&p.station===me.station&&p.hp>0))button(c,'Залп по '+enemy.name+' · '+enemy.hp+' HP',()=>command('arena_attack',{slot:String(enemy.slot)}),'danger',busy||me.hp<=0||me.ready>srv()||me.arrival>srv()||enemy.arrival>srv());
     button(c,m.practice?'Завершить тренировку':'Покинуть бой (поражение)',()=>command('arena_leave'),'',busy||me.respawn>m.ends);
    }
   }
   const g=stageGrid(root),rank=stageCard(g,'Сезонный рейтинг','Ваш рейтинг: '+a.rank.rating+' · победы '+a.rank.wins+' / поражения '+a.rank.losses);for(const [i,x] of a.ranking.entries())line(rank,(i+1)+'. '+x.name+' · '+x.rating+(x.mine?' (вы)':''));
   if(!a.ranking.length)line(rank,'Рейтинг появится после первого матча восьми игроков.');
   const cup=stageCard(g,'Еженедельный кубок','Победы в завершённых рейтинговых матчах этой недели.');for(const [i,x] of a.cup.entries())line(cup,(i+1)+'. '+x.name+' — '+x.wins+' побед / '+x.played+' матчей');if(!a.cup.length)line(cup,'Матчей на этой неделе пока нет.');
  }else if(mode==='goals'){
   button(root,'Журнал походов · 300 заданий',()=>{section27='story';page27=0;openStage('journal')},'primary');
   const c=stageCard(root,'Ежедневный подарок','Семидневный цикл · пропуск не сбрасывает серию.');const gift=window.KVStage5Data?.login.find(x=>x.day_index===d.login.day);if(gift)line(c,'Следующий день '+d.login.day+' · '+s5Prize(gift.reward));button(c,d.login.claimed?'Получено сегодня':'Забрать подарок',()=>command('login_claim'),'primary',busy||d.login.claimed||live.chapter<4);
   const nav=document.createElement('div');nav.className='tech-nav';for(const [v,n] of [['daily','Ежедневные'],['weekly','Еженедельные']])button(nav,n,()=>{goalKind=v;stagePanel(true)},goalKind===v?'primary':'');root.append(nav);
   stageText(root,'Обновление через '+(goalKind==='daily'?Math.max(1,Math.ceil((d.nextDay-srv())/3600000))+' ч.':Math.max(1,Math.ceil((d.nextWeek-srv())/86400000))+' д.'));
   const g=stageGrid(root);for(const def of goalCatalog.filter(x=>x.kind===goalKind&&byId.has(x.id)))s5Goal(g,def,byId.get(def.id),busy);
  }else if(mode==='achievements'){
   button(root,'Журнал походов · 200 достижений',()=>{section27='medal';page27=0;openStage('journal')},'primary');
   const all=goalCatalog.filter(x=>x.kind==='achievement');stageText(root,'Получено '+all.filter(x=>byId.get(x.id)?.claimed).length+' из '+all.length+' достижений. Каждая ступень открывается после предыдущей.');
   const nav=document.createElement('div');nav.className='tech-nav';for(let i=1;i<=5;i++)button(nav,'Ступень '+i,()=>{achievementTier=i;stagePanel(true)},achievementTier===i?'primary':'');root.append(nav);
   const g=stageGrid(root);for(const def of all.filter(x=>x.band===achievementTier))s5Goal(g,def,byId.get(def.id),busy);
  }else if(mode==='events'){
   const active=goalCatalog.find(x=>x.kind==='rotating'&&x.band===d.rotation);if(active)s5Goal(root,active,byId.get(active.id),busy,'Событие недели · до конца '+Math.max(1,Math.ceil((d.nextWeek-srv())/86400000))+' д.');
   const g=stageGrid(root);for(const def of goalCatalog.filter(x=>x.kind==='season'))s5Goal(g,def,byId.get(def.id),busy,'Сюжетный сезон · глава '+def.chapter_min);
   const cal=stageCard(root,'Календарь событий');for(let i=1;i<=10;i++){const def=goalCatalog.find(x=>x.kind==='rotating'&&x.band===5+(d.rotation-5+i)%11);let date=new Date(d.nextWeek+(i-1)*604800000);line(cal,date.toLocaleDateString('ru-RU',{timeZone:'UTC',day:'numeric',month:'long'})+' · '+def.name_ru)}
   const v=stageCard(root,'Голосование миров','Открывается в главе 19. Выбор навигации на следующий цикл.');line(v,'Диспетчерская: '+(d.vote.counts.dispatcher||0)+' · прямые маршруты: '+(d.vote.counts.direct||0));for(const [k,n] of [['dispatcher','Диспетчерская'],['direct','Прямые маршруты']])button(v,d.vote.choice===k?n+' ✓':n,()=>command('navigation_vote',{choice:k}),'',busy||live.chapter<19||!!d.vote.choice);line(v,'Итог предыдущего цикла: '+(d.vote.previous==='dispatcher'?'диспетчерская':d.vote.previous==='mixed'?'смешанный режим':'прямые маршруты'));
  }else if(mode==='missions'){
   stageText(root,'Походы проходят по настоящему маршруту глобальной карты. Выбранный отряд должен быть дома без груза. Награды и прогресс — после возвращения.');
   const g=stageGrid(root);for(const [kind,name] of Object.entries(s5Names)){
    const rows=d.missions.filter(x=>x.kind===kind),count=rows.length,desc={rescue:'Забрать и доставить шесть жителей.',scout:'Разведать лагерь разбойников и передать разведданные альянсу.',storm:'Пройти горный перевал; отряд получит 100 урона.',auria:'Доставить одну почтовую посылку к воротам Аурии.',help:'Доставить 40 древесины в город союзника.'}[kind];
    const c=stageCard(g,name,desc);line(c,'Походов сегодня: '+count+'/4');const locked=kind==='storm'&&live.chapter<8||kind==='auria'&&live.chapter<10||['scout','help'].includes(kind)&&!live.alliance;button(c,'Отправить армию №'+f.no,()=>command('mission_start',{kind}),'primary',busy||!eligible||f.hp<=0||totalCargo(f)>0||count>=4||locked);if(locked)line(c,'Нужна следующая глава или альянс.');
    for(const row of rows.filter(x=>!x.completed))line(c,'Армия №'+row.fleet+' → '+siteName(row.target)+' · '+timeLeft(row.eta));
   }
   if(d.reports.length){const c=stageCard(root,'Разведданные альянса');for(const r of d.reports)line(c,siteName(r.target)+' · HP '+(r.summary.remaining??'—')+' · волна '+(r.summary.generation??'—'));}
  }else if(mode==='skills'){
   const cap=live.stage4.captains.find(c=>c.id===f.captain);stageText(root,cap?cap.name+' · уровень '+cap.level+' · армия №'+f.no:'Выберите полководца в штабе и назначьте его в армию.');if(!cap)button(root,'Назначить полководца',()=>openStage('captains'),'primary');
   if(cap){button(root,'Таланты и навыки · '+cap.name,()=>{capPick=cap.id;capMode=3;openStage('captains')},'primary');if(!skillCatalog.some(z=>z.captain_id===cap.id))return;}
   const choices=[['|'+f.no,'Этот армия']];for(const z of live.fleets||[])if(z.no!==f.no)choices.push(['|'+z.no,'Мой армия №'+z.no]);for(const z of live.others||[])if(live.alliance&&z.alliance===live.alliance.tag&&z.node===f.node)choices.push([z.home+'|'+z.no,z.name+' №'+z.no]);if(!choices.some(x=>x[0]===skillTarget))skillTarget=choices[0][0];stageSelect(root,'Цель лечения или спасения',choices,skillTarget,v=>skillTarget=v);
   const g=stageGrid(root);for(const def of skillCatalog.filter(x=>!cap||x.captain_id===cap.id)){const status=d.skills.find(x=>x.id===def.id);const c=stageCard(g,def.name_ru,skillInfo[def.id]);line(c,(def.slot==='helper'?'Пассивный':'Активный')+' · уровень '+def.unlock_captain_level);if(def.slot==='active')button(c,status?.ready>srv()?'Перезарядка '+timeLeft(status.ready):status?.level>=def.unlock_captain_level?'Применить':'Закрыто',()=>{const [target,slot]=skillTarget.split('|');command('captain_skill',{skill:def.id,target,targetFleet:slot})},'primary',busy||!status||status.level<def.unlock_captain_level||status.ready>srv());else line(c,status?.level>=def.unlock_captain_level?'Активен':'Не открыт');}
  }else if(mode==='wars'){
   stageText(root,'Война начинается только после согласия лидера соперников, длится 24 часа. Очки начисляет фактический урон в территориальных и межмировых боях; безопасные зоны сохраняются.');
   if(!live.alliance){button(root,'Вступить в альянс',()=>{$('atlasStage4').hidden=true;allianceView='members';$('atlasAlliance').hidden=false;alliancePanel(true)},'primary');return;}
   const leader=live.alliance.role==='leader';
   const g=stageGrid(root);for(const w of d.warList){const status={invited:'Вызов',active:'Война',finished:'Завершено',declined:'Отклонено'}[w.status];const c=stageCard(g,'['+w.a+'] против ['+w.b+']',status+' · '+w.scoreA+' : '+w.scoreB+' урона');line(c,'Миры '+w.worldA.split('_').pop()+' / '+w.worldB.split('_').pop()+(w.status==='active'?' · '+Math.max(1,Math.ceil((w.ends-srv())/3600000))+' ч.':''));
    if(w.status==='invited'){if(!w.mineA)button(c,'Принять вызов',()=>command('war_accept',{war:w.id}),'danger',busy||!leader);button(c,'Отклонить / отменить',()=>command('war_decline',{war:w.id}),'',busy||!leader);}
    if(w.status==='active')button(c,(w.mineA?w.truceA:w.truceB)?'Перемирие предложено':'Предложить перемирие',()=>command('war_truce',{war:w.id}),'',busy||!leader||(w.mineA?w.truceA:w.truceB));}
   if(!d.warList.some(w=>['invited','active'].includes(w.status))){const c=stageCard(root,'Объявить войну');const opts=d.guilds.map(g=>[g.id,'['+g.tag+'] '+g.name+' · мир '+g.world.split('_').pop()]);if(!opts.length)line(c,'Других альянсов пока нет.');else{if(!opts.some(x=>x[0]===warTarget))warTarget=opts[0][0];stageSelect(c,'Соперник',opts,warTarget,v=>warTarget=v);button(c,'Бросить вызов',()=>command('war_invite',{alliance:warTarget}),'danger',busy||!leader||live.chapter<6);}}
  }
 }

 let tab25=0,time25='10',tag25='',note25='',filter25='all',bids25={};
 Object.assign(msgCodes,{OFFICER25:'Нужен ранг R4 или R5',BID25:'Проверьте текущую ставку. Свои лоты и ставки перебивать нельзя.',DENY25:'Нужна глава 6, свободный обоз и дистанция до 180. Проверьте купол, груз и союзы.'});
 async function market25(op,ref,value='',more={}){
  const j=await command('market',{op,ref,value,ask:'',qty:'',minutes:'',...more});
  if(!j?.ok)return;
  note25=j.loot?'В обозе добыча · '+j.loot:({post:'Лот выставлен',cancel:'Груз возвращён',bid:'Ставка принята',invite:'Предложение отправлено',accept:'Союз заключён',end:'Договор закрыт',fast:'Караван в пути'})[op];
  if(op==='fast')tab25=2;
  if(stageView==='trade')stagePanel(true)
 }
 function exchange25(root,f,d,busy,eligible,current){
  const m=live.market,nav=document.createElement('div');nav.className='tech-nav';root.append(nav);
  ['Обмен','Аукцион','Караваны','Торговые союзы'].forEach((name,i)=>button(nav,name,()=>{tab25=i;note25='';stagePanel(true);$('atlasStage4').scrollTop=0},i===tab25?'primary':'',busy));
  if(note25)stageText(root,note25);
  if(!m)return;
  if(tab25===2){
   stageText(root,'Экспресс-походы · ваши и в радиусе 600. Для перехвата нужен свободная армия в радиусе 180, глава 6 и снятый купол. Один налёт за рейс. После атаки армия занят на 30 с.');
   if(!m.routes.length)stageText(root,'Рядом нет караванов. Откройте «Обмен» и выберите срочную доставку.');
   for(const x of m.routes){
    const c=stageCard(root,(x.own?'Ваш караван':'Караван рядом')+' · '+resName[x.give]+' ×'+x.qty,x.done?'Доставлено · '+(x.qty-x.loss):'Прибытие через '+timeLeft(x.eta)+' · '+(x.guard?'С охраной':'Без охраны'));
    if(x.loss)line(c,'Похищено · '+x.loss);
    if(!x.done){
     line(c,'X '+Math.round(x.pos.x)+' · Z '+Math.round(x.pos.z)+' · расстояние '+x.distance);
     button(c,'На карте',()=>{if(harborChat.open)return mark49({pos:x.pos});$('atlasStage4').hidden=true;view={x:x.pos.x,z:x.pos.z,s:Math.max(minScale(),.42)};clamp();drawSoon()});
     if(!x.own&&!x.loss)button(c,'Перехватить',()=>market25('rob',x.id),'danger',busy||live.chapter<6||x.distance>180||f.status!=='idle'||!f.hp||!!stageMember(f))
    }
   }
   return
  }
  if(tab25===3){
   stageText(root,'Договор на 7 дней сокращает время обмена на 20% и запрещает грабить караваны партнёров. Бонус времени не суммируется с мирным пактом.');
   if(!live.alliance)return stageText(root,'Сначала вступите в альянс.');
   const officer=live.guild14?.grade>=4;
   if(officer){
    const c=stageCard(root,'Пригласить альянс','Ответить можно в течение суток. До 10 исходящих договоров.');
    const l=document.createElement('label');l.className='stage4-field';const input=document.createElement('input');input.maxLength=5;input.placeholder='Тег альянса';input.value=tag25;input.oninput=()=>tag25=input.value.toUpperCase();l.append(input);c.append(l);
    button(c,'Предложить союз',()=>market25('invite',tag25.trim()),'primary',busy)
   }else stageText(root,'Договорами управляют R4 и R5.');
   for(const p of m.partners){
    const c=stageCard(root,p.tag+' · '+(p.active?'Союз':p.incoming?'Входящее':'Отправлено'),when(p.end));
    if(officer){
     if(p.incoming&&!p.active)button(c,'Заключить союз',()=>market25('accept',p.tag),'primary',busy);
     button(c,p.active?'Расторгнуть':p.incoming?'Отклонить':'Отозвать',()=>{if(!p.active||confirm('Расторгнуть союз с '+p.tag+'?'))market25('end',p.tag)},'',busy)
    }
   }
   return
  }
  const auction=tab25===1;
  stageText(root,auction?'До пяти открытых лотов. Товар и лучшая ставка резервируются. Перебитая ставка возвращается. После окончания торгов ресурсы автоматически поступают на склад при синхронизации.':'Обычный обмен безопасен. Экспресс сокращает время рейса на 25%. Покупатель рискует потерять до 20% груза, с охраной до 5%. Продавец получает полную оплату.');
  if(!d.marketLevel)stageText(root,'Постройте рынок для торговли.');
  const form=stageCard(root,auction?'Новый лот':'Новое предложение'),fields=document.createElement('div');fields.className='stage4-fields';form.append(fields);
  stageSelect(fields,'Отдаю',Object.entries(resName),tradeDraft.give,v=>tradeDraft.give=v);
  stageInput(fields,'Количество',tradeDraft.giveQty,v=>tradeDraft.giveQty=v);
  stageSelect(fields,'Получаю',Object.entries(resName),tradeDraft.ask,v=>tradeDraft.ask=v);
  stageInput(fields,auction?'Стартовая цена':'Количество',tradeDraft.askQty,v=>tradeDraft.askQty=v);
  if(auction)stageSelect(form,'Длительность',[['10','10 минут'],['60','1 час'],['360','6 часов']],time25,v=>time25=v);
  else stageSelect(form,'Доступ',[['world','Весь мир'],['alliance','Только альянс']],tradeDraft.scope,v=>tradeDraft.scope=v);
  const valid=v=>/^[1-9][0-9]{0,3}$/.test(v)&&+v<=5000;
  button(form,auction?'Выставить лот':'Разместить обмен',()=>{
   const {give,giveQty,ask,askQty}=tradeDraft;
   if(give===ask||!valid(giveQty)||!valid(askQty))return tell('Нужны разные ресурсы и целые количества от 1 до 5000.');
   if(auction)market25('post',give,askQty,{ask,qty:giveQty,minutes:time25});else command('trade_offer',{...tradeDraft})
  },'primary',busy||!d.marketLevel);
  if(Object.values(d.credits||{}).some(n=>n>0))stageText(root,'В резерве до освобождения склада · '+Object.entries(d.credits).map(([k,n])=>resName[k]+' '+n).join(' · '));
  stageSelect(root,'Показать',[['all','Все'],['mine','Мои'],...Object.entries(resName)],filter25,v=>{filter25=v;stagePanel(true)});
  const grid=stageGrid(root);
  for(const o of (auction?m.lots:d.trades)||[]){
   if(filter25==='mine'?!o.own&&!o.winning&&!o.buyer:filter25!=='all'&&o.give!==filter25)continue;
   if(!auction&&['cancelled','complete'].includes(o.status)&&!o.own&&!o.buyer)continue;
   const c=stageCard(grid,(o.own?'Мой лот':o.seller)+' · '+resName[o.give]+' ×'+(auction?o.qty:o.giveQty),resName[o.ask]+' ×'+(auction?o.price:o.askQty));
   HarborUI.paint(c.querySelector('h3'),'resource_'+o.give);
   if(auction){
    if(o.status!=='open'){line(c,({sold:'Продано',expired:'Возврат без ставок',cancelled:'Отменено'})[o.status]);continue}
    line(c,(o.winning?'Ваша ставка лидирует':o.bids?'Есть ставка':'Без ставок')+' · до '+when(o.closes));
    if(o.own&&!o.bids)button(c,'Снять лот',()=>market25('cancel',o.id),'',busy);
    if(!o.own&&!o.winning&&o.price+Number(o.bids)<=5000){
     const min=o.price+Number(o.bids),bid=stageInput(c,'Ставка от '+min,bids25[o.id]||String(min),v=>bids25[o.id]=v);
     button(c,'Сделать ставку',()=>valid(bid.value)&&+bid.value>=min?market25('bid',o.id,bid.value):tell('Ставка от '+min+' до 5000'),'primary',busy||!d.marketLevel)
    }
    continue
   }
   line(c,(o.scope==='alliance'?'Альянс':'Мир')+' · '+(o.status==='open'?'Открыто':o.status==='transit'?'В пути · '+timeLeft(o.eta):o.status==='complete'?'Доставлено':'Отменено'));
   if(o.own&&o.status==='open')button(c,'Отменить и вернуть груз',()=>command('trade_cancel',{offer:o.id}),'',busy);
   if(!o.own&&o.status==='open'){
    const off=busy||!d.marketLevel||!eligible||f.hp<=0||totalCargo(f)>0||Math.max(o.giveQty,o.askQty)>f.capacity;
    button(c,'Принять · отправить армия №'+current(),()=>command('trade_accept',{offer:o.id}),'primary',off);
    const fast=n=>{if(confirm('Срочная доставка. При ограблении можно потерять до '+(n?5:20)+'% груза. Отправить?'))market25('fast',o.id,String(n))};
    button(c,'Экспресс без охраны',()=>fast(0),'',off);
    for(const e of live.fleets||[])if(e.no!==current()&&e.status==='idle'&&e.hp>0)button(c,'Экспресс · охрана №'+e.no,()=>fast(e.no),'',off)
   }
  }
 }
 const tradeDraft={give:'wood',giveQty:'30',ask:'metal',askQty:'20',scope:'world'};
 const busyStage=()=>commandBusy||!!pending;
 const docked=f=>!!f&&f.node===f.home&&f.status==='idle'&&f.until<=srv();
 const stageMember=f=>live?.stage4?.rallies?.find(r=>r.members?.some(m=>m.mine&&m.fleet===f?.no));
 const siteName=id=>nodes.get(id)?.name||id||'—';
 const stageText=(parent,txt)=>{let p=document.createElement('p');p.textContent=txt;parent.append(p);return p};
 function stageCard(parent,title,description){const c=document.createElement('article');c.className='stage4-card';const h=document.createElement('h3');h.textContent=title;c.append(h);if(description)stageText(c,description);parent.append(c);return c}
 function stageGrid(root){let g=document.createElement('div');g.className='stage4-grid';root.append(g);return g}
 function stageSelect(parent,caption,options,value,change){
  const group=document.createElement('div');group.className='stage4-field harbor-options';group.setAttribute('role','group');group.setAttribute('aria-label',caption);
  const text=document.createElement('span');text.textContent=caption;group.append(text);
  const row=document.createElement('div');group.append(row);parent.append(group);
  for(const [v,name] of options){
   const b=button(row,name,()=>{
    change(v);
    for(const item of row.children)item.setAttribute('aria-pressed',String(item===b))
   });
   b.setAttribute('aria-pressed',String(v===value));
   HarborUI.mark(b,caption==='Соперник'?'action_alliance':'action_fleet')
  }
  return group
 }
 function stageInput(parent,caption,value,change){const l=document.createElement('label');l.className='stage4-field';const span=document.createElement('span');span.textContent=caption;const i=document.createElement('input');i.type='number';i.min='1';i.max='5000';i.step='1';i.value=value;i.oninput=()=>change(i.value);l.append(span,i);parent.append(l);return i}
 function selectFleet(n){
  if(!live||commandBusy||pending||!live.fleets?.some(f=>f.no===n))return;
  chosenFleet=n;skillTarget='|'+n;live.fleet=live.fleets.find(f=>f.no===n);live.targets=[];live.others=[];stageSignature='';
  updateBar();if(selected)select(selected);stagePanel(true);drawSoon();tick();
 }
 let capPick='',capFilter=0,capMode=0;
 const ranks=['Все','Обычный','Необычный','Редкий','Эпический','Легендарный','Мои'];
 const paths11=['Атака','Защита','Поддержка','Артиллерия','Манёвренность','Сбор','Осада','Командование','Охота','Торговля'];
 const traits11=['Залп веером','Стальной щит','Живучесть','Двойное ядро','Второй ветер','Вместительный обоз','Пробой','Авангард','Погоня','Караван'];
 const colors11=['','#cee1ee','#8deb99','#60ceff','#e4a2ff','#ffce58'];
 function captainPanel(root,d,f,busy,eligible){
  const list=d.captains,main=list.find(x=>x.fleet===f.no),helper=list.find(x=>x.assistant===f.no);
  const go=(id='',mode=0)=>{capPick=id;capMode=mode;stagePanel(true);$('atlasStage4Content').querySelector('.cap11').scrollIntoView({block:'start'})};
  const box=document.createElement('div');box.className='cap11';root.append(box);
  const bar=document.createElement('div');bar.className='tech-nav';box.append(bar);
  button(bar,'Полководец · '+(main?.name||'Выбрать'),()=>go(main?.id),'primary');
  button(bar,'Помощник · '+(helper?.name||'Выбрать'),()=>go(helper?.id));
  const portrait=(c,x)=>{
   c.style.borderColor=colors11[x.rarity];
   const h=c.querySelector('h3');h.style.color=colors11[x.rarity];
   c.classList.add('captain-card42');HarborUI.paint(h,window.CrownArt42?.has(x.id)?'cap/'+x.id:['stat_attack','stat_armor','stat_health','action_rally','stat_speed','resource_wood','item_hammer','action_alliance','item_compass','resource_crystal'][x.branches[0]]);
  };
  const x=list.find(z=>z.id===capPick);
  if(!x){
   stageText(box,'Состав '+list.filter(z=>z.owned).length+' / '+list.length+' · Помощник даёт 50% бонусов и получает полный опыт. Менять состав можно в городе.');
   const nav=document.createElement('div');nav.className='tech-nav';box.append(nav);
   ranks.forEach((label,i)=>button(nav,label,()=>{capFilter=i;go()},capFilter===i?'primary':''));
   const g=stageGrid(box);
   for(const z of [...list].sort((a,b)=>Number(b.owned)-Number(a.owned))){
    if(capFilter&&!(capFilter===6?z.owned:z.rarity===capFilter))continue;
    const c=stageCard(g,z.name,z.role+' · '+ranks[z.rarity]);portrait(c,z);
    line(c,z.owned?'★'.repeat(z.growth.stars)+' · Ур. '+z.level+(z.fleet?' · Полководец №'+z.fleet:z.assistant?' · Помощник №'+z.assistant:' · Резерв'):'Глава '+z.chapter+' · '+capEffects[z.bonus]);
    button(c,z.owned?'Развитие':'Условия найма',()=>go(z.id),z.owned?'primary':'');
   }
   return;
  }
  button(bar,'‹ Все полководцы',()=>go());
  const c=stageCard(box,x.name,x.role+' · '+ranks[x.rarity]);portrait(c,x);
  if(x.id===live.defense?.chief){line(c,'Комендант города');button(c,'Управление обороной',()=>openStage('defense'),'primary')}
  const a=x.growth,slot=x.fleet||x.assistant,lock=busy||x.id===live.defense?.chief||!eligible||!!slot&&slot!==f.no;
  if(!a){
   line(c,'Таверна · глава '+x.chapter+' · '+x.price+' дерева / '+Math.floor(x.price/2)+' металла / 10 кристаллов');
   line(c,x.branches.map(i=>paths11[i]).join(' · '));
   button(c,'Нанять',()=>command('captain_hire',{captain:x.id}),'primary',busy||!d.tavernLevel||live.chapter<x.chapter);return;
  }
  const train=(kind,i=0)=>command('captain_train',{kind,slot:String(i),captain:x.id});
  line(c,'★'.repeat(a.stars)+'☆'.repeat(6-a.stars)+' · Ур. '+x.level+' / 60 · '+x.xp+(x.level<60?' / '+50*x.level*(x.level+1):'')+' опыта');
  line(c,a.stats.map((v,i)=>v?['Урон','Броня','Корпус','Скорость','Обоз'][i]+' +'+v/10+'%':'').filter(Boolean).join(' · ')+' (основной)');
  if(!eligible)line(c,'Верните свободную армию в город.');
  if(slot&&slot!==f.no)line(c,'Выберите армия №'+slot+' для изменений.');
  if(x.fleet===f.no)button(c,helper?'Снять обоих':'Снять полководца',()=>command('captain_unassign'),'',lock);
  else if(x.assistant===f.no)button(c,'Снять помощника',()=>train('remove'),'',lock);
  else{
   button(c,main?'Заменить полководца':'Назначить полководцем',()=>command('captain_assign',{captain:x.id}),'primary',lock);
   button(c,helper?'Заменить помощника':'Назначить помощником',()=>train('assist'),'',lock||!main);
   if(!main)line(c,'Сначала назначьте основного полководца.');
  }
  const nav=document.createElement('div');nav.className='tech-nav';box.append(nav);
  ['Звёзды','Таланты','Снаряжение','Навыки'].forEach((label,i)=>button(nav,label,()=>go(x.id,i),capMode===i?'primary':''));
  const g=stageGrid(box);
  if(capMode===0){
   const b=stageCard(g,'Книги · '+a.books,'За каждые 500 опыта в походах и боях даётся книга.');
   button(b,'Читать · +500 опыта',()=>train('read'),'primary',lock||!a.books||x.level>=60);
   button(b,'Купить · 120 дерева, 60 металла, 2 кристалла',()=>train('study'),'',lock||x.level>=60);
   const h=stageCard(g,'Осколки · '+a.shards,'За каждые 100 опыта в походах и боях даётся осколок.');
   if(a.stars<6){
    button(h,'★ Повысить · ур. '+10*a.stars+' и '+5*a.stars+' оск.',()=>train('star'),'primary',lock||x.level<10*a.stars||a.shards<5*a.stars);
    button(h,'+5 оск. · 60 дерева, 30 металла, 3 кристалла',()=>train('shard'),'',lock);
   }else line(h,'Максимум звёзд');
  }else if(capMode===1){
   const free=x.level-a.talents.reduce((u,v)=>u+v,0);
   const b=stageCard(g,'Свободно очков · '+free,'Одно очко за уровень. Сброс бесплатный.');
   button(b,'Вернуть все очки',()=>train('reset'),'',lock||free===x.level);
   x.branches.forEach((v,i)=>{
    const n=a.talents[i],h=stageCard(g,paths11[v]+' · '+n+'/30',['Урон','Броня','Корпус','Урон','Скорость','Обоз','Урон','Броня','Скорость','Обоз'][v]+' +'+(n*3/10)+'%');
    button(h,'Улучшить +0,3%',()=>train('talent',i+1),'primary',lock||!free||n===30);
   });
  }else if(capMode===2){
   forge24(g,a,train,lock);
  }else{
   [...x.branches,10,11].forEach((v,i)=>{
    const on=a.stars>=i+2&&(i<4||x.level===60);
    const h=stageCard(g,(on?'◆ ':'◇ ')+([...traits11,'Железная воля','Пробуждение · '+x.name][v]),(i+2)+' ★'+(i===4?' · ур. 60':'')+' · '+(on?'Действует':'Закрыто'));
    line(h,(['Урон','Броня','Корпус','Урон','Скорость','Обоз','Урон','Броня','Скорость','Обоз','Корпус',capEffects[x.bonus]][v])+' +'+(i<3?(10+2*x.rarity)/10:i===3?3:6)+'%');
   });
  }
 }
 let chiefChoice;
 function defensePanel(root,d,busy){
  const z=live.defense,now=srv();
  if(!z){stageText(root,'Синхронизация гарнизона…');return}
  const send=(op,value='')=>command('defense',{op,value});
  const g=stageGrid(root),card=(name,txt,art)=>{
   const c=stageCard(g,name,txt);HarborUI.paint(c.querySelector('h3'),art);return c
  };
  const burning=z.fire>now,shield=z.dome>now;
  const c=card('Бастион · '+z.hp+' / 3000',z.rookie?'Защита новичка до главы 6':burning?'Пожар · '+timeLeft(z.fire):z.grace>now?'После прорыва · '+timeLeft(z.grace):'Обстрел возможен только при активной войне','stat_armor');
  const bar=document.createElement('progress');bar.max=3000;bar.value=z.hp;bar.setAttribute('aria-label','Прочность стен');c.append(bar);
  if(burning)button(c,'Потушить бесплатно',()=>send('water'),'primary',busy);
  else if(z.hp<3000)button(c,z.repair>now?'Ремонт через '+timeLeft(z.repair):'Восстановить 750 · 100 дер. / 60 мет.',()=>send('repair'),'primary',busy||z.repair>now);
  line(c,'Стены восстановятся через 10 минут без залпов, после прорыва — через час. Огонь блокирует ремонт до 10 минут.');
  const h=card('Энергокупол',shield?'Осталось '+timeLeft(z.dome):'На 2 часа раз в сутки. Все армии должны быть дома. Атака городов, перехват и PvP под куполом закрыты.','tech_crystal');
  if(shield)button(h,'Снять купол досрочно',()=>{if(confirm('Снять защиту? Перезарядка сохранится.'))send('lower')},'',busy);
  else button(h,z.nextDome>now?'Через '+timeLeft(z.nextDome):'Включить купол',()=>send('dome'),'primary',busy||z.nextDome>now||z.grace>now||z.rookie);
  const gun=card('Береговые пушки · '+z.guns+'/5','Стена · '+(z.wall26||0)+'/5. Боевые башни · '+(z.turrets26||0)+'/3. Сторожевая башня · '+z.tower+' ур. Базовый ответный урон '+z.counter+' до учёта эскорта.','stat_attack');
  line(gun,'Башня даёт +12 урона и усиливает стены за уровень. Пушки дают +20 урона.');
  if(z.guns<5)button(gun,'Улучшить · '+150*(1+z.guns)+' дер. / '+100*(1+z.guns)+' мет.',()=>send('guns'),'primary',busy||burning);
  const allies=card('Подкрепления · '+z.aid.length,'Свои армии в обороне · '+z.home+' · Союзники · '+(z.aid.join(', ')||'пока нет'),'action_alliance');
  line(allies,'До трёх союзников усиливают оборону на 20% каждый. Для помощи отправьтесь к городу союзника во время войны.');
  if(live.alliance)button(allies,'Позвать союзников',()=>send9('pin',live.fleet.home,'Нужны подкрепления'),'primary',busy);
  const store=card('Защищённый склад','Под защитой по '+z.safe+' дерева и металла. Кристаллы и здания сохраняются.','item_chest');
  line(store,z.lootAfter>now?'Повторный грабёж через '+timeLeft(z.lootAfter):'При прорыве можно потерять 10% излишка, до 2 000 дерева и 1 000 металла за сутки.');
  const chief=card('Комендант',z.name?z.name+' · ур. '+z.level:'Выберите свободного полководца.','action_captain');
  line(chief,'Каждый уровень даёт +1 к ответному урону и +0,5% к коэффициенту защиты стен.');
  if(z.chief)button(chief,'Вернуть в резерв',()=>send('chief'),'',busy);
  const pick=document.createElement('select');pick.setAttribute('aria-label','Свободные полководцы');pick.className='chief13';
  for(const k of d.captains.filter(k=>k.owned&&!k.fleet&&!k.assistant&&k.id!==z.chief))pick.add(new Option(k.name+' · ур. '+k.level,k.id));
  pick.onchange=()=>{chiefChoice=pick.value};
  if([...pick.options].some(o=>o.value===chiefChoice))pick.value=chiefChoice;
  if(pick.length){chief.append(pick);button(chief,z.chief?'Сменить коменданта':'Назначить коменданта',()=>send('chief',pick.value),'primary',busy)}
  else line(chief,'Нет свободных полководцев.');
 }
 function intel13(i){
  const z=i.defense;if(!z)return 'Армий в обороне · '+i.ships;
  return 'Стены '+z.hp+'/3000 · башня '+z.tower+' · пушки '+z.guns+' · комендант '+(z.name||'нет')+' · армии '+i.ships+' · союзники '+z.aid.length+' · ответный урон '+z.counter+(z.blocked?' · защита активна':'')
 }
 function openStage(mode='fleet'){if(mode==='journal'){book27=null;attempt27=false}stageView=[...stageTabs,...stage5Tabs].some(([v])=>v===mode)?mode:'fleet';stageSignature='';$('atlasAlliance').hidden=true;$('atlasStage4').hidden=false;$('atlasStage4').scrollTop=0;stagePanel(true)}
 function stagePanel(force=false){
  const panel=$('atlasStage4');if(panel.hidden)return;panel.dataset.audioScene=stageView;
  const root=$('atlasStage4Content'),d=live?.stage4,f=live?.fleet,busy=busyStage();
  if(!force&&root.contains(document.activeElement)&&['INPUT','SELECT'].includes(document.activeElement.tagName))return;
  if(!live){root.replaceChildren();$('atlasStageTitle').textContent=stageView==='bag'?'Инвентарь':'Штаб армии';stageText(root,'Получаем данные…');return}
  const is5=stage5Tabs.some(([v])=>v===stageView)&&stageView!=='front';
  const part=['smith','captains'].includes(stageView)?[d?.captains,live?.bag?.relics24]:stageView==='raids'?[live?.raids,live?.fleet,Math.floor(srv()/3000)]:stageView==='festival'?live?.festival:stageView==='bag'?live.bag:stageView==='defense'?[live?.defense,d?.captains,Math.floor(srv()/5000)]:['season','cup','pacts'].includes(stageView)?live?.stage7:is5?live?.stage5:stageView==='fleet'?d?.slots:stageView==='captains'?d?.captains:stageView==='crew'?d?.tavernLevel:stageView==='rallies'?d?.rallies:stageView==='trade'?[d?.trades,d?.credits,live?.market,live?.guild14?.grade]:stageView==='contracts'?d?.contracts:d?.front;
  const sig=JSON.stringify([stageView,stageView==='front'?live?.kvk:null,chosenFleet,live?.defense?.chief,live?.fleets,part,live?.wallet,live?.alliance?.tag,busy,contractTier,goalKind,achievementTier,frontPick,stageView==='front'?live?.stage5?.portWork:null,['arena','skills','missions','front','wars'].includes(stageView)?Math.floor(srv()/3000):0]);
  if(!force&&sig===stageSignature)return;stageSignature=sig;const scroll=panel.scrollTop;root.replaceChildren();$('atlasStageTitle').textContent=is5?'События и бои':stageView==='front'?'KvK · Война королевств':'Штаб армии';
  const nav=document.createElement('div');nav.className='tech-nav';nav.classList.add('harbor-nav');const newGroup=is5||stageView==='front';for(const [mode,name] of (newGroup?stage5Tabs.filter(([key])=>live?.stage7||!['cup','pacts'].includes(key)):stageTabs))button(nav,name,()=>openStage(mode),stageView===mode?'primary':'');if(newGroup)button(nav,'Рейды',()=>openStage('raids'),'');if(newGroup)button(nav,'Фестиваль',()=>openStage('festival'),'');button(nav,newGroup?'Штаб армии':'События и бои',()=>openStage(newGroup?'fleet':'goals'),'');root.append(nav);
  if(!d||!f){stageText(root,'Синхронизируем данные армии…');return;}
  const current=()=>f.no||1;
  const eligible=docked(f)&&!stageMember(f);
  const selector=document.createElement('div');selector.className='tech-nav stage4-select';for(const ship of live.fleets||[f])button(selector,'Армия №'+ship.no+' · T'+ship.tier,()=>selectFleet(ship.no),ship.no===current()?'primary':'',busy);root.append(selector);
  if(is5){stage5Content(root,stageView,busy);panel.scrollTop=scroll;return;}
  if(harborChat.open&&stageView==='journal'){nav.remove();$('atlasStageTitle').textContent='Журнал'}
  if(harborChat.open&&stageView==='captains'){nav.remove();$('atlasStageTitle').textContent='Полководцы'}
  if(stageView==='journal'){selector.hidden=true;journalPanel27(root,d,busy)}else if(stageView==='smith'){smithPanel24(root,d,f,busy,eligible)}else if(stageView==='raids'){raids23(root,f,busy)}else if(stageView==='festival'){selector.hidden=true;festival22(root,busy)}else if(stageView==='bag'){selector.remove();nav.remove();$('atlasStageTitle').textContent='Инвентарь';bag21(root,d,busy)}else if(stageView==='defense'){selector.hidden=true;defensePanel(root,d,busy)}else if(stageView==='fleet'){
   stageText(root,'Места армии: '+(live.fleets?.length||1)+' / '+d.slots+' · штаб '+d.commandLevel+' · ратуша '+d.hall+'. Построенные отряды действуют независимо.');
   const g=stageGrid(root);for(const ship of live.fleets||[f]){
    let c=stageCard(g,(ship.no===1?'Флагман':'Армия №'+ship.no)+' · T'+ship.tier,(statusNames[ship.status]||ship.status)+(ship.until>srv()?' · '+timeLeft(ship.until):''));
    HarborUI.paint(c.querySelector('h3'),'ship/frigate_'+ship.tier);
    const hp=document.createElement('progress');hp.max=Math.max(1,ship.maxHp);hp.value=ship.hp;hp.setAttribute('aria-label','Прочность');c.append(hp);
    line(c,ship.hp+'/'+ship.maxHp+' HP · урон '+ship.attack+' · броня '+ship.armor);line(c,'Скорость '+Number(ship.speed.toFixed(1))+' · обоз '+totalCargo(ship)+'/'+ship.capacity);
    const mate=d.captains.find(z=>z.assistant===ship.no);if(mate)line(c,'Помощник · '+mate.name);
    line(c,(d.captains.find(x=>x.id===ship.captain)?.name||'Без полководца')+' · '+(crewNames[ship.crew]||'Команда')+' '+ship.crewLevel);
    button(c,ship.no===current()?'Выбран':'Выбрать',()=>selectFleet(ship.no),ship.no===current()?'primary':'',busy||ship.no===current());
   }
   const next=(live.fleets?.length||1)+1,queue=(live.fleets||[]).some(z=>['building','upgrading'].includes(z.status));
   let c=stageCard(root,'Казармы экспедиционного армии',next<=d.slots?'Новый отряд T1 · '+300*(next-1)+' дерева · '+200*(next-1)+' металла · '+15*(next-1)+' кристаллов.':'Армия 2: ратуша III и штаб I. Армия 3: ратуша V и штаб III.');
   button(c,'Построить следующий армия',()=>command('fleet_build'),'primary',busy||!eligible||next>d.slots||queue);
   if(current()>1&&f.tier<5)button(c,'Улучшить T'+f.tier+' → T'+(f.tier+1)+' · '+250*f.tier+' дерева / '+150*f.tier+' металла / '+12*f.tier+' кристаллов',()=>command('fleet_upgrade'),'primary',busy||!eligible||queue||f.tier>=Math.min(d.flagshipTier,d.shipyardLevel));
   if(current()===1)line(c,'Первый армия получает уровень от основного отряда в городской казарм.');
  }else if(stageView==='captains'){
   captainPanel(root,d,f,busy,eligible);
  }else if(stageView==='crew'){
   stageText(root,'Таверна: уровень '+d.tavernLevel+'. Выбранная армия: '+crewNames[f.crew]+' '+f.crewLevel+'. Обучение и смена специальности выполняются в городе.');
   const g=stageGrid(root);for(const k of Object.keys(crewEffects)){const lv=f.crew===k?f.crewLevel+1:1;const c=stageCard(g,crewNames[k],crewEffects[k]+' +'+(2.5*Math.min(5,lv))+'% на уровне '+Math.min(5,lv));line(c,'Цена: '+60*lv+' дерева, '+40*lv+' металла, '+4*lv+' кристалла');
    button(c,f.crew===k?'Повысить до '+lv:'Обучить',()=>command('crew_train',{crew:k}),'primary',busy||!eligible||lv>d.tavernLevel||lv>5);}
  }else if(stageView==='rallies'){
   stageText(root,'Собирайте участников на одном нейтральной территории. Лидер запускает общий рейс; скорость группы определяется самым медленным отрядом.');
   if(!live.alliance){stageText(root,'Для армии нужен альянс.');button(root,'Создать или вступить',()=>{$('atlasStage4').hidden=true;allianceView='members';$('atlasAlliance').hidden=false;alliancePanel(true)},'primary');}
   else{
    const target=nodes.get(selected);if(target&&['pirate_base','boss','boss_site','alliance_site','beacon','beacon_stop'].includes(target.kind)||target&&(live.claims||[]).some(z=>z.node===target.id)||(target&&(live.beacons||[]).some(z=>z.node===target.id))){button(root,'Собрать армию к цели «'+target.name+'»',()=>command('rally_create',{node:target.id}),'primary',busy||!d.commandLevel||f.status!=='idle'||f.hp<=0||f.node===f.home||!!stageMember(f));}
    else stageText(root,'Выберите на карте разбойников, босса, маяк или территорию как цель.');
    for(const r of d.rallies||[]){const me=r.members?.find(m=>m.mine),c=stageCard(root,siteName(r.target),(r.status==='forming'?'Сбор':r.status==='march'?'Общий поход':'Сражение')+' · '+(r.members?.length||0)+'/'+r.capacity+' · лидер '+r.leaderName);line(c,'Точка сбора: '+siteName(r.stage)+' · '+timeLeft(r.deadline));for(const m of r.members||[])line(c,(m.mine?'Вы':m.name)+' · армия '+m.fleet+' · '+(statusNames[m.status]||m.status)+' · '+m.hp+' HP');
     if(r.status==='forming'&&!me){if(f.node!==r.stage){button(c,'Показать сбор',()=>{if(harborChat.open)return jump9(r.stage);panel.hidden=true;select(r.stage);const n=nodes.get(r.stage);if(n){view.x=n.x;view.z=n.z;drawSoon()}},'');button(c,'Лететь к сбору',()=>command('move',{node:r.stage}),'primary',busy||f.status!=='idle'||!!stageMember(f));}else button(c,'Вступить выбранным армией',()=>command('rally_join',{rally:r.id}),'primary',busy||f.status!=='idle'||!!stageMember(f));}
     if(me&&r.status!=='march')button(c,r.leader?'Распустить':'Покинуть',()=>command('rally_leave',{rally:r.id}),'',busy||me.fleet!==current());
     if(r.leader&&r.status==='forming')button(c,'Начать совместный поход',()=>command('rally_launch',{rally:r.id}),'primary',busy||(r.members?.length||0)<2);
     if(r.leader&&r.status==='battle'){button(c,'Совместный залп',()=>command('rally_strike',{rally:r.id}),'danger',busy);if((live.claims||[]).some(z=>z.node===r.target)||(live.beacons||[]).some(z=>z.node===r.target))button(c,'Общий захват',()=>command('rally_capture',{rally:r.id}),'primary',busy);}
    }
    if(!d.rallies?.length)stageText(root,'Активных армий пока нет.');
   }
  }else if(stageView==='trade'){
   exchange25(root,f,d,busy,eligible,current);
  }else if(stageView==='contracts'){
   stageText(root,'50 ежедневных заказов альянса. Один заказ — один участник, две точки доставки и возврат. Товары расходуются при отправлении, награда — после похода.');
   const levels=document.createElement('div');levels.className='tech-nav';for(let i=1;i<=5;i++)button(levels,'Уровень '+i,()=>{contractTier=i;stagePanel(true)},contractTier===i?'primary':'');root.append(levels);
   if(!live.alliance)stageText(root,'Вступите в альянс для выполнения заказов.');const g=stageGrid(root);
   for(const c of (d.contracts||[]).filter(z=>z.tier===contractTier)){const x=stageCard(g,(window.KVG?.CONTRACT?.[c.id]?.n||c.name).replace('Доставка: ',''),'Товар: '+(window.KVG?.ITEM?.[c.item]?.n||c.item)+' · '+c.available+'/'+c.qty);line(x,'Награда: '+c.wood+' дерева / '+c.metal+' металла / '+c.crystal+' кристаллов · опыт '+c.xp);if(c.status){line(x,c.status==='complete'?'Доставлено альянсом':'В пути · '+timeLeft(c.eta));if(c.mine&&c.first)line(x,siteName(c.first)+' → '+siteName(c.second));}
    else button(x,'Отправить армию №'+current(),()=>command('contract_start',{contract:c.id}),'primary',busy||!live.alliance||!eligible||!d.marketLevel||d.hall<c.hall||live.chapter<c.chapter||c.available<c.qty||f.hp<=0||totalCargo(f)>0);}
  }else if(stageView==='front'){
   const front=d.front;if(!front){stageText(root,'Межмировой фронт недоступен.');return;}
   stageText(root,'Сезон '+front.cycle+' · до конца '+Math.max(0,Math.ceil((front.end-srv())/86400000))+' д. Четыре мира борются за шесть крепостей: время бесспорного контроля приносит очки миру и участникам.');
   const overview=document.createElement('div');root.append(overview);kvk17(overview,front,busy);
   const rank=stageCard(root,'Рейтинг миров');for(const q of front.ranking||[])line(rank,'Мир '+q.world.split('_').pop()+(q.world===live.world?' (ваш)':'')+' · '+Math.floor(q.score/1000)+' очков');
   for(const p of front.personal||[]){const c=stageCard(root,'Личный вклад · сезон '+p.cycle,Math.floor(p.score/1000)+' очков контроля · '+p.damage+' урона');button(c,p.claimed?'Награда получена':'Получить награду',()=>command('front_claim',{cycle:String(p.cycle)}),'primary',busy||p.claimed||(p.score<60000&&p.damage<100));}
   const dep=front.deployments?.find(z=>z.fleet===current());if(dep){const c=stageCard(root,'Армия №'+current()+' на фронте',dep.return?'Возвращается · '+timeLeft(dep.return):dep.arrival>srv()?'Прибытие · '+timeLeft(dep.arrival):'На посту · '+dep.hp+'/'+dep.maxHp+' HP');if(!dep.return)button(c,'Вернуться в порт',()=>command('front_return'),'primary',busy);}
   if(live.stage5){const map=document.createElement("div");overview.before(map);frontBoard(map,front,dep,busy,eligible);panel.scrollTop=scroll;return;}
   const g=stageGrid(root);for(const s of front.sites||[]){const c=stageCard(g,s.name,'Вес контроля ×'+s.weight);line(c,Object.keys(s.forces||{}).length?Object.entries(s.forces).map(([w,n])=>'Мир '+w.split('_').pop()+': '+n+' арм.').join(' · '):'Нет прибывших армий');if(Object.keys(s.scores||{}).length)line(c,Object.entries(s.scores).map(([w,n])=>'Мир '+w.split('_').pop()+' '+Math.floor(n/1000)).join(' · '));
    if(!dep)button(c,'Отправить выбранный армия',()=>command('front_deploy',{site:s.id}),'primary',busy||!eligible||!d.commandLevel||live.chapter<6||f.hp<=0);
    if(dep&&dep.site===s.id&&!dep.return&&dep.arrival<=srv())for(const e of s.enemies||[]){line(c,e.name+' · мир '+e.world.split('_').pop()+' · '+e.hp+'/'+e.maxHp+' HP');button(c,'Атаковать '+e.name,()=>command('front_attack',{enemy:e.id}),'danger',busy||dep.cooldown>srv()||e.cooldown>srv()||dep.hp<=0);}
   }
  }
  panel.scrollTop=scroll;
 }
 // Stage 9. Only server-confirmed data is displayed. User text never enters markup.
 let cityMail37=false,cityChat35=false;const radio=document.createElement('section'),radioBtn=document.createElement('button');
 radio.id='skyRadio';radio.hidden=true;radio.setAttribute('aria-label','Связь');
 radioBtn.className='atlasBtn';radioBtn.id='radioBtn';radioBtn.textContent='Чат';radioBtn.disabled=true;
 $('atlasClose').before(radioBtn);el.append(radio);
 radio.innerHTML='<div class="rhead"><b>Чат</b><span></span><button class="atlasBtn" aria-label="Закрыть связь">Готово</button></div><nav></nav><div class="rlist"></div><form hidden><input maxlength="220" autocomplete="off" required aria-label="Сообщение"><button class="atlasBtn primary">Отправить</button></form>';
 const list=radio.querySelector('.rlist'),nav=radio.querySelector('nav'),form9=radio.querySelector('form'),entry=form9.querySelector('input'),status9=radio.querySelector('.rhead span');
 const allTabs35={global:['Общий','action_map'],coal:['Коалиция','action_alliance'],group:['Группы','action_rally'],profile:['Профиль','action_captain'],inbox:['Почта','action_mail'],moderate:['Жалобы','action_mail'],world:['Мир','action_map'],guild:['Альянс','action_alliance'],dm:['Личные','action_mail'],people:['Игроки','action_captain'],friends:['Друзья','action_rally'],rank:['Рейтинг','resource_crystal'],mail:['Донесения','action_quests'],wars:['Войны','stat_attack'],pin:['Метки','item_compass']};
 const tabs9={world:allTabs35.world,guild:allTabs35.guild,dm:allTabs35.dm,group:allTabs35.group,...allTabs35};
 const avatars20=['🦅','🦊','🐉','🦉','🦁','🐺','🐙','🐬'],frames20=['#c6d7dd','#ffce54','#4decca','#ff8592','#bf90ff','#72c3ff'];
 const stickers20=['🏰 В город!','⚔️ В атаку!','🛡️ Держим строй!','🔭 Вижу врага!','💎 Отличная добыча!','🏆 Победа!'];
 Object.assign(msgCodes,{MUTED20:'Публикации временно ограничены',SLOW_CHAT:'До 5 сообщений за 10 секунд',ONLY_FRIENDS:'Можно выбрать только друзей'});
 let last20=0,read20={},search20='',lastScope20='',attach20=null;
 const extra=()=>live?.radio20||{messages:[],rooms:[],blocked:[]};
 const channels20=['world','global','guild','dm','coal','group'];
 const tx20=(op,value='',target='',body='',loc='',ref='')=>command('radio',{op,value:String(value),target,body,loc,ref:String(ref)});
 const stream20=()=>[...social().feed,...extra().messages].sort((a,b)=>a.id-b.id);
 const stampArt20=['action_home','action_fleet','stat_armor','action_scout','resource_crystal','action_alliance'];
 const scope20=x=>x.kind==='dm'?'dm/'+(x.src===social().me?x.dst:x.src):x.kind==='group'?'group/'+x.room:x.kind;
 const here20=()=>['dm','group'].includes(tab9)?tab9+'/'+peer9:tab9;
 const storage20=()=>'sky:read20:'+accountId;
 function unread20(){
  if(lastScope20!==storage20()){
   lastScope20=storage20();read20={};last20=0;
   try{read20=JSON.parse(localStorage.getItem(lastScope20)||'{}')||{}}catch{}
  }
  const incoming=stream20().filter(x=>channels20.includes(x.kind)&&x.src!==social().me);
  const recent=incoming.at(-1),current=here20();
  if(!radio.hidden&&list.scrollHeight-list.scrollTop-list.clientHeight<45){
   const seen=incoming.filter(x=>scope20(x)===current).at(-1);
   if(seen&&seen.id>(read20[current]||0)){read20[current]=seen.id;try{localStorage.setItem(lastScope20,JSON.stringify(read20))}catch{}}
  }
  const fresh=incoming.filter(x=>x.id>(read20[scope20(x)]||0));
  if(recent&&recent.id>last20){
   if(last20||live.serverTime-recent.time<10000){
    const named=recent.text.includes('@'+nick(social().me));
    if(named||radio.hidden||scope20(recent)!==current)tell((named?'Вас упомянули':tabs9[recent.kind][0])+' · '+(recent.nick||nick(recent.src))+' · '+recent.text.slice(0,55))
   }
   last20=recent.id
  }
  for(const [i,key] of Object.keys(tabs9).entries()){
   const b=nav.children[i];if(!b)continue;
   b.classList.toggle('dot20',fresh.some(x=>x.kind===key));
   if(key==='moderate')b.hidden=!extra().flags
  }
  return fresh.length
 }
 function choice20(parent,label,items,fn){
  const sel=document.createElement('select');sel.setAttribute('aria-label',label);
  sel.add(new Option(label,''));for(const [key,name] of items)sel.add(new Option(name,key));
  sel.onchange=()=>{const val=sel.value;sel.selectedIndex=0;if(val)fn(val)};
  parent.append(sel);return sel
 }
 const guest42=document.createElement('dialog');guest42.id='guest42';guest42.ariaLabel='Профиль игрока';document.body.append(guest42);
 let seq42=0;
 Object.assign(msgCodes,{WAIT42:'Дождитесь ответа или повторите через сутки.'});
 function avatar42(parent,p){
  const b=document.createElement('button');b.className='face42';b.type='button';b.ariaLabel='Профиль · '+p.nick;
  badge20(b,{...p,style20:p.style20?[p.style20[0],p.style20[1],'',p.style20[3]]:[0,0,'',0]});
  b.onclick=e=>{e.stopPropagation();visit42(p)};parent.prepend(b);return b
 }
 async function visit42(p){
  if(!p)return;
  if(p.rel==='me')return window.open41();
  if(p.blocked20)return tell('Игрок заблокирован');
  const seq=++seq42;
  guest42.replaceChildren();
  const make=(tag,label,parent=guest42)=>{const e=document.createElement(tag);e.textContent=label;parent.append(e);return e};
  const head=make('header',''),name=make('div','',head);
  make('strong',p.nick,name);make('small',(p.online?'В сети':'Не в сети')+(p.remote?' · другой мир':'')+' · Зал '+p.hall+' · Глава '+p.chapter,name);
  const portrait=avatar42(head,p);portrait.disabled=true;
  const x=make('button','×',head);x.ariaLabel='Закрыть';x.onclick=()=>guest42.close();
  const guild=make('p',p.tag?'['+p.tag+'] '+p.guild:'Без альянса');guild.className='tag42';
  make('b','Мощь '+Number(p.score).toLocaleString('ru-RU'));
  if(p.style20?.[2])make('p',p.style20[2]);
  const area=make('section','Получаем боевые донесения…'),foot=make('footer','');
  const mail=make('button','Написать',foot);
  mail.onclick=()=>{guest42.close();open9('dm',p.port);entry.focus()};
  const add=make('button',({friend:'В друзьях',invite:'Принять заявку',sent:'Заявка отправлена'})[p.rel]||'В друзья',foot);
  add.disabled=['friend','sent'].includes(p.rel);
  add.onclick=async()=>{
   const current=person(p.port);
   if(!current||current.token!==p.token||current.rel!==p.rel)return visit42(current?.token===p.token?current:p);
   add.disabled=true;
   const j=await send9(p.rel==='invite'?'accept':'friend',p.port);
   if(j?.ok)add.textContent=p.rel==='invite'?'В друзьях':'Заявка отправлена';
   else{add.disabled=false;add.textContent='Повторить'}
  };
  if(!p.remote){const town=make('button','К городу',foot);town.onclick=()=>{guest42.close();jump9(p.port)}}
  if(!guest42.open)guest42.showModal();guest42.scrollTop=0;
  try{
   const a=await window.stats42(p.token);if(seq!==seq42)return;
   if(!a)throw Error();
   area.textContent='';
   for(const [label,n] of [['Всего боёв',a.total],['Победы',a.wins],['Поражения',a.losses],['Взаимные потери',a.mutual],['Без уничтожения',a.total-a.wins-a.losses-a.mutual],['Осады',a.siege],['Урон',a.damage],['Потеряно HP',a.lost],['Победы, %',a.total?Math.round(a.wins*100/a.total):0]]){
    const card=make('div','',area);make('strong',Number(n).toLocaleString('ru-RU'),card);make('small',label,card)
   }
  }catch{area.textContent='Статистика временно недоступна'}
 }

 function badge20(parent,p){
  const [a,b,bio]=p.style20||[0,0,''];const badge=document.createElement('span');badge.className='badge20';if(Number.isInteger(p.style20?.[3])){const img=document.createElement('img');img.src='kv/cap/'+['nika','bram','iva','tikhon','klim','mira','maren','yara'][p.style20[3]]+'.webp';img.width=32;img.height=32;badge.append(img)}else{const img=new Image();img.src='kv/cap/crest_'+(window.CrownArt42?.avatar[a]||'eagle')+'.webp';img.alt=avatars20[a]||'';img.width=32;img.height=32;badge.append(img)}badge.style.borderColor=frames20[b];parent.prepend(badge);
  if(bio)line(parent.firstElementChild.nextElementSibling,bio)
 }
 function honours20(p){
  return [[p.hall>=3,'🏗 Зодчий'],[p.wins>=1,'⚔ Первая победа'],[p.wins>=10,'🏅 Ас'],[p.chapter>=7,'🧭 Исследователь'],[p.tag,'🏰 Союзник']].filter(x=>x[0]).map(x=>x[1]).join(' · ')||'Пока нет медалей'
 }
 const tray20=document.createElement('div');tray20.className='tray20';form9.before(tray20);
 function composer20(){
  tray20.replaceChildren();tray20.hidden=form9.hidden||!channels20.includes(tab9);
  if(tray20.hidden)return;
  const put=s=>{entry.setRangeText(s,entry.selectionStart,entry.selectionEnd,'end');entry.focus()};
  choice20(tray20,'😊 Стикеры',[...['👍','🔥','❤️','😂','👏','👋'],...stickers20].map(x=>[x,x]),put);
  const names=new Set([...social().players.map(p=>p.nick),...extra().messages.map(x=>x.nick)]);
  choice20(tray20,'@ Игрок',[...names].map(x=>[x,x]),n=>put('@'+n+' '));
  const ids=[...new Set([selected,live.fleet.node,live.fleet.home,...marked9])].filter(x=>nodes.has(x));
  choice20(tray20,'📍 Место',ids.map(x=>[x,where9(x)]),loc=>{attach20={loc};composer20()});
  const reports=social().mail.filter(x=>x.src===social().me&&['attack','siege','intercept','attack_player'].includes(x.kind));
  if(reports.length)choice20(tray20,'⚔ Отчёт',reports.map(x=>[x.id,when(x.time)+' · урон '+(x.detail.damage||0)]),ref=>{attach20={ref};composer20()});
  if(attach20)button(tray20,(attach20.loc?where9(attach20.loc):'Отчёт №'+attach20.ref)+' ×',()=>{attach20=null;composer20()});
  entry.required=!attach20
 }
 function private20(row,me,z){
  if(tab9==='profile'){
   const [a,b,bio]=me.style20||[0,0,''];const c=row(me.nick,honours20(me));badge20(c,me);
   button(c,'Изменить профиль',()=>{hide9();window.open41()},'primary');
   row('Морской журнал','Победы и поражения в последних донесениях');
   for(const x of social().mail.filter(x=>['attack','attack_player','intercept','siege'].includes(x.kind))){
    const own=x.src===social().me,d=x.detail,lost=(own?d.left:d.enemyLeft)===0,win=(own?d.enemyLeft:d.left)===0;
    row(lost&&win?'Взаимные потери':lost?'Поражение':win?'Победа':'Бой без уничтожения',when(x.time)+' · '+where9(x.loc))
   }
   for(const q of z.blocked)button(row(q.name,'Заблокирован'),'Разблокировать',()=>tx20('unblock','',q.token))
  }else if(tab9==='inbox'){
   for(const [bit,label,can] of [[1,'Добро пожаловать в эфир',true],[2,'Глава 7 · Новый горизонт',live.chapter>=7],[4,'Вступление в альянс',!!live.alliance]]){
    const got=!!(z.claimed&bit);
    button(row(label,100*bit+' дерева · '+50*bit+' металла'),got?'Получено':can?'Забрать':'Закрыто',()=>tx20('reward',bit),'primary',got||!can)
   }
  }else if(tab9==='moderate'){
   if(!z.flags?.length)row('Нет открытых жалоб');
   for(const x of z.flags||[]){
    const c=row(x.nick+' · '+x.reason,x.body);
    for(const [op,label] of [['dismiss','Отклонить'],['hide','Скрыть'],['mute','Скрыть и запретить чат на 24 ч']])button(c,label,()=>tx20(op,x.id))
   }
  }else{
   const c=row('Новая группа','До 12 игроков. Владелец добавляет друзей.');
   const field=document.createElement('input');field.placeholder='Название группы';field.maxLength=32;c.append(field);
   button(c,'Создать',async()=>{const r=await tx20('create','','',field.value);if(r?.ok)open9('group',r.room)},'primary');
   for(const room of z.rooms)button(row(room.name,room.members.map(nick).join(' · ')),'Открыть',()=>open9('group',room.id))
  }
 }
 const marked9=new Set();
 let tab9='world',peer9='',pin9='',stamp9='',lastAlert=0,lastCall=0,invited=new URLSearchParams(location.search).get('invite'),sharing=false;
 Object.assign(msgCodes,{REQUEST_LIMIT:'Отзовите одну из 30 заявок',SOCIAL_OK:'Готово',SCOUT_WAIT:'Разведка доступна раз в минуту',ONLY_FRIENDS:'Сначала добавьте игрока в друзья',SLOW_CHAT:'Не больше пяти сообщений за 10 секунд'});
 const social=()=>live?.social;
 const person=port=>social()?.players.find(p=>p.port===port);
 const nick=port=>person(port)?.nick||'Полководец';
 const when=t=>new Date(t).toLocaleString('ru',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const where9=id=>{const n=nodes.get(id);return n?n.name+' · X '+n.x+' / Z '+n.z:id};
 const harborChat=document.createElement('dialog');
 harborChat.id='harborChat';harborChat.ariaLabel='Чат в гавани';
 harborChat.innerHTML='<section><strong>Чат</strong><p role="status">Подключаемся…</p><button>Повторить</button><button>Закрыть</button></section>';
 document.body.append(harborChat);
 const waiting46=harborChat.firstChild;
 const retry46=document.createElement('button');retry46.hidden=true;retry46.textContent='Повторить';
 retry46.onclick=()=>$('atlasRetry').click();
 radio.querySelector('.rhead').insertBefore(retry46,radio.querySelector('.rhead button'));
 function retryState46(){retry46.hidden=!harborChat.open||!pending||commandBusy;retry47.hidden=retry46.hidden||!radio.hidden}

 const panels47=document.createElement('div');panels47.id='portPanels47';harborChat.append(panels47);
 const parts47=['atlasStage4','atlasAlliance','atlasMessage'].map($);
 const homes47=parts47.map(n=>{const h=document.createComment(n.id);n.before(h);return h});
 const retry47=document.createElement('button');retry47.className='atlasBtn';retry47.textContent='Повторить запрос';retry47.onclick=()=>$('atlasRetry').click();panels47.append(retry47);
 function prepare46(scope){
  const name=({'stage-bag':'Инвентарь','stage-captains':'Полководцы',alliance:'Альянс',mail37:'Почта','stage-medals41':'Достижения',season:'Сезонные технологии',chat35:'Чат'})[scope]||[...stageTabs,...stage5Tabs].find(([k])=>'stage-'+k===scope)?.[1]||'Гавань';
  waiting46.querySelector('strong').textContent=name;harborChat.ariaLabel=name+' в гавани';
  panels47.hidden=true;panels47.append(...parts47);retry47.hidden=true;
  for(const part of parts47)part.scrollTop=0;
  waiting46.hidden=false;waiting46.querySelector('p').textContent='Подключаемся…';
  waiting46.querySelector('button').hidden=true;
  harborChat.append(radio);harborChat.showModal()
 }
 function detach46(){
  if(!harborChat.open)return;
  harborChat.close();parts47.forEach((n,i)=>homes47[i].after(n));cityMail37=false;retry46.hidden=true;el.append(radio);cityChat35=false
 }
 let destination49=null;
 function mark49(target){
  destination49={...target,uid:accountId};
  tell('Цель отмечена. Закройте окно и нажмите «Мир».')
 }
 function enterMenu49(){
  if(!harborChat.open)return hide9();
  radio.hidden=true;entry.value='';attach20=null;sharing=false
 }
 function failure46(){if(harborChat.open&&!waiting46.hidden){
   waiting46.querySelector('p').textContent=$('atlasStatus').textContent||'Связь прервана';
   waiting46.querySelector('button').hidden=false
 }}
 waiting46.querySelector('button').onclick=()=>{if(snapshot)tick(true);else refresh(true)};
 waiting46.lastChild.onclick=()=>close();
 harborChat.oncancel=e=>{e.preventDefault();close()};
 harborChat.onclick=e=>{if(e.target===harborChat)close()};
 function hide9(){if(harborChat.open&&parts47[0].hidden&&parts47[1].hidden){close();return}attach20=null;radio.hidden=true;entry.value='';sharing=false}
 function reset9(){lastScope20='';search20='';marked9.clear();hide9();radioBtn.disabled=true;tab9='world';stamp9=peer9=pin9='';lastAlert=lastCall=0;list.replaceChildren()}
 function open9(k,peer='',pin=''){
  if(!social())return tell('Данные связи загружаются');
  if(k!==tab9||peer!==peer9||pin!==pin9){search20='';entry.value='';attach20=null}
  radio.querySelector('.rhead b').textContent=k==='inbox'?'Почта':'Чат';tab9=k;peer9=peer;pin9=pin;stamp9='';sharing=false;radio.hidden=false;render9(true);
  const current=nav.querySelector('[aria-pressed=true]');if(current)current.scrollIntoView({block:'nearest',inline:'nearest'});
  unread20()
 }
 radioBtn.onclick=()=>open9(channels20.includes(tab9)?tab9:'world',channels20.includes(tab9)?peer9:'');
 const bag35=document.createElement('button');bag35.id='bag35';bag35.className='atlasBtn';bag35.textContent='Сумка';bag35.ariaLabel='Инвентарь';radioBtn.after(bag35);
 bag35.onclick=()=>{enterMenu49();pick21='';cat21='Всё';show21=false;openStage('bag')};radio.querySelector('.rhead .atlasBtn').onclick=hide9;
 for(const [k,[title,art]] of Object.entries(tabs9))HarborUI.paint(button(nav,title,()=>open9(k)),art);
 function send9(kind,node='',text=''){return command('social',{kind,node,text})}
 form9.onsubmit=async e=>{
  e.preventDefault();const value=entry.value.trim(),k=tab9,p=peer9;
  if((!value&&!attach20)||commandBusy)return;
  const r=k==='pin'?await send9(k,pin9,value):await tx20('send',k,k==='dm'?person(p)?.token||'':k==='group'?p:'',value||(attach20?.loc?'Координаты':'Боевое донесение'),attach20?.loc,attach20?.ref);
  if(r?.ok&&k===tab9&&peer9===p){attach20=null;composer20()}
  if(r?.ok&&tab9===k&&peer9===p&&entry.value.trim()===value){entry.value='';list.scrollTop=list.scrollHeight}
 };
 function jump9(id){const n=nodes.get(id);if(!n)return tell('Обновите карту');if(harborChat.open)return mark49({id});hide9();filter='all';$('atlasFilter').value='all';$('atlasFilter').syncChoice();view={x:n.x,z:n.z,s:Math.max(minScale(),.38)};clamp();select(id);drawSoon()}
 function update9(){
  const s=social();if(!s)return;
  marked9.clear();for(const m of s.feed)if(m.kind==='pin')marked9.add(m.loc);
  radioBtn.disabled=false;const recent36=stream20().filter(x=>channels20.includes(x.kind)).slice(-2).map(x=>({kind:x.kind,name:x.nick||nick(x.src),text:x.text,peer:x.kind==='group'?x.room:x.kind==='dm'?(x.src===s.me?x.dst:x.src):''}));
  paint36(peek36,recent36);
  if(cityMail37){cityMail37=false;open9('inbox')}else if(cityChat35){waiting46.hidden=true;cityChat35=false;const row=city36._selected||city36._row;city36._selected=null;open9(row?.kind||'world',row?.peer||'')}
  const fresh=s.mail.filter(x=>x.dst===s.me&&x.id>s.seen),count=unread20()+fresh.length+s.players.filter(x=>x.rel==='invite').length;
  radioBtn.textContent='Чат'+(count?' · '+count:'');
  const call=s.feed.filter(x=>x.src!==s.me&&x.kind==='pin'&&['Сбор на осаду','Нужны подкрепления'].includes(x.text)).pop();
  if(call&&call.id>lastCall){lastCall=call.id;if(live.serverTime-call.time<180000)tell(call.text+' · Связь → Метки')}
  const alert=[...fresh].sort((a,b)=>b.id-a.id).find(x=>['incoming','attack_player','siege','intercept'].includes(x.kind));
  if(alert&&alert.id>lastAlert){lastAlert=alert.id;if(srv()-alert.time<90000)window.SND?.play('battle_alarm');tell((alert.kind==='incoming'?'Вражеский выход':'Атака')+' · '+nick(alert.src)+' · '+when(alert.time))}
  if(!harborChat.open&&invited&&s.players.some(p=>p.token===invited||p.port===invited)){const id=s.players.find(p=>p.token===invited||p.port===invited).port;invited=null;open9('people',id)}
  if(!radio.hidden)render9()
 }
 function render9(first=false){
  const s=social();if(!s)return;
  const key=JSON.stringify([tab9,peer9,pin9,s,live.radio20,live.alliance?.tag,live.fleet.status]);
  if(key===stamp9||(!first&&list.contains(document.activeElement)&&['INPUT','SELECT'].includes(document.activeElement.tagName)))return;stamp9=key;
  const old=list.scrollTop,follow=list.scrollHeight-old-list.clientHeight<25;
  list.replaceChildren();const people=[...s.players].sort((a,b)=>b.score-a.score||a.port.localeCompare(b.port)),me=person(s.me);
  const guild=live.alliance?.tag;
  const chat=channels20.includes(tab9),z=extra();
  status9.textContent=tab9==='dm'&&peer9?nick(peer9):people.filter(p=>!p.remote&&p.online).length+' на карте';
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(Object.keys(tabs9)[i]===tab9)));
  function row(title,sub='',icon=''){
   const card=document.createElement('article'),text=document.createElement('div'),h=document.createElement('b');h.textContent=title;text.append(h);
   if(sub){const small=document.createElement('small');small.textContent=sub;text.append(small)}
   card.append(text);if(icon)HarborUI.paint(card,icon);list.append(card);return card
  }
  function profile(p){
   const c=row((p.online?'● ':'○ ')+(p.tag?'['+p.tag+'] ':'')+p.nick+(p.rel==='me'?' · Вы':''),'Зал '+p.hall+' · глава '+p.chapter+' · '+p.score+' очк. · атак '+p.battles+' · побед '+p.wins+' · '+(p.online?'на карте':'вне карты'),'action_captain');
   avatar42(c,p);line(c.querySelector('div'),(p.remote?'Другой мир · ':'')+(p.style20?.[2]||'')+' '+honours20(p)+(p.last20&&!p.online?' · был '+when(p.last20):''));
   if(p.rel!=='me'&&p.token)button(c,p.blocked20?'Разблокировать':'Блокировать',()=>tx20(p.blocked20?'unblock':'block','',p.token));
   if(p.blocked20)return;
   if(!p.remote)button(c,'К городу',()=>jump9(p.port));
   if(p.rel==='me')return;
   if(!p.remote&&p.rel==='friend'&&live.chapter>=6)button(c,'Переехать ближе',()=>near34(p.port));
   if(!p.remote&&p.rel==='friend'&&p.tag&&p.tag===live.alliance?.tag)button(c,'Позвать на помощь',()=>send9('pin',live.fleet.home,'Нужны подкрепления'));
   if(p.token)button(c,'Написать',()=>open9('dm',p.port),'primary');
   if(!p.rel)button(c,'В друзья',()=>send9('friend',p.port));
   if(p.rel==='invite')button(c,'Принять',()=>send9('accept',p.port),'primary');
   if(p.rel)button(c,({sent:'Отозвать',invite:'Отклонить',friend:'Убрать из друзей'})[p.rel],()=>send9('remove',p.port));
   if(!p.remote&&guild&&p.tag&&guild!==p.tag&&live.chapter>=6)button(c,'Разведка',()=>send9('scout',p.port));
   if(s.intel?.port===p.port)row('Разведка · '+when(s.intel.time),intel13(s.intel),'action_scout')
  }
  form9.hidden=true;tray20.hidden=true;
  if(['profile','inbox','moderate'].includes(tab9)||tab9==='group'&&!peer9)private20(row,me,z);
  else if(tab9==='coal'&&!z.coal)row('Сначала создайте коалицию в KvK');
  else if(tab9==='people'||tab9==='friends'||tab9==='dm'&&!peer9){
   if(tab9==='friends'){
    const c=row('Пригласить друга','Ссылка на 7 дней. Другу нужно пройти 3 главы и нажать «Мир». Существующий город между мирами не переносится.');
    button(c,'Скопировать ссылку',async()=>{
     const url=new URL(location.pathname,location.origin);url.searchParams.set('server','1');try{const j=await window.friend34(null);if(!j.ticket)throw Error();url.searchParams.set('crew34',j.ticket)}
     catch{return tell('Не удалось создать приглашение. Проверьте связь.')}
     try{await navigator.clipboard.writeText(url.href);tell('Ссылка скопирована')}catch{const i=document.createElement('input');i.readOnly=true;i.value=url.href;c.append(i);i.select()}
    })
   }
   const visible=people.filter(p=>tab9==='people'?(!peer9||p.port===peer9):tab9==='dm'?p.rel==='friend'||s.feed.some(x=>x.kind==='dm'&&(x.src===p.port||x.dst===p.port)&&p.rel!=='me'):p.rel&&p.rel!=='me');
   if(peer9)button(list,'Все игроки',()=>open9('people'));
   if(!visible.length)button(row('Добавьте друзей через список игроков'),'Игроки',()=>open9('people'));
   if(tab9==='friends'||tab9==='people'&&!peer9){
    const input=document.createElement('input');input.placeholder='Поиск по имени или альянсу';input.value=search20;list.append(input);
    input.oninput=()=>{search20=input.value;for(const el of list.querySelectorAll('[data-filter20]'))el.hidden=!el.dataset.filter20.includes(search20.toLowerCase())};
    for(const p of visible.sort((a,b)=>Number(b.online)-Number(a.online))){const idx=list.children.length;profile(p);for(const el of [...list.children].slice(idx)){el.dataset.filter20=(p.nick+' '+(p.tag||'')).toLowerCase();el.hidden=!el.dataset.filter20.includes(search20.toLowerCase())}}
    input.oninput()
   }else for(const p of visible)profile(p)
  }else if((tab9==='guild'||tab9==='pin')&&!guild){
   button(row('Сначала вступите в альянс'),'Альянсы',()=>{enterMenu49();$('atlasAllianceBtn').click()})
  }else if(chat||tab9==='pin'){
   if(tab9==='dm')button(list,'‹ К беседам',()=>open9('dm'));
   if(tab9==='pin')row(pin9?'Метка · '+where9(pin9):'Выберите точку на карте и нажмите «Метка альянса»');
   form9.hidden=tab9==='pin'?!pin9:tab9==='dm'&&(!person(peer9)?.token||person(peer9)?.blocked20);
   if(tab9==='dm'&&person(peer9)?.rel!=='friend')row('До ответа можно отправить одно сообщение в сутки.');
   entry.placeholder=tab9==='pin'?'Название метки':'Сообщение · '+(tab9==='dm'?nick(peer9):tabs9[tab9][0]);
   if(tab9==='group'){
    const g=z.rooms.find(r=>r.id===peer9);
    button(list,'‹ Все группы',()=>open9('group'));
    if(!g){form9.hidden=true;return}
    const c=row(g.name,g.members.map(nick).join(' · '));
    if(g.owner)for(const p of people.filter(p=>p.rel==='friend'&&!g.members.includes(p.port)))button(c,'Добавить '+p.nick,()=>tx20('add',g.id,p.token));
    button(c,g.owner?'Закрыть группу':'Выйти',async()=>{if(g.owner&&!confirm('Закрыть группу для всех участников?'))return;if((await tx20('leave',g.id))?.ok)open9('group')})
   }
   composer20();
   const items=stream20().filter(x=>scope20(x)===here20());
   if(!items.length&&chat)row('Сообщений пока нет');
   for(const x of items){
    const author=x.nick||nick(x.src),p=person(x.src)||s.players.find(q=>x.token&&q.token===x.token);
    const c=row(x.text,(x.title27?'«'+titles27[x.title27]+'» ':'')+author+(x.kind==='global'?' · мир '+x.world.slice(-2):'')+' · '+when(x.time)+(x.loc?' · '+where9(x.loc):''));
    if(p)avatar42(c,p);
    if(stickers20.includes(x.text)){HarborUI.paint(c,stampArt20[stickers20.indexOf(x.text)]);c.classList.add('sticker20')}
    if(x.report)line(c.querySelector('div'),'⚔ '+when(x.report.time)+' · урон '+(x.report.damage||0)+' · потери '+(x.report.lost||0));
    if(x.src===s.me)c.classList.add('s9mine');
    else{
     if(x.text.includes('@'+me.nick))c.classList.add('mention20');
     button(c,'@',()=>{entry.value+='@'+author+' ';entry.focus()});
     choice20(c,'Ещё',[['flag','Пожаловаться'],['block','Блокировать'],...(p?[['person','Профиль']]:[])],op=>{
      if(op==='person')visit42(p);
      else if(op==='flag')tx20('flag',x.id,'','Нарушение правил чата');
      else tx20('block','',x.token||p?.token)
     })
    }
    if(x.loc){button(c,'На карте',()=>jump9(x.loc));
     if(x.kind==='pin'){
      if(['Сбор на осаду','Нужны подкрепления'].includes(x.text)&&x.loc!==live.fleet.node&&live.fleet.status==='idle')button(c,'Отправиться',async()=>{if((await command('move',{node:x.loc}))?.ok)hide9()});
      if(x.src===s.me||['leader','officer'].includes(live.alliance?.role))button(c,'Снять',()=>send9('unpin','',String(x.id)))
     }
    }
   }
  }else if(tab9==='rank'){
   const sums=new Map();
   for(const p of people)if(p.tag)sums.set(p.tag,(sums.get(p.tag)||0)+p.score);
   row('Альянсы · сумма очков участников');
   [...sums].sort((a,b)=>b[1]-a[1]).forEach(([tag,n],i)=>row((i+1)+'. '+tag+' · '+n,'','action_alliance'));
   row('Игроки · рейтинг развития','100 за уровень зала, 10 за главу, 25 за каждый уровень армий');
   people.forEach((p,i)=>button(row((i+1)+'. '+p.nick+' · '+p.score),'Профиль',()=>open9('people',p.port)))
  }else if(tab9==='wars'){
   if(!s.wars.length)row('В истории альянса пока нет войн');
   for(const w of s.wars)row(w.team+'   '+w.sa+' — '+w.sb+'   '+w.foe,when(w.begins)+' · '+(w.status==='active'?'идёт до ':'завершена ')+when(w.ends),'stat_attack');
   button(list,'Управление войнами',()=>{enterMenu49();openStage('wars')})
  }else{
   if(!s.mail.length)row('Донесений пока нет');
   if(s.mail.some(x=>x.dst===s.me&&x.id>s.seen))button(list,'Прочитать все',()=>send9('read'));
   for(const x of s.mail){
    const d=x.detail,kind=({spoils:'Доля добычи',aid:'Подкрепление',incoming:'Выход к городу',siege:'Осада',intercept:'Перехват',attack_player:'Бой армий',attack:'Бой на острове',scout:'Разведка'})[x.kind];
    const c=row((x.dst===s.me&&x.id>s.seen?'● ':'')+kind+' · '+nick(x.src)+(x.dst?' → '+nick(x.dst):''),when(x.time)+' · '+where9(x.loc)+(d.arrival?' · прибытие '+when(d.arrival):'')+(d.damage!=null?' · армия №'+d.fleet+' · залпов '+d.rounds+' · нанесено '+d.damage+' · потеряно HP '+d.lost+' · осталось HP '+d.left+' / '+d.enemyLeft+(d.guards!=null?' · союзники атаки '+d.support+' / обороны '+d.guards:''):''),'action_mail');
    if(x.kind==='spoils')line(c,'Начислено '+d.wood+' дерева и '+d.metal+' металла. Излишек выдаётся при освобождении склада.');
    if(x.kind==='siege')line(c,'Пушки '+(d.guns||0)+' · башня '+(d.tower||0)+' · комендант '+(d.chief||'нет'));
    if(d.loot)line(c,'Прорыв · общая добыча '+d.loot.wood+' дерева и '+d.loot.metal+' металла · участников '+d.loot.shares+' · защита на час');
    button(c,'К месту',()=>jump9(x.loc));
    if(x.src===s.me&&['attack','attack_player','intercept','siege'].includes(x.kind))button(c,'Поделиться',()=>{open9(guild?'guild':'world');attach20={ref:x.id};composer20()})
   }
  }
  list.scrollTop=chat&&(first||follow)?list.scrollHeight:first?0:old
 }
 function applyLive(j){if(!j?.fleet||live&&j.serverTime<live.serverTime)return;live=j;
  if(harborChat.open){
   clock0=j.serverTime;clockLocal=performance.now();chosenFleet=j.fleet.no||1;
   waiting46.hidden=true;panels47.hidden=false;retryState46();update9();alliancePanel();stagePanel();return
  }
  window.mapHeader38?.(j);refresh34(j);window.Sky28?.ward(accountId,j.defense);RealmArt.save(accountId,j.realm?.id);sync10(j);update9();window.KVSeason?.update(j);chosenFleet=j.fleet.no||1;clock0=j.serverTime;clockLocal=performance.now();$('atlasStatus').textContent=(j.sky?weather15[j.sky.weather]:'Экспедиции')+' · '+(j.alliance?'['+j.alliance.tag+'] '+j.alliance.name:'Без альянса');updateBar();if(selected&&nodes.has(selected))select(selected);alliancePanel();stagePanel();drawSoon()}
 function pendingMapKey(){return accountId?'kv-map-pending:'+accountId:null}
 function savePending(p){const key=pendingMapKey();if(!key)return;try{p?sessionStorage.setItem(key,JSON.stringify(p)):sessionStorage.removeItem(key)}catch{}}
 function loadPending(){const key=pendingMapKey();if(!key)return null;try{const p=JSON.parse(sessionStorage.getItem(key)||'null');return p?.op==='map_action'&&typeof p.id==='string'&&typeof p.action==='string'&&p.args&&typeof p.args==='object'?p:null}catch{return null}}
 function pollDelay(){
  const online=live?.social?.players?.filter(p=>!p.remote&&p.online).length||1;
  // Leave time for writes while a world serializes fleet transactions.
  const floor=Math.min(7500,online*160);
  return Math.max(floor,basePoll34())+Math.random()*240
 }
 function basePoll34(){if(wings?.shown()||live?.capture?.length||live?.fleet.status==='combat'||live?.others?.some(o=>o.status==='travel'))return 1000;if(live?.fleet.status==='travel'||live?.fleet.status==='capture')return 1800;if(live?.vision&&live?.alliance&&live.chapter>=6)return 2400;if(!radio.hidden)return 3000;const f=live?.fleet;const arena=live?.stage5?.arena;return arena?.match&&!arena.match.finished||arena?.queued||f&&f.status!=='idle'||!$('atlasStage4').hidden||!$('atlasAlliance').hidden?3000:9000}
 async function tick(force=false){
  if(!active||!snapshot||loading||tickBusy||commandBusy||document.hidden||navigator.onLine===false||(!force&&Date.now()<nextPoll))return;
  tickBusy=true;const gen=turn,slot=chosenFleet;
  try{
   const j=await request(slot===1?{op:'map_tick'}:{op:'map_tick',fleet:String(slot)});
   if(active&&gen===turn&&slot===chosenFleet){
    if(j.ok||j.code==='FLEET_MISSING'&&j.live){applyLive(j.live);pollFailures=0;nextPoll=Date.now()+pollDelay();if(pending&&force)tell('Есть неподтверждённая команда. Нажмите «Повторить».')}
    else if(j.code==='RATE_LIMIT'){nextPoll=Date.now()+12000}
    else{nextPoll=Date.now()+10000;$('atlasStatus').textContent=msgCodes[j.code]||'Сервер экспедиций недоступен'}
   }
  }catch(e){if(active&&gen===turn){pollFailures=Math.min(5,pollFailures+1);nextPoll=Date.now()+Math.min(60000,3000*2**pollFailures);$('atlasStatus').textContent='Связь прервана. Сервер сохранит армия.'}}
  finally{if(gen===turn){tickBusy=false;if(!live)failure46()}}
 }
 async function command(action,args={}){
  if(!active||commandBusy||!live)return;
  if(navigator.onLine===false){tell('Нет сети. Команда не отправлена.');return}
  if(!pending){pending={op:'map_action',id:'map-'+crypto.randomUUID(),action,args:chosenFleet===1?args:{...args,fleet:String(chosenFleet)}};savePending(pending)}else if(action!==pending.action||args!==pending.args)return tell('Сначала повторите запрос');
  commandBusy=true;const gen=turn;updateBar();if(selected)select(selected);stagePanel(true);
  try{const j=await request(pending);if(!active||gen!==turn)return;if(j.code==='RATE_LIMIT'){tell('Слишком частые запросы. Повторите через 10 секунд.');return;}const confirmed=pending;pending=null;savePending(null);nextPoll=Date.now()+pollDelay();applyLive(j.live);window.dispatchEvent(new CustomEvent('sky-command29',{detail:{action:confirmed.action,args:confirmed.args,result:j}}));tell((msgCodes[j.code]|| (j.ok?'Готово':'Команда отклонена'))+(j.targets18?' · целей '+j.targets18:'')+(j.flank18?' · охват +25%':'')+(Number.isFinite(j.damage)?' · урон '+j.damage+' · потери HP '+j.lost:'')+(j.duration?' · '+Math.ceil(j.duration/1000)+' с':''));alliancePanel(true);stagePanel(true);return j}
  catch(e){if(active&&gen===turn)tell('Ответ потерян. Повторите тот же запрос без двойного действия.')}
  finally{if(active&&gen===turn){commandBusy=false;updateBar();if(selected)select(selected);alliancePanel(true);stagePanel(true);drawSoon()}}
 }
 function close(){detach46();clearInterval(timer44);seq44++;rows44=[];next44=0;warButton44.querySelector('span').textContent='Бой';guest42.close();$('atlasInfo').classList.remove('city43');window.mapHeader38?.();paint36(peek36,[]);panel34.close();samples34.clear();board10.close();choosing=false;reset9();wings?.close();canvas.width=canvas.height=1;active=false;turn++;loading=false;tickBusy=false;commandBusy=false;clearInterval(poll);clearInterval(anim);clearTimeout(messageTimer);el.hidden=true;snapshot=null;live=null;pending=null;selected=null;nodes.clear();cities.clear();pointers.clear();$('atlasFleetBar').hidden=true;$('atlasMessage').hidden=true;$('atlasAlliance').hidden=true;$('atlasStage4').hidden=true;if(frame){cancelAnimationFrame(frame);frame=0}}
 async function refresh(initial=false){
  if(!active||loading||commandBusy)return;loading=true;const current=++turn;tickBusy=false;$('atlasReload').disabled=true;$('atlasStatus').textContent='Получаем карту с сервера…';
  try{const j=await request({op:'map'});if(!active||current!==turn)return;
   if(!j.ok){$('atlasStatus').textContent=({MAP_LOCKED:'Карта откроется после 3-й главы.',WORLD_FULL:'В стартовой области нет свободных участков.',RATE_LIMIT:'Подождите несколько секунд и обновите карту.',NO_PORT:'Сначала создайте порт.'})[j.code]||'Карта пока недоступна.';return}
   if(!Array.isArray(j.nodes)||!Array.isArray(j.regions)||!Array.isArray(j.edges)||!Array.isArray(j.cities))throw Error('snapshot');
   snapshot=j;nodes=new Map(j.nodes.map(n=>[n.id,n]));cities=new Map(j.cities.map(c=>[c.node,c]));
   $('atlasTitle').textContent=j.name+' · мир '+j.world.split('_').pop();$('atlasStatus').textContent='Подключаем экспедиционный армия…';$('atlasHome').disabled=!nodes.has(j.home);$('atlasOverview').disabled=false;
   if(initial&&!harborChat.open){goHome();$('atlasInfo').hidden=true;selected=null;
    const target=destination49;destination49=null;
    if(target&&target.uid===accountId){
     if(target.id)jump9(target.id);
     else if(target.pos){view={x:target.pos.x,z:target.pos.z,s:Math.max(minScale(),.42)};clamp()}
    }
   }else if(selected&&nodes.has(selected))select(selected);drawSoon();
  }catch(e){if(active&&current===turn)$('atlasStatus').textContent='Нет связи с сервером карты. Нажмите «Обновить».'}
  finally{if(active&&current===turn){loading=false;$('atlasReload').disabled=false;if(!snapshot)failure46();tick(true)}}
 }
 function open(fetchSnapshot,back,researchScope=null,uid=null){
  if(harborChat.open)close();
  const cityScope=researchScope;const medals41=researchScope==='stage-medals41';if(medals41)researchScope='stage-journal';cityMail37=researchScope==='mail37';if(cityMail37)researchScope=null;cityChat35=researchScope==='chat35';if(cityChat35)researchScope=null;book27=null;loading27=attempt27=false;section27=medals41?'medal':'story';page27=0;tab25=0;filter25='all';bids25={};note25=tag25='';smith24='';slot24=0;mode23='fort';focus23=news23='';draft23={};tab22=0;boards22=null;notice22='';pick21=notice21=dest21='';show21=false;cat21='Всё';preview19=0;tactical18=false;seen18.clear();region15=0;target14='';date14='';draft14='';mode14='';page14=0;request=fetchSnapshot;onReturn=back;active=true;accountId=uid;load43();nextPoll=0;pollFailures=0;chosenFleet=1;stageSignature='';const stage=typeof researchScope==='string'&&researchScope.startsWith('stage-');allianceView=researchScope==='season'?'season':researchScope==='alliance'?'alliance':'members';$('atlasAlliance').hidden=!researchScope||stage;$('atlasStage4').hidden=!stage;if(stage)stageView=researchScope.slice(6);snapshot=null;live=null;pending=loadPending();if(pending?.args?.fleet)chosenFleet=Number(pending.args.fleet);nodes.clear();cities.clear();filter='all';allianceSignature='';$('atlasFilter').value='all';$('atlasFilter').syncChoice();$('atlasTitle').textContent='Глобальная карта';$('atlasInfo').hidden=true;$('atlasHome').disabled=true;$('atlasOverview').disabled=true;if(cityScope!==null){prepare46(cityScope)}else{el.hidden=false;resize();canvas.focus({preventScroll:true})}if(!harborChat.open){if(stage)stagePanel(true);else if(researchScope)alliancePanel(true)}refresh(true);clearInterval(poll);clearInterval(anim);poll=setInterval(()=>tick(),1000);anim=setInterval(()=>{if(active&&live&&!el.hidden&&!document.hidden){updateBar();if(live.others?.some(o=>o.status==='travel')||['travel','tow','rescued','trade','contract','mission'].includes(live.fleet?.status))drawSoon()}},180)
 }
 function nearest(kind){const p=fleetPos(live?.fleet)||nodes.get(snapshot.home);if(!p)return;let best=null,d=Infinity;for(const n of nodes.values()){if(n.kind!==kind)continue;const x=Math.hypot(n.x-p.x,n.z-p.z);if(x<d){best=n;d=x}}if(best){filter='all';$('atlasFilter').value='all';$('atlasFilter').syncChoice();view={x:best.x,z:best.z,s:Math.max(minScale(),Math.min(.6,Math.min(W,H)/800))};clamp();select(best.id);drawSoon()}}
 function focusFleet(){const f=live?.fleet,p=fleetPos(f);if(!p)return;view={x:p.x,z:p.z,s:Math.max(minScale(),Math.min(.65,Math.min(W,H)/950))};clamp();select(f.node);drawSoon()}
 $('atlasClose').onclick=close;$('atlasHome').onclick=goHome;$('atlasFleet').onclick=focusFleet;$('atlasCommandBtn').onclick=()=>openStage('fleet');$('atlasEventsBtn').onclick=()=>openStage('goals');$('atlasStage4Close').onclick=()=>{if(harborChat.open)return close();$('atlasStage4').hidden=true};$('atlasAllianceBtn').onclick=()=>{$('atlasStage4').hidden=true;page14=0;allianceView='members';$('atlasAlliance').hidden=false;alliancePanel(true);$('atlasAlliance').scrollTop=0};$('atlasAllianceClose').onclick=()=>{if(harborChat.open)return close();$('atlasAlliance').hidden=true};$('atlasReturn').onclick=()=>command('return');$('atlasRetry').onclick=()=>{if(pending)command(pending.action,pending.args)};$('atlasOverview').onclick=overview;$('atlasReload').onclick=()=>refresh(!snapshot);$('atlasPlus').onclick=()=>zoom(1.4);$('atlasMinus').onclick=()=>zoom(1/1.4);$('atlasInfoClose').onclick=()=>{$('atlasInfo').hidden=true;selected=null;drawSoon()};$('atlasInfoHome').onclick=()=>{close();onReturn()};$('atlasFilter').onchange=e=>{filter=e.target.value;drawSoon()};window.addEventListener('resize',window.Mobile30?Mobile30.resize(()=>{if(active)resize()}):()=>{if(active)resize()});document.addEventListener('keydown',e=>{if(board10.open||panel34.open||guest42.open||harborChat.open)return;if(active&&e.key==='Escape'){if(!radio.hidden)return hide9();if(!$('atlasStage4').hidden)$('atlasStage4').hidden=true;else if(!$('atlasAlliance').hidden)$('atlasAlliance').hidden=true;else close()}});
 document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden){nextPoll=0;tick(true)}});window.addEventListener('online',()=>{if(active){nextPoll=0;pollFailures=0;if(!snapshot)refresh(true);else tick(true)}});
 const wings=window.Wings?.setup({root:el,get:()=>live,send:command,srv,sprite:shipSprite,node:id=>nodes.get(id),busy:busyStage,tell});
 $('atlasWing').onclick=()=>wings?.open();
 msgCodes.WING_OK='Армия готова';
 // Stage 34. Shortcuts use the existing command handlers and server guardrails.
 const panel34=document.createElement('dialog'), dock34=document.createElement('nav');
 panel34.id='orders34';panel34.setAttribute('aria-label','Команды карты');document.body.append(panel34);
 dock34.id='dock34';dock34.setAttribute('aria-label','Быстрые команды');$('atlasTools').after(dock34);
 panel34.onkeydown=e=>e.stopPropagation();
 panel34.onclick=e=>{if(e.target===panel34)panel34.close()};
 const art34={home:'action_home',fleet:'action_fleet',battle:'stat_attack',alliance:'action_alliance',friends:'action_rally',search:'item_compass',more:'action_settings',mail:'action_mail',beacon:'map_beacon_icon',captain:'action_captain',map:'action_map',chest:'action_bag',journal:'action_quests'};
 function tile34(parent,key,title,fn,hint){
  const b=document.createElement('button');b.type='button';b.className='tile34';b.dataset.icon=key;
  const img=document.createElement('img');img.src='kv/ui/'+art34[key]+'.webp';img.alt='';b.append(img);
  const txt=document.createElement('span');txt.textContent=title;b.append(txt);
  if(hint){const small=document.createElement('small');small.textContent=hint;txt.append(small)}
  b.onclick=()=>{if(panel34.open)panel34.close();fn()};parent.append(b);return b
 }
 function sheet34(title,desc){
  panel34.replaceChildren();const content=document.createElement('section');panel34.append(content);
  const close=document.createElement('button');close.textContent='×';close.ariaLabel='Закрыть';close.onclick=()=>panel34.close();content.append(close);
  const h=document.createElement('h2');h.textContent=title;content.append(h);
  const sub=document.createElement('p');sub.textContent=desc;content.append(sub);
  const grid=document.createElement('div');content.append(grid);panel34.showModal();panel34.scrollTop=0;return grid
 }
 function ready34(fn){return ()=>live?fn():tell('Идёт подключение. Если связь пропала, откройте «Ещё» → «Обновить».')}
 function front34(tab){choosing=false;frontMode=tab;openFront()}
 function search34(){
  if(choosing){openFront();tell('Выбор точки отменён');return}
  const g=sheet34('Найти на карте','Выберите цель. Карта покажет ближайший открытый участок или город игрока.');
  tile34(g,'beacon','Закладки',saved43,'Сохранённые города');
  tile34(g,'captain','Игроки',()=>open9('people'),'Ник или альянс');
  tile34(g,'friends','Мои друзья',()=>open9('friends'),'Статус и приглашения');
  for(const [key,label,test] of [['beacon','Маяки',n=>live.beacons?.some(x=>x.node===n.id)||isBeacon(n)],['alliance','Территории',n=>live.claims?.some(x=>x.node===n.id)],['battle','Разбойники',n=>n.kind==='pirate_base'],['chest','Ресурсы',n=>n.kind==='resource']]){
   const p=fleetPos(live.fleet),dist=n=>Math.hypot(n.x-p.x,n.z-p.z);
   const choices=snapshot.nodes.filter(n=>test(n)&&!hidden15(n)).sort((a,b)=>dist(a)-dist(b));
   tile34(g,key,label,()=>choices.length?jump9(choices[0].id):tell('Пока нет открытых целей'),choices[0]?.name||'Нет доступных целей')
  }
  tile34(g,'map','Весь мир',overview,'Обзор архипелагов');
  tile34(g,'search','Слои карты',()=>$('atlasFilter').parentElement.nextElementSibling.click(),'Фильтр объектов')
 }
 const error44={TEAM:'Вступите в альянс',CHAPTER:'Требуется глава 6',DOME:'Участник или цель под защитой купола',WAR:'Нужна активная война с альянсом цели',FLEET:'Армия занят или сменил позицию',NO_ROUTE:'Нет доступного маршрута',MOVED:'Город переместился',EXISTS:'Сбор уже идёт',FEW:'Не набралось двух участников',EXPIRED:'Время сбора вышло',LEADER:'Командир отменил сбор',BUSY:'Вы уже участвуете в сборе',PORT_SAFE:'Город под защитой',RATE_LIMIT:'Слишком много команд'};
 let rows44=[],target44='',slot44=1,delay44=180,seq44=0,next44=0,timer44,working44=false,info44='',offset44=0;
 const showing44=()=>panel34.open&&panel34.querySelector('.siege44');
 function clocks44(){
  for(const el of panel34.querySelectorAll('[data-until44]')){
   const t=Math.max(0,Math.ceil((Number(el.dataset.until44)-performance.now()-offset44)/1000));
   el.textContent=t?Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):'Проверяем выход…'
  }
 }
 async function list44(force=false){
  if(!active||document.hidden||!live||working44||(!force&&Date.now()<next44))return;
  next44=Date.now()+(showing44()?4000:12000);
  const seq=++seq44;
  try{
   const data=await window.raid44({op:'list'});
   if(!active||seq!==seq44||!data.rows)return;
   offset44=data.now-performance.now();
   const changes=JSON.stringify(rows44)!==JSON.stringify(data.rows);
   for(const r of data.rows){
    const prev=rows44.find(x=>x.id===r.id);
    if(!prev&&r.status==='forming'&&!r.leader)tell('Сбор на '+r.city+' · Бой → Сбор армий');
    if(prev?.status==='forming'&&r.status!=='forming'&&r.members?.some(x=>x.mine)){
     tell(r.status==='sent'?'Армия выступила · '+r.city:'Сбор отменён · '+(error44[r.reason]||'Проверьте армия'));tick(true)
    }
   }
   rows44=data.rows;
   const n=rows44.filter(r=>r.status==='forming').length;
   warButton44.querySelector('span').textContent=n?'Бой · '+n:'Бой';
   if(showing44()&&(force||changes))draw44()
  }catch{if(seq===seq44&&showing44()){info44='Нет связи. Повторяем запрос…';draw44()}}
 }
 async function do44(op,id){
  if(working44)return;
  if(op!=='leave'&&!(live.fleets||[live.fleet]).some(f=>f.no===slot44&&f.status==='idle'&&f.hp>0)){info44='Выберите свободный исправный армия';draw44();return}
  if(op==='leave'&&!confirm('Подтвердить выход? Если вы командир, сбор будет отменён для всех.'))return;
  const user=accountId;working44=true;seq44++;info44='Отправляем команду…';draw44();
  try{
   const j=await window.raid44({op,target:target44,rid44:id||null,slot44,seconds44:delay44});
   if(!active||accountId!==user)return;
   info44=j.ok?({create:'Сбор объявлен альянсу',join:'Армия включён в сбор',leave:'Участие завершено'})[op]:error44[j.error]||'Команда отклонена';
   if(j.ok)target44=''
  }catch{info44='Ответ потерян. Сверьте список участников.'}
  finally{working44=false;if(active&&accountId===user){if(showing44())draw44();list44(true)}}
 }
 function draw44(){
  const g=showing44();if(!g)return;
  g.replaceChildren();
  const make=(p,t,label='')=>{const e=document.createElement(t);e.textContent=label;p.append(e);return e};
  const btn=(p,label,fn,on=false)=>{const b=make(p,'button',label);b.disabled=working44;b.onclick=fn;b.setAttribute('aria-pressed',String(on));return b};
  const activeRows=rows44.filter(r=>r.status==='forming'),mine=activeRows.some(r=>r.members?.some(x=>x.mine));
  if(info44)make(g,'output',info44);
  if(!mine){
   const bar=make(g,'div');
   for(const f of live.fleets||[live.fleet])btn(bar,'Армия '+f.no+' · '+f.hp+' HP'+(f.status==='idle'?'':' · занят'),()=>{slot44=f.no;draw44()},slot44===f.no);
   if(target44&&!activeRows.some(r=>r.node===target44)){
    const c=make(g,'article');make(c,'strong','Осада · '+nick(target44));
    const t=make(c,'div');
    for(const min of [1,3,5,10,30])btn(t,min+' мин',()=>{delay44=min*60;draw44()},delay44===min*60);
    btn(c,'Объявить сбор',()=>do44('create'),true)
   }
  }
  if(!target44&&!activeRows.length)make(g,'p','Нет активных сборов. Выберите город противника на карте и нажмите «Сбор армий».');
  for(const r of [...activeRows,...rows44.filter(r=>r.status!=='forming').slice(-3).reverse()]){
   const c=make(g,'article'),members=r.members||[],joined=members.some(x=>x.mine);
   make(c,'strong',r.city+' · '+members.length+' арм.');
   if(r.status==='forming')make(c,'b').dataset.until44=r.deadline;
   else make(c,'b',r.status==='sent'?'Выступили':'Отмена · '+(error44[r.reason]||'Цель или маршрут недоступны'));
   make(c,'p',members.map(x=>(x.chief?'★ ':'')+x.name+' · №'+x.slot+(x.mine?' (вы)':'')).join('  /  '));
   if(r.status==='forming'){
    if(joined)btn(c,r.leader?'Отменить сбор':'Выйти',()=>do44('leave',r.id));
    else if(!mine)btn(c,'Присоединиться · №'+slot44,()=>do44('join',r.id),true)
   }
   btn(c,'На карте',()=>{panel34.close();jump9(r.node)})
  }
  btn(g,'Обновить',()=>list44(true));btn(g,'Совместные походы',()=>{panel34.close();openStage('rallies')});clocks44()
 }
 function show44(node=''){
  target44=node;slot44=live.fleet.no||1;delay44=180;info44='';
  const g=sheet34('Сбор армий','От двух игроков. Выход автоматический, время прибытия зависит от маршрута. Другой выход снимает армия со сбора. Для залпа откройте осаду у цели.');
  g.className='siege44';draw44();list44(true);
  clearInterval(timer44);timer44=setInterval(()=>{if(!showing44()){clearInterval(timer44);return}clocks44();list44()},500)
 }

 function war34(){
  const g=sheet34('Совместный бой',live.chapter<6?'Для войны нужна глава 6. Пока можно собирать армия и искать союзников.':!live.alliance?'Вступите в альянс, чтобы захватывать территории и участвовать в осадах.':'Захват длится 3 минуты. Для осады нужна активная война. Подведите армии к одному городу.');
  tile34(g,'battle','В бой',()=>$('atlasWing').click(),'Флагман и эскорт');
  tile34(g,'beacon','Захват',()=>front34('lands'),'Точки и таймеры');
  tile34(g,'friends','Сбор армий',()=>show44(),'Осады и рейды');
  tile34(g,'alliance','Войны',()=>openStage('wars'),'Вызовы альянсов');
  tile34(g,'home','Оборона',()=>openStage('defense'),'Гарнизон и помощь');
  tile34(g,'map','Метки союзников',()=>open9('pin'),'К месту сбора');
  tile34(g,'fleet','Перехват',()=>front34('air'),'Цели в зоне видимости');
  tile34(g,'mail','Донесения',()=>open9('mail'),'Урон, потери и добыча')
 }
 function more34(){
  const g=sheet34('Навигация',live?'Видимые армии · '+(live.others?.length||0)+'   •   '+(live.alliance?.name||'Без альянса'):'Подключение к карте');
  tile34(g,'map','Обновить',()=>refresh(!snapshot),'Запросить карту');
  tile34(g,'journal','Задания',ready34(()=>openStage('journal')),'Журнал походов');
  tile34(g,'chest','События',ready34(()=>openStage('events')),'Турниры и награды');
  tile34(g,'captain','Полководцы',ready34(()=>openStage('captains')),'Назначение и таланты');
  tile34(g,'home','Переезд',ready34(()=>front34('city')),'Свободные участки');
  tile34(g,'beacon','Территории',ready34(()=>front34('lands')),'Владения и рубежи');
  tile34(g,'fleet','Штаб армии',ready34(()=>openStage('fleet')),'Все разделы');
  tile34(g,'mail','Донесения',ready34(()=>open9('mail')),'История боёв')
 }
 const friendBtn34=tile34(dock34,'friends','Друзья',ready34(()=>open9('friends')));
 tile34(dock34,'alliance','Альянс',ready34(()=>$('atlasAllianceBtn').click()));
 const warButton44=tile34(dock34,'battle','Бой',ready34(war34));
 tile34(dock34,'more','Ещё',more34);
 const side34=document.createElement('nav');side34.id='side34';dock34.after(side34);
 tile34(side34,'home','Город',ready34(()=>goHome()));
 tile34(side34,'fleet','Армия',ready34(focusFleet));
 tile34(side34,'search','Поиск',ready34(search34));
 const samples34=new Map();
 function refresh34(j){if(j.alliance||rows44.length)list44();
  const now=performance.now(),next=new Map();
  for(const f of j.others||[]){
   if(!f.position)continue;
   const id=f.home+'/'+f.no,old=samples34.get(id);
   next.set(id,{to:f.position,from:old&&f.status==='travel'?old.to:f.position,at:now})
  }
  samples34.clear();for(const [id,s] of next)samples34.set(id,s);
  friendBtn34.querySelector('span').textContent='Друзья · '+(j.social?.players||[]).filter(p=>p.rel==='friend'&&p.online&&!p.blocked20).length;
 }
 function position34(f){
  const m=samples34.get(f.home+'/'+f.no);if(!m)return f.position;
  const k=Math.min(1,(performance.now()-m.at)/950);
  return {x:m.from.x+(m.to.x-m.from.x)*k,z:m.from.z+(m.to.z-m.from.z)*k}
 }
 function near34(port){
  const n=nodes.get(port);if(!n)return tell('Регион пока закрыт');
  const dist=x=>Math.hypot(x.x-n.x,x.z-n.z);
  const slot=(live.vision?.slots||[]).map(id=>nodes.get(id)).filter(x=>x&&!cities.has(x.id)).sort((a,b)=>dist(a)-dist(b))[0];
  if(!slot)return tell('Свободных участков вашей школы пока нет');
  jump9(slot.id);tell('Ближайший доступный участок · '+Math.round(dist(slot))+' ед. до друга. Перенос нужно подтвердить.')
 }
 const peek36=document.createElement('button'),city36=$('cityChat35');
 peek36.id='peek36';peek36.type='button';$('atlasFleetBar').before(peek36);
 function paint36(btn,rows){
  const key=JSON.stringify(rows);if(btn._key===key)return;
  btn._key=key;if(!rows.length)btn._selected=null;btn._row=rows.at(-1);btn.replaceChildren();
  btn.setAttribute('aria-label','Открыть чат · '+(tabs9[btn._row?.kind]?.[0]||'Мир'));
  if(!rows.length){btn.textContent='Чат · Написать сообщение';return}
  for(const r of rows){
   const line=document.createElement('span'),tag=document.createElement('i'),who=document.createElement('b');
   line._row=r;line.className='peekLine36';tag.textContent='['+tabs9[r.kind][0]+'] ';who.textContent=r.name+'  ';
   line.append(tag,who,document.createTextNode(r.text||'Вложение'));btn.append(line)
  }
 }
 paint36(peek36,[]);paint36(city36,[]);
 city36.addEventListener('click',e=>{city36._selected=e.target.closest('.peekLine36')?._row||city36._row},true);
 peek36.onclick=e=>{if(!live)return tell('Подключаем чат…');const row=e.target.closest('.peekLine36')?._row||peek36._row;open9(row?.kind||'world',row?.peer||'')};
 function shortcuts37(parent,city){
  const wrap=document.createElement('div'),row=document.createElement('nav'),arrow=document.createElement('button');
  wrap.className='short37';row.id=city?'portRow37':'mapRow37';row.setAttribute('aria-label','Быстрое меню');
  arrow.type='button';arrow.className='toggle37';arrow.setAttribute('aria-controls',row.id);
  arrow.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M22 5 10 16l12 11" fill="none" stroke="#ffdf85" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/></svg>';
  function show(on){row.hidden=!on;arrow.setAttribute('aria-expanded',String(on));arrow.ariaLabel=on?'Свернуть меню':'Открыть меню'}
  show(false);arrow.onclick=()=>show(row.hidden);
  wrap.append(row,arrow);parent.append(wrap);
  document.addEventListener('pointerdown',e=>{if(!row.hidden&&!wrap.contains(e.target))show(false)},true);
  document.addEventListener('keydown',e=>{if(!row.hidden&&e.key==='Escape'){e.stopPropagation();show(false);arrow.focus()}},true);
  for(const [key,title,scope,run] of [
   ['chest','Инвентарь','stage-bag',()=>bag35.click()],
   ['captain','Полководцы','stage-captains',()=>openStage('captains')],
   ['alliance','Альянс','alliance',()=>$('atlasAllianceBtn').click()],
   ['mail','Почта','mail37',()=>open9('inbox')],
   ['more','Настройки','settings',null]
  ])tile34(row,key,title,()=>{
   show(false);
   if(city||!run)return window.portShortcut37(scope);
   if(!live)return tell('Получаем данные карты…');
   hide9();$('atlasInfo').hidden=true;selected=null;run()
  })
 }
 shortcuts37(el,false);shortcuts37($('hud'),true);
 window.KVAtlas={open,close,medals41:()=>{hide9();section27='medal';page27=0;openStage('journal')}, refresh40:()=>tick(true),preview36:rows=>paint36(city36,rows),invite34:id=>{invited=id}};
})();
