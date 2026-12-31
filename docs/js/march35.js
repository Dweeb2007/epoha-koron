// Наземная армия. Численность, полководцев и результат приказа подтверждает сервер.
(()=>{
'use strict';
const CSS=`
#march35{margin:auto;width:min(940px,calc(100vw - 12px - var(--sl,0px) - var(--sr,0px)));max-width:none;max-height:calc(100vh - 10px);max-height:calc(100dvh - 10px - var(--st,0px) - var(--sb,0px));padding:0;box-sizing:border-box;color:#fff7da;background:radial-gradient(ellipse at 0 0,#204e72,transparent 60%),linear-gradient(#102e4a,#091932);border:2px solid #dfb660;border-radius:18px;font:500 clamp(12px,1.65vw,16px)/1.3 Rubik,system-ui;box-shadow:0 16px 42px #031320a8,inset 0 0 0 3px #081931;overflow:hidden}
#march35[open]{display:flex;flex-direction:column}
#march35::backdrop{background:#02132bb0}
#march35 *{box-sizing:border-box}
#march35 :is(button,input,select){font:inherit;color:inherit;margin:0;background:linear-gradient(#225582,#123457);border:1px solid #5d92b3;border-radius:10px;min-height:39px;padding:5px 8px;min-width:0;cursor:pointer;touch-action:manipulation}
#march35 option{background:#113145}
#march35 button:disabled{opacity:.5;cursor:default}
#march35 :focus-visible{outline:2px solid #76fbe9;outline-offset:1px}
#march35 button:not(:disabled):active{filter:brightness(1.3)}
#march35 .mHead,#march35 .mFoot,#march35 .mLine{display:flex;align-items:center;justify-content:space-between;gap:7px}
#march35 .mHead,#march35 .mFoot{flex:none;background:linear-gradient(#122f4a,#061e36);padding:8px 13px}
#march35 .mHead{border-bottom:1px solid #ab8044}
#march35 .mFoot{border-top:1px solid #ab8044}
#march35 .mHead strong{font:700 1.35em Georgia,serif;color:#ffdc8b}
#march35 .mHead>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;text-align:right}
#march35 [data-close]{border-radius:50%;font-size:20px;width:38px;height:38px;padding:0;border-color:#e4ba6a;flex:none}
#march35 .mScroll{min-height:0;overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:minmax(190px,34fr) minmax(0,66fr);gap:12px;padding:13px;scrollbar-width:thin}
#march35 .mRoles{display:grid;grid-template-columns:1fr 1fr;gap:7px;position:relative}
#march35 .mCard{display:grid;grid-template-rows:auto 1fr auto;text-align:center;background:#0b2039;overflow:hidden;border:1px solid #f1b960;border-radius:12px}
#march35 .mCard+.mCard{border-color:#b8a7e1}
#march35 .mCard>span{color:#ffe2a3;font-size:.92em;padding:4px 0;background:#432c2d}
#march35 .mCard+.mCard>span{background:#402c60}
#march35 .mFace{display:grid;place-items:center;min-height:60px;background:radial-gradient(ellipse at 45% 55%,#d4973a,#482430)}
#march35 .mCard+.mCard .mFace{background:radial-gradient(ellipse at 45% 55%,#9468c7,#282045)}
#march35 .mFace svg{height:clamp(65px,18svh,154px);max-width:100%;display:block}
#march35 .mCard select{width:100%;padding:3px 0;border-radius:0;border:none;text-align:center;text-align-last:center}
#march35 [data-swap]{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);font-size:20px;width:35px;min-height:35px;border-color:#ffc962;border-radius:50%;padding:0}
#march35 .mTools{display:flex;gap:5px;flex-wrap:wrap}
#march35 .mTools button{font-size:.93em;flex:1;padding:3px 5px;white-space:nowrap}
#march35 .mBuff{margin:8px 0;font-size:.94em;color:#9df2dc}
#march35 .mUnit{display:grid;grid-template-columns:50px minmax(0,1fr) 160px;align-items:center;gap:9px;padding:8px 0;border-bottom:1px solid #6185a05c}
#march35 .mUnit svg{width:100%;height:auto;background:radial-gradient(#44688a,#0c2343);border:1px solid #b59160;border-radius:11px}
#march35 .mUnit select{min-height:31px;color:#ffe2a0;padding:1px 5px}
#march35 .mUnit input[type=range]{width:100%;padding:0;min-height:26px;display:block;border:none;background:none;accent-color:#ffc35f;touch-action:pan-y}
#march35 .mAdj{display:grid;grid-template-columns:37px 1fr 37px;gap:4px}
#march35 .mAdj button{font-size:18px;color:#ffe098;padding:0}
#march35 .mAdj input{appearance:textfield;-moz-appearance:textfield;font-size:16px;text-align:center;width:100%;padding:1px;background:#06182e;user-select:text;-webkit-user-select:text}
#march35 .mAdj input::-webkit-inner-spin-button{appearance:none}
#march35 .mFine{color:#b6d4e9;font:400 .88em/1.3 Rubik,system-ui;display:block;margin-top:3px}
#march35 .mUnit .mFine{text-align:center}
#march35 .mBar{margin:7px 0 0;height:7px;border-radius:6px;overflow:hidden;background:#031528}
#march35 .mBar div{background:linear-gradient(#94ffdf,#1db9c8);height:100%}
#march35 .mFoot b{font-size:1.17em;color:#ffdc8b}
#march35 .mFoot button{font-weight:700;font-size:1.1em;border-color:#ffc863;background:linear-gradient(#ce5238,#8a2026);padding:7px 23px}
#march35 [role=status]{color:#ffd899;overflow-wrap:anywhere;font-size:.94em}
#march35 .mInfo{background:#051a2e90;flex:none;padding:4px 12px}
@media(max-height:470px){#march35 .mScroll{padding:6px 9px;gap:10px}#march35 .mUnit{padding:3px 0;grid-template-columns:40px minmax(0,1fr) 142px}#march35 .mUnit select{min-height:27px}#march35 .mUnit input[type=range]{min-height:23px}#march35 .mHead,#march35 .mFoot{padding:3px 9px}#march35 .mAdj{grid-template-columns:34px 1fr 34px}#march35 .mAdj input{font-size:14px}#march35 :is(button,input,select){min-height:34px}#march35 .mCard>span{padding:2px}#march35 .mInfo{padding:3px 10px}#march35 .mBuff{margin:5px 0}#march35 [data-close]{height:32px;width:32px;min-height:32px}}
@media(max-width:750px){#march35 .mUnit{grid-template-columns:1fr 125px;gap:6px}#march35 .mUnit svg{display:none}#march35 .mAdj{grid-template-columns:31px 1fr 31px;gap:2px}#march35 .mAdj input{font-size:14px}#march35 .mLine{gap:3px}#march35 .mUnit select{padding:1px}#march35 .mFoot button{padding:5px 9px}#march35 .mHead strong{font-size:1.12em}}
@media(max-width:549px){#march35 .mScroll{display:block;padding:8px}#march35 .mUnit{padding:3px 0}#march35 .mFace svg{height:82px}#march35 .mHead,#march35 .mFoot{padding:5px 8px}#march35 .mCard select{min-height:34px}#march35 .mBuff{margin:5px 0}#march35 .mTools{margin-top:6px}#march35 .mTools button{min-height:32px}#march35 .mFoot b{font-size:1.04em}}
`;
const HERO=[['Роланд',60,0,'#275baf'],['Эйра',52,2,'#1b785d'],['Орхан',56,1,'#a94030'],['Астрид',50,0,'#593e9e']];
const NAMES=['Пехота','Конница','Лучники','Осадные'],fmt=n=>n.toLocaleString('ru-RU'),sum=q=>q.reduce((a,b)=>a+b,0);
const unitIcons=[
'<path fill="#bccddb" d="M18 11L30 15L51 48L47 52Z"/><path stroke="#ffd574" stroke-width="5" d="M40 48L54 37"/><path fill="#3968b4" stroke="#ffda80" stroke-width="4" d="M8 18L25 13L41 18Q42 46 25 54Q8 46 8 18Z"/><path fill="#ffda80" d="M25 21L34 33L25 46L16 33Z"/>',
'<path fill="#523325" d="M5 55Q3 15 34 12L40 4L42 19L58 40L51 49L32 40L36 55Z"/><path fill="#c98243" d="M13 55Q14 27 33 16L29 6L37 14L56 40L50 44L29 34L32 55Z"/><path stroke="#efc469" stroke-width="4" d="M50 31L42 41L23 36"/><circle cx="37" cy="24" r="3" fill="#fff"/>',
'<path fill="none" stroke="#e9b053" stroke-width="5" d="M8 12Q57 7 52 56"/><path fill="none" stroke="#fff" d="M8 12L14 49L52 56"/><path stroke="#faf1b6" stroke-width="3" d="M7 57L52 12"/><path fill="#bcdce7" d="M40 11L56 7L52 24Z"/>',
'<path fill="#b6753b" stroke="#f3c677" stroke-width="4" d="M6 42H57V48H6ZM20 42L30 19L43 42ZM12 8L49 36L54 33L16 5Z"/><g fill="#483121" stroke="#d59954" stroke-width="5"><circle cx="14" cy="49" r="8"/><circle cx="48" cy="49" r="8"/></g>'
];
function face(i){
 if(i==null)return '＋';
 const c=HERO[i][3],f=i===1||i===3,hair=['#553123','#b85322','#2d1b1e','#f4c169'][i],skin=i===2?'#c17a53':'#f5b37b';
 return `<svg viewBox="0 0 110 106" aria-hidden="true"><g stroke="#321e20" stroke-width="2" stroke-linejoin="round">
 <path fill="${hair}" d="M21 92Q5 61 22 27Q54 -9 84 28L96 87Z"/>
 <path fill="${c}" stroke="#f1ba54" stroke-width="4" d="M3 106Q7 84 34 78L42 63H68L76 78Q102 83 107 106Z"/>
 <path fill="${skin}" d="M32 30Q50 9 79 30L77 59Q75 73 56 80Q34 73 32 55Z"/>
 <path fill="${hair}" d="${f?'M21 56Q14 20 44 14Q85 4 89 55L65 29Q45 48 21 56Z':'M30 48L40 62L58 58L75 63L80 50L78 74L59 89L36 76Z'}"/>
 <path fill="${i===0?'#a2b7cd':c}" stroke="#ffd774" stroke-width="3" d="${i===1?'M14 77L18 32L48 5Q90 2 95 69L64 23Q34 33 14 77Z':'M19 43L27 19L50 9L55 2L61 9Q82 11 89 43L56 30Z'}"/>
 <path fill="#38e7d9" stroke="#ffce6c" d="M57 13L65 24L57 32L49 24Z"/>
 <path fill="#fff9e8" d="M39 48Q47 43 53 50Q46 56 39 48ZM62 49Q68 42 74 47Q69 55 62 49Z"/>
 <path fill="none" stroke="${hair}" stroke-width="4" d="M37 42L52 44M62 43L75 40"/>
 <circle cx="48" cy="49" r="2"/><circle cx="69" cy="48" r="2"/>
 <path fill="none" stroke="#a55836" d="M58 48L62 57L57 58"/>
 <path fill="none" stroke="${f?'#9e3529':'#ffc590'}" d="M51 66Q58 69 65 64"/>
 <path fill="none" stroke="#ffd270" stroke-width="4" d="M15 89L38 96L55 91L77 95L100 87"/>
 <path fill="#26dbc1" stroke="#ffdc8b" d="M54 84L64 94L54 104L44 94Z"/></g></svg>`;
}
const close=()=>{const d=document.getElementById('march35');if(d){d.close();d.remove()}};
window.closeMarch35=close;
window.March35=function(data,target,op,send){
 close();
 const d=document.createElement('dialog');d.id='march35';d.ariaLabel='Подготовка армии';document.body.append(d);
 d.onclose=()=>d.remove();
 const el=x=>d.querySelector(x),all=x=>[...d.querySelectorAll(x)];
 const mine=data.marches.filter(m=>m.pid===data.me),available=HERO.map((_,i)=>i).filter(i=>!mine.some(m=>m.heroes?.includes(i)));
 const stock=data.self.stock.map(n=>Math.max(0,+n||0)),key='elysium35.army.'+data.me;
 let heroes=available.slice(0,2),q=stock.map(()=>0),tiers=Array(4).fill(3),preset=null,busy=false;
 try{const p=JSON.parse(localStorage.getItem(key));if(p&&Array.isArray(p.q)&&p.q.length===20&&p.q.every(n=>Number.isInteger(n)&&n>=0)&&Array.isArray(p.heroes)&&p.heroes.length>0&&p.heroes.length<=2&&new Set(p.heroes).size===p.heroes.length&&p.heroes.every(n=>HERO[n]))preset=p}catch{}
 const titles={attack:'Атака',gather:'Сбор ресурсов',aid:'Подкрепление',capture:'Захват',rally:'Общий сбор',join:'Присоединение',move:'Новый поход'};
 const caption={attack:'В атаку',rally:'Объявить сбор',join:'Присоединиться',capture:'Захватить',aid:'На помощь'}[op]||'В поход';
 d.innerHTML=`<style>${CSS}</style><div class="mHead"><strong>${titles[op]||'Новая армия'}</strong><span></span><button type="button" data-close aria-label="Закрыть">×</button></div>`;
 el('.mHead span').textContent=target.name||target.nick||('X '+target.x+' · Y '+target.y);el('[data-close]').onclick=close;
 if(mine.length>=2||!available.length){const p=document.createElement('p');p.style.padding='8px 16px';p.textContent='Все отряды заняты. Верните армию в город.';d.append(p);d.showModal();return}
 const capacity=()=>60000+HERO[heroes[0]][1]*1000;
 const delay=()=>+(el('[data-delay]')?.value||0);
 const message=t=>el('[role=status]').textContent=t;
 const timing=()=>{const speed=Math.min(...[3,5,3.5,2].map((s,i)=>sum(q.slice(5*i,5*i+5))?s:Infinity));
  const seconds=Math.max(2,Math.ceil(Math.hypot(target.x-data.self.x,target.y-data.self.y)/speed))+delay();
  return Math.floor(seconds/60)+' мин '+seconds%60+' с'};
 d.insertAdjacentHTML('beforeend',`<div class="mScroll"><div><div class="mRoles">
 ${['Главный','Помощник'].map(h=>'<label class="mCard"><span>'+h+'</span><div class="mFace"></div><select aria-label="'+h+'"></select></label>').join('')}
 <button data-swap aria-label="Поменять полководцев местами">⇄</button></div>
 <div class="mBuff"></div>
 <div class="mTools"><button data-save>Сохранить</button><button data-restore>Мой состав</button></div>
 ${op==='rally'?'<label class="mLine" style="margin-top:5px">Сбор<select data-delay><option value="30">30 с</option><option value="60" selected>1 мин</option><option value="180">3 мин</option><option value="300">5 мин</option></select></label>':''}
 </div><div><div class="mTools"><button data-auto>Автоподбор</button><button data-fast>Конница</button><button data-zero>Сбросить</button></div><div class="mRows"></div></div></div>
 <div class="mInfo"><div role="status"></div><div class="mBar"><div></div></div></div>
 <div class="mFoot"><div><small class="mFine">Вместимость</small><b data-count></b></div><div><small class="mFine">${op==='rally'?'Сбор и марш':'Время марша'}</small><b data-time></b></div><button data-send>${caption}</button></div>`);
 const rows=NAMES.map((name,i)=>{
  const r=document.createElement('div');r.className='mUnit';el('.mRows').append(r);
  r.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+unitIcons[i]+'</svg><div><div class="mLine"><b>'+name+'</b><select aria-label="'+name+' · уровень"></select></div><input type="range" min="0" step="1" aria-label="'+name+' · ползунок"></div><div><div class="mAdj"><button aria-label="Уменьшить · '+name+'">−</button><input type="number" inputmode="numeric" min="0" aria-label="'+name+' · число"><button aria-label="Увеличить · '+name+'">+</button></div><div class="mFine"></div></div>';
  const [sel,bar,minus,n,plus]=r.querySelectorAll('input,button,select'),label=r.querySelector('.mFine');
  for(let t=0;t<5;t++)sel.add(new Option('T'+(t+1),t));
  function set(val){let j=i*5+tiers[i];q[j]=Math.max(0,Math.min(stock[j],capacity()-sum(q)+q[j],Math.floor(+val||0)));render()}
  sel.onchange=()=>{tiers[i]=+sel.value;render()};bar.oninput=()=>set(bar.value);
  n.oninput=()=>{const empty=n.value==='';set(n.value);if(empty)n.value=''};n.onblur=()=>{n.value=q[i*5+tiers[i]]};
  minus.onclick=()=>set(q[i*5+tiers[i]]-1000);plus.onclick=()=>set(q[i*5+tiers[i]]+1000);
  return {sel,bar,minus,n,plus,label}
 });
 function normalize(){
  let left=capacity();q=q.map((n,i)=>{let v=Math.max(0,Math.min(n,stock[i],left));left-=v;return v})
 }
 function selectTiers(){
  tiers=rows.map((_,i)=>[4,3,2,1,0].find(t=>q[5*i+t])??[4,3,2,1,0].find(t=>stock[5*i+t])??0)
 }
 function auto(fast=false){
  const order=fast?[1]:op==='gather'?[3,1,0,2]:[...new Set([HERO[heroes[0]][2],HERO[heroes[1]]?.[2],0,1,2,3].filter(x=>x!=null))];
  q.fill(0);let left=capacity();
  for(let t=4;t>=0;t--)for(let i of order){
   const j=i*5+t;q[j]=Math.min(stock[j],left);left-=q[j]
  }
  selectTiers();render()
 }
 const portraits=all('.mCard select');
 function paintHeroes(){
  portraits.forEach((sel,i)=>{
   const ids=available.filter(n=>n!==heroes[1-i]);
   sel.replaceChildren(...ids.map(n=>new Option(HERO[n][0]+' · '+HERO[n][1],n)));
   if(i)sel.add(new Option('Без пары',-1));
   sel.value=heroes[i]??-1;all('.mFace')[i].innerHTML=face(heroes[i]);
  });
  el('[data-swap]').disabled=heroes.length!==2;
  el('.mBuff').textContent=heroes.map((h,i)=>NAMES[HERO[h][2]]+(i?' +10%':' +15%')).join(' · ');
 }
 portraits.forEach((sel,i)=>sel.onchange=()=>{if(+sel.value<0)heroes.pop();else heroes[i]=+sel.value;paintHeroes();normalize();render()});
 el('[data-swap]').onclick=()=>{heroes.reverse();paintHeroes();normalize();render()};
 el('[data-auto]').onclick=()=>auto();el('[data-fast]').onclick=()=>auto(true);el('[data-zero]').onclick=()=>{q.fill(0);render()};
 if(el('[data-delay]'))el('[data-delay]').onchange=()=>render();
 el('[data-save]').onclick=()=>{
  preset={q:q.slice(),heroes:heroes.slice()};render();
  try{localStorage.setItem(key,JSON.stringify(preset));message('Состав сохранён на этом устройстве.')}catch{message('Состав сохранён до закрытия окна.')}
 };
 el('[data-restore]').onclick=()=>{
  if(!preset)return;
  if(preset.heroes.some(n=>!available.includes(n)))return message('Полководец из шаблона сейчас в походе.');
  heroes=preset.heroes.slice();q=preset.q.slice();normalize();paintHeroes();selectTiers();render();
  if(sum(q)<sum(preset.q))message('В городе не хватает войск. Выбраны доступные бойцы.')
 };
 function render(){
  const count=sum(q);
  rows.forEach(({sel,bar,minus,n,plus,label},i)=>{
   let j=i*5+tiers[i],m=stock[j],v=q[j],total=sum(q.slice(i*5,i*5+5));
   sel.value=tiers[i];Array.from(sel.options).forEach((o,t)=>o.textContent='T'+(t+1)+(q[i*5+t]?' •':''));
   bar.max=m||1;bar.value=v;bar.disabled=!m;
   n.max=m;n.value=v;minus.disabled=!v;plus.disabled=v>=m||count>=capacity();
   label.textContent='из '+fmt(m)+(total>v?' · ещё '+fmt(total-v):'')
  });
  el('[data-time]').textContent=count?'≈ '+timing():'—';el('[data-count]').textContent=fmt(count)+' / '+fmt(capacity());
  el('.mBar div').style.width=(count/capacity()*100)+'%';
  el('[data-save]').disabled=!count;el('[data-restore]').disabled=!preset;el('[data-send]').disabled=!count||busy;
  message(!count?'Добавьте бойцов.':(q.slice(15).some(Boolean)?'Орудия замедляют марш. ':'')+'• Выбранные уровни суммируются. В городе останется '+fmt(sum(stock)-count)+'.')
 }
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 el('[data-send]').onclick=async()=>{
  if(!sum(q)||busy)return;
  busy=true;d.setAttribute('aria-busy','true');
  const buttons=all('button,input,select').filter(x=>!x.disabled);buttons.forEach(x=>x.disabled=true);
  message('Сервер проверяет приказ…');
  try{
   if(await send({q:q.slice(),heroes:heroes.slice(),delay:delay()})){
    d.close();d.remove();return
   }
   message('Приказ не принят. Проверьте цель и доступность армии.')
  }catch(e){message(e.message||'Нет ответа. Проверьте состояние армии на карте.')}
  finally{busy=false;buttons.forEach(x=>x.disabled=false);d.removeAttribute('aria-busy')}
 };
 paintHeroes();auto();d.showModal();
};
})();
