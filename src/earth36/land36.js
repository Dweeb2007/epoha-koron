import './commander47.js';
import './battle46.js';
import './campaign45.js';
import {tree41} from './world37-3d.js';
import {grass41,surface41,decorate41} from './craft41.js';
// Home town renderer. The old game uses a 1536 x 1024 pan/zoom plane; keep its event coordinates.
import * as TH from 'three';
import {palace,tower} from './architecture36.js';
import {quarter} from './quarters36.js';
const T={AdditiveBlending:TH.AdditiveBlending,Box3:TH.Box3,BoxGeometry:TH.BoxGeometry,BufferAttribute:TH.BufferAttribute,BufferGeometry:TH.BufferGeometry,CanvasTexture:TH.CanvasTexture,Color:TH.Color,CylinderGeometry:TH.CylinderGeometry,DirectionalLight:TH.DirectionalLight,DoubleSide:TH.DoubleSide,Float32BufferAttribute:TH.Float32BufferAttribute,Group:TH.Group,HemisphereLight:TH.HemisphereLight,IcosahedronGeometry:TH.IcosahedronGeometry,Matrix3:TH.Matrix3,Mesh:TH.Mesh,MeshLambertMaterial:TH.MeshLambertMaterial,MeshStandardMaterial:TH.MeshStandardMaterial,OrthographicCamera:TH.OrthographicCamera,PCFSoftShadowMap:TH.PCFSoftShadowMap,PlaneGeometry:TH.PlaneGeometry,SRGBColorSpace:TH.SRGBColorSpace,Scene:TH.Scene,Sprite:TH.Sprite,SpriteMaterial:TH.SpriteMaterial,TorusGeometry:TH.TorusGeometry,Vector3:TH.Vector3,Vector4:TH.Vector4,WebGLRenderer:TH.WebGLRenderer}, $=id=>document.getElementById(id),Air=window.Air36;
const tau=Math.PI*2,sin=Math.sin(42*Math.PI/180),cos=Math.sqrt(1-sin*sin),px=32;
const lots={P01:[-14,-10.8],P02:[8.3,-10.9],P03:[14.4,-10.8],P04:[-8.1,-11],P05:[-18.1,-4.2],P06:[-12.3,-4.1],P07:[-6.5,-4.15],P08:[0,-10.1],P09:[6.2,-4.1],P10:[18,-4.3],P11:[-17.3,3.5],P12:[-6.2,3.7],P13:[6.5,3.7],P14:[12.1,-4.2],P15:[16.9,3.3],P16:[-12.5,10.4],P17:[-5.6,10.8],P18:[5.8,10.8],Radio:[13,10.4]};
const polygon=[[-22,-7.8],[-14.8,-16.9],[0,-16.9],[14.8,-16.9],[22,-7.8],[22,6.2],[14.6,16.3],[2.7,16.3],[-2.7,16.3],[-14.6,16.3],[-22,6.2]];
const colours=[0x3559aa,0x1a9167,0x2559c1,0x1754d4,0xbb4330,0x127b90,0xc74122,0xe02d1d,0x168080];
const style={
 spring:['#94bf50','#b5d66b','#75a83e',0x55962f,0xffa3a6,0x78b749,0xffced1,0x3d8b34],
 summer:['#89b549','#b5ca5c','#6f9f3d',0x47792b,0x87b643,0x519831,0x70a53d,0x396e30],
 autumn:['#b2a353','#d5bb58','#91a34c',0xc28b35,0xe5b243,0xa76d30,0xce9c36,0x779139],
 winter:['#dceaf6','#fffbf2','#b4cbe0',0x759e95,0xb8d7e2,0x648799,0xf8ffff,0x85b2b3]
};
let seed=7;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=xs=>xs[Math.floor(rnd()*xs.length)];
const point=(x,z,y=0)=>[768+px*x,512+px*(z*sin-y*cos)];
const statics=new Map(),mats=new Map();
function mat(c){
 if(!mats.has(c)){
  const m=new T.MeshLambertMaterial({color:c==='lit'?0xffc451:c});
  if(c==='lit')m.name=c;mats.set(c,m)
 }return mats.get(c)
}
function shape(k,fn){if(!statics.has(k))statics.set(k,fn());return statics.get(k)}
function put(parent,m,x,y,z,r=0,s=1){m.position.set(x,y,z);m.rotation.y=r;m.scale.multiplyScalar(s);parent.add(m);return m}
function box(parent,x,y,z,w,h,d,color,r=0){
 const m=put(parent,new T.Mesh(shape('b',()=>new T.BoxGeometry()),mat(color)),x,y,z,r);m.scale.set(w,h,d);return m
}
function cyl(p,x,y,z,r,h,c,n=12,t=1){
 const a=put(p,new T.Mesh(shape('c'+n+':'+t,()=>new T.CylinderGeometry(t,1,1,n)),mat(c)),x,y,z);a.scale.set(r,h,r);return a
}
function ball(p,x,y,z,r,c,sy=1){
 const m=put(p,new T.Mesh(shape('o',()=>new T.IcosahedronGeometry(1,1)),mat(c)),x,y,z,rnd()*tau,r);
 m.scale.y*=sy;m.rotation.x=rnd()*.36;return m
}
// One vertex-coloured draw per opaque batch plus a shared emissive batch.
// The normal matrix is applied even to the small non-uniformly scaled bevels.
function bake(src,nightMat,mainMat){
 const root=new T.Group(),parts=[[],[]],counts=[0,0];
 src.updateMatrixWorld(true);
 src.traverse(m=>{
  if(!m.isMesh)return;
  const g=m.geometry,i=+(m.material.name==='lit'),n=g.index?.count||g.attributes.position.count;
  parts[i].push(m);counts[i]+=n
 });
 for(let i=0;i<2;i++){
  if(!counts[i])continue;
  const positions=new Float32Array(3*counts[i]),normals=new Float32Array(3*counts[i]),colors=new Uint8Array(3*counts[i]),craft=new Float32Array(counts[i]);
  const p=new T.Vector3(),u=new T.Vector3(),nm=new T.Matrix3();let at=0;
  for(const mesh of parts[i]){
   const g=mesh.geometry,idx=g.index,pos=g.attributes.position;if(!g.attributes.normal)g.computeVertexNormals();
   const norm=g.attributes.normal,c=mesh.material.color,category=surface41(c,'home',mesh.userData.craft||mesh.material.name);
   nm.getNormalMatrix(mesh.matrixWorld);
   for(let k=0;k<(idx?.count||pos.count);k++){
    const j=idx?idx.getX(k):k;
    p.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld).toArray(positions,at);
    u.fromBufferAttribute(norm,j).applyNormalMatrix(nm).toArray(normals,at);
    const shade=Math.min(1,.87+Math.max(0,p.y)*.08);
    craft[Math.floor(at/3)]=category;colors[at++]=Math.round(255*c.r*shade);colors[at++]=Math.round(255*c.g*shade);colors[at++]=Math.round(255*c.b*shade)
   }
  }
  const g=new T.BufferGeometry();
  for(const [key,array]of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(key,new T.BufferAttribute(array,3,key==='color'));
  g.setAttribute('craft',new T.BufferAttribute(craft,1));
  const m=new T.Mesh(g,i?nightMat:mainMat);m.castShadow=!i;m.receiveShadow=!i;root.add(m)
 }return root
}
function circ(c,x,z,r,color){c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,tau);c.fill()}
function road(c,points,w=1.25){
 for(const [ex,color]of [[.32,'#88693e83'],[.17,'#fff0b5'],[.08,'#84613e'],[0,'#dfbd87']]){
  c.beginPath();for(const p of points)c.lineTo(...p);
  c.lineJoin='round';c.lineCap='round';c.lineWidth=w+ex;c.strokeStyle=color;c.stroke()
 }
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,len=Math.hypot(dx,dz),n=Math.ceil(len/.42);
  c.save();c.translate(x,z);c.rotate(Math.atan2(dz,dx));
  for(let j=0;j<n;j++)for(let k=0;k<3;k++){
   c.fillStyle=pick(['#f4d6a6','#f9e0b2','#eac690','#eec998','#edcfa9','#e2be85']);
   c.fillRect((j+k%2*.45)*len/n,(k/3-.5)*w,len/n-.024,w/3-.025)
  }c.restore()
 }
}
function base36(s,buildings){
 const cold=s.season==='winter',pal=style[s.season],cv=document.createElement('canvas'),c=cv.getContext('2d');
 const dim=s.eco?1024:2048;cv.width=cv.height=dim;c.scale(dim/77,dim/77);c.translate(38.5,38.5);
 c.fillStyle=pal[0];c.fillRect(-39,-39,78,78);
 for(let j=0;j<1750;j++){
  const x=rnd()*78-39,y=rnd()*78-39,r=.6+2.6*rnd(),v=pal[j%3];
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,v+'be');g.addColorStop(1,v+'00');circ(c,x,y,r,g)
 }
 if(grass41.tile){const pat=c.createPattern(grass41.tile,'repeat');if(pat){c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=cold?.30:.78;pat.setTransform(new DOMMatrix().scale(18/grass41.tile.width));c.fillStyle=pat;c.fillRect(-39,-39,78,78);c.restore()}}
 for(let j=0;j<18000;j++){
  const x=rnd()*64-32,z=rnd()*55-27.5;
  c.fillStyle=j%2?'#fffec953':'#35523c30';c.fillRect(x,z,.025+.07*rnd(),.04+.055*rnd())
 }
 for(const [x,z,a] of [[-20,17,.37],[18,-21,-.29],[27,7,.5],[-30,0,.12],[7,-24,-.15],[-14,-23,.11],[20,22,-.33]]){
  c.save();c.translate(x,z);c.rotate(a);c.fillStyle=cold?'#c0cfd7':'#9b762f';c.fillRect(-4,-3,8,6);
  for(let j=0;j<17;j++){c.fillStyle=cold?'#f0f8ff':j%3?'#efb932':'#f6d45a';c.fillRect(-4+j*.46,-2.9,.38,5.8)}
  c.restore()
 }
 // The main avenue, side lanes, outer gate and paved square share world coordinates with walkers.
 road(c,[[-2,-34],[0,-21],[0,-7],[0,17],[0,20],[-2,25],[-8,28],[-12,40]],2.35);
 for(const line of [[[-19,-.6],[-12,-.15],[0,-.1],[12,-.15],[19,-.6]],
  [[-17,-7.48],[-8,-7.6],[8,-7.6],[17,-7.48]],
  [[-17,7],[-7,7.05],[0,7.65],[7,7.05],[17,7]],
  [[-9.5,-7.5],[-9.2,0],[-9.4,7.2],[-9,13.5]],[[9.5,-7.5],[9.3,0],[9.4,7.2],[9.3,13.5]],
  [[-17,7],[-11.7,13.65],[0,13.3],[11.7,13.65],[17,7]]])road(c,line,.86);
 circ(c,0,.32,3.95,'#a98858');circ(c,0,.32,3.84,'#f6dec4');
 for(let i=1;i<=10;i++){
  const n=i*6;
  for(let j=0;j<n;j++){
   const a=j*tau/n;c.beginPath();c.arc(0,.32,i*.355,a+.007,a+tau/n-.007);
   c.strokeStyle=pick(['#eccfa6','#e6c297','#f6d8a7','#d6b58e']);c.lineWidth=.328;c.stroke()
  }
 }
 for(const b of buildings){
  if(b.level==null&&!b.show&&!b.job)continue;
  c.save();c.translate(b.x,b.z);c.rotate(-b.r);
  const w=b.key==='hall'&&b.slot==='P08'?9.6:5.35,h=b.key==='hall'&&b.slot==='P08'?6.8:4.5;
  c.fillStyle=b.level==null?'#d1b16b80':'#b6976b';c.beginPath();(c.roundRect||c.rect).call(c,-w/2,-h/2,w,h,.72);c.fill();
  c.fillStyle=b.level==null?'#d9c28775':'#f7dbad';c.beginPath();(c.roundRect||c.rect).call(c,-w/2+.12,-h/2+.12,w-.24,h-.24,.63);c.fill();
  c.restore()
 }
 return cv
}
function shadow(c,x,z,r,stretch=.72){
 c.save();c.translate(x+.36*r,z+.28*r);c.scale(r,r*stretch);
 const g=c.createRadialGradient(0,0,.16,0,0,1);g.addColorStop(0,'#39250b84');g.addColorStop(.6,'#39230647');g.addColorStop(1,'#1c260600');circ(c,0,0,1,g);c.restore()
}
function nature(root,c,s){
 const pal=style[s.season],cold=s.season==='winter';
 function tree(x,z,r,large=false){
  const kind=rnd()<.31?0:1+Math.floor(rnd()*3);
  shadow(c,x,z,r*1.65);
  tree41(root,x,z,r,kind,s.season,rnd,s.eco||!large)
 }
 for(let i=0;i<(s.eco?103:185);i++){
  const x=(rnd()-.5)*69,z=(rnd()-.5)*56;
  if(Math.abs(x)<23.35&&Math.abs(z)<18.6&&Math.abs(x)+Math.abs(z)<34.1||Math.abs(x)<4&&z>10)continue;
  tree(x,z,.7+1.15*rnd())
 }
 for(const [x,z] of [[-18,-8.7],[18,-8.7],[-11,-13.8],[11,-13.8],[4.9,-13.7],[-4.9,-13.7],[-20,1.9],[20,2.6],[-16,8.7],[16,8.7],[-10.1,11.3],[10.5,11.7],[3.5,-4.1],[-3.5,-4.1],[-3.1,9.7],[3.1,9.7],[-12.5,4.3],[12.3,4.4],[-11.7,2.6],[12,2.8],[-5.4,14.3],[5.4,14.3]])tree(x,z,.64+rnd()*.61,true);
 for(let i=0;i<91;i++){
  const x=rnd()*37-18.5,z=pick([-14.3,-6.74,-1.55,5.99,8.03,14.58])+rnd()*.23;
  if(Math.abs(x)<2||Math.abs(x)+Math.abs(z)>29||Math.abs(Math.abs(x)-9.35)<.7)continue;
  for(let j=0;j<3;j++){
   const X=x+(j-1)*.39;ball(root,X,.32,z,.37,cold?0xcce0ea:pick([0x438b2d,0x5e9d21,0x85b92c]));
   if(!cold&&j%2===0)ball(root,X,.58,z,.124,pick([0xffc452,0xffdbed,0xf95b78,0xfffae0]))
  }
 }
}
function citadel(root,land,wallLevel,snow,lights){
 const stone=land===5||land===6?0xe3bc86:0xd6c7a4,edge=snow?0xf5fbff:0xeedec0;
 const rows=.09*wallLevel,h=1.58+rows;
 for(let i=0;i<polygon.length;i++){
  const [a,b]=polygon[i],[c,d]=polygon[(i+1)%polygon.length],L=Math.hypot(c-a,d-b),yaw=-Math.atan2(d-b,c-a);
  const gate=i===7||i===8;
  put(root,tower(T,land,gate),a,0,b,gate?0:yaw);
  if(i===7)continue;
  if(L>10)put(root,tower(T,land,false),(a+c)/2,0,(b+d)/2,yaw,.91);
  const g=put(root,new T.Group(),(a+c)/2,0,(b+d)/2,yaw);
  box(g,0,h/2,0,L,h,.58,stone);box(g,0,h-.11,0,L,.23,.73,0xb7a184);
  box(g,0,h,0,L,.12,.78,edge);box(g,0,.21,0,L,.45,.78,0xbfae92);
  const blocks=Math.ceil(L/.69);for(let row=0;row<3;row++)for(let j=0;j<=blocks;j++){const x=-L/2+(j+(row%2?.5:0))*L/blocks;if(Math.abs(x)>L/2-.05)continue;const col=[stone,0xd5c5ab,0xc6b99c,0xe1d3b6][(i+j+row)%4];box(g,x,.48+(row+.5)*(h-.55)/3,.305,Math.min(L/blocks-.018,L-2*Math.abs(x)),(h-.55)/3-.024,.045,col)}
  const n=Math.floor(L/.68);
  for(let j=0;j<n;j++){
   const x=-L/2+.34+j*L/n;
   box(g,x,h+.21,.16,.39,.4,.36,edge);
   if(j%4===2){
    box(g,x,.8,0,.31,1.15,.79,0xd8b894);
    box(g,x,1.05,.41,.14,.38,.025,0x675047);
   }
  }
 }
 // Heavy stone gatehouse with a real opening and radial voussoirs.
 const z=16.3;
 for(const j of [-1,1]){
  box(root,1.98*j,1.21,z,1.14,2.42,1.02,stone);
  box(root,1.55*j,1.0,z,.31,2,1.17,0xbb8d5c);
  box(root,1.86*j,1.56,z+.56,.37,1.13,.05,colours[land]);
  box(root,1.86*j,1.65,z+.61,.12,.54,.07,0xffc440)
 }
 for(let i=0;i<15;i++){
  const a=Math.PI*(i+.5)/15;
  const m=box(root,1.57*Math.cos(a),1.32+1.57*Math.sin(a),z,.38,.48,1.15,i===7?0xf3ac3c:i%2?stone:edge);
  m.rotation.z=a-Math.PI/2
 }
 box(root,0,3.03,z,4.95,.28,.87,stone);
 for(let j=-4;j<=4;j++)box(root,j*.49,3.29,z,.28,.42,.47,edge);
 for(const a of [-2.65,2.65])lights.push([a,1.6,z+1.1])
}
function decorations(root,lights,s,city){
 const cold=s.season==='winter';
 const beige=0xffe7bf,water=cold?0xafe8f1:0x40c8e7;
 cyl(root,0,.09,.32,1.72,.18,0xb88756,16);
 cyl(root,0,.22,.32,1.54,.19,beige,16);
 cyl(root,0,.32,.32,1.33,.05,water,16);
 cyl(root,0,.65,.32,.31,.71,0xe8ca91,12,.62);
 cyl(root,0,1.12,.32,.41,.31,beige,16,1.88);
 cyl(root,0,1.289,.32,.68,.04,water,16);
 cyl(root,0,1.48,.32,.12,.38,0xeab034,10,.4);
 ball(root,0,1.76,.32,.215,0xffc957);
 for(let j=0;j<8;j++){
  let a=j*tau/8;const x=Math.sin(a),z=Math.cos(a);
  cyl(root,x*.78,.84,.32+z*.78,.04,.965,water,5);
  ball(root,x*.81,.38,.32+z*.81,.144,0xd3ffff,.61)
 }
 // Gate road and lit streets.
 for(const [x,z] of [[-2.3,-5],[2.3,-5],[-1.66,5.1],[1.66,5.1],[-1.7,12.4],[1.7,12.4],[-1.9,18.6],[1.9,18.6],[-8.4,-1.21],[8.4,-1.21],[-8.35,6.41],[8.35,6.41],[-15.6,1.1],[15.6,1.1],[-15,-6.9],[15,-6.9],[-7,14.4],[7,14.4]]){
  cyl(root,x,.79,z,.084,1.58,0x3e3e4a,6,.7);cyl(root,x,.18,z,.185,.36,0x61402e,6,.7);
  cyl(root,x,1.64,z,.16,.36,'lit',6,1.17);cyl(root,x,1.89,z,.28,.2,0x253e5c,6,.19);
  lights.push([x,1.73,z])
 }
 // Paired market awnings around the square.
 for(const side of [-1,1])for(let j=0;j<2;j++){
  const x=side*3.44,z=.15+(j?1.93:-1.93),g=put(root,new T.Group(),x,0,z,-side*1.06);
  box(g,0,.32,0,1.38,.64,.75,0x995e2b);box(g,0,.68,.15,1.54,.12,.82,0xffc16d);
  for(let k=0;k<7;k++){
   ball(g,(k-3)*.18,.81,.23,.122,pick([0xde4b21,0x9bcd22,0xffb715]));
   box(g,(k-3)*.24,1.53,0,.25,.13,1.08,k%2?beige:j?0xdf4229:0x2283a4).rotation.x=.24;
  }
  for(const dir of [-1,1])box(g,dir*.7,1,-.21,.075,1.16,.075,0x8d532d)
 }
 for(let j=0;j<(city?.land||0);j++)put(root,quarter(T,s.land,'house',2),-7+j*7,0,-20.3,-.18,.89);
 for(let j=0;j<(city?.turrets||0);j++)put(root,tower(T,s.land,true),-7.5+j*7.5,0,-15.5,0,1.18);
 if(city?.decor){
  for(let j=0;j<8;j++){const a=j*tau/8;
   ball(root,Math.sin(a)*2.09,.22,.32+Math.cos(a)*2.09,.36,[0,0xff96bd,0x47aeca,0xf9b316][city.decor])
  }
 }
}
// Public gardens on unavailable lots disappear as soon as construction is unlocked.
function yard(root,c,s,b,windows){
 const {x,z,slot,r}=b,i=Number(slot.slice(1))||0,cold=s.season==='winter',pal=style[s.season];
 const g=put(root,new T.Group(),x,0,z,r),coldColor=cold?0xf2f8ff:0x91b632;
 function orchard(a,d,r){
  cyl(g,a,.59*r,d,.138*r,1.25*r,0x77441d,7,.73);
  const shade=pal[3+(i+Math.round(a+3))%5];
  for(let j=0;j<5;j++){
   const h=j===4?2.12:1.55;
   ball(g,a+(j===4?0:Math.cos(j*1.57)*.42*r),h*r,d+(j===4?0:Math.sin(j*1.57)*.43*r),.69*r,j===4&&cold?0xffffff:shade)
  }
 }
 function flowers(a,d){
  for(let k=0;k<7;k++){
   ball(g,a+(k-3)*.31,.21,d,.26,coldColor);
   if(!cold)ball(g,a+(k-3)*.31,.43,d,.131,pick([0xf34350,0xffdf49,0xffeab6,0xff9459]))
  }
 }
 shadow(c,x,z,2.35);
 if([1,3,7,11,14,16].includes(i)){
  const a=i%2?-.74:.77;
  put(g,quarter(T,s.land,'house',1),a,.01,0,i%3===0?.13:-.14,.75);
  orchard(-a*2,-.67,1.06);flowers(-a*1.37,1.21);
  windows.push([x+a,.87,z+.96])
 }else if([4,5,9,12,15].includes(i)){
  orchard(-1.16,-.81,.98);orchard(.74,-.57,1.21);orchard(1.61,.49,.64);
  flowers(-.67,.89);
  for(const k of [-1,1]){
   box(g,k*1.81,.37,1.29,.13,.79,.13,0x91602f);
   box(g,k*1.81,.8,1.29,.22,.12,.22,0xffdfaa)
  }
  box(g,0,.44,1.29,3.6,.16,.11,0xc59154)
 }else{
  const water=i===6||i===13;
  cyl(g,0,.07,0,1.84,.13,0xdeb98a,12);
  cyl(g,0,.23,0,1.21,.31,0xffe3b3,12);
  cyl(g,0,.4,0,1.08,.045,water?cold?0xc9eaff:0x41cdda:0x70a634,12);
  if(water){
   cyl(g,0,.69,0,.22,.52,0xdda94b,10,.54);
   ball(g,0,1.04,0,.25,0xffcf57)
  }else for(let j=0;j<5;j++)cyl(g,Math.sin(j*tau/5)*.57,.86,Math.cos(j*tau/5)*.57,.32,1.25,cold?0xeeffff:0x46923d,7,.12);
  flowers(.19,1.59);orchard(i%2?1.65:-1.65,-1.08,.83)
 }
}

