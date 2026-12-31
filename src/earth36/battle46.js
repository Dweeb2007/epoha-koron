// A live view of the authoritative field/assault state. No damage is calculated
// in the renderer: animation is a representation of the server's next round.
import * as T from 'three';
import {createArmy39} from './army39.js';
import {model} from './world37-3d.js';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),sum=a=>a.reduce((s,n)=>s+(+n||0),0);
const names=['Пехота','Кавалерия','Лучники','Осадные'];
const art=['troop_infantry','troop_cavalry','troop_archer','troop_siege'];
const fmt=n=>Math.max(0,Math.round(+n||0)).toLocaleString('ru-RU');
const html=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const palette=['#498fea','#d35b48'];
const css=`
#battle46{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:#567849;color:#f9f4db;font:600 clamp(12px,1.45vw,16px)/1.25 Rubik,system-ui;--pad:clamp(8px,1.4vw,18px);--gold:#d9bf83}
#battle46::backdrop{background:#111f16}
#battle46 *{box-sizing:border-box}#battle46 [hidden]{display:none!important}
#battle46 canvas{width:100%;height:100%;position:absolute;inset:0;touch-action:none}
#battle46 .bf-head{position:absolute;left:var(--pad);right:var(--pad);top:calc(var(--pad) + env(safe-area-inset-top));display:grid;grid-template-columns:minmax(0,1fr) minmax(120px,1fr) minmax(0,1fr) 44px;gap:12px;align-items:start;pointer-events:none}
#battle46 .bf-head>*,#battle46 .bf-tools>*{pointer-events:auto}
#battle46 .bf-box{background:linear-gradient(145deg,#222f2fe8,#112329f0);border:1px solid #d8bb7a;box-shadow:0 3px 11px #1123198a;border-radius:12px;color:#f9efd2;padding:8px 11px;min-width:0}
#battle46 .bf-title{text-align:center;padding:6px 9px}
#battle46 .bf-title strong{font:700 clamp(14px,2.1vw,23px) Georgia,serif;color:#ffe5a5;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#battle46 .bf-title small{display:block;margin-top:4px;font-weight:500;line-height:1.25}
#battle46 .bf-side{font-size:13px;min-width:0}
#battle46 .bf-side strong{display:block;font-size:clamp(14px,2vw,20px);white-space:nowrap}
#battle46 .bf-side em{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-style:normal;font-size:.88em;color:#dce5d5}
#battle46 .bf-side.b strong{color:#ffae93}#battle46 .bf-side.a strong{color:#a8d5ff}
#battle46 .bf-bar{height:6px;background:#07191b;margin:5px 0 2px;border-radius:8px;overflow:hidden}#battle46 .bf-bar i{display:block;height:100%;background:linear-gradient(90deg,#347dbd,#a3d4f6)}
#battle46 .bf-side.b .bf-bar i{background:linear-gradient(90deg,#b5432b,#f0a173)}
#battle46 button{color:#fff4d8;background:linear-gradient(#324d50,#142b34);border:1px solid #c9af72;border-radius:10px;padding:7px 10px;font:inherit;min-height:40px;cursor:pointer;text-shadow:0 1px 2px #0a1d21}
#battle46 button:disabled{opacity:.5;cursor:default}#battle46 button:focus-visible{outline:3px solid #fff3a0}
#battle46 .bf-close{font-size:26px;line-height:1;padding:6px}
#battle46 .bf-tools{position:absolute;right:var(--pad);top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:5px;pointer-events:none}
#battle46 .bf-tools button{width:42px;font-size:21px}
#battle46 .bf-footer{position:absolute;bottom:calc(var(--pad) + env(safe-area-inset-bottom));left:var(--pad);right:var(--pad);display:flex;align-items:flex-end;justify-content:space-between;gap:8px;pointer-events:none}
#battle46 .bf-footer>*{pointer-events:auto}
#battle46 .bf-roster{display:flex;gap:5px;align-items:flex-end;min-width:0;max-width:60%;flex-wrap:wrap}
#battle46 .bf-roster button{padding:5px 8px;text-align:left;min-width:88px;max-width:150px;min-height:39px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#battle46 .bf-roster button.on{border-color:#fce59c;background:#3f5853}
#battle46 .bf-roster small{display:block;color:#afd7e7;font-weight:500}
#battle46 .bf-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
#battle46 .bf-actions button{display:flex;align-items:center;gap:6px;white-space:nowrap}
#battle46 .bf-actions img{width:28px;height:28px;object-fit:contain}
#battle46 .bf-attack{background:linear-gradient(#9b483b,#592923);border-color:#e1ac76}
#battle46 .bf-legend{position:absolute;left:var(--pad);top:calc(var(--pad) + 95px);display:flex;flex-direction:column;gap:3px;pointer-events:none}
#battle46 .bf-legend span{display:flex;align-items:center;gap:5px;color:#fff4d4;background:#112a25bb;border-radius:8px;padding:3px 6px;text-shadow:0 1px 2px #000}
#battle46 .bf-legend img{width:24px;height:24px;object-fit:contain}
#battle46 .bf-status{position:absolute;left:50%;bottom:calc(var(--pad) + 65px);transform:translateX(-50%);color:#fff3d4;padding:4px 9px;border-radius:9px;background:#112821c7;max-width:75%;text-align:center;pointer-events:none;font-size:.88em}
#battle46 .bf-fallback{position:absolute;inset:0;background:radial-gradient(ellipse,#9fae67,#456039 76%);display:grid;place-items:center}
#battle46 .bf-fallback p{background:#203c32e5;padding:14px 20px;border-radius:12px;text-align:center}
@media(max-height:450px){#battle46 .bf-head{gap:7px;grid-template-columns:minmax(0,1fr) minmax(120px,1fr) minmax(0,1fr) 36px}#battle46 .bf-close{min-height:35px}#battle46 .bf-box{padding:5px 7px}#battle46 .bf-side{font-size:11px}#battle46 .bf-legend{top:calc(var(--pad) + 74px)}#battle46 .bf-legend span{font-size:10px}#battle46 .bf-legend img{width:19px;height:19px}#battle46 .bf-actions img{width:24px;height:24px}#battle46 .bf-actions button{min-height:35px;padding:4px 7px}#battle46 .bf-status{bottom:calc(var(--pad) + 48px)}}
@media(max-width:560px){#battle46 .bf-head{grid-template-columns:1fr 1fr 35px;gap:5px}#battle46 .bf-title{grid-column:1/3;grid-row:1}#battle46 .bf-close{grid-column:3;grid-row:1}#battle46 .bf-side.a{grid-column:1;grid-row:2}#battle46 .bf-side.b{grid-column:2;grid-row:2}#battle46 .bf-legend{top:150px}#battle46 .bf-footer{flex-direction:column;align-items:stretch}#battle46 .bf-roster{max-width:100%}#battle46 .bf-status{bottom:112px}}
`;
function material(c){return new T.MeshLambertMaterial({color:c})}
function groundTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=seed(49621);
 g.fillStyle='#81944c';g.fillRect(0,0,512,512);
 for(let i=0;i<220;i++){const x=r()*512,y=r()*512,rr=8+r()*50;const d=g.createRadialGradient(x,y,0,x,y,rr);d.addColorStop(0,['#586b3980','#c8b97890','#a1b76490','#37603070'][i%4]);d.addColorStop(1,'#81944c00');g.fillStyle=d;g.fillRect(x-rr,y-rr,rr*2,rr*2)}
 for(let i=0;i<22000;i++){const x=r()*512,y=r()*512;g.fillStyle=['#b1bc7270','#51673460','#ccd09460','#726c3e70'][i%4];g.fillRect(x,y,.5+r()*1.7,.5+r()*2.3)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(9,7);return t
}
function shadowTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,5,32,32,32);g.addColorStop(0,'#17231980');g.addColorStop(.5,'#1422104d');g.addColorStop(1,'#14221000');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}
function formation(m){const q=m.composition||m.formation;if(Array.isArray(q)&&q.length===4&&sum(q)>0)return q.map(x=>Math.max(0,+x||0));const a=[0,0,0,0];a[clamp(m.kind||0,0,3)]=m.count||1;return a}
function groupsFor(snap,key){
 const field=typeof key==='number'?snap.battles?.find(b=>b.id===key):null;
 if(field){
  const ownTeam=snap.self?.team,blue=ownTeam===field.team_b?field.team_b:field.team_a,red=blue===field.team_a?field.team_b:field.team_a;
  const m=(snap.marches||[]).filter(m=>m.battle46===field.id&&m.count>0);
  return {battle:field,blue,red,armies:m,active:!field.ended,round:field.round||0,title:'Полевое сражение',target:'',key,field:true};
 }
 const ref=snap.marches?.find(m=>m.id===key?.march),targetId=ref?.target??key?.target;
 if(!targetId)return null;
 const site=targetId>0?snap.sites?.find(s=>s.id===targetId):snap.players?.find(p=>p.id===-targetId);
 const active=(snap.marches||[]).filter(m=>m.target===targetId&&m.mode==='fight'&&m.count>0&&!m.battle46);
 const side=ref?.team??key?.team,enemy=targetId<0?site?.team:0;
 const defenses=(snap.marches||[]).filter(m=>m.target===targetId&&m.mode==='guard'&&m.count>0);
 return {battle:null,blue:side,red:enemy,armies:[...active,...defenses],active:active.length>0,round:0,title:site?.type==='camp'?'Бой с варварами':'Осада',target:site?.nick||site?.name||'Цель',key,field:false,site,deadline:Math.min(...active.map(m=>m.eta))};
}
function makeScene(canvas){
 let renderer;
 try{const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!context)return null;renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});}
 catch(_){return null}
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,300);
 scene.background=new T.Color(0x75905b);
 const ambient=new T.HemisphereLight(0xfff4d9,0x799059,1.62),sun=new T.DirectionalLight(0xffe9c7,2.35),fill=new T.DirectionalLight(0xc6e9ff,.42);
 sun.position.set(-35,58,-30);fill.position.set(40,28,40);scene.add(ambient,sun,fill);
 const decor=new T.Group(),armies=new T.Group(),fx=new T.Group();scene.add(decor,armies,fx);
 const shadowGeo=new T.PlaneGeometry(1,1);shadowGeo.rotateX(-Math.PI/2);
 const shadowTex=shadowTexture(),shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),army=createArmy39(armies,shadowGeo,shadowMat);
 const tex=groundTexture(),landMat=new T.MeshLambertMaterial({map:tex,color:0xffffff,vertexColors:true});
 const ground=new T.PlaneGeometry(148,127,48,40);ground.rotateX(-Math.PI/2);const gp=ground.attributes.position,colors=new Float32Array(gp.count*3);
 const col=new T.Color();for(let i=0;i<gp.count;i++){let x=gp.getX(i),z=gp.getZ(i);let edge=clamp((Math.max(Math.abs(x)/43,Math.abs(z)/31)-.82)*.9,0,1);gp.setY(i,-.09+edge*(.8+.68*Math.sin(x*.16)*Math.sin(z*.22)));col.setRGB(.92,.97,.89).multiplyScalar(.92+.07*Math.sin(x*.12)*Math.cos(z*.17));colors.set([col.r,col.g,col.b],i*3)}
 ground.setAttribute('color',new T.BufferAttribute(colors,3));ground.computeVertexNormals();scene.add(new T.Mesh(ground,landMat));
 let season='summer',styleKey='',props=[];
 function prop(k,x,z,s,v=0,rot=0){
  const original=model(k,3,season,v,true),g=new T.Group();
  for(const p of original.children)g.add(new T.Mesh(p.geometry,p.material));
  g.position.set(x,.04,z);g.rotation.y=rot;g.scale.setScalar(s);decor.add(g);
  const sh=new T.Mesh(shadowGeo,shadowMat);sh.position.set(x+.14,.015,z+.3);sh.scale.set(3.2*s,1,2.2*s);decor.add(sh);props.push(g)
 }
 function rebuild(s,info){
  for(const o of decor.children)if(o.isInstancedMesh)o.dispose();decor.clear();props=[];season=s;const r=seed(95462);
  for(let i=0;i<34;i++){const side=i%2===0?-1:1,x=(r()-.5)*110,z=side*(29+r()*18);prop(i%4===0?'pine':'grove',x,z,1.3+r()*2.2,i%4,r()*6.28)}
  for(let i=0;i<12;i++){let x=(i%2===0?-1:1)*(45+r()*12),z=(r()-.5)*69;prop(i%3?'boulder':'ridge',x,z,1.4+r()*2.4,i%4,r()*6.28)}
  for(let i=0;i<23;i++){let x=(r()-.5)*86,z=(r()-.5)*66;if(Math.abs(x)<31&&Math.abs(z)<19)continue;prop('meadow',x,z,.5+r()*.5,i%4)}
  if(!info.field)prop(info.site?.type==='camp'?'camp':'fort',29,0,info.site?.type==='camp'?4:2,2,Math.PI/2);
  decor.updateMatrixWorld(true);const batches=new Map();
  decor.traverse(o=>{if(!o.isMesh)return;const k=o.geometry.uuid+'/'+o.material.uuid;let b=batches.get(k);if(!b)batches.set(k,b={geo:o.geometry,mat:o.material,matrices:[]});b.matrices.push(o.matrixWorld.clone())});
  decor.clear();for(const b of batches.values()){const o=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);b.matrices.forEach((m,i)=>o.setMatrixAt(i,m));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();decor.add(o)}

 }
 const arrowGeo=new T.CylinderGeometry(.035,.035,1,5),arrowMat=new T.MeshBasicMaterial({color:0xe6cb8b}),rockGeo=new T.IcosahedronGeometry(.2,0),rockMat=material(0x746f60);
 const arrows=new T.InstancedMesh(arrowGeo,arrowMat,90),rocks=new T.InstancedMesh(rockGeo,rockMat,32);
 const hitGeo=new T.RingGeometry(.2,.31,10);hitGeo.rotateX(-Math.PI/2);const hitMat=new T.MeshBasicMaterial({color:0xffd982,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide});
 const impacts=new T.InstancedMesh(hitGeo,hitMat,56);for(const m of [arrows,rocks,impacts]){m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;fx.add(m)}
 let angle=47*Math.PI/180,zoom=1,panX=0,panZ=0,last=0,broken=false,frames=0,vis=0;
 const m4=new T.Matrix4(),q4=new T.Quaternion(),p3=new T.Vector3(),s3=new T.Vector3(),up=new T.Vector3(0,1,0);
 function at(mesh,i,x,y,z,scale,dir){p3.set(x,y,z);if(dir)q4.setFromUnitVectors(up,dir.normalize());else q4.identity();s3.set(...scale);m4.compose(p3,q4,s3);mesh.setMatrixAt(i,m4)}
 function draw(info,snap,ms){
  if(broken||!info)return false;
  const sky=window.Air36?.state?.()||{},eco=!!sky.eco,reduced=!!sky.reduced;
  if(ms-last<(eco?67:40))return true;last=ms;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return true;
  const ratio=Math.min(devicePixelRatio||1,eco?1:1.4,Math.sqrt(1000000/(w*h)));
  const W=Math.round(w*ratio),H=Math.round(h*ratio);if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
  const s=sky.season||'summer',sk=s+'/'+info.field+'/'+info.site?.type;
  if(sk!==styleKey){rebuild(s,info);styleKey=sk;
   landMat.color.setHex(s==='winter'?0xe0e8e9:s==='autumn'?0xd7bd84:0xffffff);scene.background.setHex(s==='winter'?0xb9c9cb:0x75905b)}
  let wide=Math.max(86,47*w/h)/zoom,high=wide*h/w;
  Object.assign(camera,{left:-wide/2,right:wide/2,top:high/2,bottom:-high/2});
  camera.position.set(panX,110*Math.sin(angle),panZ+110*Math.cos(angle));camera.lookAt(panX,0,panZ);camera.updateProjectionMatrix();
  const night=sky.night||0;ambient.intensity=1.6-night*.55;sun.intensity=2.2-night*1.35;
  const t=reduced?0:ms/1000,active=info.active,armyBy=[info.armies.filter(m=>m.team===info.blue),info.armies.filter(m=>m.team!==info.blue)],shots=[];
  // A formation per class uses the same independently animated weapon, horse and soldier meshes as the world map.
  army.begin(eco);let nteams=Math.max(armyBy[0].length,armyBy[1].length,1);
  for(let side=0;side<2;side++){
   const group=armyBy[side],dir=side===0?1:-1,team=side===0?'blue':'red';let per=Math.max(3,Math.min(13,Math.floor((eco?44:64)/Math.max(1,group.length))));
   group.sort((a,b)=>a.id-b.id);
   for(let i=0;i<group.length;i++){
    const m=group[i],f=formation(m),total=sum(f),lane=(i-(group.length-1)/2)*Math.min(15,36/Math.max(1,group.length)),rot=dir*Math.PI/2;
    for(const k of [0,2,1,3]){
     if(!f[k])continue;
     const visual=clamp(Math.round(per*(.30+f[k]/Math.max(1,total))*(k===3?.45:k===1?.72:1)),1,k===3?3:k===1?7:10);
     const front=[3.9,10.2,14.5,23][k],charge=active&&!reduced&&k===1?(Math.sin(t*2.25+i)*4.1):0,
      advance=active&&!reduced&&k===0?Math.sin(t*1.3+i)*.85:0;
     const x=dir*(-front+charge+advance),z=lane+(k===1?(i%2===0?-1:1)*7.4:k===2?2.7:k===3?-2.6:0);
     const size=visual>7?9.1:visual>4?7.1:k===3?4.7:5.8;
     army.queue({x,z,size,rot,cls:k,team,count:visual,composition:null,mode:active?'fight':'idle',ms,id:m.id*7+k,reduced,eco,detail:true});
     if(active&&(k===2||k===3))shots.push({k,x,z,dir,id:m.id});
    }
   }
  }
  army.flush();vis=army.visibleCount;
  let ac=0,rc=0,ic=0;
  for(const b of shots){const amount=b.k===3?2:5;for(let i=0;i<amount;i++){
    const dur=b.k===3?2.4:1.3,phase=((t/dur+b.id*.137+i*.219)%1+1)%1,range=!info.field&&b.dir===1?Math.max(10,29-b.x):b.k===3?27:20;
    const x=b.x+b.dir*range*phase,z=b.z+(i-(amount-1)/2)*.6+Math.sin(i*4+b.id)*2.3*phase,
     height=1.4+Math.sin(Math.PI*phase)*(b.k===3?6:3);
    if(phase<.86){if(b.k===2&&ac<90)at(arrows,ac++,x,height,z,[1,.75,1],new T.Vector3(b.dir*range,Math.PI*3*Math.cos(Math.PI*phase),1));
     if(b.k===3&&rc<32)at(rocks,rc++,x,height,z,[1.6,1.6,1.6]);}
    else if(ic<56)at(impacts,ic++,b.x+b.dir*range*.89,.11,z,[2+phase,1,2+phase]);
  }}
  if(active&&!reduced)for(let i=0;i<Math.min(12,nteams*4);i++){let ph=(t*.9+i*.37)%1; if(ph<.4&&ic<56)at(impacts,ic++,(i%2===0?-1:1)*(3.3+(i%3)*1.7),.10,(i%6-2.5)*3,[1+ph*2,1,1+ph*2])}
  arrows.count=ac;rocks.count=rc;impacts.count=ic;for(const m of [arrows,rocks,impacts])m.instanceMatrix.needsUpdate=true;
  renderer.render(scene,camera);frames++;return true
 }
 function adjust(f){zoom=clamp(zoom*f,.78,2.5)}
 function reset(){zoom=1;panX=panZ=0}
 function pan(dx,dy){const scale=Math.max(86,47*canvas.clientWidth/canvas.clientHeight)/canvas.clientWidth/zoom;panX=clamp(panX-dx*scale,-40,40);panZ=clamp(panZ-dy*scale/Math.sin(angle),-32,32)}
 function dispose(){for(const o of decor.children)if(o.isInstancedMesh)o.dispose();army.dispose();for(const m of [arrows,rocks,impacts])m.dispose();for(const g of [ground,shadowGeo,arrowGeo,rockGeo,hitGeo])g.dispose();for(const m of [landMat,shadowMat,arrowMat,rockMat,hitMat])m.dispose();tex.dispose();shadowTex.dispose();renderer.dispose();renderer.forceContextLoss()}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true});
 return {draw,adjust,pan,reset,dispose,stats:()=>({renderer:'WebGL2',visible:vis,frames,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles})};
}
let ui=null;
window.Battle46={
 open(key,snap,actions){
  this.close();let info=groupsFor(snap,key);if(!info)return;
  const d=document.createElement('dialog');d.id='battle46';d.ariaLabel='Сражение армий';
  d.innerHTML=`<style>${css}</style><canvas aria-label="Трёхмерное поле боя"></canvas><div class="bf-fallback" hidden><p>3D недоступно на этом устройстве.<br>Серверный бой продолжается, сводки обновляются.</p></div><div class="bf-head"><div class="bf-box bf-side a"></div><div class="bf-box bf-title"><strong></strong><small></small></div><div class="bf-box bf-side b"></div><button class="bf-close" data-act="close" aria-label="Вернуться на карту">×</button></div><div class="bf-legend">${names.map((n,i)=>'<span><img src="kv/ui/'+art[i]+'.webp" alt="">'+n+'</span>').join('')}</div><div class="bf-tools"><button data-act="plus" aria-label="Приблизить">+</button><button data-act="minus" aria-label="Отдалить">−</button><button data-act="reset" aria-label="Центрировать">⌖</button></div><div class="bf-footer"><div class="bf-roster"></div><div class="bf-actions"><button data-act="reinforce" class="bf-attack"><img src="kv/ui/action_rally.webp" alt="">Подкрепить</button><button data-act="retreat"><img src="kv/ui/action_home.webp" alt="">Отступить</button><button data-act="close">К карте</button></div></div><div class="bf-status" role="status"></div>`;
  document.body.append(d);d.showModal();const $=s=>d.querySelector(s),canvas=$('canvas'),scene=makeScene(canvas);if(!scene)$('.bf-fallback').hidden=false;
  let snapshot=snap,received=performance.now(),current=info,selected=0,raf=0,closed=false,signature='',lastUpdate=0;const pointers=new Map();
  function clock(){return snapshot.now+(performance.now()-received)}
  function paint(force=false){
   if(!current)return;const b=current.battle,own=snapshot.self?.team,teamA=current.blue,teamB=current.red;
   const sides=[current.armies.filter(m=>m.team===teamA),current.armies.filter(m=>m.team!==teamA)];
   let totals=sides.map(a=>a.reduce((s,m)=>s+m.count,0)),initial=totals.slice(),loss=[0,0];
   if(b){const order=teamA===b.team_a?['a','b']:['b','a'];initial=order.map(k=>b['initial_'+k]);loss=order.map(k=>b['loss_'+k]);if(b.ended)totals=order.map(k=>b['left_'+k]);}
   if(!current.field&&current.site&&current.site.hp!=null){totals[1]=current.site.hp;initial[1]=current.site.maxhp}
   const me=sides.flat().filter(m=>m.pid===snapshot.me&&m.mode==='fight');if(!me.some(m=>m.id===selected))selected=me[0]?.id||0;
   const text=current.active?(b?'Раунд '+Math.min(8,b.round+1)+' / 8 · '+Math.max(0,Math.ceil((b.next_at-clock())/1000))+' с':'До результата '+Math.max(0,Math.ceil((current.deadline-clock())/1000))+' с'):(b?(b.winner===0?'Ничья':b.winner===own?'Победа':own===b.team_a||own===b.team_b?'Поражение':'Бой завершён'):'Осада завершена · см. сводки');
   $('.bf-title strong').textContent=current.title;$('.bf-title small').textContent=text;
   const sig=JSON.stringify([totals,initial,loss,current.active,selected,current.armies.map(m=>[m.id,m.count]),current.target]);if(!force&&sig===signature)return;signature=sig;
   for(let i=0;i<2;i++){const team=i?teamB:teamA,side=$('.bf-side.'+(i?'b':'a')),label=current.field?(team===own?'Ваш альянс':'Альянс '+team):i?current.target:'Атакующие';side.innerHTML='<em>'+html(label)+'</em><strong>'+(i&&!current.field&&current.site?.nick&&!totals[i]?'Укрепления':fmt(totals[i]))+(i&&!current.field&&current.site?.hp!=null?' защиты':'')+'</strong><div class="bf-bar"><i style="width:'+Math.max(0,Math.min(100,100*totals[i]/Math.max(1,initial[i])))+'%"></i></div><em>'+ (current.field?'Ранено '+fmt(loss[i]):i?'Гарнизон и укрепления':'Армии '+sides[i].length)+'</em>';}
   $('.bf-roster').innerHTML=me.map(m=>'<button class="'+(m.id===selected?'on':'')+'" data-mid="'+m.id+'">Отряд '+m.id+'<small>'+fmt(m.count)+' в строю</small></button>').join('');
   $('.bf-status').textContent=current.active?(current.field?'Пехота → кавалерия → лучники → пехота · осадные сильнее против стен':'Результат рассчитывает сервер · отряды на карте'):'Результат сохранён в боевых сводках';
   const opp=current.armies.find(m=>m.team!==own&&m.battle46&&m.count>0);
   $('[data-act="reinforce"]').hidden=!current.field||!current.active||!opp||!(own===teamA||own===teamB)||snapshot.marches.filter(m=>m.pid===snapshot.me).length>=2;
   $('[data-act="retreat"]').hidden=!selected||!current.active;
  }
  d.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.mid){selected=+b.dataset.mid;paint(true);return}switch(b.dataset.act){case'close':window.Battle46.close();break;case'plus':scene?.adjust(1.25);break;case'minus':scene?.adjust(.8);break;case'reset':scene?.reset();break;case'reinforce':{const target=current.armies.find(m=>m.team!==snapshot.self.team&&m.battle46);if(target){window.Battle46.close();actions?.attack?.(target)}break}case'retreat':if(selected){const mid=selected;window.Battle46.close();actions?.retreat?.(mid)}break}};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
  canvas.onpointermove=e=>{const p=pointers.get(e.pointerId);if(!p)return;
   if(pointers.size===2){const other=[...pointers].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(p[0]-other[0],p[1]-other[1]),after=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(before>8)scene?.adjust(after/before);}
   else scene?.pan(e.clientX-p[0],e.clientY-p[1]);pointers.set(e.pointerId,[e.clientX,e.clientY])};
  canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);canvas.onwheel=e=>{e.preventDefault();scene?.adjust(Math.exp(-e.deltaY*.002))};
  function loop(ms){if(closed||!d.open)return;if(!document.hidden){if(ms-lastUpdate>200){paint();lastUpdate=ms}if(scene&&!scene.draw(current,snapshot,ms))$('.bf-fallback').hidden=false;}raf=requestAnimationFrame(loop)}
  const close=()=>{if(closed)return;closed=true;cancelAnimationFrame(raf);scene?.dispose();if(d.open)d.close();d.remove();actions?.closed?.()};
  d.oncancel=e=>{e.preventDefault();window.Battle46.close()};d.onclose=()=>{if(!closed)window.Battle46.close()};
  ui={close,update(s){snapshot=s;received=performance.now();const i=groupsFor(s,key);if(i)current=i;else current={...current,active:false};paint(true)},stats:()=>scene?.stats()||{renderer:'fallback'},dialog:d};
  paint(true);raf=requestAnimationFrame(loop)
 },
 update(snap){ui?.update(snap)},
 close(){const u=ui;ui=null;u?.close()},
 stats(){return ui?.stats()||{renderer:'closed'}}
};
