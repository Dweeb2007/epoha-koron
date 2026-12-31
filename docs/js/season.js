// Sky Caravan — shared WebGL arena, meshes generated once per team.
(()=>{
let renderer,failed=false,lastBoard,notice=false;
function create(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('webgl',{alpha:true,antialias:true});
 if(!g)throw Error('WebGL');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
 const program=g.createProgram();
 function shader(kind,src){const s=g.createShader(kind);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error('shader');g.attachShader(program,s)}
 shader(g.VERTEX_SHADER,`attribute vec3 p,c;uniform vec4 rect;uniform vec2 rot;varying vec3 color;
 void main(){float x=p.x*rot.x-p.z*rot.y,z=p.x*rot.y+p.z*rot.x;
 gl_Position=vec4(rect.xy+rect.zw*vec2(x,p.y*.89-z*.45),-.15*(p.y*.45+z*.89),1.);color=c;}`);
 shader(g.FRAGMENT_SHADER,'precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}');
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error('link');g.useProgram(program);g.enable(g.DEPTH_TEST);
 const pos=g.getAttribLocation(program,'p'),col=g.getAttribLocation(program,'c'),rect=g.getUniformLocation(program,'rect'),rot=g.getUniformLocation(program,'rot');
 function mesh(team,station=false){
  const data=[],gold=[1,.67,.16],wood=[.52,.25,.1],cream=[1,.92,.66],blue=team?[.1,.48,1]:[.95,.17,.12];
  function oval(x,y,z,l,h,w,color){
   function point(i,j){const a=i*Math.PI/10,b=j*Math.PI/8,s=Math.sin(a),v=Math.cos(a),k=Math.sin(b)*s;
    const light=.76+.24*v+.13*k-.1*Math.cos(b)*s;
    return [x+l*Math.cos(b)*s,y+h*v,z+w*k,...color.map(n=>n*light)]}
   for(let i=0;i<10;i++)for(let j=0;j<16;j++){let a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);data.push(...a,...b,...c,...b,...c,...d)}
  }
  if(station){
   oval(0,-.44,0,1.15,.42,.91,[.48,.38,.34]);oval(.11,-.79,0,.68,.46,.55,[.36,.29,.32]);
   oval(0,-.23,0,1.18,.19,.95,[.49,.83,.21]);
   for(let i=0;i<10;i++){const r=.39-i*.019;oval(0,-.09+i*.115,0,r,.13,r,i===4||i===8?blue:cream)}
   oval(0,1.05,0,.23,.21,.23,[1,.93,.31]);oval(0,1.24,0,.31,.10,.31,gold);
   for(let x of [-.71,.63,.86]){oval(x,-.04,.16,.052,.24,.052,wood);oval(x,.15,.16,.19,.26,.21,[.22,.61,.16])}
  }else{
  oval(0,.32,0,1.36,.62,.64,cream);
  oval(-.1,.38,0,1.29,.63,.59,blue);
  for(const x of [-.84,0,.84]){const h=.66*Math.sqrt(1-x*x/1.85);oval(x,.33,0,.08,h,h,gold)}
  oval(0,-.55,0,1.02,.32,.4,wood);oval(0,-.44,0,1.08,.19,.44,gold);
  for(let x of [-.58,.58])for(let z of [-.27,.27])oval(x,-.22,z,.045,.41,.045,wood);
  for(let x of [-.48,0,.48])oval(x,-.57,.39,.088,.088,.04,[.3,1,1]);
  oval(-1.29,.25,0,.22,.18,.18,gold);oval(-1.44,.25,0,.065,.49,.09,wood);
  }
  const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);return {buf,n:data.length/6}
 }
 const ships=[mesh(true),mesh(false),mesh(true,true),mesh(false,true)];
 let frame=0;
 function render(t){
  if(!canvas.isConnected){frame=0;return}
  frame=requestAnimationFrame(render);if(document.hidden||t-(render.prev||0)<40)return;render.prev=t;
  const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
  const w=Math.round(b.width*1.5),h=Math.round(b.height*1.5);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  let i=0;for(const img of canvas.parentNode.querySelectorAll('.s5-vessel:not(.destroyed) img,.s5-station img')){
   const r=img.getBoundingClientRect(),left=img.parentNode.classList.contains('blue'),station=img.parentNode.classList.contains('s5-station'),m=ships[station?(img.parentNode.dataset.team==='2'?3:2):left?0:1],a=station?.28+.08*Math.sin(t*.0007):(left?0:Math.PI)+.33+.13*Math.sin(t*.001+i++),scale=Math.min(r.width/3.1,r.height/2.2);
   g.bindBuffer(g.ARRAY_BUFFER,m.buf);
   for(const [k,offset] of [[pos,0],[col,12]]){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,3,g.FLOAT,false,24,offset)}
   g.uniform4f(rect,2*(r.left+r.width/2-b.left)/b.width-1,1-2*(r.top+r.height/2-b.top+1.6*Math.sin(t*.002+i))/b.height,2*scale/b.width,2*scale/b.height);
   g.uniform2f(rot,Math.cos(a),Math.sin(a));g.drawArrays(g.TRIANGLES,0,m.n);img.style.visibility='hidden'
  }
 }
 canvas.onwebglcontextlost=()=>{failed=true;lastBoard?.querySelectorAll('img').forEach(x=>x.style.visibility='');canvas.remove()};
 return board=>{board.append(canvas);if(!frame)frame=requestAnimationFrame(render)}
}
let lastMatch;
function arena(board,m){
 if(lastMatch?.id===m.id){
  for(const p of m.players){
   const old=lastMatch.players.find(x=>x.slot===p.slot);
   if(old&&old.hp>p.hp){
    const target=board.querySelector('[data-slot="'+p.slot+'"]');
    target?.animate?.([{boxShadow:'0 0 24px 8px #ffbf43',background:'#ffa62b'},{boxShadow:'0 0 0 transparent'}],{duration:550});
   }
  }
 }
 lastMatch=m;
lastBoard=board;if(failed)return;try{renderer??=create();renderer(board)}catch{failed=true}}
function notify(title){
 const box=document.createElement('div');box.className='s7-alert';box.textContent=title;box.setAttribute('role','status');document.body.append(box);setTimeout(()=>box.remove(),5000);
 if(document.hidden&&notice&&window.Notification?.permission==='granted')navigator.serviceWorker?.ready.then(r=>r.showNotification('Королевский караван',{body:title,tag:'sky-event'})).catch(()=>{})
}
let timer,previous;
const native=()=>window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins?.LocalNotifications:null;
const due=new Map();
let queue=Promise.resolve();
function schedule(j){
 const plugin=native();if(!plugin||!notice)return;
 for(const f of j.fleets||[j.fleet]){
  const id=7300+Number(f.no||1),ms=f.until-j.serverTime;
  const eta=ms>1000&&['travel','trade','tow','mission','contract'].includes(f.status)?f.until:0;
  if(due.get(id)===eta)continue;due.set(id,eta);
  queue=queue.then(async()=>{
   await plugin.cancel({notifications:[{id}]});
   if(eta&&notice&&due.get(id)===eta)await plugin.schedule({notifications:[{id,title:'Королевский караван',body:'Проверьте прибытие армии №'+(id-7300),schedule:{at:new Date(Date.now()+ms)}}]});
  }).catch(()=>{due.delete(id)});
 }
}
async function clearAlerts(){
 clearTimeout(timer);previous=null;due.clear();
 const plugin=native();if(plugin){await queue;try{await plugin.cancel({notifications:[1,2,3].map(n=>({id:7300+n}))})}catch{}}
}

