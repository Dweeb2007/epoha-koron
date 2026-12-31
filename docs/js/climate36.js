// Shared purely cosmetic simulation. The conquest schedule is kept on the server.
;(()=>{
'use strict';
const id=k=>document.getElementById(k),lands=['США','Бразилия','Франция','Украина','Италия','Египет','Индия','Китай','Австралия'],
 keys=[3,2,0,1,5,6,7,8], cap=['Вашингтон','Бразилиа','Париж','Киев','Рим','Каир','Нью-Дели','Пекин','Канберра'],
 groups={season:['Время года',{auto:'Авто',spring:'Весна',summer:'Лето',autumn:'Осень',winter:'Зима'}],
 light:['Свет',{auto:'Авто',dawn:'Рассвет',day:'День',dusk:'Закат',night:'Ночь'}],
 weather:['Погода',{auto:'Авто',clear:'Ясно',cloud:'Облака',mist:'Туман',rain:'Дождь',storm:'Гроза',snow:'Снег'}],
 quality:['Качество',{auto:'Авто',eco:'Экономия',rich:'Высокое'}],motion:['Анимация',{auto:'Системная',off:'Уменьшить'}]};
const cfg={},read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const pref=read('crown36')||read('sky28')||{};
for(const [k,[,m]] of Object.entries(groups))cfg[k]=Object.hasOwn(m,pref[k])?pref[k]:'auto';
const motion=matchMedia('(prefers-reduced-motion: reduce)'),clamp=x=>Math.max(0,Math.min(x,1)),fract=x=>x-Math.floor(x),smooth=x=>clamp(x)**2*(3-2*clamp(x));
let clock=Date.now,identity=null,home=null,preview=null,modal=null,elapsed=0,anchor=0;
const land=()=>preview??home??3;
function remember(snapshot){
 if(!snapshot||!Number.isFinite(snapshot.now))return;
 elapsed=snapshot.now;anchor=performance.now();
 const i=snapshot.self?.land;
 home=keys.includes(i)?i:null;
 if(identity&&read('land36.'+identity)!==home)save('land36.'+identity,home);
}
function init(uid,now){clock=now;if(uid===identity)return;identity=uid;elapsed=0;preview=null;
 const i=read('land36.'+uid);home=uid&&keys.includes(i)?i:null}
const seasons=['spring','summer','autumn','winter'],forecast={
 spring:'clear cloud clear rain mist clear cloud storm',summer:'clear cloud clear mist clear storm clear rain',
 autumn:'clear mist cloud rain clear storm mist cloud',winter:'clear cloud snow clear mist snow cloud snow'
};
function state(){
 const t=elapsed?elapsed+Math.max(0,performance.now()-anchor):clock(),cycle=fract(t/1440000),
 alt=Math.cos(cycle*Math.PI*2),s=cfg.season==='auto'?seasons[Math.floor(t/86400000)%4]:cfg.season,
 daylight=cfg.light==='auto',dawn=daylight?cycle>.5:cfg.light==='dawn',
 dusk=daylight?smooth(1-Math.abs(alt)*2.45):+['dawn','dusk'].includes(cfg.light),
 night=daylight?smooth((.32-alt)/.88):cfg.light==='night'?1:dusk*.47,
 light=daylight?(dusk>.33?(dawn?'dawn':'dusk'):night>.55?'night':'day'):cfg.light,
 set=forecast[s].split(' '),weather=cfg.weather==='auto'?set[Math.floor(t/240000)%set.length]:cfg.weather,
 reduced=motion.matches||cfg.motion==='off',eco=cfg.quality==='eco'||(cfg.quality==='auto'&&!!window.Mobile30?.eco?.());
 return {season:s,weather,light,night,dusk,dawn,reduced,eco,land:land(),t,auto:daylight,cycle}
}
const symbols={day:'☀',night:'☾',dawn:'◒',dusk:'◓',clear:'☀',rain:'☂',storm:'ϟ',mist:'≋',snow:'❄',cloud:'☁'};
function title(s){return (symbols[s.weather==='clear'?s.light:s.weather]||'')+' '+groups.season[1][s.season]+' · '+groups.weather[1][s.weather]}
function audio(){
 const c=state();return {night:c.night>.62,dusk:c.dusk>.3,morning:c.light==='dawn',weather:c.weather==='storm'?'amb_storm':c.weather==='rain'?'amb_rain':null}
}
function refresh(){
 for(const k of ['motion','quality','light','weather'])window.Sky28?.set(k+':'+(k==='light'&&cfg[k]==='dawn'?'dusk':k==='weather'&&['snow','cloud'].includes(cfg[k])?'clear':cfg[k]));
 save('crown36',cfg);window.dispatchEvent(new Event('scene36'))
}
const css=document.createElement('style');css.textContent=`
#air36{touch-action:pan-y;overscroll-behavior:contain;scroll-padding:62px 0;box-sizing:border-box;width:min(572px,95vw);max-width:95vw;max-height:93vh;max-height:93dvh;overflow:auto;background:linear-gradient(145deg,#143a55,#071d30);border:1.5px solid #f0c36b;border-radius:20px;color:#fbf6dd;font:500 clamp(13px,1.5vw,16px)/1.32 Rubik,system-ui;padding:0 15px 14px;box-shadow:0 8px 36px #04162988}
#air36::backdrop{background:#06152c77}
#air36 header,#air36 footer{background:#102f47;display:flex;align-items:center;justify-content:space-between;padding:9px 0;position:sticky;top:0;gap:8px;z-index:1}
#air36 header{font-size:1.12em;color:#ffda86}#air36 footer{bottom:-14px;background:#0c2439}
#air36 p{margin:7px 0;color:#bcdce7;font-weight:400}#air36 h4{color:#ffde91;margin:11px 0 5px;font-size:1em}
#air36 nav{display:flex;gap:5px;flex-wrap:wrap}
#air36 button{min-height:40px;padding:6px 10px;flex:1;background:#1c455e;font:inherit;border:1px solid #5486a4;border-radius:10px}
#air36 header button{flex:none;font-size:18px;width:40px}
#air36 button[aria-pressed=true],#air36 button.go36{background:linear-gradient(#ffe595,#e6ac4e);color:#34230d;border-color:#ffe199}
#air36 select{width:100%;min-height:42px;font:inherit;padding:6px;border:1px solid #6891a9;border-radius:10px;background:#0c2c48;color:#fff}
#game #hud.city35 #plate.air36{display:block;max-width:calc(100vw - 460px);cursor:pointer;pointer-events:auto;padding:0 14px;height:32px;font-size:13px;line-height:32px}
#game #port.land36{background:#6f9844}#port.land36 #pbg{display:none}
#port.land36>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#port.land36 #pobj [data-tap]{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;cursor:pointer;outline-offset:1px}
#port.land36 .plot36{display:grid;place-items:center}
#port.land36 .plot36 b{display:grid;place-items:center;color:#fffce5;background:#173a37b3;border:2px solid #f5d689;width:46px;height:46px;border-radius:50%;text-shadow:0 1px 2px #0d2a30;font:500 32px/1 Rubik}
#port.land36 .plot36.lock36 b{width:32px;height:32px;background:#1e30347d;opacity:.85}
#port.land36 .mark36{position:absolute;left:50%;top:-3%;transform:translate(-50%,-50%) scale(var(--k,1));min-width:29px;height:29px;border-radius:50%;background:#fff0bc;border:2px solid #885021;box-shadow:0 2px 3px #2b17097d;display:grid;place-items:center;color:#513217;font:700 14px Rubik;pointer-events:none}
#port.land36 .mark36 img{width:24px;height:24px;object-fit:contain}
#port.land36 .mark36:after{content:"";position:absolute;left:50%;bottom:-5px;transform:translateX(-50%);border:5px solid transparent;border-top-color:#fff0bc;border-bottom:none}
#port.land36 #pier{transform:translate(-50%,-50%);width:146px;height:110px;left:768px;top:842px}
#earth35 .coords.air36{pointer-events:auto;cursor:pointer;color:#fff7cf;border:1px solid #ffdd8d88;font-size:12px;line-height:1.3;padding:4px 10px;font-weight:600}
@media(max-width:735px){#game #hud.city35 #plate.air36{max-width:calc(100vw - 400px);font-size:12px;padding:0 7px}}
@media(max-width:555px){#game #hud.city35 #plate.air36{display:none}}
`;document.head.append(css);
function menu(inWorld=false){
 if(modal?.open)return;
 const d=modal=document.createElement('dialog');d.id='air36';d.ariaLabel='Свет и погода';
 document.body.append(d);
 d.onclose=()=>{d.remove();if(modal===d)modal=null};
 function draw(){
  const old=d.scrollTop,s=state();
  d.innerHTML=`<header><strong>${title(s)} · ${groups.light[1][s.light]}</strong><button data-end aria-label="Закрыть">×</button></header>
   <p>Сутки в игре длятся 24 минуты. Погода меняется каждые 4 минуты, время года — раз в день по UTC. Это не влияет на походы и сроки войны.</p>
   ${Object.entries(groups).map(([k,[label,m]])=>`<h4>${label}</h4><nav>${Object.entries(m).map(([v,name])=>`<button data-setting="${k}:${v}" aria-pressed="${cfg[k]===v}">${name}</button>`).join('')}</nav>`).join('')}
   ${inWorld?'':`<h4>Облик города · ${lands[s.land]}</h4><select aria-label="Архитектура города"><option value="-1">${home==null?'До выбора страны · Киев':'Моя страна · '+cap[home]}</option>${keys.map(i=>`<option value="${i}" ${preview===i?'selected':''}>${lands[i]} · ${cap[i]}</option>`).join('')}</select><p>Примерка доступна до выхода на карту. Страна, здания и прогресс сохраняются.</p>`}
   <footer><button data-sun>Солнечный вид</button><button data-reset>Вернуть авто</button><button data-end class="go36">Готово</button></footer>`;
  d.scrollTop=old;
 }
 d.onchange=e=>{if(e.target.tagName==='SELECT'){const i=Number(e.target.value);preview=keys.includes(i)?i:null;refresh();draw()}};
 d.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-end')){d.close();return}
  if(b.hasAttribute('data-sun')){cfg.season='summer';cfg.light='day';cfg.weather='clear'}
  else if(b.hasAttribute('data-reset')){Object.keys(cfg).forEach(k=>cfg[k]='auto');preview=null}
  else if(b.dataset.setting){const [k,v]=b.dataset.setting.split(':');cfg[k]=v}
  refresh();draw()
 };
 draw();d.showModal()
}
// A single transparent canvas per visible scene. Effects never change hit areas.
function effects(root,before){
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';root.insertBefore(canvas,before);
 const c=canvas.getContext('2d');let prior=-200,signature='',sz='',cleared=false;
 function draw(ms,s,strength=1){
  const w=root.clientWidth,h=root.clientHeight,kind=s.weather,stamp=[w,h,kind,s.reduced,s.season,s.eco,strength].join(':');
  if(!w||!h||!c)return;
  if(signature===stamp&&(s.reduced||ms-prior<(s.eco?84:40)))return;
  prior=ms;signature=stamp;
  if(strength<=0||kind==='clear'&&s.season!=='spring'&&s.season!=='autumn'){
   if(!cleared)c.clearRect(0,0,w,h);cleared=true;return
  }
  cleared=false;const scale=s.eco?.72:1;
  if(sz!==[w,h,scale].join()){sz=[w,h,scale].join();canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);c.setTransform(scale,0,0,scale,0,0)}
  c.clearRect(0,0,w,h);c.save();c.globalAlpha=strength;
  const t=s.reduced?0:(s.t%86400000)/1000,n=s.eco?45:96;
  if(kind==='mist'||kind==='cloud'){
   for(let i=0;i<6;i++){
    const x=(fract(t*.012+i*.618)*1.8-.4)*w,y=fract(i*.414+.11)*h;
    c.save();c.translate(x,y);c.scale(2.1,.8);const r=h*.53,g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,kind==='mist'?'rgba(231,246,250,.17)':'rgba(31,53,65,.07)');g.addColorStop(1,'rgba(219,236,255,0)');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
   }
  }
  if(kind==='storm'||kind==='rain'){
   c.fillStyle=kind==='storm'?'#09274b29':'#13385c12';c.fillRect(0,0,w,h);
   c.strokeStyle='#d9f4ffa3';c.lineWidth=1;c.beginPath();
   for(let i=0;i<n*(kind==='storm'?2:1);i++){
    const y=fract(i*.61+t*(.86+i%7*.066))*h,x=fract(i*.753-t*.07-y*.32/w)*w;
    c.moveTo(x,y);c.lineTo(x-4,y+11+i%7)
   }c.stroke();
   if(kind==='storm'&&!s.reduced&&t%19<1){const a=1-t%19;c.fillStyle='rgba(221,239,255,'+.22*a*a+')';c.fillRect(0,0,w,h)}
  }else if(!s.reduced||kind==='snow'){
   const snow=kind==='snow',aut=s.season==='autumn';
   if(snow||aut||s.season==='spring')for(let i=0;i<(snow?n*1.6:n*.22);i++){
    let y=fract(i*.418+t*(.086+i%5*.022))*h,x=fract(i*.613+t*.014+.016*Math.sin(t+i))*w;
    c.fillStyle=snow?'#f9ffffdb':aut?'#f79e39cd':'#fff1f0df';c.beginPath();c.ellipse(x,y,1+i%3*.45,snow?1.6:3,t+i,0,Math.PI*2);c.fill()
   }
  }c.restore()
 }
 return {draw,remove:()=>canvas.remove()}
}
window.Air36={state,menu,init,remember,land,title,audio,cap,lands,effects,get home(){return home},unpreview(){preview=null}};
})();
