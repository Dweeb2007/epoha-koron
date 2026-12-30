/* M2a: shared atlas, read-only. All content and the assigned home come from an authenticated server snapshot. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const el=$('atlas'), canvas=$('atlasCanvas'), ctx=canvas.getContext('2d');
 let snapshot=null, request=null, turn=0, loading=false, active=false;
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
  if(view.s>.035){ctx.lineWidth=view.s<.08?.65:1;ctx.strokeStyle=view.s<.08?'rgba(235,246,255,.17)':'rgba(235,246,255,.28)';ctx.setLineDash([4,4]);ctx.beginPath();for(const [a,b] of snapshot.edges){const n=nodes.get(a),m=nodes.get(b);if(!n||!m)continue;const [x,y]=screen(n.x,n.z),[xx,yy]=screen(m.x,m.z);if(Math.max(x,xx)<0||Math.min(x,xx)>W||Math.max(y,yy)<0||Math.min(y,yy)>H)continue;ctx.moveTo(x,y);ctx.lineTo(xx,yy)}ctx.stroke();ctx.setLineDash([])}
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
 }
 function select(id){selected=id;const n=nodes.get(id),city=cities.get(id);if(!n)return;const own=id===snapshot.home;$('atlasInfo').hidden=false;$('atlasInfoTitle').textContent=city?city.name:n.name;$('atlasInfoKind').textContent=own?'Ваш город · защищённый участок':city?'Город игрока · защищённый участок':names[n.kind]||'Остров';$('atlasInfoText').textContent=city?'Зал порта: '+city.hall+' · корабль: '+city.tier: n.kind==='city_slot'?'Статический участок архипелага. Виден только публичный профиль ближайших городов.':n.kind==='alliance_site'?'Будущая площадка альянса. Захват и строительство здесь ещё не включены.':'География архипелага. Полёт и взаимодействие на глобальной карте будут доступны после подключения серверных рейсов.';$('atlasInfoCoord').textContent='X '+n.x+' · Z '+n.z;$('atlasInfoHome').hidden=!own;drawSoon()}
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
 function close(){active=false;turn++;loading=false;el.hidden=true;snapshot=null;selected=null;nodes.clear();cities.clear();pointers.clear();if(frame){cancelAnimationFrame(frame);frame=0}}
 async function refresh(initial=false){
  if(!active||loading)return;loading=true;const current=++turn;$('atlasReload').disabled=true;$('atlasStatus').textContent='Получаем карту с сервера…';
  try{const j=await request();if(!active||current!==turn)return;
   if(!j.ok){$('atlasStatus').textContent=({MAP_LOCKED:'Карта откроется после 3-й главы.',WORLD_FULL:'В стартовом архипелаге нет свободных участков.',RATE_LIMIT:'Подождите несколько секунд и обновите карту.',NO_PORT:'Сначала создайте порт.'})[j.code]||'Карта пока недоступна.';return}
   if(!Array.isArray(j.nodes)||!Array.isArray(j.regions)||!Array.isArray(j.edges)||!Array.isArray(j.cities))throw Error('snapshot');
   snapshot=j;nodes=new Map(j.nodes.map(n=>[n.id,n]));cities=new Map(j.cities.map(c=>[c.node,c]));
   $('atlasTitle').textContent=j.name+' · мир '+j.world.split('_').pop();$('atlasStatus').textContent='География и города · этап 2 · рейсы пока на сюжетной карте';$('atlasHome').disabled=!nodes.has(j.home);$('atlasOverview').disabled=false;
   if(initial)goHome();else if(selected&&nodes.has(selected))select(selected);drawSoon();
  }catch(e){if(active&&current===turn)$('atlasStatus').textContent='Нет связи с сервером карты. Нажмите «Обновить».'}
  finally{if(active&&current===turn){loading=false;$('atlasReload').disabled=false}}
 }
 function open(fetchSnapshot,back){
  request=fetchSnapshot;onReturn=back;active=true;snapshot=null;nodes.clear();cities.clear();filter='all';$('atlasFilter').value='all';$('atlasTitle').textContent='Глобальная карта';$('atlasInfo').hidden=true;$('atlasHome').disabled=true;$('atlasOverview').disabled=true;el.hidden=false;resize();canvas.focus({preventScroll:true});refresh(true)
 }
 $('atlasClose').onclick=close;$('atlasHome').onclick=goHome;$('atlasOverview').onclick=overview;$('atlasReload').onclick=()=>refresh(!snapshot);$('atlasPlus').onclick=()=>zoom(1.4);$('atlasMinus').onclick=()=>zoom(1/1.4);$('atlasInfoClose').onclick=()=>{$('atlasInfo').hidden=true;selected=null;drawSoon()};$('atlasInfoHome').onclick=()=>{close();onReturn()};$('atlasFilter').onchange=e=>{filter=e.target.value;drawSoon()};window.addEventListener('resize',()=>{if(active)resize()});document.addEventListener('keydown',e=>{if(active&&e.key==='Escape')close()});
 window.KVAtlas={open,close};
})();
