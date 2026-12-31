// Earth campaign. Layers and native dialogs keep the game mounted on the same account.
;(()=>{
'use strict';
const countries=['США','Бразилия','Франция','Украина','Италия','Египет','Индия','Китай','Австралия'],order=[3,2,0,1,5,6,7,8],
 flags=['🇺🇸','🇧🇷','🇫🇷','🇺🇦','🇮🇹','🇪🇬','🇮🇳','🇨🇳','🇦🇺'],
 status={walk:'В пути',rally:'Сбор',fight:'Бой',back:'Возврат',farm:'Добыча',guard:'Гарнизон',idle:'На позиции'},
 typeName={capital:'Столица',throne:'Мировой престол',fort:'Крепость',beacon:'Дозор',camp:'Варвары',gold:'Золото',timber:'Дерево',grain:'Еда',stone:'Камень',metal:'Металл',point:'Точка на карте'},
 esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),
 fmt=n=>Number(n??0).toLocaleString('ru-RU'),sum=a=>a.reduce((x,y)=>x+y,0),
 time=ms=>new Date(ms).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),
 img=k=>'<img alt="" draggable="false" src="kv/ui/'+k+'.webp">',
 btn=(a,s,style='')=>'<button type="button" data-do="'+a+'" class="'+style+'">'+s+'</button>',
 icon=(a,k,s,extra='')=>btn(a,`<i>${img(k)}</i><b>${s}</b>`,'orb '+extra),
 row=(a,s,sub,art='item_compass')=>btn(a,`${art.startsWith('<svg')?art:img(art)}<span>${s}<small>${sub}</small></span>›`,'erow'),
 art={grain:'item_chest',gold:'item_chest',timber:'resource_wood',stone:'item_hammer',metal:'resource_metal',camp:'stat_attack',capital:'action_home',throne:'action_home',fort:'stat_armor',beacon:'map_beacon_icon'},
 clock=ms=>{const n=Math.max(0,Math.ceil(ms/1000));return (n>=3600?Math.floor(n/3600)+' ч ':'')+Math.floor(n/60)%60+' мин '+n%60+' с'},
 token=s=>String(s||'').trim().match(/(?:^|earth35=)([0-9a-f]{32})(?:$|&)/i)?.[1]||'',
 rawCode=()=>token(location.hash.slice(1))||token(location.search.slice(1));
