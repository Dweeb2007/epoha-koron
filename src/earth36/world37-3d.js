// A live orthographic WebGL scene. Ground texture is the existing geographic
// map, so borders and server coordinates remain aligned with the 3D objects.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {palace,tower} from './architecture36.js';
import {quarter} from './quarters36.js';
const sin=Math.sin(52*Math.PI/180),cos=Math.cos(52*Math.PI/180),tau=2*Math.PI;
const rng=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
const prim=new Map(),mats=new Map(),models=new Map();
const mat=color=>{if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}));return mats.get(color)};
const geo=(k,fn)=>{if(!prim.has(k))prim.set(k,fn());return prim.get(k)};
function piece(g,geo,c,x,y,z,sx=1,sy=sx,sz=sx,rot=0){
 const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=rot;g.add(m);return m
}
const box=(g,c,x,y,z,w,h,d,r=0)=>piece(g,geo('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,r);
const rock=(g,c,x,y,z,w,h,d,r=0)=>piece(g,geo('rock',()=>new T.IcosahedronGeometry(1,0)),c,x,y,z,w,h,d,r);
const rounded=(g,c,x,y,z,w,h,d)=>piece(g,geo('round',()=>new T.IcosahedronGeometry(1,1)),c,x,y,z,w,h,d);
const cyl=(g,c,x,y,z,r,h,n=10,t=1)=>piece(g,geo('c'+n+':'+t,()=>new T.CylinderGeometry(t,1,1,n)),c,x,y,z,r,h,r);
const cone=(g,c,x,y,z,r,h,n=7)=>cyl(g,c,x,y,z,r,h,n,.055);
const foliage={spring:[0x78bd42,0x479e39,0xb5da61,0xe7a0b3],summer:[0x538d29,0x368b45,0x97ba3a,0x6eab42],autumn:[0xd09529,0xd56c25,0xb64323,0xefc04e],winter:[0xaec6c1,0x507c75,0xe6f2f3,0xd1e5f5]};
function tree(g,x,z,r,k,season,random){
 cyl(g,0x855332,x,.43*r,z,.10*r,.86*r,6,.65);
 const p=foliage[season]||foliage.summer;
 if(k%3===0){for(let i=0;i<3;i++){const a=(.72-i*.16)*r;cone(g,[0x1d6246,0x2e7652,0x4a965b][i],x,(.85+i*.40)*r,z,a,.92*r);if(season==='winter')cone(g,0xe1edf5,x,(.99+i*.4)*r,z,a*.74,.7*r)}}
 else{
  for(let i=0;i<5;i++){const a=i*1.57;rounded(g,p[(k+i)%4],x+(i===4?0:Math.sin(a)*.32*r),(i===4?1.72:1.31)*r,z+(i===4?0:Math.cos(a)*.31*r),.55*r,.61*r,.54*r)}
 }
}
function merge(root){
 root.updateMatrixWorld(true);
 const groups=[[],[]];root.traverse(m=>{
  if(!m.isMesh||!m.material.color)return;
  const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();a.applyMatrix4(m.matrixWorld);
  for(const k of Object.keys(a.attributes))if(k!=='position'&&k!=='normal')a.deleteAttribute(k);
  if(!a.attributes.normal)a.computeVertexNormals();
  const color=m.material.color,arr=new Float32Array(a.attributes.position.count*3);
  for(let i=0;i<arr.length;i+=3){arr[i]=color.r;arr[i+1]=color.g;arr[i+2]=color.b}
  a.setAttribute('color',new T.BufferAttribute(arr,3));groups[+(m.material.name==='lit')].push(a)
 });
 const g=new T.Group();for(let i=0;i<groups.length;i++)if(groups[i].length){
  const a=mergeGeometries(groups[i]);groups[i].forEach(g=>g.dispose());
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});if(i)m.name='lit';
  g.add(new T.Mesh(a,m))
 }
 return g
}
function blockCity(g,land,level,fort=false){
 const P=palace(T,land,level);
 g.add(P);P.scale.setScalar(fort?.77:1);P.position.z=-.42;
 cyl(g,0xd3ba86,0,-.12,0,5.66,.31,10);
 for(let i=0;i<8;i++){
  const a=(i+.5)*tau/8,rx=Math.sin(a)*5.06,rz=Math.cos(a)*5.06;
  const t=tower(T,land,i===0||i===7);t.scale.setScalar(.48);t.position.set(rx,0,rz);t.rotation.y=a;g.add(t);
  const f=(i+1)*tau/8;
  if(i!==7)box(g,0xf1d4ac,5.05*Math.sin(f),.51,5.05*Math.cos(f),3.74,.98,.42,f);
  else box(g,0xa47143,0,.63,4.85,2.22,1.25,.3)
 }
 for(const [x,z,r]of [[-3.11,1.77,-.1],[3.13,2.08,.1]]){
  const q=quarter(T,land,'house',Math.min(level,3));q.scale.setScalar(.51);q.position.set(x,.04,z);q.rotation.y=r;g.add(q)
 }
}
function hill(g,seed,winter,ridge){
 const r=rng(seed*22471),colors=winter?[0x8b9ca8,0xa2b2b8,0x72828b]:[0x687d65,0x8c9178,0x9ea08c];
 const count=ridge?5:4;
 for(let i=0;i<count;i++){
  const x=i===0?0:(r()-.5)*1.7,z=i===0?0:(r()-.5)*1.16,width=.43+r()*.44,h=(i===0?1.68:.52+r()*.99),rot=r()*tau;
  // Interlocked foothills and angular high peaks, with a separate summit mesh.
  const base=cone(g,colors[i%3],x,h*.33,z,width*1.18,h*.72,7);base.rotation.y=rot;base.scale.z*=.91;
  const mountain=cone(g,colors[(i+1)%3],x-.12*width,h*.62,z-.08*width,width*.78,h*.95,7);mountain.rotation.y=rot;mountain.scale.z*=.83;
  if(winter||!ridge||i===0){const snow=cone(g,winter?0xf1f6fc:0xc6cec7,x-.12*width,h*.92,z-.08*width,width*.30,h*.37,7);snow.rotation.y=rot;snow.scale.z*=.83}
  if(i>0)rock(g,colors[i%3],x+.43*width,h*.12,z+.18*width,width*.55,h*.23,width*.43,rot);
 }
}
function hut(g,roof=0xb24e28,x=0,z=0,s=1){
 box(g,0xe8d4ad,x,.56*s,z,1.2*s,1.12*s,1.1*s);
 const top=cone(g,roof,x,1.21*s,z,.94*s,.73*s,4);top.rotation.y=Math.PI/4;
 box(g,0x5c3e27,x,.37*s,z+.57*s,.31*s,.74*s,.05*s);
 box(g,0x385a71,x-.33*s,.74*s,z+.58*s,.24*s,.32*s,.06*s)
}
function model(kind,land,season,v=0){
 const key=[kind,land,season,v].join('/');if(models.has(key))return models.get(key);
 const g=new T.Group(),random=rng(v+7323),cold=season==='winter',p=foliage[season]||foliage.summer;
 if(kind==='grove'){
  for(let i=0;i<5;i++){const a=i*tau/5;tree(g,Math.sin(a)*.50,Math.cos(a)*.42,.52+random()*.24,(i+v)%4,season,random)}
 }else if(kind==='ridge'||kind==='peak')hill(g,v+1,cold,kind==='ridge');
 else if(kind==='castle'||kind==='capital'||kind==='throne'||kind==='fort')blockCity(g,land>=0?land:4,v>=4?5:2,kind==='fort');
 else if(kind==='fields'||kind==='grain'){
  box(g,cold?0xc7cfd6:0x987139,0,.02,0,2.3,.06,1.72);
  for(let i=0;i<7;i++)for(let j=0;j<5;j++){
   const x=(i-3)*.29,z=(j-2)*.29;
   cone(g,cold?0xe7edf5:i%2?0xe1b222:0xf1ca59,x,.24,z,.105,.48,5)
  }
  hut(g,0xb74d31,.48,-.72,.71)
 }else if(kind==='timber'){
  for(let i=0;i<4;i++)tree(g,(i-1.5)*.43,-.55+(i%2)*.29,.68,i,season,random);
  for(let i=0;i<4;i++){const log=cyl(g,0x9e5c27,(i-1.5)*.29,.16,.47,.13,.96,10);log.rotation.z=Math.PI/2;
   cyl(g,0xe3b371,(i-1.5)*.29,.16,.47,.105,.98,10).rotation.z=Math.PI/2}
  hut(g,0x855126,.9,.52,.56)
 }else if(['stone','gold','metal'].includes(kind)){
  const ore=kind==='gold'?0xfac13e:kind==='metal'?0x6585a3:0xbfc5c9;
  const bed=kind==='stone'?0xa5a4a2:0x777c7a;
  for(let i=0;i<8;i++){const a=i*tau/8,rr=.65+random()*.24;rock(g,bed,rr*Math.sin(a),.39,rr*Math.cos(a)-.12,.40,.55+random()*.35,.39,a);rock(g,ore,rr*Math.sin(a)+.12,.8,rr*Math.cos(a),.30,.28,.28,a)}
  if(kind!=='stone'){
   box(g,0x6f3e21,0,.50,.5,.88,.98,.25);
   box(g,0x241f21,0,.44,.64,.58,.76,.03);
   for(const a of [-1,1])box(g,0xd59c54,a*.34,.52,.70,.15,.98,.16);
   box(g,0xd59c54,0,1.01,.7,.96,.15,.19)
  }else for(let i=0;i<5;i++)box(g,i%2?0xc6cccf:0x9da5aa,(i-2)*.28,.17,.75,.31,.31,.36);
  hut(g,0x855126,1.05,.52,.44)
 }else if(kind==='beacon'){
  cyl(g,0xcfc0a2,0,.82,0,.41,1.64,10,.8);cyl(g,0xe4c496,0,1.67,0,.57,.25,10);
  for(let i=0;i<5;i++){const a=i*tau/5;cone(g,0xffa132,Math.cos(a)*.19,2.0,Math.sin(a)*.19,.19,.57,6)}
 }else if(kind==='camp'){
  for(const [x,z]of [[-.70,.1],[.65,.32],[.03,-.6]]){const roof=cone(g,0xc65b39,x,.42,z,.52,.84,4);roof.rotation.y=Math.PI/4;box(g,0x532b22,x,.14,z+.37,.25,.29,.03)}
  cone(g,0xffae27,0,.26,.67,.21,.53,6);
  for(let i=0;i<7;i++)rock(g,0x76675d,Math.sin(i*tau/7)*.29,.09,.67+Math.cos(i*tau/7)*.29,.11,.10,.11)
 }else if(kind==='bridge'){
  box(g,0xc7b18f,0,.16,0,2.2,.30,.56);
  for(const side of [-1,1]){box(g,0xf5d5a2,0,.30,side*.28,2.26,.21,.10);for(let i=0;i<5;i++)box(g,0xe5c391,(i-2)*.52,.43,side*.27,.13,.25,.13)}
 }else if(kind==='water'){
  box(g,cold?0x8bcada:0x36afd6,0,0,0,1,.035,1);
 }else if(kind==='flag'){
  cyl(g,0xd8b46c,0,.85,0,.041,1.70,9);box(g,v?0xb52f2a:0x1558c8,.27,1.43,0,.56,.35,.047);box(g,0xf4c85d,.27,1.43,.027,.14,.14,.019,Math.PI/4)
 }else if(kind.startsWith('troop')){
  const cls=+kind.at(-1),enemy=v===1,coat=enemy?0xc83928:0x235db7;
  for(let i=0;i<9;i++){
   const x=(i%3-1)*.76,z=(Math.floor(i/3)-1)*.70;
   if(cls===3){
    box(g,0x986238,x,.29,z,.50,.33,.69);
    for(const k of [-1,1]){const wheel=cyl(g,0x583825,x+k*.27,.20,z,.23,.12,10);wheel.rotation.z=Math.PI/2}
    box(g,0x635345,x,.58,z-.10,.08,.69,.08).rotation.x=.30;
    rock(g,0xaba9a3,x,.50,z+.19,.18,.17,.22)
   }else{
    const horse=cls===1;
    if(horse){
     rounded(g,0x9b6337,x,.49,z,.24,.27,.46);rounded(g,0x734925,x,.73,z+.37,.14,.26,.24);
     for(const a of [-1,1])for(const b of [-1,1])box(g,0x6d482d,x+a*.13,.19,z+b*.24,.08,.39,.08)
    }
    const h=horse?.68:0;
    box(g,0x574132,x-.10,h+.10,z,.12,.21,.12);box(g,0x574132,x+.10,h+.10,z,.12,.21,.12);
    cyl(g,coat,x,h+.37,z,.19,.36,8,.72);rounded(g,0xefbd8b,x,h+.64,z,.14,.15,.14);cone(g,0xb4c8d0,x,h+.77,z,.17,.20,8);
    if(cls===0){const shield=cyl(g,coat,x-.22,h+.42,z+.15,.17,.07,10);shield.rotation.x=Math.PI/2;box(g,0xbfc6ca,x+.23,h+.58,z+.13,.055,.63,.05)}
    if(cls===2){const bow=new T.Mesh(geo('bow',()=>new T.TorusGeometry(.21,.025,5,10,Math.PI)),mat(0xa76a35));bow.rotation.z=-Math.PI/2;bow.position.set(x+.22,h+.48,z+.16);g.add(bow)}
   }
  }
  cyl(g,0xd5a558,0,.88,-.91,.035,1.76,7);box(g,coat,.24,1.53,-.91,.50,.34,.035);box(g,0xffd66e,.24,1.53,-.886,.13,.12,.019)
 }
 const merged=merge(g);
 const size=new T.Box3().setFromObject(merged).getSize(new T.Vector3());merged.userData.size=size;

 models.set(key,merged);return merged
}
function attach(parent,model,x,y,z,s,rot=0,sx=s,sz=s){
 const m=new T.Group();for(const ch of model.children){const mesh=new T.Mesh(ch.geometry,ch.material);m.add(mesh)}
 m.position.set(x,y,z);m.scale.set(sx,s,sz);m.rotation.y=rot;parent.add(m);return m
}
window.World3D37=function(canvas,onLost){
 const surface=document.createElement('canvas');surface.setAttribute('aria-hidden','true');surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 let renderer;
 try{const gl=surface.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return null;
 renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:false,antialias:false});}catch{return null}
 canvas.before(surface);
 const scene=new T.Scene(),rivers=new T.Group(),base=new T.Group(),staticRoot=new T.Group(),dynamic=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,4000);
 const temp=document.createElement('canvas'),tex=new T.CanvasTexture(temp);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;
 const material=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide});
 const ambient=new T.HemisphereLight(0xfff4df,0xc6bdac,1.55),sun=new T.DirectionalLight(0xffefd9,2.15);sun.position.set(-360,720,250);
 scene.add(base,rivers,staticRoot,dynamic,ambient,sun);
 const riverMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.62,depthWrite:false});
 let W=1,H=1,scale=1,sky,plane,active=true,data=[],nightMeshes=new Set();
 let swim,shadowMat,shadowGeo;
 const memoShadow=new T.CanvasTexture((()=>{
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),fade=x.createRadialGradient(32,32,2,32,32,31);fade.addColorStop(0,'#201d123b');fade.addColorStop(.65,'#201d1227');fade.addColorStop(1,'#201d1200');x.fillStyle=fade;x.fillRect(0,0,64,64);return c
 })());
 shadowMat=new T.MeshBasicMaterial({map:memoShadow,transparent:true,depthWrite:false});shadowGeo=new T.PlaneGeometry(1,1);shadowGeo.rotateX(-Math.PI/2);
 function position(u,v){return [u-W/2,(v-H/2)/sin]}
 function shadow(parent,x,z,w,h=w){const m=new T.Mesh(shadowGeo,shadowMat);m.position.set(x+w*.07,.21,z+h*.05);m.scale.set(w,1,h);parent.add(m)}
 function start(w,h,dpr,s){
  if(!active)return false;W=w;H=h;sky=s;scale=Math.min(dpr,s.eco?1:1.45,Math.sqrt(1350000/(w*h)));
  const pw=Math.round(w*scale),ph=Math.round(h*scale);if(surface.width!==pw||surface.height!==ph)renderer.setSize(pw,ph,false);Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.position.set(0,1200*sin,1200*cos);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  const n=s.night||0,d=s.dusk||0,weather=['cloud','rain','storm','snow'].includes(s.weather)?.75:1;
  ambient.intensity=(1.28-.68*n)*weather;ambient.color.setHex(0xfff8ed).lerp(new T.Color(0x779ed7),n);
  sun.intensity=(1.68-1.12*n)*weather;sun.color.setHex(0xfff4d9).lerp(new T.Color(d>.1?0xffb673:0x91b8ff),Math.max(n,d));
  staticRoot.clear();dynamic.clear();for(const mesh of rivers.children)mesh.geometry.dispose();rivers.clear();data=[];nightMeshes.clear();
  for(const m of models.values())for(const c of m.children)if(c.material.name==='lit')c.material.emissive.setHex(0xf6a34a).multiplyScalar(n*.65);
  return true
 }
 function river(path,width){
  if(width<2)return;const pos=[],colors=[];const color=new T.Color(sky.season==='winter'?0x8ccbe2:sky.night>.5?0x275979:0x309fc5);
  for(let i=1;i<path.length;i++){const [a,b]=path[i-1],[c,d]=path[i],dx=c-a,dy=d-b,len=Math.hypot(dx,dy);if(len<.001||Math.max(a,c)<-width||Math.min(a,c)>W+width||Math.max(b,d)<-width||Math.min(b,d)>H+width)continue;
   const nx=-dy/len*width*.5,ny=dx/len*width*.5;const points=[[a+nx,b+ny],[a-nx,b-ny],[c+nx,d+ny],[a-nx,b-ny],[c-nx,d-ny],[c+nx,d+ny]];
   for(let j=0;j<6;j++){const [x,z]=position(...points[j]);pos.push(x,.08,z);const bright=j===0||j===2||j===5?1.14:.90;colors.push(color.r*bright,color.g*bright,color.b*bright)}
  }if(!pos.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));rivers.add(new T.Mesh(g,riverMat));
 }
 function ground(src,ox,oy,z,s){
  temp.width=Math.min(1536,src.width);temp.height=Math.min(1536,src.height);temp.getContext('2d').drawImage(src,0,0,temp.width,temp.height);tex.needsUpdate=true;
  if(plane){base.remove(plane);plane.geometry.dispose()}
  const g=new T.PlaneGeometry(W,H/sin,Math.min(100,Math.ceil(W/9)),Math.min(75,Math.ceil(H/9)));g.rotateX(-Math.PI/2);
  // Gentle triangulated terrain. Camera projection keeps the exact ground coordinates.
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getZ(i);const wx=ox+a/z,wy=oy+b*sin/z;const y=(Math.sin(wx*.054)*Math.cos(wy*.033)+Math.sin(wx*.019+wy*.018)*.5)*1.34;p.setY(i,y-1.8)}
  g.computeVertexNormals();const normals=g.attributes.normal,shade=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const q=Math.max(.78,Math.min(1.06,.98-.31*normals.getX(i)+.34*normals.getZ(i)));shade[i*3]=shade[i*3+1]=shade[i*3+2]=q}g.setAttribute('color',new T.BufferAttribute(shade,3));plane=new T.Mesh(g,material);base.add(plane)
 }
 function add(kind,u,v,size,land=-1,variant=0,rotation=0,dyn=false,stretch=1){
  if(!active||size<2||u< -size*2||v< -size*2||u>W+size*2||v>H+size*2)return;
  const m=model(kind,land,sky.season,variant),b=m.userData.size;
  if(!b)return;
  let s=size/Math.max(b.x,b.y*cos+b.z*sin,b.z*.8);
  if(kind==='grove'||kind==='ridge'||kind==='peak')s*=.91;
  const [x,z]=position(u,v),city=['castle','capital','throne','fort'].includes(kind);
  const p=dyn?dynamic:staticRoot,y=city?size*.17:kind.startsWith('troop')?size*.08:size*.04;
  if(kind!=='water'&&kind!=='flag'&&kind!=='bridge')shadow(p,x,z+y/sin,size*.96,size*.57/sin);
  let scaleX=s,scaleZ=s;
  if(kind==='bridge'||kind==='water'){scaleX=s*stretch;scaleZ=s}
  const obj=attach(p,m,x,0,z+y/sin,s,rotation,scaleX,scaleZ);
  return obj
 }
 // Instance the static model batches. Each cached shape has a single material
 // per emissive group, so repeated forests are cheap even on mobile.
 const instanced=new T.Group();scene.add(instanced);
 function complete(){
  for(const m of instanced.children)m.dispose();instanced.clear();
  staticRoot.updateMatrixWorld(true);const buckets=new Map();
  staticRoot.traverse(m=>{if(!m.isMesh)return;const key=m.geometry.uuid+'/'+m.material.uuid;
   if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(m)});
  for(const items of buckets.values()){
   const first=items[0],mesh=new T.InstancedMesh(first.geometry,first.material,items.length);
   items.forEach((m,i)=>mesh.setMatrixAt(i,m.matrixWorld));mesh.instanceMatrix.needsUpdate=true;
   instanced.add(mesh);if(first.material.name==='lit')nightMeshes.add(mesh)
  }
  staticRoot.clear()
 }
 surface.addEventListener('webglcontextlost',event=>{event.preventDefault();active=false;surface.hidden=true;onLost?.()});
 surface.addEventListener('webglcontextrestored',()=>{active=true;surface.hidden=false;onLost?.()});
 return {start,ground,river,add,complete,clearArmies:()=>dynamic.clear(),render:()=>{if(active)renderer.render(scene,camera)},get ready(){return active},
  destroy(){instanced.children.forEach(m=>m.dispose());for(const m of rivers.children)m.geometry.dispose();riverMat.dispose();plane?.geometry.dispose();shadowGeo.dispose();shadowMat.dispose();memoShadow.dispose();material.dispose();tex.dispose();renderer.dispose();renderer.forceContextLoss();surface.remove();for(const m of models.values())for(const c of m.children){c.geometry.dispose();c.material.dispose()}models.clear()}}
};
