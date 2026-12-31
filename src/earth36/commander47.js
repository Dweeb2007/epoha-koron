import * as T from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {astridPortrait,loadAstrid} from './astrid48.js';
import {character47} from './commander47-model.js';
import {catalog47} from './commanders47-data.js';
const CLASS=['Пехота','Кавалерия','Лучники','Осадные'],STATS=['Атака','Защита','Здоровье','Скорость','Добыча'],branch=['Атака','Оборона','Выносливость','Штурм','Скорость','Снабжение','Тактика','Стойкость','Разведка','Логистика'],branchStat=[0,1,2,0,3,4,0,1,3,4],GEAR=['Шлем','Доспех','Оружие','Пояс','Сапоги','Знак отличия'],gemNames=['Нет','Рубин','Сапфир','Изумруд','Опал','Янтарь'],setNames=['Нет','Буря','Бастион','Стремительность'],relicNames=['Нет','Клинок стража','Печать крепости','Камень жизни'];
const colors=['#8a9a84','#88b199','#6497c9','#b49bd7','#e7ad59','#efcf73'];
const icon=['troop_infantry','troop_cavalry','troop_archer','troop_siege'];
const esc=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt=n=>(+n||0).toLocaleString('ru-RU');
const css=`
#commanders47{margin:auto;padding:0;border:1px solid #a28c61;border-radius:20px;width:min(1220px,calc(100vw - 12px));height:min(820px,calc(100dvh - 12px));max-width:none;max-height:none;color:#f7ebd2;background:#192524;font:500 14px/1.35 system-ui,sans-serif;overflow:hidden;box-shadow:0 12px 80px #050e11a0}
#commanders47[open]{display:flex;flex-direction:column}#commanders47::backdrop{background:#101c1cd9}#commanders47 *{box-sizing:border-box}
#commanders47 button,#commanders47 select,#commanders47 input{color:inherit;font:inherit;min-height:38px;touch-action:manipulation}
#commanders47 button{border:1px solid #8a7959;border-radius:9px;background:linear-gradient(#3c5048,#273934);padding:7px 11px;cursor:pointer;box-shadow:0 2px 4px #121c1b7a}
#commanders47 button[aria-pressed=true]{border-color:#f2ce85;background:#766046}#commanders47 button:disabled{opacity:.47;cursor:default}#commanders47 button:not(:disabled):hover{filter:brightness(1.15)}#commanders47 :focus-visible{outline:2px solid #fad486;outline-offset:2px}
#commanders47 .c47head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 15px;background:linear-gradient(115deg,#252f29,#34453e);border-bottom:1px solid #948460;flex:none}
#commanders47 .c47head strong{font:700 clamp(17px,2.4vw,25px)/1.05 Georgia,serif;color:#f4d69c}#commanders47 .c47head small{display:block;color:#bac4b1;font-size:12px;margin-top:3px}
#commanders47 .c47close{font-size:22px;width:44px;height:40px;padding:0}
#commanders47 .c47main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(120px,18%) minmax(0,1fr) minmax(248px,34%);overflow:hidden}
#commanders47 .c47list{min-width:0;overflow:hidden;display:flex;flex-direction:column;background:#172724;border-right:1px solid #726b54;padding:8px;gap:7px}
#commanders47 .c47list input,#commanders47 .c47list select{width:100%;background:#10211e;border:1px solid #697963;border-radius:7px;padding:5px 8px;color:#e7e4d2;min-width:0}
#commanders47 .c47cards{overflow:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;grid-auto-rows:clamp(81px,10vw,106px);gap:6px;scrollbar-width:thin}
#commanders47 .c47card{padding:4px!important;min-height:0;height:100%;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0;max-height:100%;border:1px solid var(--rarity,#b7a181);background:linear-gradient(150deg,#435047,#151e1a);position:relative;overflow:hidden}
#commanders47 .c47card[aria-selected=true]{outline:2px solid #ffe2a0;background:#5c5945;box-shadow:0 0 14px #ebc07588}
#commanders47 .c47card .c47face{width:100%;flex:1;height:56px;min-height:34px;background-color:#364b42;background-position:var(--portrait-pos42,center);background-size:var(--portrait-size42,cover);background-image:var(--harbor-art);border-radius:5px;overflow:hidden}
#commanders47 .c47card b{font-size:clamp(9px,1.1vw,12px);overflow:hidden;max-width:100%;white-space:nowrap;text-overflow:ellipsis}
#commanders47 .c47card small{font-size:10px;color:#f4d18a;white-space:nowrap}#commanders47 .c47card.lock .c47face{filter:saturate(.5) brightness(.62)}
#commanders47 .c47stage{position:relative;min-width:0;min-height:0;background:radial-gradient(ellipse at 50% 18%,#e5d3a6 0,#829782 38%,#435a4f 75%,#172b28 100%);overflow:hidden}
#commanders47 .c47stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
#commanders47 .c47stage canvas:active{cursor:grabbing}#commanders47 .c47plate{position:absolute;bottom:12px;left:0;right:0;text-align:center;pointer-events:none;text-shadow:0 2px 3px #101713}
#commanders47 .c47plate b{display:block;font:700 clamp(17px,2vw,29px) Georgia,serif;color:#fff2cf}#commanders47 .c47plate small{color:#ffe6bb}#commanders47 .c47controls{position:absolute;top:8px;right:8px;display:flex;gap:4px}
#commanders47 .c47controls button{min-height:34px;padding:4px 9px;background:#24332fca}#commanders47 .c47fallback{position:absolute;inset:7% 8% 13%;background-image:var(--harbor-art);background-size:var(--portrait-size42,contain);background-position:var(--portrait-pos42,center);background-repeat:no-repeat}
#commanders47 .c47info{min-width:0;min-height:0;background:linear-gradient(145deg,#334238,#1c2e2a);display:flex;flex-direction:column;border-left:1px solid #8d7957;overflow:hidden}
#commanders47 .c47summary{padding:12px 14px 7px;flex:none}#commanders47 .c47summary h2{font:700 clamp(18px,2.3vw,29px)/1.05 Georgia,serif;margin:5px 0;color:#ffe0a4}
#commanders47 .c47pill{display:inline-flex;align-items:center;gap:5px;color:#c3dfbc;font-size:12px}#commanders47 .c47pill img{width:26px;height:26px;object-fit:contain}
#commanders47 .c47stars{font-size:21px;letter-spacing:2px;color:#ebbd6f;text-shadow:0 1px 3px #0f1713}#commanders47 .c47stars em{font-style:normal;color:#5e6d60}
#commanders47 .c47xp{height:7px;border-radius:7px;background:#102522;overflow:hidden;margin:4px 0}#commanders47 .c47xp i{display:block;height:100%;background:linear-gradient(90deg,#b89456,#f4d788)}
#commanders47 .c47tabs{display:grid;grid-template-columns:repeat(2,1fr);gap:4px;padding:7px 9px;border-top:1px solid #5e6b57;flex:none}#commanders47 .c47tabs button{padding:5px 6px;font-size:12px}
#commanders47 .c47tabs button.on{background:#a58c54;color:#152823;border-color:#ffe8a5;font-weight:800}
#commanders47 .c47body{overflow:auto;min-height:0;flex:1;padding:10px 12px;scrollbar-width:thin;overscroll-behavior:contain}
#commanders47 .c47body p{margin:0 0 9px;color:#cdd6c2;font-size:12px}
#commanders47 .c47row{background:#172924b8;border:1px solid #53664f;border-radius:10px;padding:9px;margin-bottom:7px;display:flex;align-items:center;justify-content:space-between;gap:7px}
#commanders47 .c47row b{font-size:13px;display:block;color:#fae1b0}#commanders47 .c47row small{display:block;color:#b5c5b0;font-size:11px}
#commanders47 .c47row button{font-size:12px;min-width:58px;padding:6px}
#commanders47 .c47boost{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}#commanders47 .c47boost div{border:1px solid #6b765d;border-radius:9px;text-align:center;padding:7px;background:#20352d}
#commanders47 .c47boost b{display:block;font-size:19px;color:#b7e9b8}#commanders47 .c47boost small{color:#d0d5c1}
#commanders47 .c47talent{position:relative;margin-bottom:12px}#commanders47 .c47dots{display:flex;gap:3px;margin:5px 0}#commanders47 .c47dots i{width:10px;height:10px;border-radius:50%;background:#43574d;border:1px solid #677e65}#commanders47 .c47dots i.on{background:#d8ad5d;border-color:#e4c983}
#commanders47 .c47footer{flex:none;display:flex;gap:5px;align-items:center;padding:6px 10px;background:#172723;border-top:1px solid #8b7e5c;min-height:36px;font-size:12px;color:#c7d6be}#commanders47 .c47footer span{overflow-wrap:anywhere}
#commanders47 .c47wallet{font-size:11px;display:flex;gap:5px 12px;flex-wrap:wrap;justify-content:flex-end;color:#f0d49f}#commanders47 .c47wallet span{white-space:nowrap}
#commanders47 .c47primary{background:linear-gradient(#bc9b58,#876a34);color:#1b271c;font-weight:bold}
#commanders47 .c47gear{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-bottom:10px}
#commanders47 .c47gear button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 2px;line-height:1.15;font-size:11px}
#commanders47 .c47gear img{width:39px;height:36px;object-fit:contain}#commanders47 .c47gear .on{border-color:#f2ce85;background:#6c5c39}
#commanders47 .c47options{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0 9px}#commanders47 .c47options button{font-size:11px;padding:5px 8px}
@media(max-width:700px){#commanders47 .c47main{grid-template-columns:82px minmax(0,1fr) minmax(224px,42%)}#commanders47 .c47cards{grid-template-columns:1fr}#commanders47 .c47list{padding:5px}#commanders47 .c47list input,#commanders47 .c47list select{font-size:10px;padding:3px;min-height:30px}#commanders47 .c47summary{padding:8px}#commanders47 .c47body{padding:7px}#commanders47 .c47head{padding:6px 8px}#commanders47 .c47wallet{gap:2px 8px}#commanders47 .c47controls{left:4px;right:4px;justify-content:center}#commanders47 .c47controls button{padding:3px 6px;font-size:12px}#commanders47 .c47card small{font-size:9px}}
@media(max-width:510px) and (orientation:portrait){#commanders47 .c47main{display:grid;grid-template-columns:1fr;grid-template-rows:100px minmax(155px,34%) minmax(0,1fr)}#commanders47 .c47list{flex-direction:row;border-right:none;border-bottom:1px solid #7c7455}#commanders47 .c47filters{width:77px;display:flex;flex-direction:column;gap:5px;flex:none}#commanders47 .c47cards{display:flex;overflow-y:hidden;overflow-x:auto;align-items:stretch;flex:1}#commanders47 .c47card{width:65px;height:84px;max-height:none;flex:none}#commanders47 .c47info{border-left:none;border-top:1px solid #7c7455}#commanders47 .c47summary{padding:5px 9px}#commanders47 .c47summary h2{font-size:19px;margin:2px 0}#commanders47 .c47stars{font-size:16px}#commanders47 .c47tabs{grid-template-columns:repeat(4,1fr);padding:4px;gap:3px}#commanders47 .c47tabs button{padding:4px 2px;font-size:10px;min-height:32px}#commanders47 .c47head small{display:none}#commanders47 .c47wallet{font-size:10px}#commanders47 .c47plate{bottom:5px}#commanders47 .c47plate b{font-size:16px}#commanders47 .c47controls{justify-content:flex-end}#commanders47 .c47footer{font-size:11px}}
@media(max-height:450px) and (orientation:landscape){#commanders47 .c47head{padding:4px 9px}#commanders47 .c47head small{display:none}#commanders47 .c47summary{padding:5px 8px}#commanders47 .c47summary h2{font-size:20px;margin:2px 0}#commanders47 .c47stars{font-size:15px}#commanders47 .c47tabs{padding:3px 5px;grid-template-columns:repeat(4,1fr);gap:3px}#commanders47 .c47tabs button{font-size:10px;padding:3px;min-height:30px}#commanders47 .c47body{padding:5px}#commanders47 .c47footer{min-height:28px;padding:3px 8px}}
#commanders47 .astridClips{position:absolute;top:8px;left:8px;width:99px;min-height:34px;border:1px solid #a28c61;border-radius:9px;background:#24332fe8;padding:4px 6px;color:#f4d69c;cursor:pointer}
#commanders47 .c47stage[data-astrid=ready]{container-type:inline-size;background:radial-gradient(ellipse at 45% 28%,#f3e2bd 0%,#889e90 37%,#445f58 68%,#192d30 100%)}
#commanders47 .c47stage[data-astrid=ready] [data-zoom]{min-width:30px}
@media(max-height:450px),(max-width:510px){#commanders47 .c47stage[data-astrid=ready] .c47plate{bottom:3px;font-size:12px}}

#commanders47 .astridNote{position:absolute;bottom:13%;left:50%;transform:translateX(-50%);text-align:center;max-width:96%;width:max-content;pointer-events:none;border-radius:10px;padding:6px 11px;background:#142a29e8;color:#ffe2a7;font-size:12px}
#commanders47 .astridNote:empty{display:none}
#commanders47 .c47stage[data-astrid=loading] canvas{opacity:0}
#commanders47 .c47stage .c47controls button[aria-pressed=true]{background:#9d773c;color:#fff2d9}
#commanders47.c47showcase{width:min(860px,calc(100vw - 12px));height:min(940px,calc(100dvh - 12px))}
#commanders47.c47showcase .c47main{display:flex}
#commanders47.c47showcase .c47stage{flex:1}
#commanders47.c47showcase .c47footer{justify-content:center;text-align:center}
#commanders47 .c47stage[data-view=bust]{background:radial-gradient(ellipse at 46% 35%,#edd7aa 0%,#869789 33%,#415f59 61%,#182e31 100%)}
#commanders47 .c47stage[data-view=bust] .c47controls{left:4px;right:4px;justify-content:center}
#commanders47 .c47stage[data-view=bust] [data-walk]{display:none}
#commanders47 .c47stage[data-view=bust]:is([data-astrid=loading],[data-astrid=fallback])::before{content:"";position:absolute;inset:12px 6px 58px;background:url('assets/astrid-49/poster.webp') center/contain no-repeat;mask-image:none}
#commanders47 .c47stage[data-view=bust] .c47fallback{inset:9px 4px 55px}
#commanders47 .c47stage[data-astrid]:not([data-astrid=ready]) .c47controls,#commanders47 .c47stage[data-astrid=fallback] canvas{display:none}
#commanders47 .c47stage .astridRetry{position:absolute;top:8px;right:8px}
#commanders47 .c47stage[data-view=body] .c47controls{left:auto;justify-content:flex-end}
#commanders47 .c47stage [data-view-toggle]{color:#ffe2a4;border-color:#c5a367}
@container(max-width:550px){
 #commanders47 .c47stage[data-view=body] [data-walk]{display:none}
}
@container(max-width:435px){
 #commanders47 .c47stage[data-view=body] [data-attack]{display:none}
 #commanders47 .c47stage[data-astrid=ready] .c47controls button{font-size:12px;padding:4px 6px}
}
@container(max-width:320px){
 #commanders47 .astridClips{width:83px;font-size:12px;left:4px;padding:4px 2px}
 #commanders47 .c47stage[data-astrid=ready] .c47controls button{padding:4px}
}
@container(max-width:410px){
 #commanders47 .c47stage[data-view=body] .c47controls{display:grid;grid-template-columns:auto 32px;justify-items:end}
 #commanders47 .c47stage[data-view=bust] .c47controls{flex-wrap:wrap}
}
@media(max-width:510px) and (orientation:portrait),(max-height:450px){
 #commanders47:not(.c47showcase) .c47stage[data-view] .c47plate{display:none}
 #commanders47:not(.c47showcase) .c47stage[data-view=bust]:is([data-astrid=loading],[data-astrid=fallback])::before,#commanders47:not(.c47showcase) .c47stage[data-view=bust] .c47fallback{inset:5px}
}

#commanders47 .c47stage[data-view=bust].c47zoomed .c47plate{bottom:0;padding:18px 0 8px;background:linear-gradient(transparent,#112928e8)}
@media(max-width:510px) and (orientation:portrait){
 #commanders47:not(.c47showcase) .c47stage[data-view=bust][data-astrid=ready] .c47controls{display:grid;grid-template-columns:auto 1fr 36px;left:6px;right:6px;top:7px;gap:6px;pointer-events:none}
 #commanders47:not(.c47showcase) .c47stage[data-view=bust] .c47controls button{pointer-events:auto;min-height:36px}
 #commanders47 .c47stage[data-view=bust] [data-view-toggle]{grid-area:1/1}
 #commanders47 .c47stage[data-view=bust] [data-hd]{grid-area:2/1}
 #commanders47 .c47stage[data-view=bust] [data-attack]{grid-area:3/1}
 #commanders47 .c47stage[data-view=bust] [data-zoom="1"]{grid-area:1/3}
 #commanders47 .c47stage[data-view=bust] [data-zoom="-1"]{grid-area:2/3}
}
`;
function portrait(el,id){
 if(id!=='astrid')return window.CrownArt42?.paint(el,id);
 if(!el)return false;
 el.style.setProperty('--harbor-art','url("'+astridPortrait+'")');
 el.style.setProperty('--portrait-size42','cover');
 el.style.setProperty('--portrait-pos42','center 38%');
 return true;
}
function dispose(o){const mats=new Set();o?.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material){for(const m of Array.isArray(c.material)?c.material:[c.material])mats.add(m)}});mats.forEach(m=>m.dispose())}
function stage47(host){
 const cv=document.createElement('canvas');host.prepend(cv);
 let renderer,camera,scene,model,raf=0,ro,zoom=1,angle=.10,drag=null,att=0,last=0,walk=false;
 try{
 renderer=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 camera=new T.OrthographicCamera(-2.7,2.7,2.7,-2.7,.1,100);camera.position.set(3.0,3.35,10);camera.lookAt(0,2.05,0);
 scene=new T.Scene();const hemi=new T.HemisphereLight('#ffe8c5','#44665e',2.0);scene.add(hemi);let light=new T.DirectionalLight('#fff2d4',3.4);light.position.set(-5,8,6);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-4,right:4,top:5,bottom:-4,near:.1,far:18});light.shadow.bias=-.0003;scene.add(light);let rim=new T.DirectionalLight('#a0d2da',1.7);rim.position.set(3,5,-5);scene.add(rim);
 const fill=new T.DirectionalLight('#bad6ff',0);
 fill.position.set(4,1,2);scene.add(fill);
 const floor=new T.Mesh(new T.CircleGeometry(2.3,64),new T.MeshStandardMaterial({color:'#a9a28a',roughness:.92}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const plinth=new T.Mesh(new T.CylinderGeometry(2.30,2.43,.23,48),new T.MeshStandardMaterial({color:'#766e58',roughness:.9}));plinth.position.y=-.13;plinth.receiveShadow=true;scene.add(plinth);
 const ring=new T.Mesh(new T.TorusGeometry(2.04,.022,5,64),new T.MeshStandardMaterial({color:'#d0bb7e',metalness:.27,roughness:.65}));ring.rotation.x=-Math.PI/2;ring.position.y=.012;scene.add(ring);
 const rock=new T.MeshStandardMaterial({color:'#7d8a78',roughness:1});const wood=new T.MeshStandardMaterial({color:'#476854',roughness:1});
 const backdrop=new T.Group();scene.add(backdrop);
 for(let i=0;i<5;i++){let a=Math.PI*(.93+i*.25),x=3.6*Math.cos(a),z=3.2*Math.sin(a)-.6;let p=new T.Mesh(new T.CylinderGeometry(.24,.30,2.8+(i%2)*.4,9),rock);p.position.set(x,1.25,z);backdrop.add(p);let cap=new T.Mesh(new T.BoxGeometry(.66,.20,.66),rock);cap.position.set(x,2.8+(i%2)*.2,z);backdrop.add(cap);for(let j=0;j<3;j++){let leaf=new T.Mesh(new T.IcosahedronGeometry(.42+j*.09,1),wood);leaf.position.set(x+.43*Math.sin(j),.25+j*.24,z+.35);backdrop.add(leaf)}}
 let astrid=null, pending=null, lift=0, environment=null;
 const controls=host.querySelector('.c47controls'),plate=host.querySelector('.c47plate');
 const action=controls.querySelector('[data-attack]'),step=controls.querySelector('[data-walk]');
 const button=(label,attr)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.setAttribute(attr,'');return b;
 };
 const quality=button('4K','data-hd'),toggle=button('В рост','data-view-toggle');
 quality.setAttribute('aria-label','Детализация 4K');
 const retry=button('Повторить','data-retry');retry.className='astridRetry';
 const note=document.createElement('div');
 note.className='astridNote';note.setAttribute('role','status');host.append(note);
 function message(t){note.textContent=t}
 const studio=new T.Group();
 studio.visible=false;scene.add(studio);
 studio.add(new T.HemisphereLight(0xfff0e0,0x997577,.82));
 function key(color,power,x,y,z){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);studio.add(l);return l;
 }
 const sun=key(0xffe6cc,2.28,-4.2,8.43,6.75);
 sun.target.position.y=2.03;studio.add(sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:4,far:17});
 sun.shadow.bias=-.00011;sun.shadow.normalBias=.010;sun.shadow.intensity=.70;
 key(0xc1ddff,.975,4,1,2);key(0xffd39b,4.05,1,2,-3);key(0xd8e5ff,2.48,-2,0,-3);
 function isBust(){return astrid?.view==='bust'}
 function reflections(){
  if(environment)return;
  const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  try{environment=pm.fromScene(room,.04)}finally{room.dispose();pm.dispose()}
 }
 // Leave space for the sword on the three overhead actions in full-length view.
 function trackWeapon(){
  const high=['Attack','Skill','Victory'].includes(astrid.select.value);
  const goal=high?1:0;
  if(lift===goal)return;
  lift+=(goal-lift)*(high ? .44 : .18);
  if(Math.abs(lift-goal)<.001)lift=goal;
  size();
 }
 let width=0,height=0;
 function size(){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  if(w!==width||h!==height){renderer.setSize(w,h,false);width=w;height=h}
  const aspect=w/h;
  let hh;
  if(isBust()){
   const sideControls=getComputedStyle(controls).display==='grid';
   const top=sideControls?5:controls.offsetHeight+14,bottom=plate.offsetHeight?plate.offsetHeight+18:5;
   host.classList.toggle('c47zoomed',zoom>1);
   const fit=Math.min(Math.max(30,h-top-bottom)/4.02,(sideControls?w-122:w)/4.20)*zoom;
   hh=h*.5/fit;
   const y=1.90+(top-bottom)*.5/fit+Math.max(0,1-1/zoom)*1.63;
   camera.position.set(.025,y+.08,10);
   camera.lookAt(.025,y,0);
  }else{
   if(astrid){
    const center=1.93+.79*lift+Math.max(0,zoom-1)*1.05;
    camera.position.set(1.45,center+.99,10);
    camera.lookAt(0,center,0);
   }
   hh=(astrid?Math.max((h<340?2.78:2.48)+lift*.98,((aspect<.78?1.87:2.13)+lift*.76)/aspect):Math.max(2.45,2.15/aspect))/zoom;
  }
  Object.assign(camera,{left:-hh*aspect,right:hh*aspect,top:hh,bottom:-hh});
  camera.updateProjectionMatrix();
 }
 ro=new ResizeObserver(size);ro.observe(host);size();
 function frame(t){
  raf=requestAnimationFrame(frame);
  if(document.hidden||!host.isConnected||t-last<32||!model)return;
  last=t;
  model.rotation.y=angle+(isBust() ? -.141 : astrid ? .305 : 0);
  if(astrid){astrid.step(t*.001);if(!isBust())trackWeapon()}
  else model.userData.animate(t*.001,att?Math.min(1,(t-att)/900):0,walk);
  if(att&&t-att>900)att=0;
  renderer.render(scene,camera);
 }
 raf=requestAnimationFrame(frame);
 function zoomBy(d){zoom=Math.max(.8,Math.min(isBust()?2.05:1.52,zoom+d));size()}
 cv.onpointerdown=e=>{drag={x:e.clientX,angle};cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(drag)angle=drag.angle+(e.clientX-drag.x)*.012};
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>drag=null;
 cv.onwheel=e=>{e.preventDefault();zoomBy(-e.deltaY*.001)};
 function framing(){
  const bust=isBust();
  for(const node of [hemi,light,fill,rim,floor,ring,plinth])node.visible=!bust;
  studio.visible=bust;backdrop.visible=!astrid;
  scene.environment=bust?environment?.texture:null;scene.environmentIntensity=.32;
  camera.position.set(...(astrid?[1.45,2.92,10]:[3,3.35,10]));
  camera.lookAt(0,astrid?1.93:2.05,0);
  rim.position.set(...(astrid?[4,3,-3]:[3,5,-5]));
  rim.intensity=astrid?2.8:1.7;
  fill.intensity=astrid?1.02:0;
  renderer.toneMappingExposure=bust ? .955 : astrid ? 1.11 : 1.25;
  light.intensity=astrid?2.72:3.4;
  size();
 }
 function clearModel(){
  if(model)scene.remove(model);
  quality.remove();toggle.remove();retry.remove();
  message('');
  if(astrid){astrid.dispose();astrid=null;lift=0}
  else dispose(model);
  model=null;att=0;
  action.textContent='Приём';host.classList.remove('c47zoomed');
  delete host.dataset.view;delete host.dataset.astrid;delete host.dataset.quality;
 }
 function cancelLoad(){pending?.abort();pending=null}
 function resetView(){
  walk=false;step.setAttribute('aria-pressed','false');angle=.10;zoom=1;drag=null;
 }
 function showAstrid(view='bust',hd=false){
  cancelLoad();
  const controller=new AbortController();
  pending=controller;retry.remove();
  quality.disabled=true;toggle.disabled=true;
  message(hd?'Загрузка 4K…':'Загрузка Астрид…');
  if(!astrid){host.dataset.view=view;host.dataset.astrid='loading'}
  loadAstrid(hd,controller.signal,view).then(fresh=>{
   if(controller!==pending){fresh.dispose();return}
   if(view==='bust'&&!environment){
    try{reflections()}catch(e){console.warn('Studio lighting unavailable',e)}
   }
   const same=astrid?.view===view;
   const cycle=same?astrid.cycle:'Idle';
   if(!same)resetView();
   clearModel();
   astrid=fresh;
   model=astrid.root;scene.add(model);
   host.dataset.view=view;
   host.dataset.astrid='ready';
   host.dataset.quality=hd?'4k':'mobile';
   astrid.select.onchange=()=>{
    const name=astrid.select.value;
    if(['Idle','Walk','Run'].includes(name)){
     walk=name==='Walk';
     step.setAttribute('aria-pressed',String(walk));
    }
    astrid.play(name);
   };
   if(!isBust())host.append(astrid.select);
   action.textContent=isBust()?'Взгляд':'Приём';
   toggle.textContent=isBust()?'В рост':'Портрет';
   toggle.onclick=()=>showAstrid(isBust()?'body':'bust');
   toggle.disabled=quality.disabled=false;
   quality.setAttribute('aria-pressed',String(hd));
   quality.title=hd?'Вернуть стандартное качество':isBust()?'Загрузить текстуры 4K · 29 МБ':'Загрузить модель 4K · 39,5 МБ';
   quality.onclick=()=>showAstrid(view,!hd);
   controls.prepend(toggle,quality);
   astrid.play(cycle);
   framing();pending=null;
  }).catch(error=>{
   if(controller!==pending)return;
   pending=null;toggle.disabled=quality.disabled=false;
   if(!astrid){
    host.dataset.astrid='fallback';host.dataset.view='bust';
    message('Не удалось загрузить 3D');
    retry.onclick=()=>showAstrid();host.append(retry);
   }else message(astrid.view===view?'Не удалось сменить качество':'Не удалось загрузить другую модель');
   console.warn('Astrid unavailable',error);
  });
 }
 function set(h){
  if(h.id==='astrid'&&(astrid||pending))return;
  cancelLoad();clearModel();resetView();
  if(h.id==='astrid')showAstrid();
  else {model=character47(h);scene.add(model);framing()}
 }
 return {set,
  attack(){if(astrid)astrid.play(isBust()?'Glance':'Attack');else if(model)att=performance.now()},
  walk(){if(isBust())return false;walk=!walk;if(astrid)astrid.play(walk?'Walk':'Idle');return walk},
  zoom:zoomBy,
  destroy(){cancelLoad();cancelAnimationFrame(raf);ro.disconnect();clearModel();environment?.dispose();sun.shadow.dispose();light.shadow.dispose();dispose(scene);renderer.dispose();renderer.forceContextLoss()}
 };

 }catch(e){console.warn('Commander preview unavailable',e);if(renderer)renderer.dispose();
  cv.remove();
  const img=document.createElement('div');
  img.className='c47fallback';host.prepend(img);
  host.querySelector('.c47controls').style.display='none';
  host.closest('dialog').querySelector('.c47footer span').textContent='Для вращения и анимаций нужен WebGL.';
  return {set(h){
   img.removeAttribute('style');
   delete host.dataset.view;
   if(h.id==='astrid'){
    host.dataset.view='bust';
    img.style.backgroundImage="url('assets/astrid-49/poster.webp')";
    img.style.backgroundSize='contain';
   }else portrait(img,h.id);
   img.classList.remove('harbor-art','portrait-art42');
  },attack(){},walk(){return false},zoom(){},destroy(){}}
 }
}
let active=null;
function open(data,send){
 if(!data?.commanders?.length)return false;active?.close();
 const showcase=!send && data.commanders.length===1 && data.commanders[0].id==='astrid';
 const d=document.createElement('dialog');d.id='commanders47';d.ariaLabel='Полководцы';document.body.append(d);
 let state=data,selected=(data.commanders.find(h=>h.owned)||data.commanders[0]).idx,tab='stats',slot=1,busy=false,closed=false,modelSig='';
 const e=s=>d.querySelector(s);
 d.innerHTML=`<style>${css}</style><header class="c47head"><div><strong>Зал полководцев</strong><small data-collection></small></div><div class="c47wallet"></div><button data-close class="c47close" aria-label="Закрыть">×</button></header><div class="c47main"><aside class="c47list"><div class="c47filters"><input type="search" placeholder="Имя…" aria-label="Поиск полководца"><select aria-label="Фильтр"><option value="all">Все</option><option value="own">Открытые</option>${CLASS.map((c,i)=>'<option value="'+i+'">'+c+'</option>').join('')}</select></div><div class="c47cards" role="listbox"></div></aside><section class="c47stage"><div class="c47controls"><button data-zoom="-1" aria-label="Отдалить">−</button><button data-zoom="1" aria-label="Приблизить">+</button><button data-attack>Приём</button><button data-walk>Шаг</button></div><div class="c47plate"></div></section><section class="c47info"><div class="c47summary"></div><nav class="c47tabs">${[['stats','Развитие'],['talents','Таланты'],['skills','Навыки'],['gear','Снаряжение']].map(([k,v])=>'<button data-tab="'+k+'">'+v+'</button>').join('')}</nav><div class="c47body"></div></section></div><footer class="c47footer"><span role="status">Вращайте модель пальцем или мышью. Кнопки «−» и «+» меняют масштаб.</span></footer>`;
 if(showcase){
  d.classList.add('c47showcase');
  e('.c47list').remove();e('.c47info').remove();e('.c47wallet').remove();
  e('[data-collection]').textContent='Просмотр героя';
  e('[role=status]').textContent='Потяните, чтобы повернуть Астрид. Кнопки «−» и «+» меняют масштаб.';
 }
 d.showModal();const model=stage47(e('.c47stage'));
 function close(){if(closed)return;closed=true;model.destroy();d.close();d.remove();if(active?.dialog===d)active=null}
 active={dialog:d,close,update};d.onclose=close;d.oncancel=ev=>{ev.preventDefault();if(!busy)close()};
 const current=()=>state.commanders.find(h=>h.idx===selected),status=t=>e('.c47footer [role=status]').textContent=t;
 const act=(a,label,disabled=false,i=0,choice=0)=>`<button data-act="${a}" data-slot="${i}" data-choice="${choice}" ${disabled||busy?'disabled':''}>${label}</button>`;
 const row=(name,detail,button)=>`<div class="c47row"><div><b>${name}</b><small>${detail}</small></div>${button}</div>`;
 function list(){
  const filter=e('.c47filters select').value,q=e('input').value.toLowerCase().trim(),old=e('.c47cards'),top=old.scrollTop,left=old.scrollLeft;
  old.replaceChildren(...state.commanders.filter(h=>(filter==='all'||filter==='own'&&h.owned||String(h.affinity)===filter)&&h.name.toLowerCase().includes(q)).map(h=>{
    const b=document.createElement('button');b.className='c47card'+(h.owned?'':' lock');b.dataset.hero=h.idx;b.setAttribute('role','option');b.setAttribute('aria-selected',String(h.idx===selected));b.title=h.name;b.style.setProperty('--rarity',colors[h.rarity]||colors[1]);b.innerHTML='<div class="c47face"></div><b>'+esc(h.name)+'</b><small>'+(h.owned?'★'+h.stars+' · '+h.level:'Закрыт')+(h.busy?' · ⚑':'')+'</small>';portrait(b.firstChild,h.id);
    return b
  }));old.scrollTop=top;old.scrollLeft=left;
 }
 function details(){
 const h=current();if(!h)return;const c=state.self||{},off=!h.owned||h.busy,lv=h.level,s=h.stars,levelXP=50*lv*(lv-1),next=50*lv*(lv+1),bonus=h.bonus||[0,0,0,0,0];
 e('[data-collection]').textContent=state.commanders.filter(x=>x.owned).length+' / '+state.commanders.length+' открыто';
 e('.c47wallet').innerHTML=[['Золото',c.gold],['Еда',c.grain],['Дерево',c.timber],['Камень',c.stone],['Металл',c.metal]].map(([k,v])=>'<span>'+k+' '+fmt(v)+'</span>').join('');
 e('.c47summary').innerHTML=`<span class="c47pill"><img src="kv/ui/${icon[h.affinity]}.webp" alt="">${CLASS[h.affinity]} · ${esc(h.specialty)}</span><h2>${esc(h.name)}</h2><div class="c47stars">${'★'.repeat(s)}<em>${'☆'.repeat(6-s)}</em></div><div>Уровень <b>${lv}/60</b> · ${h.busy?'В походе':h.owned?'Готов':'Не открыт'}</div><div class="c47xp"><i style="width:${lv>=60?100:Math.max(0,Math.min(100,(h.xp-levelXP)/(next-levelXP)*100))}%"></i></div>`;
 e('.c47plate').innerHTML='<b>'+esc(h.name)+'</b><small>'+CLASS[h.affinity]+' · '+esc(h.specialty)+'</small>';
 let sig=h.idx+':'+h.gear.join(',');if(sig!==modelSig){modelSig=sig;model.set(h)}
 for(const b of d.querySelectorAll('[data-tab]'))b.classList.toggle('on',b.dataset.tab===tab);
 const body=e('.c47body'),scroll=body.scrollTop;
 if(!h.owned){body.innerHTML=`<p>Откройте полководца для двухместного командования армией. Требуется город уровня ${h.unlock}.</p>${row('Нанять',fmt(h.cost)+' золота · 100 еды · 100 дерева',act('hire','Открыть',c.level<h.unlock||c.gold<h.cost||c.grain<100||c.timber<100))}`;return}
 if(tab==='stats'){
  body.innerHTML=`<p>Бонусы на глобальной карте. Главный командир даёт 100%, помощник — 50%. Специализация добавляет +15% / +10% своим войскам.</p><div class="c47boost">${STATS.map((x,i)=>'<div><small>'+x+'</small><b>+'+(bonus[i]/10).toFixed(1)+'%</b></div>').join('')}<div><small>Вместимость</small><b>${fmt(60000+lv*1000)}</b></div></div>${row('Книга опыта · '+h.books,'+1 000 опыта',act('read','Читать',off||!h.books||lv>=60))}${row('Купить книгу','80 золота · 100 еды',act('book','Купить',off||c.gold<80||c.grain<100))}${row('Знаки отличия · '+h.shards,'Следующая звезда: '+(s*3)+' знаков, ур. '+(s*10),act('star','Звезда',off||s>=6||lv<s*10||h.shards<s*3))}${row('Купить знак','140 золота · 70 металла',act('shard','Купить',off||c.gold<140||c.metal<70))}`;
 }else if(tab==='talents'){
  let free=Math.max(0,lv-1-h.talents.reduce((a,b)=>a+b,0));
  body.innerHTML='<p>Свободно очков: <b>'+free+'</b>. Каждое очко даёт +0,3% к соответствующему параметру (до 30 на ветвь).</p>'+h.branches.map((b,i)=>`<div class="c47talent">${row(branch[b]+' · '+h.talents[i]+'/30',STATS[branchStat[b]]+' +' +(h.talents[i]*.3).toFixed(1)+'%',act('talent','+1',off||!free||h.talents[i]>=30,i+1))}<div class="c47dots">${Array.from({length:10},(_,n)=>'<i class="'+(h.talents[i]>n*3?'on':'')+'"></i>').join('')}</div></div>`).join('')+row('Сброс талантов','Вернуть все очки · 100 золота',act('reset','Сброс',off||!h.talents.some(Boolean)||c.gold<100));
 }else if(tab==='skills'){
 const base=catalog47.find(x=>x.idx===h.idx),primary=STATS[['attack','armor','hp','speed','cargo'].indexOf(base?.bonus)]||'Атака';
 body.innerHTML='<p>Навыки срабатывают автоматически в боевой системе. Каждый ранг добавляет 1,2% к параметру. Для улучшения нужны знаки отличия.</p>'+['Воинское мастерство','Стальная воля','Быстрый марш','Решающий удар'].map((x,i)=>row(x+' · '+h.skills[i]+'/5',(i===0?primary:STATS[[0,1,3,0][i]])+' · '+(s<i+1?'Открывается при '+(i+1)+' ★':'Цена: '+(1+h.skills[i])+' знаков'),act('skill','+1',off||s<i+1||h.skills[i]>=5||h.shards<1+h.skills[i],i+1))).join('')+row('Пробуждение',s===6&&lv===60&&h.skills.every(x=>x===5)?'Активно · +6% атаки и здоровья':'6 ★ · ур. 60 · все навыки V','');
 }else{
 const i=slot-1,n=h.gear[i]||0,k=n+1,m=h.polish[i]||0;
 const gearIcon=['stat_armor','stat_health','stat_attack','item_compass','stat_speed','action_quests'];
 body.innerHTML='<p>Чертежи: '+h.plans+' · Усиливайте каждую из шести ячеек.</p><div class="c47gear">'+GEAR.map((name,j)=>`<button data-gear="${j+1}" class="${slot===j+1?'on':''}"><img src="kv/ui/${gearIcon[j]}.webp" alt=""><b>${name}</b><small>${h.gear[j]||0}/5</small></button>`).join('')+'</div>'+
 row(GEAR[i]+' · ранг '+n,'Чертёж · '+100*k+' зол. · '+120*k+' мет. · '+50*k+' дер.',act('gear','Ковать',off||n>=5||!h.plans||c.gold<100*k||c.metal<120*k||c.timber<50*k,slot))+
 row('Чертёж','100 золота · 100 дерева',act('plan','Купить',off||c.gold<100||c.timber<100))+
 row('Заточка · '+m,'Снаряжение II · '+120*(m+1)+' металла · 80 зол.',act('polish','+1',off||n<2||m>=5||c.gold<80||c.metal<120*(m+1),slot))+
 '<p>Самоцвет: '+gemNames[h.gems[i]]+' · III ранг · 180 зол., 120 камня</p><div class="c47options">'+gemNames.slice(1).map((x,j)=>act('gem',x,off||n<3||h.gems[i]===j+1||c.gold<180||c.stone<120,slot,j+1)).join('')+'</div>'+
 '<p>Комплект: '+setNames[h.sets[i]]+' · III ранг · 200 зол., 200 мет. (2/4/6 частей)</p><div class="c47options">'+setNames.slice(1).map((x,j)=>act('set',x,off||n<3||h.sets[i]===j+1||c.gold<200||c.metal<200,slot,j+1)).join('')+'</div>'+
 '<p>Артефакт: '+relicNames[h.relic]+' · 4 ★ · 1500 зол., 1000 камня</p><div class="c47options">'+relicNames.slice(1).map((x,j)=>act('relic',x,off||s<4||h.relic===j+1||c.gold<1500||c.stone<1000,0,j+1)).join('')+'</div>';
 }
 body.scrollTop=scroll;
 }
 function update(next){if(showcase||closed||!next?.commanders)return;state=next;list();details()}
 if(!showcase){e('input').oninput=list;e('select').onchange=list}
 d.onclick=async ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-close')){if(!busy)close();return}
  if(b.hasAttribute('data-attack'))return model.attack();
  if(b.hasAttribute('data-walk')){b.setAttribute('aria-pressed',String(model.walk()));return}
  if(b.dataset.zoom)return model.zoom(+b.dataset.zoom*.15);
  if(b.dataset.hero!==undefined){selected=+b.dataset.hero;slot=1;e('.c47body').scrollTop=0;list();details();return}
  if(b.dataset.tab){tab=b.dataset.tab;e('.c47body').scrollTop=0;details();return}
  if(b.dataset.gear){slot=+b.dataset.gear;details();return}
  if(!b.dataset.act||busy)return;const h=current();let payload={op:'commander',hero:h.idx,action:b.dataset.act};if(+b.dataset.slot)payload.slot=+b.dataset.slot;if(+b.dataset.choice)payload.choice=+b.dataset.choice;
  busy=true;status('Проверка на сервере…');details();
  try{let next=await send(payload);if(!next?.commanders)throw Error('Нет подтверждения сервера');update(next);status('Изменения сохранены. Бонусы будут применены в следующем походе.')}
  catch(err){let msg=err.message||'Нет ответа сервера';try{let j=JSON.parse(msg.slice(msg.indexOf('{')));msg=j.message||msg}catch{}status(msg)}
  finally{busy=false;if(!closed)details()}
 };
 if(showcase){
  const h=current();
  e('.c47plate').innerHTML='<b>'+esc(h.name)+'</b><small>'+CLASS[h.affinity]+' · '+esc(h.specialty)+'</small>';
  model.set(h);
 }else {list();details()}
 return true;
}
window.Commander47={open,close:()=>active?.close(),update:data=>active?.update(data),isOpen:()=>!!active,byIndex:i=>catalog47[i],paint:(el,i)=>portrait(el,catalog47[i]?.id),catalog:catalog47};

// A shareable, read-only view of the same stage. No account or world mutation.
if(new URLSearchParams(location.search).get('astrid')==='1'){
 window.addEventListener('DOMContentLoaded',()=>{
  const hero=catalog47.find(h=>h.id==='astrid');
  if(!active && hero)open({commanders:[hero]},null);
 },{once:true});
}