function update(j){
 schedule(j);
 const key=j.world+'-'+j.fleet.home,match=j.stage5?.arena?.match;
 if(previous?.key===key){
 if(match&&!match.finished&&match.id!==previous.match)notify('Бой 4×4 начался');
 if(j.stage7?.partners.some(p=>p.incoming&&!p.active&&!previous.offers.includes(p.id)))notify('Поступило предложение договора');
 if(previous.flying&&j.fleet.status==='idle'&&previous.no===j.fleet.no)notify('Армия №'+j.fleet.no+' завершил рейс');
 }
 previous={key,match:match?.id,offers:j.stage7?.partners.filter(p=>p.incoming&&!p.active).map(p=>p.id)||[],flying:['travel','trade','contract','mission','tow'].includes(j.fleet.status),no:j.fleet.no};
 clearTimeout(timer);const ms=j.fleet.until-j.serverTime;
 if(!native()&&previous.flying&&ms>0&&ms<2147483647)timer=setTimeout(()=>{if(document.hidden)notify('Расчётное время прибытия армии №'+j.fleet.no+'. Откройте карту для проверки.')},ms);
}
async function alerts(b){
 try{if(native()){
   if(!notice&&(await native().requestPermissions()).display!=='granted')throw Error();
   notice=!notice;if(!notice)await clearAlerts();localStorage.setItem('kv-alerts',notice?'1':'0');b.textContent=label();return
  }
  if(!('Notification'in window)||!navigator.serviceWorker)throw Error();
 if(!notice&&await Notification.requestPermission()!=='granted')throw Error();
 notice=!notice;localStorage.setItem('kv-alerts',notice?'1':'0');b.textContent=label()
 }catch{b.textContent='Доступны только игровые уведомления'}
}
try{notice=localStorage.getItem('kv-alerts')==='1'}catch{}
function label(){return notice?'Выключить уведомления':'Включить уведомления'}
window.KVSeason={arena,update,alerts,label,clearAlerts};
})();
