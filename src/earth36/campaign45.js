// Overland campaign: the authoritative 1536×1024 route graph is unchanged.
// A true orthographic WebGL scene and the DOM hit targets share one projection.
import * as T from 'three';
import {model} from './world37-3d.js';
import {createArmy39} from './army39.js';
import {grass41} from './craft41.js';
const U=16, A=36*Math.PI/180, SIN=Math.sin(A), COS=Math.cos(A);
const xy=p=>[(p.x-768)/U,(p.y-512)/(U*SIN)];
const rng=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const palette={spring:[0x83a24f,0x669444,0x99b65d],summer:[0x74934a,0x4e793c,0x96ab5c],autumn:[0x9b9754,0x81853f,0xb2a65c],winter:[0xc8d6cd,0xa4b8ad,0xe2e5df]};
const river=[[-14,-116],[-18,-57],[-10,-42],[-6,-30],[5,-22],[10,-11],[12,3],[5,16],[1,26],[7,40],[20,63],[17,100],[23,132]];
const waterCurve=new T.CatmullRomCurve3(river.map(([x,z])=>new T.Vector3(x,0,z)));
const riverPath=waterCurve.getPoints(150).map(v=>[v.x,v.z]);
function segmentDist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
 const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(l||1),0,1);
 return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
const riverDistance=(x,z)=>{let d=1e6;for(let i=1;i<riverPath.length;i++)d=Math.min(d,segmentDist(x,z,riverPath[i-1],riverPath[i]));return d};
function cross(a,b,c,d){
 const dx=b[0]-a[0],dy=b[1]-a[1],ex=d[0]-c[0],ey=d[1]-c[1],det=dx*ey-dy*ex;
 if(Math.abs(det)<1e-7)return null;
 const x=c[0]-a[0],y=c[1]-a[1],u=(x*ey-y*ex)/det,v=(x*dy-y*dx)/det;
 return u>.04&&u<.96&&v>=0&&v<1?[a[0]+dx*u,a[1]+dy*u]:null;
}
function makeShadowTexture(){const c=document.createElement('canvas');c.width=c.height=64;let x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'#17271082');g.addColorStop(.5,'#1b2d163e');g.addColorStop(1,'#17271000');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
function create(){
 const map=document.getElementById('map');if(!map)return null;
 const canvas=document.createElement('canvas');canvas.id='campaign45GL';canvas.setAttribute('aria-hidden','true');
 let renderer;
 try{const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)return null;
 renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:true});
 }catch(_){return null}
 map.prepend(canvas);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,640);
 scene.background=new T.Color(0x71884e);
 const ambient=new T.HemisphereLight(0xfff7e6,0x798b53,1.36),sun=new T.DirectionalLight(0xfff1db,2.1);sun.position.set(-55,95,-55);
 const fill=new T.DirectionalLight(0xc1d8ff,.28);fill.position.set(40,30,70);
 scene.add(ambient,sun,fill);
 const decor=new T.Group(),ground=new T.Group(),roadRoot=new T.Group(),waterRoot=new T.Group(),armyRoot=new T.Group(),highlight=new T.Group();
 scene.add(ground,waterRoot,roadRoot,decor,highlight,armyRoot);
 const shadowGeo=new T.PlaneGeometry(1,1);shadowGeo.rotateX(-Math.PI/2);
 const shadowMat=new T.MeshBasicMaterial({map:makeShadowTexture(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const army=createArmy39(armyRoot,shadowGeo,shadowMat);
 const ownGeos=new Set(),ownMats=new Set();
 const mesh=(g,geom,mat)=>{const m=new T.Mesh(geom,mat);g.add(m);return m};
 const geo=g=>{ownGeos.add(g);return g},mat=m=>{ownMats.add(m);return m};
 const circle=(g,x,z,w,h=w)=>{const m=mesh(g,shadowGeo,shadowMat);m.position.set(x+.18,.145,z+.23);m.scale.set(w,1,h);return m};
 const groundMat=new T.MeshLambertMaterial({vertexColors:true});
 const grassTex=new T.CanvasTexture(document.createElement('canvas'));grassTex.wrapS=grassTex.wrapT=T.RepeatWrapping;grassTex.repeat.set(42,49);grassTex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const textureCanvas=grassTex.image;textureCanvas.width=textureCanvas.height=32;textureCanvas.getContext('2d').fillStyle='#eee';textureCanvas.getContext('2d').fillRect(0,0,32,32);
 let textureRevision=-1;
 function updateGrass(){if(grass41.tile&&textureRevision!==grass41.revision){
  const c=textureCanvas,t=grass41.tile;c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#dbdbdb';ctx.fillRect(0,0,512,512);ctx.globalAlpha=.64;ctx.drawImage(t,0,0,512,512);ctx.globalAlpha=1;
  grassTex.needsUpdate=true;groundMat.map=grassTex;groundMat.needsUpdate=true;textureRevision=grass41.revision;dirty=true;
 }}
 const waterTime={value:0};
 const waterMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 waterMat.onBeforeCompile=sh=>{
  sh.uniforms.time45=waterTime;
  sh.vertexShader='varying vec2 vFlow45;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFlow45=uv;');
  sh.fragmentShader='varying vec2 vFlow45; uniform float time45;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat a=vFlow45.x-time45*1.7;float b=vFlow45.y;float wave=sin(a*4.0+b*19.0+sin(a*.8)*2.2);float ripple=smoothstep(.83,.999,wave)*smoothstep(-.2,.9,sin(a*1.7-b*5.));float foam=smoothstep(.67,.98,abs(b))*smoothstep(.1,.91,sin(a*5.7+b*26.));diffuseColor.rgb*=.94+.10*wave;diffuseColor.rgb+=vec3(.11,.21,.20)*ripple+vec3(.18,.25,.19)*foam;');
 };waterMat.customProgramCacheKey=()=> 'campaign-water45';
 const roadMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 roadMat.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 vRd45;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRd45=uv;');
  sh.fragmentShader='varying vec2 vRd45;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat grit=fract(sin(dot(floor(vRd45*vec2(15.,11.)),vec2(123.7,71.1)))*43598.97);float rut=1.-smoothstep(.045,.15,abs(abs(vRd45.y)-.45));diffuseColor.rgb*=.88+.22*grit-.13*rut;');
 };roadMat.customProgramCacheKey=()=> 'campaign-road45';
 const shoreMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const ringMat=new T.MeshBasicMaterial({color:0xffd26d,transparent:true,opacity:.92,side:T.DoubleSide,depthWrite:false});
 const ringGeo=new T.RingGeometry(.91,1,48);ringGeo.rotateX(-Math.PI/2);
 const routeLight=new T.MeshBasicMaterial({color:0xffd16e,transparent:true,opacity:.88,side:T.DoubleSide});
 let stateKey='',routeKey='',dirty=true,lastTime=0,lastCam='',modelCount=0,roadCount=0,bridgeCount=0,broken=false,lastSeason='';
 let data=null;
 const clear=()=>{for(const m of decor.children)if(m.isInstancedMesh)m.dispose();for(const m of highlight.children)if(m.userData.temp)m.geometry.dispose();for(const g of [decor,ground,roadRoot,waterRoot,highlight])g.clear();for(const x of ownGeos)x.dispose();for(const x of ownMats)x.dispose();ownGeos.clear();ownMats.clear();modelCount=roadCount=bridgeCount=0;routeKey='';};
 // Instanced static props share geometry and materials across the whole map.
 function batchDecor(){
  decor.updateMatrixWorld(true);const buckets=new Map();
  decor.traverse(o=>{if(!o.isMesh)return;const key=o.geometry.uuid+'|'+o.material.uuid;let b=buckets.get(key);if(!b)buckets.set(key,b={g:o.geometry,m:o.material,trans:[]});b.trans.push(o.matrixWorld.clone())});
  decor.clear();
  for(const b of buckets.values()){
   let o;if(b.trans.length>1){o=new T.InstancedMesh(b.g,b.m,b.trans.length);b.trans.forEach((m,i)=>o.setMatrixAt(i,m));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
   else{o=new T.Mesh(b.g,b.m);o.matrixAutoUpdate=false;o.matrix.copy(b.trans[0]);}
   decor.add(o);
  }
 }
 function attach(kind,land,season,v,x,z,s,rotate=0,y=0,simple=false,sx=s,sz=s){
  const o=model(kind,land,season,v,simple),m=new T.Group();
  for(const c of o.children){const part=new T.Mesh(c.geometry,c.material);m.add(part)}
  m.position.set(x,y,z);m.rotation.y=rotate;m.scale.set(sx,s,sz);decor.add(m);modelCount++;return m;
 }
 function ribbon(parent,path,width,y,colors,material,uneven=false){
  const positions=[],cols=[],uv=[],idx=[],C=colors.map(c=>new T.Color(c)),bands=[-1,-.65,0,.65,1];
  let length=0;
  for(let i=0;i<path.length;i++){
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],p=path[i];if(i)length+=Math.hypot(p[0]-a[0],p[1]-a[1]);const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1;
   for(let j=0;j<bands.length;j++){
    const k=bands[j],f=width*(1+(uneven?.09*Math.sin(length*1.13)+.045*Math.sin(length*3.1):.04*Math.sin(length*.31)))*k;
    positions.push(p[0]-dz/d*f,y,p[1]+dx/d*f);cols.push(C[j].r,C[j].g,C[j].b);uv.push(length,k);
    if(i&&j){let e=i*5+j;idx.push(e-6,e-5,e,e-6,e,e-1);}
   }
  }
  const g=geo(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();mesh(parent,g,material);
 }
 function roadPoints(a,b){let len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.ceil(len/.45));return Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])}
 function heightFn(x,z,corridors,nodes){
  const away=Math.min(...corridors.map(([a,b])=>segmentDist(x,z,a,b)),...nodes.map(n=>Math.hypot(x-n[0],z-n[1])),riverDistance(x,z));
  const k=clamp((away-4)/9,0,1);return k*k*(.55+.4*Math.sin(x*.105+z*.19)+.36*Math.cos(x*.22-z*.085));
 }
 function rebuild(S,R,sky){
  clear();const N=R.nodes(S),coords=Object.fromEntries(Object.entries(N).map(([k,p])=>[k,xy(p)])),
   links=R.edges(S).map(([a,b])=>[coords[a],coords[b]]),points=Object.values(coords),season=sky.season||'summer',land=Number.isInteger(sky.land)&&sky.land>=0?sky.land:3,
   col=palette[season]||palette.summer,cold=season==='winter',eco=!!sky.eco,rnd=rng(913785),H=(x,z)=>heightFn(x,z,links,points);
  const dist=(x,z)=>Math.min(...links.map(([a,b])=>segmentDist(x,z,a,b)),...points.map(p=>Math.hypot(x-p[0],z-p[1])));
  const G=geo(new T.PlaneGeometry(220,260,88,104));G.rotateX(-Math.PI/2);
  const pos=G.attributes.position,colors=new Float32Array(pos.count*3),c1=new T.Color(col[0]),c2=new T.Color(col[1]),c3=new T.Color(col[2]);
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=H(x,z);pos.setY(i,h-.14);
   const v=.5+.25*Math.sin(x*.13+Math.cos(z*.17))+.24*Math.cos(z*.18-x*.081);
   const c=c1.clone().lerp(v>.5?c2:c3,Math.abs(v-.5)*1.5).multiplyScalar(.93+.13*rnd());colors.set([c.r,c.g,c.b],i*3);
  }G.setAttribute('color',new T.BufferAttribute(colors,3));G.computeVertexNormals();mesh(ground,G,groundMat);
  ribbon(waterRoot,riverPath,2.05,.025,cold?[0xabbfc1,0xb7bead,0xaabaad,0xbec3ac,0xabbfc1]:[0x86865b,0xc3ad84,0xc4b78b,0xb9ac7b,0x818e5e],shoreMat);
  ribbon(waterRoot,riverPath,1.55,.045,cold?[0xaad8d9,0x4e9cae,0x377c9e,0x4e9cae,0xaad8d9]:[0x8bc4ac,0x3c9e9f,0x1e6c8d,0x399ba0,0x8bc4ac],waterMat);
  const roadCols=cold?[0xa4aaa0,0xb8ae9a,0xd0c6b3,0xb8ae9a,0xa4aaa0]:[0x8b8e57,0xc3a273,0xdab889,0xc3a273,0x8b8e57];
  for(const [a,b]of links){
   ribbon(roadRoot,roadPoints(a,b),1.13,.075,roadCols,roadMat,true);roadCount++;
   // The bridge carries the same graph segment; crossings are decorative, never change travel time.
   const found=[];
   for(let k=1;k<riverPath.length;k++){const p=cross(a,b,riverPath[k-1],riverPath[k]);if(!p||found.some(f=>Math.hypot(f[0]-p[0],f[1]-p[1])<4))continue;found.push(p);
    const ang=-Math.atan2(b[1]-a[1],b[0]-a[0]);attach('bridge',land,season,0,p[0],p[1],1.65,ang,-1.05,true,2.5,1.65);bridgeCount++;
   }
  }
  // A broad valley, irregular mountains at the edges and in unoccupied areas.
  for(let i=0;i<38;i++){
   const ang=i*Math.PI*2/38,x=Math.cos(ang)*(53+rnd()*7),z=Math.sin(ang)*(56+rnd()*16);
   if(dist(x,z)<12||riverDistance(x,z)<7)continue;
   const sc=3.8+rnd()*4.8;attach(i%3?'ridge':'peak',land,season,i%6,x,z,sc,rnd()*6.28,H(x,z)-.15,true,sc*(1.2+rnd()*.5),sc*.91);circle(decor,x,z,sc*3.2,sc*2.2);
  }
  for(let i=0;i<14;i++){
   const x=(rnd()-.5)*95,z=(rnd()-.5)*98;if(dist(x,z)<12||riverDistance(x,z)<6)continue;
   const sc=1.8+rnd()*2.1;attach('ridge',land,season,i%6,x,z,sc,rnd()*6.28,H(x,z)-.15,true);
  }
  // Reused batched woodland meshes, not billboards. Clear all playable sites and roads.
  const groves=eco?80:145;
  for(let i=0;i<groves;i++){
   const x=(rnd()-.5)*112,z=(rnd()-.5)*133;if(dist(x,z)<5.7||riverDistance(x,z)<3.1)continue;
   const forest=.5+.5*Math.sin(x*.145+Math.cos(z*.13)*2)*Math.cos(z*.14);if(rnd()>forest+.13)continue;
   const s=.72+rnd()*.75;attach(i%5===0?'pine':i%4===0?'oak':'grove',land,season,i%4,x,z,s,rnd()*6.28,H(x,z)-.09,true);circle(decor,x,z,s*3.0,s*2.5);
  }
  for(let i=0;i<(eco?30:58);i++){
   const x=(rnd()-.5)*107,z=(rnd()-.5)*121;if(dist(x,z)<3.8||riverDistance(x,z)<2.1)continue;const s=.48+rnd()*.9;attach(i%3?'meadow':'boulder',land,season,i%4,x,z,s,rnd()*6.28,H(x,z)-.06,true);
  }
  // Choose a silhouette appropriate to the named current chapter location.
  function kind(id,p){
   if(id==='H')return ['capital',Math.max(1,Math.min(5,S.b.hall||1)),.92,land];
   if(id==='K')return ['fort',2,.72,land];
   if(id==='B')return ['beacon',0,2.5,land];
   if(id==='M')return ['metal',0,2.4,land];
   if(id==='F')return ['timber',0,2.5,land];
   let n=p.name.toLowerCase();
   if(n.includes('аурия'))return ['capital',4,.83,(land+2)%8];
   if(/мост|переправ/.test(n))return ['fort',2,.65,land];
   if(/перевал|лагерь|долина/.test(n))return ['camp',1,2.5,(land+1)%8];
   if(/мельнич|пекар/.test(n))return ['grain',1,2.4,land];
   if(/садов|слобод|поселен/.test(n))return ['fields',1,2.4,land];
   if(/башн|вех/.test(n))return ['beacon',0,2.6,land];
   return ['fort',2,.68,(land+1)%8];
  }
  for(const [id,p]of Object.entries(N)){
   const [x,z]=coords[id],[k,v,s,c]=kind(id,p);
   const size=k==='capital'?10.3*s:k==='fort'?9.9*s:Math.max(3.5,s*2.4);circle(decor,x,z,size*1.5,size*1.35);
   attach(k,c,season,v,x,z,s,0,.08,eco);
   if(id==='M'&&!S.mine.left||id==='F'&&!S.grove.left){/* depleted nodes stay visible; the existing panel supplies timers */}
  }
  batchDecor();data={N,coords,links,season,land};lastSeason=season;dirty=true;
 }
 function mark(S,R,selected,hint){
  let target=hint?.startsWith('n:')?hint.slice(2):null,tr=S.ship.trip;
  const key=JSON.stringify([selected,target,tr?.id,tr?.route]);if(routeKey===key)return;routeKey=key;
  // Temporary geometries for route marks only, cleaned every update.
  for(const c of highlight.children)if(c.userData.temp)c.geometry.dispose();highlight.clear();
  for(const id of new Set([selected,target].filter(Boolean))){
   if(!data.coords[id])continue;const [x,z]=data.coords[id],m=mesh(highlight,ringGeo,ringMat);m.position.set(x,.21,z);m.scale.set(5.0,1,5.0);m.userData.target=id;
  }
  if(tr)for(let i=1;i<tr.route.length;i++){
   const a=data.coords[tr.route[i-1]],b=data.coords[tr.route[i]];if(!a||!b)continue;const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
   for(let j=1;j<L;j+=2.25){let g=new T.PlaneGeometry(Math.min(1.35,L-j),.16);g.rotateX(-Math.PI/2);const m=mesh(highlight,g,routeLight);m.position.set(a[0]+dx*j/L,.18,a[1]+dz*j/L);m.rotation.y=-Math.atan2(dz,dx);m.userData.temp=true;}
  }
  dirty=true;
 }
 let fps=0,visible=0;
 function draw(S,R,c,t,now,selected,hint){
  if(broken||!map.clientWidth||!map.clientHeight||!c.s)return false;
  try{
   const sky=window.Air36?.state?.()||{season:'summer',night:0,land:3,reduced:false,eco:false};
   const key=JSON.stringify([Object.keys(R.nodes(S)).map(k=>[k,R.nodes(S)[k].name]),S.b.hall,sky.season,sky.land,sky.eco]);
   if(key!==stateKey){rebuild(S,R,sky);stateKey=key;}
   mark(S,R,selected,hint);updateGrass();
   const w=map.clientWidth,h=map.clientHeight,ratio=Math.min(window.devicePixelRatio||1,sky.eco?1:1.5,Math.sqrt(1200000/(w*h)));
   const ck=[w,h,ratio,c.x.toFixed(2),c.y.toFixed(2),c.s.toFixed(4),Math.round((sky.night||0)*50),Math.round((sky.dusk||0)*30),sky.weather].join('/');
   if(ck!==lastCam){dirty=true;lastCam=ck;}
   if(!dirty&&t-lastTime<(sky.eco?66:34))return true;
   if(!dirty&&sky.reduced&&t-lastTime<200)return true;
   fps=lastTime?1000/(t-lastTime):0;lastTime=t;dirty=false;
   const pw=Math.max(1,Math.round(w*ratio)),ph=Math.max(1,Math.round(h*ratio));if(canvas.width!==pw||canvas.height!==ph)renderer.setSize(pw,ph,false);
   const px=((w/2-c.x)/c.s-768)/U,pz=((h/2-c.y)/c.s-512)/(U*SIN);
   Object.assign(camera,{left:-w/(2*c.s*U),right:w/(2*c.s*U),top:h/(2*c.s*U),bottom:-h/(2*c.s*U)});
   camera.position.set(px,160*SIN,pz+160*COS);camera.lookAt(px,0,pz);camera.updateProjectionMatrix();
   const n=sky.night||0,d=sky.dusk||0,weather=['cloud','rain','storm','snow'].includes(sky.weather)?.83:1;
   ambient.intensity=(1.37-.63*n)*weather;ambient.color.setHex(0xfff7e8).lerp(new T.Color(0x91adeb),n);
   sun.intensity=(2.17-1.58*n)*weather;sun.color.setHex(0xfff2df).lerp(new T.Color(d>.18?0xffb77b:0x92adfa),Math.max(n,d));
   waterTime.value=sky.reduced?0:t/1000;
   const p=R.shipPos(S,now),[x,z]=xy(p),tier=S.ship.tier||1,team=S.school==='red'?'red':S.school==='green'?'green':S.school==='amber'?'amber':'blue';
   // Offset a parked group beside the site, but marching formation follows the exact path.
   army.begin(sky.eco);army.queue({x:x+(p.moving?0:4.8),z:z+(p.moving?0:4.6),size:5.9+tier*.43,rot:p.moving?Math.atan2(p.hx,p.hy/SIN):.85,cls:tier>=2?1:0,team,count:6+tier*3,composition:tier>=2?[6,6,3,0]:[7,0,2,0],mode:p.moving?'walk':'idle',ms:t,id:1,reduced:sky.reduced,eco:sky.eco,detail:true});army.flush();visible=army.visibleCount;
   for(const m of highlight.children)if(m.userData.target)m.material.opacity=sky.reduced?.83:.76+.18*Math.sin(t*.004);
   renderer.render(scene,camera);
   map.classList.add('campaign3d45');return true;
  }catch(e){console.warn('Campaign45 WebGL fallback',e);broken=true;map.classList.remove('campaign3d45');canvas.hidden=true;return false}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true;map.classList.remove('campaign3d45');canvas.hidden=true});
 canvas.addEventListener('webglcontextrestored',()=>{broken=false;dirty=true;canvas.hidden=false});
 return {draw,dirty(){dirty=true},get active(){return !broken},stats(){return {renderer:'WebGL2',sites:Object.keys(data?.N||{}).length,roads:roadCount,bridges:bridgeCount,models:modelCount,soldiers:visible,fps:Math.round(fps),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,season:lastSeason,active:!broken}}};
}
let instance=null,tried=false;
window.Campaign45={
 draw(...args){if(!tried){tried=true;instance=create()}return instance?.draw(...args)||false},
 dirty(){instance?.dirty()},
 get active(){return !!instance?.active},
 stats(){return instance?.stats()||{renderer:'2D fallback',active:false}}
};