function people36(scene,eco,normal,night){
 const paths=[
  [[-17,-.55],[-9,-.1],[-2.5,-.1],[-2.2,2.3],[0,4],[0,13],[0,18]],
  [[16.7,-.5],[9.4,-.2],[9.4,7.2],[1,7.6],[0,5],[2.42,1.3],[2.1,-1.2],[0,-3.2],[0,-6.4]],
  [[-8,-7.55],[-9.5,-7.4],[-9.2,6.9],[-2,7.35],[0,11],[0,13.25],[9,13.55]]
 ];
 const men=[];
 for(let i=0;i<(eco?9:21);i++){
  const g=new T.Group(),coat=pick([0x135cc7,0x123178,0x259488,0xd85933,0xf6bf61,0xcd6b45]);
  cyl(g,0,.385,0,.16,.33,coat,7,.79);cyl(g,0,.35,0,.156,.047,0x70351a,8);
  ball(g,0,.65,0,.15,0xffc48d,1.08);cyl(g,0,.751,0,.174,.12,i%3===0?0x415485:0x713c29,8,.7);
  for(let k of [-1,1])box(g,.145*k,.4,0,.073,.23,.08,coat);
  if(i%3===0){cyl(g,.18,.59,0,.019,1.18,0x86461a,5);cyl(g,.18,1.23,0,.064,.2,0xc9dfed,5,0)}
  const man=bake(g,night,normal);scene.add(man);
  const path=paths[i%3],legs=[-1,1].map(k=>{
   const l=box(man,k*.072,.135,0,.086,.24,.089,0x53372e);return l
  });
  men.push({man,path,legs,index:i})
 }
 return ms=>{
  for(const {man,path,legs,index} of men){
   const n=path.length-1,len=(ms/8400+index*.983)%(2*n),f=len<=n?len:2*n-len;
   const k=Math.min(n-1,Math.floor(f)),a=path[k],b=path[k+1],x=b[0]-a[0],z=b[1]-a[1],step=Math.sin(ms*.007+index);
   man.position.set(a[0]+x*(f-k)+.31*Math.sin(index*14.1),.02+Math.abs(step)*.027,a[1]+z*(f-k)+.23*Math.cos(index*1.7));
   man.rotation.y=Math.atan2(x,z)+(len>n?Math.PI:0);legs[0].rotation.x=step*.47;legs[1].rotation.x=-step*.47
  }
 }
}
function clean(scene){
 if(!scene)return;
 const geometries=new Set(),materials=new Set();
 scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);o.shadow?.dispose()});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose()});scene.clear()
}
function glowing(){
 const surf=document.createElement('canvas');surf.width=surf.height=64;
 const c=surf.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
 for(const [a,b]of [[0,'#fff8cd'],[.09,'#ffe485f0'],[.32,'#ff9e38ad'],[.62,'#ff721c3c'],[1,'#ed571200']])g.addColorStop(a,b);
 c.fillStyle=g;c.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(surf);map.colorSpace=T.SRGBColorSpace;
 return new T.SpriteMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
}
const sunDay=new T.Color(0xfff4de),sunset=new T.Color(0xff9549),sunrise=new T.Color(0xffc2a5),moon=new T.Color(0xa3c7ff);
function lightRig(scene,eco){
 const ambient=new T.HemisphereLight(0xfff9ed,0xc8d29b,1.56),sun=new T.DirectionalLight(0xfff3dc,2.52);
 sun.position.set(-27,44,20);scene.add(ambient,sun);
 sun.castShadow=!eco;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-28,top:28,near:.2,far:96});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00034;sun.shadow.normalBias=.026;
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
 return {sun,ambient}
}
function light(scene,s){
 const {sun,ambient,nightMat,halo,floor}=scene.userData;
 const overcast=['storm','cloud','rain','snow'].includes(s.weather),v=s.night,a=s.dusk;
 sun.color.copy(sunDay).lerp(moon,v).lerp(s.dawn?sunrise:sunset,a);
 sun.intensity=(2.52-1.53*v+.17*a)*(overcast?.79:1);
 ambient.intensity=(1.55-v*.65)*(overcast?.98:1);
 ambient.color.set(0xfffbf3).lerp(new T.Color(0x6685dc),v);
 ambient.groundColor.set(0xbecb90).lerp(new T.Color(0x7b83a2),v);
 const glow=Math.min(1,1.05*v+.16*a);
 nightMat.emissive.set(0xff8d26);nightMat.emissiveIntensity=glow*1.85;
 halo.opacity=glow*.59;floor.opacity=glow*.31;
 for(const obj of scene.children)if(obj.isSprite)obj.visible=glow>.012
}
function build(s,buildings,city){
 const scene=new T.Scene(),normal=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
 nightMat=normal.clone(),batch=new T.Group(),lamps=[],windows=[],spins=[],halo=glowing(),floor=halo.clone();
 decorate41(normal,.72);decorate41(nightMat,.72);
 const floorTex=base36(s,buildings),c=floorTex.getContext('2d');
 nature(batch,c,s);citadel(batch,s.land,city.wall||0,s.season==='winter',lamps);decorations(batch,lamps,s,city);
 for(const b of buildings){
  const {slot,key,x,z,r,level,job,show}=b;
  if(level!=null){
   let lv=Math.max(1,level);
   const scale=(key==='hall'?(slot==='P08'?1.24:.68):.97)*(.95+.05*Math.min(3,Math.floor(lv/5)));
   put(batch,key==='hall'?palace(T,s.land,lv):quarter(T,s.land,key,lv),x,.02,z,key==='hall'?0:r,scale);
   shadow(c,x,z,key==='hall'&&slot==='P08'?6.2:3.5);
   windows.push([x,key==='hall'?2.21:1.11,z+1.13])
  }else if(!show&&!job){
   yard(batch,c,s,b,windows)
  }
  if(job||!level&&show){
   const a=put(batch,new T.Group(),x,0,z,r);
   for(const j of [-1,1]){
    for(const k of [-1,1])box(a,j*2.16,.48,k*1.69,.15,.96,.15,0x855022);
    box(a,j*2.16,.53,0,.1,.21,3.34,0xc17e39)
   }
   if(job)for(let i=0;i<5;i++)box(a,.7,.25+i*.27,1,2.37,.25,.36,0xd79a53)
  }
 }
 batch.updateMatrixWorld(true);
 const rotors=[];batch.traverse(o=>{if(o.name==='sails36')rotors.push(o)});
 for(const rotor of rotors){scene.attach(rotor);spins.push(rotor)}
 scene.add(bake(batch,nightMat,normal));
 const groundTexture=new T.CanvasTexture(floorTex);groundTexture.colorSpace=T.SRGBColorSpace;groundTexture.anisotropy=s.eco?1:4;
 const plane=new T.Mesh(new T.PlaneGeometry(77,77),new T.MeshLambertMaterial({map:groundTexture}));
 plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);
 const surrounding=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshLambertMaterial({color:style[s.season][0]}));
 surrounding.rotation.x=-Math.PI/2;surrounding.position.y=-.05;scene.add(surrounding);
 for(const spot of lamps.concat(windows)){
  const [x,y,z]=spot;put(scene,new T.Sprite(halo),x,y,z+.12,0,lamps.includes(spot)?2.54:2.12);
  
  put(scene,new T.Sprite(floor),x,.14,z+.15,0,4.5).scale.y=2.8
 }
 const people=people36(scene,s.eco,normal,nightMat);people(1800);
 scene.userData={...lightRig(scene,s.eco),people,spins,normal,nightMat,halo,floor,groundTexture};light(scene,s);return scene
}
// If WebGL2 is unavailable, retain the real plot layout and derive a cached 2D
// projection of the same meshes. Zooming and weather do not rebuild the geometry.
// Ortho software raster for phones without WebGL 2. Use the same geometry for
// city, national map icons and upgrade previews. Flat lighting, per-pixel depth.
function software(scene,camera=null){
 const cv=document.createElement('canvas'),c=cv.getContext('2d',{willReadFrequently:true});
 const w=cv.width=camera?256:1728,h=cv.height=camera?256:1152;
 if(!camera){
  const side=77*px;
  c.drawImage(scene.userData.groundTexture.image,(w-side)*.5,(h-side*sin)*.5,side,side*sin)
 }else camera.updateMatrixWorld(true);
 const image=c.getImageData(0,0,w,h),pixels=image.data,depth=new Float32Array(w*h).fill(-Infinity);
 const rgb=new T.Color(),v=new T.Vector3(),n=new T.Vector3(),sun=new T.Vector3(-.6,1,.4).normalize(),u=new Float64Array(9);
 scene.updateMatrixWorld(true);
 scene.traverse(m=>{
  if(!m.isMesh||!m.geometry.attributes.color)return;
  const {position:p,normal:k,color}=m.geometry.attributes,mat=m.matrixWorld;
  const norm=new T.Matrix3().getNormalMatrix(mat);
  for(let j=0;j<p.count;j+=3){
   for(let i=0;i<3;i++){
    v.fromBufferAttribute(p,j+i).applyMatrix4(mat);
    if(camera){
     v.project(camera);u[i*3]=w*.5*(1+v.x);u[i*3+1]=h*.5*(1-v.y);u[i*3+2]=-v.z
    }else{
     u[3*i]=w*.5+px*v.x;u[3*i+1]=h*.5+px*(v.z*sin-v.y*cos);u[3*i+2]=v.z*cos+v.y*sin
    }
   }
   const ax=u[0],ay=u[1],az=u[2],bx=u[3],by=u[4],cx=u[6],cy=u[7];
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx))),
    y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
   if(x1<x0||y1<y0)continue;
   const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(det)<1e-5)continue;
   const dx1=(cy-ay)/det,dy1=(ax-cx)/det,dx2=(ay-by)/det,dy2=(bx-ax)/det,dz1=u[5]-az,dz2=u[8]-az;
   n.fromBufferAttribute(k,j).applyNormalMatrix(norm);
   rgb.fromBufferAttribute(color,j).multiplyScalar(.52+.59*Math.max(0,n.dot(sun))).convertLinearToSRGB();
   const R=rgb.r*255,G=rgb.g*255,B=rgb.b*255;
   for(let y=y0;y<=y1;y++){
    let b=(x0-ax)*dx1+(y-ay)*dy1,d=(x0-ax)*dx2+(y-ay)*dy2,i=y*w+x0;
    for(let x=x0;x<=x1;x++,i++,b+=dx1,d+=dx2){
     if(b<-.00001||d<-.00001||b+d>1.00001)continue;
     const z=az+dz1*b+dz2*d;if(z<depth[i])continue;
     depth[i]=z;const at=i*4;
     pixels[at]=R;pixels[at+1]=G;pixels[at+2]=B;pixels[at+3]=255
    }
   }
  }
 });
 c.putImageData(image,0,0);return cv
}
let renderer,cv,cam,effects,scene,dirty=true,last=-1,stamp='',lighting='',dims='',cpu=null,restoring=false;
const minis=new Map(),cards=new Map();
function init(){
 if(cv)return;
 const root=$('port');cv=document.createElement('canvas');cv.id='land36';cv.setAttribute('aria-hidden','true');root.prepend(cv);
 effects=Air.effects(root,$('pw'));
 const params={alpha:true,antialias:!window.Mobile30?.eco(),powerPreference:'low-power'};
 try{
  const gl=cv.getContext('webgl2',params);
  if(gl)renderer=new T.WebGLRenderer({canvas:cv,context:gl,...params});
 }catch(err){
  const next=cv.cloneNode();cv.replaceWith(next);cv=next;
  console.warn('3D → 2D',err)
 }
 cam=new T.OrthographicCamera(-24,24,16,-16,.1,256);
 if(renderer){
  renderer.outputColorSpace=TH.SRGBColorSpace;renderer.toneMapping=TH.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();restoring=true});
  cv.addEventListener('webglcontextrestored',()=>{restoring=false;dirty=true;stamp='';dims=''})
 }
}
function mini(land){
 if(restoring||!Number.isInteger(land))return null;
 if(minis.has(land))return minis.get(land);
 const group=new T.Group(),sc=new T.Scene(),standard=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 put(group,palace(T,land,5),0,0,-.5);
 cyl(group,0,-.14,0,6.42,.39,0xdbbc7f,10);
 for(let i=0;i<10;i++){
  const a=(i+.5)*tau/10;
  const x=Math.sin(a)*5.93,z=Math.cos(a)*5.93;
  put(group,tower(T,land,i===0||i===9),x,.05,z,a,.53);
  const b=(i+1)*tau/10;
  if(i!==9)box(group,5.68*Math.sin(b),.56,5.68*Math.cos(b),3.66,1.02,.43,0xf3d9af,b);
  else {box(group,0,1.28,5.67,3.6,.49,.63,0xe6c382);box(group,0,.61,5.67,1.52,1.27,.34,0x804f29)}
 }
 sc.add(bake(group,standard,standard));lightRig(sc,true);
 const camera=new T.OrthographicCamera(-6.86,6.86,6.86,-6.86,.1,123);
 camera.position.set(7,31,45);camera.lookAt(0,1.64,0);
 const canvas=stamp36(sc,camera);
 if(canvas)minis.set(land,canvas);
 return canvas
}
function stamp36(sc,camera){
 if(!renderer){const canvas=software(sc,camera);clean(sc);return canvas}
 const canvas=document.createElement('canvas'),n=Math.min(256,cv.width,cv.height);
 if(n<16){clean(sc);return null}
 canvas.width=canvas.height=n;
 const view=renderer.getViewport(new T.Vector4());
 renderer.setViewport(0,0,n,n);renderer.render(sc,camera);
 canvas.getContext('2d').drawImage(cv,0,cv.height-n,n,n,0,0,n,n);
 renderer.setViewport(view);dirty=true;clean(sc);return canvas
}
function card(kind,level,cls){
 if(restoring)return '';
 const land=Air.land(),lv=Math.max(1,level),key=[land,kind,lv].join('/');
 if(!cards.has(key)){
  const sc=new T.Scene(),m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const model=kind==='hall'?palace(T,land,lv):quarter(T,land,kind,lv);
  const box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  const half=.57*Math.max(size.x+.21*size.z,.86*size.y+.48*size.z);
  sc.add(bake(model,m,m));lightRig(sc,true);
  const camera=new T.OrthographicCamera(-half,half,half,-half,.1,123);
  camera.position.set(13,21,41).add(center);camera.lookAt(center);
  const cv=stamp36(sc,camera);if(!cv)return '';
  if(cards.size>=24)cards.delete(cards.keys().next().value);
  cards.set(key,cv.toDataURL('image/webp',.93))
 }
 return `<img src="${cards.get(key)}" class="${cls} rv" alt="">`
}
function prepare(S,R,B,hint,plotShown){
 const buildings=[];
 for(const key in B){
  const slot=R.plots26(S,key),[x,z]=lots[slot]||lots[R.KIND[key].slot],level=S.b[key]==null?null:R.cityLevel(S,key);
  const job=R.jobFor(S,key)||(key==='mast'?S.mj:key==='shipyard'?(S.ship.upg||S.job?.k==='restore'&&S.job):null);
  const show=level==null&&plotShown(key),lock=show&&['later','hall','chapter'].includes(R.buildCheck(S,key).why);
  buildings.push({slot,key,x,z,r:(x>=0?-1:1)*(.15+.014*Math.abs(x)),level,show,lock,job,name:B[key].n,hint:hint==='b:'+key})
 }
 return buildings
}
let buildings=[],city={},sig='';
function sync(S,R,B,hint,plotShown,pbar,lockIcon,esc){
 init();
 const root=$('port');root.classList.add('land36');
 city=S.city26||{};buildings=prepare(S,R,B,hint,plotShown);
 sig=JSON.stringify([buildings.map(b=>[b.key,b.slot,b.level,b.show,!!b.job]),city.decor,city.wall,city.turrets,city.land]);
 let html='';
 for(const b of buildings){
  if(b.level==null&&!b.show&&!b.job)continue;
  const isHall=b.key==='hall'&&b.slot==='P08',empty=b.level==null&&!b.job,h=empty?95:isHall?220:130,w=isHall?275:158;
  const [x,y]=point(b.x,b.z,empty?.04:isHall?2.69:1.29);
  let icon='';
  if(empty)icon='<b>'+(b.lock?lockIcon:'+')+'</b>';
  else if(b.job)icon=pbar(b.job.t0,b.job.end);
  else if(b.level===0||b.key==='mast'&&S.run?.engine==='port')icon='<span class="mark36"><img alt="" src="kv/ui/item_hammer.webp"></span>';
  else if(b.level>5)icon='<span class="mark36">'+b.level+'</span>';
  html+=`<div role="button" tabindex="0" title="${esc(b.name)}" aria-label="${esc(b.name)}" class="${empty?'plot36':'sp'}${b.hint?' hint':''}${b.lock?' lock36':''}" data-tap="b:${b.key}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${Math.round(y)}">${icon}</div>`
 }
 $('pobj').innerHTML=html;
 const gate=$('pier');gate.setAttribute('role','button');gate.tabIndex=0;gate.className=hint==='pier'?'hint':'';gate.title='Ворота · Экспедиции';
 gate.innerHTML=S.job?.k==='pier'?pbar(S.job.t0,S.job.end):hint==='pier'?'<span class="tag warn">К воротам</span>':'';
 const plate=$('plate');plate.classList.add('air36');plate.tabIndex=0;plate.setAttribute('role','button');plate.title='Архитектура и погода';plate.onclick=()=>Air.menu(false);
 dirty=true
}
function draw(ms,camera){
 if(!cv||restoring)return;
 const root=$('port'),w=root.clientWidth,h=root.clientHeight;if(!w||!h||!camera.s)return;
 const s=Air.state(),quality=s.eco?1:Math.min(2,window.Mobile30?.ratio?.(w,h)||1.5);
 const plate=$('plate'),name=(Air.home==null&&s.land===3?'Киев':Air.cap[s.land])+'  ·  '+Air.title(s);
 if(plate.textContent!==name)plate.textContent=name;
 const size=[w,h,quality].join(),key=[sig,s.land,s.season,s.eco,grass41.revision].join('|'),phase=[Math.round(s.night*100),Math.round(s.dusk*100),s.dawn,s.weather,s.reduced].join();
 if(size!==dims){
  const width=Math.round(w*quality),height=Math.round(h*quality);
  if(renderer)renderer.setSize(width,height,false);else{cv.width=width;cv.height=height}
  dims=size;dirty=true
 }
 if(key!==stamp){
  clean(scene);seed=107;scene=build(renderer?s:{...s,eco:true},buildings,city);
  if(renderer)renderer.shadowMap.enabled=!s.eco;else cpu=software(scene);
  stamp=key;dirty=true
 }
 if(phase!==lighting){light(scene,s);lighting=phase;dirty=true}
 effects.draw(ms,s);
 if(!dirty&&(s.reduced||!renderer||$('air36')?.open||!$('sheet').hidden||ms-last<(s.eco?83:42)))return;
 last=ms;dirty=false;
 const {x,y,s:scale}=camera,hw=w/(2*scale*px),hh=h/(2*scale*px);
 const cx=((w/2-x)/scale-768)/px,cz=((h/2-y)/scale-512)/(px*sin);
 if(renderer){
  Object.assign(cam,{left:-hw,right:hw,top:hh,bottom:-hh});
  cam.position.set(cx,100*sin,cz+100*cos);cam.lookAt(cx,0,cz);cam.updateProjectionMatrix();
  const {people,spins}=scene.userData;
  if(!s.reduced){people(ms);for(const a of spins)a.rotation.z=ms*.00058}
  renderer.render(scene,cam)
 }else{
  const ctx=cv.getContext('2d');if(!ctx)return;
  ctx.setTransform(quality,0,0,quality,0,0);ctx.fillStyle=style[s.season][0];ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.drawImage(cpu,768-cpu.width/2,512-cpu.height/2);ctx.restore();
  ctx.fillStyle=`rgba(8,23,79,${s.night*.6})`;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=`rgba(245,115,39,${s.dusk*.19})`;ctx.fillRect(0,0,w,h);
  if(s.night>0)for(const b of buildings){
   if(!b.level)continue;
   const [u,v]=point(b.x,b.z+.9,1.34),r=59*scale;
   const g=ctx.createRadialGradient(x+u*scale,y+v*scale,0,x+u*scale,y+v*scale,r);
   g.addColorStop(0,'#ffec8d');g.addColorStop(.35,'#ff87179c');g.addColorStop(1,'#ffa51b00');
   circ(ctx,x+u*scale,y+v*scale,r,g)
  }
 }
}
function preview(kind){const b=buildings.find(o=>o.key===kind);return b?point(b.x,b.z):null}
function off(){const p=$('plate');p.classList.remove('air36');p.onclick=null;p.removeAttribute('role');p.removeAttribute('tabindex');p.title=''}
window.Crown36={sync,draw,mini,card,preview,off,dirty:()=>dirty=true};
window.addEventListener('scene36',()=>dirty=true);
$('pw').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-tap]')){e.preventDefault();e.target.closest('[data-tap]').click()}});
$('plate').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')e.target.click()});