const css=`
#earth35{width:100%;height:100%;max-height:none;max-width:none;position:fixed;inset:0;margin:0;padding:0;color:#fcf9eb;background:#17364c;border:none;overflow:hidden;font:600 clamp(12px,1.5vw,16px)/1.26 Rubik,system-ui;--trim:#f7d078;--glass:linear-gradient(130deg,#102e40f2,#0b253bd9);--pad:clamp(6px,1vw,14px);--r:calc(var(--pad) + env(safe-area-inset-right));--l:calc(var(--pad) + env(safe-area-inset-left));--t:calc(var(--pad) + env(safe-area-inset-top));--b:calc(var(--pad) + env(safe-area-inset-bottom));--orb:clamp(43px,6.4vw,67px);font-variant-numeric:tabular-nums}
#earth35::backdrop{background:#102e40}
#earth35 *{box-sizing:border-box}
#earth35 [hidden]{display:none!important}
#earth35 canvas{width:100%;height:100%;display:block;touch-action:none;position:absolute;inset:0}
#earth35 button,#earth35 input,#earth35 select{font:inherit;color:inherit;padding:8px 12px;min-height:40px;border-radius:12px;border:1px solid #6793a6;background:linear-gradient(#2b5876,#153752);margin:0;min-width:0;line-height:1.2}
#earth35 input,#earth35 select{font-size:16px;user-select:text;background:#082438;color:#fffdf3;flex:1;width:100%}
#earth35 button:active{filter:brightness(1.25);transform:scale(.98)}
#earth35 button:focus-visible{outline:3px solid #ffe284}
#earth35 .pin{position:absolute;display:flex;gap:6px;align-items:center}
#earth35 button.glass,#earth35 .glass{background:var(--glass);border:1px solid #ebc178bf;box-shadow:0 2px 6px #00203765;text-shadow:0 1px 2px #0007}
#earth35 .eh{top:var(--t);left:var(--l);padding:4px 13px 4px 4px;gap:7px;border-radius:30px 13px 13px 30px;text-align:left;max-width:38%}
#earth35 .eh img{height:var(--orb);width:var(--orb);border-radius:50%;border:2px solid var(--trim);margin:-4px 0 -4px -4px;object-fit:cover;background:linear-gradient(#306984,#092538)}
#earth35 .eh span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#earth35 small{font-size:.84em;color:#c7e1e7;display:block;margin:3px 0 0;font-weight:500}
#earth35 .eh small,#earth35 strong{color:#ffdb82;font-weight:700}
#earth35 .stock{top:var(--t);right:var(--r);padding:4px 10px;justify-content:space-between;gap:10px;border-radius:18px;min-height:36px}
#earth35 .stock span{display:flex;align-items:center;gap:3px}
#earth35 .stock :is(img,svg){width:clamp(20px,3vw,35px);height:clamp(20px,3vw,35px);filter:drop-shadow(0 1px 2px #0006)}
#earth35 .paneTop{top:calc(var(--t) + clamp(41px,3vw + 15px,51px));right:var(--r)}
#earth35 .marchFace47{display:block;width:60px;height:60px;border-radius:9px;background-image:var(--harbor-art);background-size:var(--portrait-size42,cover);background-position:var(--portrait-pos42,center)}
#earth35 .menu{bottom:var(--b);right:var(--r);align-items:flex-end;gap:clamp(4px,.75vw,11px)}
#earth35 .orb{display:flex;align-items:center;flex-direction:column;justify-content:flex-end;padding:0;border:none;background:none;position:relative;font-size:clamp(10px,1.26vw,14px);font-weight:700}
#earth35 .orb i{display:grid;place-items:center;border-radius:50%;background:radial-gradient(ellipse at 45% 22%,#3ec1ca,#10759c 45%,#112e55 92%);width:var(--orb);height:var(--orb);padding:4px;border:2px solid #ffe493;box-shadow:inset 0 0 0 2px #815429,0 2px 4px #031b2ecc,0 0 0 1px #472715}
#earth35 .orb :is(img,svg){display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 1px 2px #001d39)}
#earth35 .orb b{font-weight:600;color:#fff7d7;line-height:1.35em;padding:0 4px;margin-top:-7px;background:#092338c9;border-radius:5px;white-space:nowrap;z-index:1;text-shadow:0 1px 2px #000}
#earth35 .orb.big i{width:calc(var(--orb)*1.24);height:calc(var(--orb)*1.24);background:linear-gradient(#4dc6b5,#125260);border:3px solid #ffdd90}
#earth35 .orb.big b{font-size:1.15em;border:1px solid #e2b568}
#earth35 .orb.dot:after{content:attr(data-n);position:absolute;right:-1px;top:-2px;padding:2px 5px;background:#c22b22;border:1px solid #ffcd82;border-radius:16px;color:white}
#earth35 .paneTop .orb i{width:calc(var(--orb)*.88);height:calc(var(--orb)*.88)}
#earth35 .ord{top:calc(var(--t) + var(--orb) + 12px);left:var(--l);flex-direction:column;align-items:flex-start}
#earth35 .ord .glass{padding:6px 10px;max-width:165px;text-align:left}
#earth35 .zoom{bottom:calc(var(--b) + 1.24*var(--orb) + 20px);right:var(--r);flex-direction:column}
#earth35 .zoom button{font-size:22px;min-height:40px;width:40px;border-radius:50%;padding:0}
#earth35 .feed{bottom:var(--b);left:var(--l);width:min(44vw,410px);text-align:left;padding:7px 10px;border:none;border-left:3px solid #ffcd6d;border-radius:4px 16px 16px 4px;background:linear-gradient(90deg,#052337dd,#0e314494);line-height:1.5;text-shadow:0 1px 2px #071e28;display:block}
#earth35 .feed span{display:block;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
#earth35 .feed em{font-style:normal;color:#81f7da}
#earth35 .sheet{position:absolute;z-index:3;inset:var(--t) var(--r) var(--b) var(--l);display:flex;pointer-events:none;align-items:center;justify-content:center}
#earth35 .sheet.left{justify-content:flex-start}
#earth35 .sheet.right{justify-content:flex-end}
#earth35 .card{pointer-events:auto;display:flex;flex-direction:column;max-height:100%;width:min(410px,100%);background:radial-gradient(ellipse at 0 0,#245069,transparent 70%),#0a2136f7;border:1.5px solid var(--trim);box-shadow:0 8px 32px #0415228c,inset 0 0 0 3px #081c2c;border-radius:21px;padding:12px;gap:9px}
#earth35 .card.wide{width:min(610px,100%)}
#earth35 .hd{display:flex;align-items:center;justify-content:space-between;font-size:1.24em;color:#ffde95;padding-left:5px;gap:8px}
#earth35 .hd button{font-size:21px;padding:0 11px;border-radius:50%}
#earth35 .inner{overflow:auto;min-height:0;overscroll-behavior:contain;display:flex;flex-direction:column;gap:8px;padding:1px 4px 4px;touch-action:pan-y}
#earth35 .inner>*{flex:none}
#earth35 .inner p{margin:2px 0;font-weight:400;line-height:1.4;color:#d4e7ec;overflow-wrap:anywhere}
#earth35 .inner p strong{color:#ffdf9d}
#earth35 .inner .erow{display:flex;text-align:left;align-items:center;gap:10px;background:#12344dda;border-color:#377193;padding:6px 9px}
#earth35 .erow :is(img,svg){width:38px;height:38px;object-fit:contain}
#earth35 .erow span{flex:1;overflow-wrap:anywhere;min-width:0}
#earth35 .line,#earth35 .acts,#earth35 form{display:flex;gap:8px;align-items:center}
#earth35 .acts{justify-content:space-evenly;flex-wrap:wrap;padding:7px 0}
#earth35 .line>*{flex:1}
#earth35 .line{flex-wrap:wrap}
#earth35 .on,#earth35 .primary{background:linear-gradient(#fff0a0,#e1a149);color:#32230d;border-color:#feeac0;font-weight:750;box-shadow:inset 0 -2px #a55f32}
#earth35 .list{display:grid;gap:6px;grid-template-columns:repeat(2,minmax(0,1fr))}
#earth35 .list button{text-align:left;display:flex;align-items:center;gap:6px;padding:7px}
#earth35 .list i{font-style:normal;font-size:1.44em}
#earth35 .on small{color:#724516}
#earth35 .notice{top:46%;left:50%;transform:translate(-50%,-50%);width:max-content;max-width:80%;border-radius:13px;padding:10px 16px;pointer-events:none;z-index:4}
#earth35 .retarget{top:calc(var(--t) + var(--orb) + 10px);left:50%;transform:translateX(-50%);max-width:46vw}
#earth35 .sendlog{display:flex;flex-direction:column;overflow:auto;gap:8px;min-height:75px;max-height:52dvh;flex:1;user-select:text}
#earth35 .sendlog p{padding:6px 9px;background:#17425a;border-radius:5px 13px 13px 5px}
#earth35 .sendlog p.mine{background:#17534e}
#earth35 .msg{font-size:.94em;color:#ffbb9e}
#earth35 .stock span{white-space:nowrap}#earth35 .coords{font-size:.82em;position:absolute;top:var(--t);background:#0b2d3aaa;color:#fffae9;left:50%;transform:translateX(-50%);padding:5px 12px;border-radius:15px;pointer-events:none}
#earth35 .countryChoice>.line{flex:none}
@media(min-width:530px) and (max-height:430px){
 #earth35 .countryChoice .list{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
 #earth35 .countryChoice .list button{padding:5px;gap:4px}
 #earth35 .countryChoice .list i{font-size:1.2em}
 #earth35 .countryChoice .list span{font-size:11px}
 #earth35 .countryChoice .list small{margin-top:1px}
 #earth35 .countryChoice p{font-size:11px;margin:0}
 #earth35 .countryChoice .inner>.line button{padding:4px;min-height:34px}
}
@media(max-width:730px){#earth35 .coords{display:none}#earth35 .stock{gap:6px;padding:3px 7px;font-size:11px}#earth35 .menu{gap:4px}#earth35 .stock :is(img,svg){width:19px;height:19px}}
@media(max-height:430px){#earth35{--orb:40px}#earth35 .zoom{gap:3px}#earth35 .zoom button{min-height:35px;width:36px}#earth35 .card{gap:5px;padding:8px}#earth35 .inner{gap:6px}#earth35 .feed{font-size:11px}}
@media(max-width:540px){#earth35{--orb:40px}#earth35 .feed{bottom:calc(var(--b) + 77px);width:72%;font-size:11px}#earth35 .menu{left:var(--l);justify-content:space-around}#earth35 .eh{max-width:43%;font-size:11px;padding-right:6px}#earth35 .stock{font-size:10px;gap:4px}#earth35 .stock :is(img,svg){width:16px;height:16px}#earth35 .paneTop{top:calc(var(--t) + 42px)}#earth35 .ord{top:calc(var(--t) + 62px)}#earth35 .zoom{bottom:calc(var(--b) + 145px)}#earth35 .retarget{top:31%}}
@media(max-width:950px){#earth35 .coords{display:none}}
@media(max-width:540px){#earth35 .stock{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px 7px;max-width:56%;padding:3px 5px}#earth35 .stock span{font-size:10px}#earth35 .paneTop{top:calc(var(--t) + 49px)}}
`;
const globe=img('action_earth'),grain=img('resource_food'),gold=img('resource_gold'),stone=img('resource_stone'),metal=img('resource_metal');
Object.assign(art,{grain:'resource_food',gold:'resource_gold',stone:'resource_stone',metal:'resource_metal'});
const menuArt42={start:'action_map',invite:'action_rally',code:'action_mail',hq:'action_home',countries:'action_map',layers:'item_compass',team:'action_alliance',chat:'action_mail',logs:'action_quests',armies:'stat_attack',army:'action_captain',quick:'action_quests',error:'action_map',rekey:'item_compass'};
let current;
window.World35={close:()=>current?.(),open:async(rpc,legacy,portrait,scene)=>{
 if(current)return;
 const d=document.createElement('dialog');d.id='earth35';d.setAttribute('aria-label','Земля · Война держав');
 d.innerHTML=`<style>${css}</style><canvas aria-label="Карта мира"></canvas>
 <div class="hud35" hidden>
 ${btn('hq','','glass pin eh')}<div class="coords"></div>${btn('hq','','glass pin stock')}
 <div class="pin paneTop">${icon('battles','stat_attack','Бои')}${icon('countries','item_compass','Атлас')}${icon('layers','action_map','Слои')}</div>
 <div class="pin ord">${icon('quick','action_quests','Приказ')}<div></div></div>
 <div class="pin zoom">${btn('plus','+','glass')}${btn('minus','−','glass')}${btn('home','⌖','glass')}</div>
 ${btn('chat','','pin feed')}
 <div class="pin menu">${icon('armies','stat_attack','Армии')}${icon('commanders','action_captain','Полководцы')}${icon('team','action_alliance','Альянс')}${icon('logs','action_mail','Сводки')}${btn('planet','<i>'+globe+'</i><b>Земля</b>','orb')}${icon('close','action_home','Город','big')}</div>
 ${btn('cancel','Выберите новую цель · Отмена','pin retarget glass')}
 </div><div class="sheet" hidden></div><div role="status" class="pin notice glass" hidden></div>`;
 window.Air36?.unpreview();document.body.append(d);d.showModal();scene?.();
 const el=s=>d.querySelector(s),sheet=el('.sheet'),toast=el('.notice'),hud=el('.hud35'),canvas=el('canvas');
 let latLon='',airTimer=0,airSpan=19000;
 const map=window.Map35(canvas,pick,(x,y,span)=>{if(window.Air36){airSpan=span;latLon=((9000-y)/100).toFixed(2)+'°  '+((x-18000)/100).toFixed(2)+'°';return}el('.coords').textContent=`Сезон ${data?.season||1}  ·  ${((9000-y)/100).toFixed(2)}°  ${((x-18000)/100).toFixed(2)}°`});
 const A=window.Air36,weatherFX=A?.effects(d,el('.hud35'));

 if(A){
  const label=el('.coords');label.classList.add('air36');label.title='Погода и освещение';label.setAttribute('role','button');label.tabIndex=0;
  label.onclick=()=>A.menu(true);label.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')label.click()};
  function paintWeather(){
   if(document.hidden||!d.open||document.getElementById('battle46')?.open)return;
   const s=A.state();map.climate?.(s);weatherFX.draw(performance.now(),s,airSpan>3800?0:airSpan>1500?.35:1);
   const txt='Сезон '+(data?.season||1)+' · '+A.title(s);if(label.textContent!==txt)label.textContent=txt;if(label.title!==latLon)label.title=latLon
  }
  airTimer=setInterval(paintWeather,80)
 }
 let armyPanelState='',data,dead=false,panel='',country=3,code=rawCode(),tick,toastId,job=null,busy=false,last=0,until=0,target=null,redirect=0,layer='all',read=0,failed=false;
 const now=()=>data?data.now+performance.now()-last:0,
 mine=()=>data.marches.filter(m=>m.pid===data.me),
 myRallies=()=>data.marches.filter(m=>m.team===data.self.team&&m.mode==='rally'&&m.id===m.raid),
 lord=id=>data.players.find(p=>p.id===id),site=id=>data.sites.find(s=>s.id===id),march=id=>data.marches.find(m=>m.id===id),
 capital=i=>data.sites.find(s=>s.land===i&&['capital','throne'].includes(s.type)),
 name=o=>esc(o?.nick||o?.name||'Точка на карте'),
 dest=m=>m.field_enemy?{...(march(m.field_enemy)||{x:m.tx,y:m.ty}),name:'Отряд '+name(lord(march(m.field_enemy)?.pid))}:m.battle46?{x:m.tx,y:m.ty,name:'Полевой бой №'+m.battle46}:m.target<0?lord(-m.target):m.target?site(m.target):{x:m.tx,y:m.ty,name:m.mode==='back'?'Домой':'Точка на карте',type:'point'},
 open=i=>{if(!data.self||data.season>=4)return true;const n=2**(data.season-1);return i!==4&&Math.floor(order.indexOf(i)/n)===Math.floor(order.indexOf(data.self.land)/n)},
 focus=(o,s=112)=>{hide();map.focus(o.x,o.y,s)},
 planet=()=>{hide();map.focus(18000,8200,Math.max(19000,37000*Math.min(1,canvas.clientHeight/canvas.clientWidth)))};
 const stop=()=>{if(dead)return;dead=true;current=null;clearInterval(tick);clearTimeout(toastId);clearInterval(airTimer);weatherFX?.remove();window.Battle46?.close();window.Commander47?.close();map.destroy();window.closeMarch35?.();d.close();d.remove();scene?.()};
 current=stop;
 const say=(s,ms=3300)=>{clearTimeout(toastId);toast.textContent=s;toast.hidden=false;toastId=setTimeout(()=>toast.hidden=true,ms)};
 const hide=()=>{panel='';sheet.hidden=true;sheet.replaceChildren()};
 function show(k,title,body,side='',wide=false){
  panel=k;sheet.className='sheet '+side;sheet.hidden=false;
  sheet.innerHTML=`<section class="card ${wide?'wide':''}"><div class="hd"><span>${img(k==='target'?(target?.nick!=null?'action_home':art[target?.type]||'item_compass'):(menuArt42[k]||'item_compass'))}${title}</span>${btn('hide','×')}</div><div class="inner">${body}</div><div class="msg" role="status" hidden></div></section>`;
  el('.hd button').ariaLabel='Закрыть окно';sheet.querySelectorAll('[data-hero47]').forEach(x=>window.Commander47?.paint(x,+x.dataset.hero47));timers()
 }
 const fail=s=>{if(el('.msg')){el('.msg').hidden=false;el('.msg').textContent=s}else say(s)};
 function pretty(e){
  try{let s=JSON.parse(e.message.slice(e.message.indexOf('{')));if(s.code==='P0001')return s.message}catch{}
  return /http 401|no token/.test(e.message)?'Войдите в игру заново.':'Связь с миром потеряна. Обновляем данные…'
 }
 const dropCode=()=>{code='';const u=new URL(location.href);u.searchParams.delete('earth35');if(u.hash.includes('earth35='))u.hash='';history.replaceState(null,'',u)};
 async function sync(p){
  if(dead)return;
  if(job)await job.catch(()=>{});
  if(dead)return;
  const req=job=Promise.resolve().then(()=>rpc(p));
  try{
   const r=await req;if(dead)return;
   if(!r?.sites&&!r?.delta)throw Error('snapshot');
   if(!r.sites){r.sites=data.sites;for(const [id,owner,hp,until_ms]of r.delta){const o=site(id);if(o)Object.assign(o,{owner,hp,until_ms})}}
   if(!r.commanders&&data?.commanders)r.commanders=data.commanders;data=r;A?.remember(r);last=performance.now();failed=false;until=last+(r.marches.length?2200:5200);map.update(r);update();window.Battle46?.update(r);window.Commander47?.update(r);
  }finally{if(job===req)job=null}
 }
 async function act(p,done){
  if(busy)throw Error('Подождите завершения приказа.');
  busy=true;
  try{await sync(p);if(dead)return false;done?.();return true}
  catch(e){const s=pretty(e);until=0;if(document.getElementById('march35')||window.Commander47?.isOpen())throw Error(s);fail(s);return false}
  finally{busy=false}
 }
 function badge(key,n){
  const b=el('[data-do="'+key+'"]');b.classList.toggle('dot',!!n);b.dataset.n=n||''
 }
 function update(){
  const l=data.self;hud.hidden=!l;if(!l)return;
  const avatar=portrait?.()||'kv/cap/nika.webp';
  el('.eh').innerHTML=`<img src="${esc(avatar)}" alt=""><span>${esc(l.nick)}<small>Ур. ${l.level} · ${countries[l.land]}</small></span>`;
  el('.stock').innerHTML=`<span title="Золото">${gold}${fmt(l.gold)}</span><span title="Еда">${grain}${fmt(l.grain)}</span><span title="Камень">${stone}${fmt(l.stone)}</span><span title="Металл">${metal}${fmt(l.metal)}</span><span title="Дерево">${img('resource_wood')}${fmt(l.timber)}</span>`;
  const chat=data.chat.slice(-2);
  el('.feed').innerHTML=chat.length?chat.map(o=>`<span><em>${esc(o.nick)}</em> ${esc(o.body)}</span>`).join(''):'<span><em>Чат альянса</em> · Написать сообщение</span>';
  const a=mine(),m=a[0];badge('armies',a.length);badge('team',myRallies().length);
  badge('logs',data.log.filter(x=>x.at_ms>read).length);const bs=data.battles||[];badge('battles',bs.filter(b=>!b.ended&&(b.team_a===l.team||b.team_b===l.team)).length);el('[data-do=battles]').hidden=!data.battle_version;
  el('.ord div').innerHTML=m?btn('army:'+m.id,status[m.mode]+' · '+fmt(m.count)+timer(m),'glass'):'';
  if(!march(redirect))redirect=0;el('.retarget').hidden=!redirect;
  if(panel==='chat')fillChat();if(panel==='battles'){const pos=el('.inner')?.scrollTop||0;battles();if(el('.inner'))el('.inner').scrollTop=pos;}
  if(panel==='armies'||panel==='team'&&!el('input:focus')){const pos=el('.inner').scrollTop;panel==='team'?team():armies();el('.inner').scrollTop=pos}
  // A rally may leave or a battle finish while the player is reading this panel.
  // Use the latest server snapshot; never offer an expired join or recall.
  if(panel==='army'){
   const m=march(target?.id),signature=m?armyState(m):'';
   if(!m||signature!==armyPanelState){const pos=el('.inner').scrollTop;army(m);if(el('.inner'))el('.inner').scrollTop=pos}
   else target=m
  }
  timers()
 }
 const timer=m=>m.eta>m.started?`<small data-eta="${m.eta}"></small>`:'';
 function timers(){for(const x of d.querySelectorAll('[data-eta]'))x.textContent=x.dataset.eta>now()?clock(x.dataset.eta-now()):'Обновление…'}
 function chooser(){
  const host=data.host;if(host)country=host.land;
  show('start',host?'Приглашение в альянс':'Земля · Выберите страну',
   (host?`<p><strong>${name(host)}</strong> · ${countries[country]} · ${name(capital(country))}</p><p>Ваш город будет рядом с союзником. ${data.self?'Вы смените альянс и, если нужно, страну.':''}</p>`:
   `<p>В первом сезоне воюют внутри страны. Выбирайте вместе с друзьями. Армия и склад кампании отдельные.</p>
   <div class="list">${order.map(i=>btn('land:'+i,`<i>${flags[i]}</i><span>${countries[i]}<small>${name(capital(i))}</small></span>`,country===i?'on':'')).join('')}</div>`)
   +`<div class="line">${host?clanSelect():''}${btn('enter',host?'Вступить':'Основать город · '+name(capital(country)),'primary')}</div>
   <div class="line">${host?btn('decline','Отклонить'):btn('code','У меня есть ссылка')}${btn('legacy','Экспедиции')}${btn('close','В город')}</div>`,'',true)
  const card=el('.card'),enter=el('[data-do="enter"]').parentElement;
  card.classList.add('countryChoice');
  el('.msg').before(enter)
 }
 function clanSelect(){return '<select aria-label="Клан" id="land35clan">'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'">Клан '+(i+1)+'</option>').join('')+'</select>'}
 function invite(){
  const link=location.origin+location.pathname+'?server=1#earth35='+data.invite;
  show('invite','Позвать друзей',`<p>Ссылка даёт доступ в ваш альянс, включая чат. Поделитесь ею только с друзьями. После входа им нужно нажать «Мир» и выбрать клан.</p>
  <input id="link35" aria-label="Ссылка для друзей" readonly value="${esc(link)}">
  ${btn('copy','Скопировать ссылку','primary')}${data.me===data.self.team?btn('rekey','Заменить ссылку'):''}${btn('team','К альянсу')}`)
 }
 function codeBox(){
  show('code','Приглашение друга',`<p>Вставьте ссылку или код приглашения. Перед вступлением вы увидите страну и имя союзника.</p><input maxlength="360" id="link35" autocomplete="off" placeholder="Ссылка или код">${btn('check','Проверить','primary')}`)
 }
 function hq(){
  const l=data.self;show('hq',esc(l.nick)+' · Ур. '+l.level,
  `<p>${countries[l.land]} · Клан ${l.clan} · Альянс ${l.team}</p>
  <p>В гарнизоне <strong>${fmt(sum(l.stock))}</strong> · В лазарете ${fmt(l.wounded)}</p>
  <p>Золото ${fmt(l.gold)} · Еда ${fmt(l.grain)} · Камень ${fmt(l.stone)} · Металл ${fmt(l.metal)} · Дерево ${fmt(l.timber)}</p>
  <p>${l.shield>now()?'Защита города ещё '+clock(l.shield-now())+'. Атака чужого города снимает щит.':'Защитный купол не активен.'}</p>
  ${l.wounded?btn('heal','Вылечить всех · '+fmt(Math.ceil(l.wounded/100))+' еды','primary'):''}
  ${l.level<25?row('upgrade','Усилить город · +3 000 к защите',fmt(500*l.level)+' дерева · '+fmt(200*l.level)+' золота · '+fmt(350*l.level)+' камня · '+fmt(150*l.level)+' металла','item_hammer'):''}
  <div class="line">${btn('home','На карте')}${btn('armies','Отряды')}${btn('legacy','Экспедиции')}</div>`,'left')
 }
 function countriesList(){
  show('countries','Атлас держав · Сезон '+data.season,`<p>Каждые 45 дней открываются новые границы. Сначала своя страна, затем пары, группы из четырёх и весь мир. В четвёртом сезоне открывается Рим.</p>
  <div class="list">${[...order,4].map(i=>btn('find:'+capital(i).id,`<i>${flags[i]}</i><span>${countries[i]}<small>${name(capital(i))} · ${open(i)?'открыто':'закрыто'}</small></span>`,i===data.self.land?'on':'')).join('')}</div>
  <p>Цель альянса — удерживать все восемь столиц и престол в Риме. Ваши столицы — ${order.filter(i=>capital(i).owner===data.self.team).length} из 8. ${siteWinner()}</p>
  <div class="line">${btn('planet','Вся Земля','primary')}${btn('legacy','Карта экспедиций')}</div>
  <small>Контуры Natural Earth · игровая интерпретация рельефа и дорог.</small>`,'right',true)
 }
 function siteWinner(){let n=capital(4).owner;return n&&order.every(i=>capital(i).owner===n)?'Планета под контролем альянса '+n+'.':''}
 function layers(){
  show('layers','Что показать',`<div class="list">${['all','war','res','clan'].map((s,i)=>btn('layer:'+s,['Все объекты','Боевые цели','Ресурсы','Владения'][i],layer===s?'on':'')).join('')}</div>
  <p>Потяните карту пальцем. Разведите два пальца для приближения. Кнопка ⌖ возвращает к вашему городу.</p>
  ${btn('weather',latLon?'Свет и погода · '+latLon:'Свет и погода')+btn('countries','К списку стран')}${btn('legacy','Карта экспедиций')}`,'right')
 }
 function team(){
  const l=data.self,allies=data.players.filter(p=>p.team===l.team),rs=myRallies();
  show('team','Альянс '+l.team+' · '+allies.length+' чел.',
  `<div class="line">${btn('invite','Позвать друзей','primary')}${btn('chat','Чат')}</div>
  ${rs.map(m=>row('army:'+m.id,'Общий сбор · '+name(dest(m)),name(lord(m.pid))+timer(m),'action_rally')).join('')}
  <p>До восьми кланов в альянсе. Для общего наступления выберите цель на карте и нажмите «Сбор».</p>
  ${allies.sort((a,b)=>a.clan-b.clan).map(p=>row('player:'+p.id,name(p)+(p.id===l.id?' · вы':''),'Клан '+p.clan+' · Ур. '+p.level+' · '+(now()-p.seen<30000?'на связи':'вне сети'),'action_alliance')).join('')}
  ${allies.length===1&&l.id===l.team?btn('code','Вступить по приглашению'):''}`,'right')
 }
 function fillChat(){
  const feed=el('.sendlog'),tail=feed.scrollHeight-feed.scrollTop-feed.clientHeight<36;
  feed.innerHTML=data.chat.map(x=>`<p class="${x.pid===data.me?'mine':''}"><strong>${esc(x.nick)}</strong> · ${time(x.at_ms)}<br>${esc(x.body)}</p>`).join('')||'<p>Здесь видят сообщения только участники вашего альянса на Земле.</p>';
  if(tail)feed.scrollTop=feed.scrollHeight
 }
 function chat(){
  show('chat','Чат альянса',`<div class="sendlog"></div><form><input aria-label="Сообщение" placeholder="Написать союзникам" maxlength="180"><button class="primary">Отправить</button></form>${btn('invite','Пригласить друга')}`,'left');fillChat();
  el('form').onsubmit=async e=>{e.preventDefault();const input=el('form input'),body=input.value.trim();if(!body||busy)return;
   await act({op:'chat',body},()=>{input.value='';if(panel==='chat'){el('.sendlog').scrollTop=el('.sendlog').scrollHeight;el('.msg').hidden=true}})
  }
 }
 function logs(){
  read=data.now;badge('logs',0);show('logs','Боевые сводки',data.log.map(x=>`<p><strong>${time(x.at_ms)}</strong> · ${esc(x.body)}</p>`).join('')||'Здесь появятся результаты походов.','right')
 }
 function armies(){
  const a=mine();show('armies','Походы · '+a.length+' из 2',
  a.map(m=>row('army:'+m.id,status[m.mode]+' · '+name(dest(m)),fmt(m.count)+' бойцов'+timer(m),'stat_attack')).join('')+
  `<p>${a.length?'Выберите отряд, чтобы отдать приказ.':'Коснитесь лагеря, крепости или участка земли. Можно отправить две армии.'}</p>
  ${btn('quick','Быстрый приказ','primary')}${btn('hq','Город и лазарет')}`,'right')
 }
 function armyState(m){return JSON.stringify([m.id,m.mode,m.target,m.eta,m.count,m.composition,m.raid,m.battle46,m.field_enemy,
   data.marches.filter(x=>m.raid&&x.raid===m.raid).map(x=>[x.id,x.pid,x.mode]),
   m.team,data.self.team,m.pid,name(dest(m))])}
 function army(m){
  if(!m)return armies();
  armyPanelState=armyState(m);
  const own=m.pid===data.me,fieldable=canField(m),join=m.mode==='rally'&&m.team===data.self.team&&!mine().some(y=>y.raid===m.raid),canMove=own&&!m.raid&&['walk','idle','guard','farm'].includes(m.mode);
  const currentPoint=()=>{
   const a=march(m.id)||m,moving=a.mode==='walk'||a.mode==='back',waiting=a.mode==='rally';
   const f=moving?Math.min(1,Math.max(0,(now()-a.started)/Math.max(1,a.eta-a.started))):waiting?0:1;
   const dx=a.tx-a.x,dy=a.ty-a.y,dist=Math.hypot(dx,dy),transit=dist>500||a.land!==undefined&&a.target_land!==undefined&&a.land!==a.target_land;
   const bend=transit?Math.min(1900,.16*dist):0;
   return {x:a.x+dx*f,y:a.y+dy*f-4*bend*f*(1-f)};
  };target=m;
  show('army',name(lord(m.pid))+' · '+status[m.mode],
   `<div class="army-portraits42">${m.heroes.map(i=>'<div><span class="marchFace47" data-hero47="'+i+'"></span><b>'+esc(window.Commander47?.byIndex(i)?.name||['Роланд','Эйра','Орхан','Астрид'][i]||'Полководец')+'</b></div>').join('')}<strong>${fmt(m.count)}<small>бойцов</small></strong></div>
   ${own&&Array.isArray(m.composition)?'<p>'+m.composition.map((n,i)=>n?['Пехота','Конница','Лучники','Осадные'][i]+' '+fmt(n):'').filter(Boolean).join(' · ')+'</p>':''}
   ${own&&m.bonuses?.some(Boolean)?'<p>Бонусы полководцев: '+['Атака','Защита','Здоровье','Скорость','Добыча'].map((x,i)=>x+' +'+(m.bonuses[i]/10).toFixed(1)+'%').join(' · ')+'</p>':''}
   <p>Цель — ${name(dest(m))} ${timer(m)}</p>
   ${m.raid?'<p>Участников сбора — '+data.marches.filter(x=>x.raid===m.raid).length+' из 8. Минимум двое.</p>':''}
   <div class="acts">${icon('seeArmy','item_compass','Осмотреть строй')}
   ${m.mode==='fight'?icon('battleView','stat_attack','Смотреть бой'):''}${fieldable?icon('field','stat_attack',m.battle46?'Вступить в бой':'Атаковать отряд'):''}
   ${join?icon('join','action_rally','Вступить'):''}${canMove?icon('redirect','action_map','Новая цель'):''}
   ${canMove&&m.mode==='walk'?icon('stop','stat_armor','Стой'):''}${own&&m.mode!=='back'?icon('back','action_home','Вернуть'):''}</div>`,'right');
  el('[data-do="seeArmy"]').onclick=()=>focus(currentPoint(),32)
 }
 function battleBy(id){return (data.battles||[]).find(b=>b.id===id)}
 function canField(m){
  if(!data.battle_version||!m||m.team===data.self.team||m.raid||!m.count)return false;
  if(m.battle46){const b=battleBy(m.battle46);return !!b&&!b.ended&&[b.team_a,b.team_b].includes(data.self.team)}
  return ['idle','walk','farm'].includes(m.mode)
 }
 function battles(){
  const bs=(data.battles||[]).slice().sort((a,b)=>Number(!!a.ended)-Number(!!b.ended)||b.id-a.id);
  const active=data.marches.filter(m=>m.mode==='fight'&&!m.battle46&&m.team===data.self.team);
  show('battles','Полевые сражения',bs.map(b=>row('battle:'+b.id,'Бой №'+b.id+' · '+(b.ended?'Завершён':'Раунд '+Math.min(8,b.round+1)+'/8'),
    'Альянсы '+b.team_a+' / '+b.team_b+' · '+(b.ended?'Сводка':fmt(data.marches.filter(m=>m.battle46===b.id).reduce((n,m)=>n+m.count,0))+' бойцов'),'stat_attack')).join('')+
    active.map(m=>row('battleMarch:'+m.id,'Осада · '+name(dest(m)),fmt(m.count)+' бойцов','stat_attack')).join('')+
    '<p>Выберите вражеский отряд на карте, чтобы перехватить его. Союзники могут войти в уже идущий бой. Раненые возвращаются через лазарет.</p>'+(!bs.length&&!active.length?'<p>Сейчас нет доступных сражений.</p>':'')+btn('armies','Мои армии'),'right');
 }
 function showBattle(key){
  if(!window.Battle46)return fail('3D-модуль ещё загружается.');
  hide();window.Battle46.open(key,data,{attack:m=>fieldMenu(m),retreat:mid=>act({op:'back',mid},()=>say('Отряду приказано отступить.')),closed:()=>{if(!dead)map.update(data)}});
 }
 function fieldMenu(m){
  m=march(m?.id);if(!canField(m)){say('Противник недоступен для атаки.');return armies()}
  target=m;const choices=mine().filter(a=>!a.raid&&!a.battle46&&['walk','idle','farm','guard'].includes(a.mode)&&a.count>0);
  if(redirect&&choices.some(a=>a.id===redirect))return launchField(redirect);
  show('fieldOrder','Перехват · '+name(lord(m.pid)), '<p>Атаковать вышедший из города вражеский отряд. Пехота сдерживает кавалерию, кавалерия обходит лучников, лучники сильны против пехоты. Осадные орудия лучше против укреплений.</p>'+
    choices.map(a=>row('fieldUse:'+a.id,'Отряд '+a.id,fmt(a.count)+' бойцов · '+status[a.mode],'stat_attack')).join('')+
    (mine().length<2?btn('fieldNew','Сформировать новую армию','primary'):'')+
    (!choices.length&&mine().length>=2?'<p>Оба отряда заняты. Дождитесь окончания боя или верните один в город.</p>':''),'right');
 }
 function launchField(mid=0){
  const m=march(target?.id);if(!canField(m))return fail('Противник уже недоступен.');
  const done=()=>{redirect=0;hide();say('Приказ на перехват принят.');};
  const p={op:'field',target:0,enemy:m.id};
  if(mid)return act({...p,mid},done);
  const f=['walk','back'].includes(m.mode)?Math.max(0,Math.min(1,(now()-m.started)/Math.max(1,m.eta-m.started))):m.mode==='rally'?0:1;
  window.March35(data,{name:'Отряд '+name(lord(m.pid)),x:Math.round(m.x+(m.tx-m.x)*f),y:Math.round(m.y+(m.ty-m.y)*f)},'field',args=>act({...p,...args},done));
 }
 function quick(){
  const l=data.self,nearest=pred=>data.sites.filter(o=>o.land===l.land&&pred(o)&&o.until_ms<=now()).sort((a,b)=>Math.hypot(a.x-l.x,a.y-l.y)-Math.hypot(b.x-l.x,b.y-l.y))[0],
  incoming=data.marches.filter(m=>m.target<0&&m.team!==l.team&&lord(-m.target)?.team===l.team),
  rallies=myRallies().filter(m=>!mine().some(y=>y.raid===m.id)),
  priority=incoming.map(m=>row('player:'+(-m.target),'Под атакой · '+name(lord(-m.target)),status[m.mode]+timer(m),'stat_armor')).join('')+
  rallies.map(m=>row('army:'+m.id,'Сбор · '+name(dest(m)),name(lord(m.pid))+timer(m),'action_rally')).join('')+
  (l.wounded?row('hq','Вылечить раненых',fmt(l.wounded)+' бойцов','stat_health'):'');
  const near=[nearest(o=>o.type==='camp'),nearest(o=>['beacon','fort'].includes(o.type)&&o.owner!==l.team),nearest(o=>o.type==='capital'&&o.owner!==l.team),...['grain','timber','gold','stone','metal'].map(t=>nearest(o=>o.type===t))].filter(Boolean);
  show('quick','Быстрый приказ',priority+`<p>Ближайшие доступные цели</p>`+near.map(o=>row('pick:'+o.id,name(o),typeName[o.type]+' · '+Math.round(Math.hypot(o.x-l.x,o.y-l.y))+' ед.',art[o.type])).join('')+btn('armies','Мои отряды'),'left')
 }
 function pick(o){
  if(!data)return;
  if(!data.self){if(o.land!=null&&o.land!==4&&!code)country=o.land;chooser();return}
  if(!sheet.hidden&&panel!=='target'){hide();return}
  if(o.pid!=null)return army(o);
  if(o.id===data.me&&o.nick!=null)return hq();
  target=o;
  const player=o.nick!=null,friendly=player&&o.team===data.self.team,res=['grain','timber','gold','stone','metal'].includes(o.type),point=o.type==='point',
  owned=!player&&o.owner===data.self.team,lock=!point&&!open(o.land),cooldown=(player&&!friendly?o.shield:o.until_ms)||0;
  let acts=icon('focus','item_compass','Найти');
  if(!lock&&!owned&&cooldown<=now()){
   if(point)acts+=icon('send:move','action_rally','Идти');
   else if(res)acts+=icon('send:gather','item_chest','Добыть');
   else if(friendly)acts+=icon('send:aid','stat_armor','Помочь');
   else acts+=(player||o.type==='camp'?icon('send:attack','stat_attack','Атака'):icon('send:capture','stat_attack','Захват'))+(!redirect?icon('send:rally','action_rally','Сбор'):'')
  }
  const info=point?'X '+o.x+' · Y '+o.y:player?countries[o.land]+' · Ур. '+o.level+' · Альянс '+o.team+' · '+(friendly?'Союзник':'Соперник'):
  typeName[o.type]+' · '+countries[o.land]+(!res?' · Защита '+fmt(o.hp):'')+(o.owner?' · Альянс '+o.owner:'');
  const detail=lock?'В этом сезоне граница закрыта. Вы можете осмотреть город.':owned?'Под контролем вашего альянса.':cooldown>now()?'Доступно через '+clock(cooldown-now()):player&&!friendly?'Атака снимает вашу защиту.':point?'Можно поставить отряд на доступной суше.':res?'Добыча займёт 8 секунд после прибытия.':friendly?'Отряд останется в гарнизоне до отзыва или поражения.':'Сбор объединяет от 2 до 8 союзников.';
  show('target',name(o),`<p>${info}</p><p>${detail}</p>${redirect?'<strong>Перенаправление отряда</strong>':''}<div class="acts">${acts}</div>`,o.x>data.self.x?'left':'right')
 }
 function orderArmy(op){
  const m=op==='join'?target:null,o=m?dest(m):target;
  if(!o)return armies();
  const p={op,target:o.nick!=null?-o.id:o.id||0};
  if(m)p.raid=m.raid;
  if(o.type==='point')Object.assign(p,{x:o.x,y:o.y});
  const done=()=>{redirect=0;el('.retarget').hidden=true;hide();say(op==='rally'?'Сбор объявлен. Союзники увидят его в «Приказах».':'Приказ принят.')};
  if(redirect&&!m)return act({...p,mid:redirect},done);
  window.March35(data,o,op,args=>act({...p,...args},done))
 }
 async function begin(){
  say('Открываем Землю…',10000);
  try{await sync({op:'view',code});if(dead)return;toast.hidden=true;
   if(data.me){read=data.log[0]?.at_ms||0;badge('logs',0);focus(data.self);if(data.host&&data.host.team!==data.self.team)chooser();else if(code)dropCode()}
   else {planet();chooser()}
  }catch(e){if(dead)return;toast.hidden=true;const msg=pretty(e);if(code)dropCode();show('error','Карта мира','<p>'+esc(msg)+'</p>'+btn('retry','Повторить','primary')+btn('legacy','Экспедиции')+btn('close','Город'))}
 }
 d.onclick=async e=>{
  const button=e.target.closest('[data-do]');if(!button||dead)return;
  const [a,arg]=button.dataset.do.split(':'),n=+arg;
  if(a==='close')return stop();
  if(a==='legacy'){stop();return legacy()}
  if(busy)return;
  if(a==='hide')return data?.me?hide():stop();
  if(a==='retry'){hide();return begin()}
  if(a==='land'){country=n;return chooser()}
  if(a==='code')return codeBox();
  if(a==='decline'){dropCode();data.host=null;return data.me?hide():chooser()}
  if(a==='check'){
   const next=token(el('#link35').value);if(!next)return fail('Проверьте ссылку приглашения.');
   return act({op:'view',code:next},()=>{code=next;chooser()})
  }
  if(a==='enter')return act({op:data.me?'accept':'enter',land:country,code,clan:+el('select')?.value||1},()=>{dropCode();focus(data.self);say('Город основан. Нажмите «Приказ», чтобы выбрать цель.')});
  if(a==='copy'){
   const field=el('#link35');field.select();
   try{await navigator.clipboard.writeText(field.value);say('Ссылка скопирована')}catch{try{if(document.execCommand('copy'))return say('Ссылка скопирована')}catch{}fail('Скопируйте выделенную ссылку.')}return
  }
  if(a==='rekey')return show('rekey','Заменить приглашение?',`<p>Старые ссылки перестанут работать.</p>${btn('rotate','Заменить','primary')}${btn('invite','Отмена')}`);
  if(a==='rotate')return act({op:a},invite);
  if(a==='upgrade'||a==='heal')return act({op:a},hq);
  if(a==='home')return focus(data.self);
  if(a==='focus')return focus(target,target?.nick!=null?38:['grain','timber','gold','stone','metal'].includes(target?.type)?40:70);
  if(a==='weather'){hide();A?.menu(true);return}
  if(a==='plus'||a==='minus')return map.zoom(a==='plus'?1.95:1/1.95);
  if(a==='find')return focus(site(n),170);
  if(a==='layer'){layer=arg;map.layer(layer);return hide()}
  if(a==='player'||a==='pick'){hide();let o=a==='player'?lord(n):site(n);if(o)pick(o);return}
  if(a==='army')return army(march(n));
  if(a==='commanders'){hide();if(!window.Commander47?.open(data,async p=>{if(!await act(p))throw Error('Приказ не принят');return data}))say('Обновите страницу для загрузки полководцев');return}
  if(a==='battles')return battles();
  if(a==='battle'&&battleBy(n))return showBattle(n);
  if(a==='battleMarch'||a==='battleView'){const m=a==='battleMarch'?march(n):march(target?.id);if(m?.mode==='fight')return showBattle(m.battle46||{march:m.id,target:m.target,team:m.team});return armies()}
  if(a==='field')return fieldMenu(target);
  if(a==='fieldUse')return launchField(n);
  if(a==='fieldNew')return launchField();
  if(a==='redirect'||a==='cancel'){redirect=a==='cancel'?0:target.id;hide();el('.retarget').hidden=!redirect;return}
  if(a==='stop'||a==='back')return act({op:a,mid:target.id},armies);
  if(a==='send'||a==='join')return orderArmy(arg||a);
  const fn={armies,hq,chat,team,logs,invite,countries:countriesList,layers,quick,planet}[a];if(fn)fn()
 };
 d.oncancel=e=>{if(data?.me&&!sheet.hidden){e.preventDefault();hide()}};
 d.onclose=stop;
 tick=setInterval(async()=>{
  if(dead||document.hidden||!data?.me||busy||job)return;
  timers();if(performance.now()<until)return;
  try{await sync({op:'view',delta:1,commanders:window.Commander47?.isOpen()?1:0})}catch(e){if(dead)return;if(!failed)say(pretty(e));failed=true;until=performance.now()+6000}
 },700);
 await begin()
}};
})();
